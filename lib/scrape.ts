import 'server-only';

const MAX_PAGES = 4;
const MAX_CHARS_PER_PAGE = 8000;
const MAX_TOTAL_CHARS = 20000;
const USEFUL_LINK = /(servicio|tratamiento|precio|tarifa|contacto|nosotros|about|horario|ubicaci|equipo|doctor|promo|faq|preguntas)/i;

function assertPublicUrl(raw: string): URL {
  const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Solo se permiten URLs http/https');
  const h = url.hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h.includes(':') // IPv6 literal
  ) {
    throw new Error('URL no permitida');
  }
  return url;
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ',
    Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü',
  };
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => named[n] ?? m);
}

function htmlToText(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? '';
  const body = html
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|p|div|li|h[1-6]|tr|section|article)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  const text = decodeEntities(`${title}\n${desc}\n${body}`)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
  return text.slice(0, MAX_CHARS_PER_PAGE);
}

async function fetchHtml(url: URL): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AgentesIA/1.0)', Accept: 'text/html' },
    signal: AbortSignal.timeout(10000),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  if (!type.includes('text/html')) throw new Error('No es una página HTML');
  return (await res.text()).slice(0, 2_000_000);
}

export type SiteImages = { logo: string; cover: string; gallery: string[] };

function attr(tag: string, name: string): string {
  return tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i'))?.[1] ?? '';
}

function absUrl(src: string, base: URL): string {
  if (!src || src.startsWith('data:')) return '';
  try {
    const u = new URL(src, base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

/** Busca logo, imagen principal y fotos en el HTML de la página. */
export function extractImages(html: string, base: URL): SiteImages {
  let logo = '';
  let cover = '';
  const gallery: string[] = [];

  for (const m of html.matchAll(/<meta[^>]+>/gi)) {
    const tag = m[0];
    const prop = (attr(tag, 'property') || attr(tag, 'name')).toLowerCase();
    if (!cover && (prop === 'og:image' || prop === 'twitter:image')) cover = absUrl(attr(tag, 'content'), base);
  }

  const imgs = [...html.matchAll(/<img[^>]*>/gi)].map((m) => m[0]);
  for (const tag of imgs) {
    const src = absUrl(attr(tag, 'src') || attr(tag, 'data-src') || attr(tag, 'data-lazy-src'), base);
    if (!src) continue;
    const hint = `${src} ${attr(tag, 'alt')} ${attr(tag, 'class')} ${attr(tag, 'id')}`.toLowerCase();
    if (!logo && /logo/.test(hint)) {
      logo = src;
      continue;
    }
    if (/(icon|sprite|pixel|spinner|loader|placeholder|avatar|whatsapp|facebook|instagram|flag)/.test(hint)) continue;
    if (/\.svg(\?|$)/i.test(src)) continue;
    if (!gallery.includes(src) && src !== cover) gallery.push(src);
  }

  if (!logo) {
    for (const m of html.matchAll(/<link[^>]+>/gi)) {
      const rel = attr(m[0], 'rel').toLowerCase();
      if (rel.includes('apple-touch-icon')) {
        logo = absUrl(attr(m[0], 'href'), base);
        break;
      }
    }
  }
  if (!cover && gallery.length) cover = gallery.shift()!;
  return { logo, cover, gallery: gallery.slice(0, 8) };
}

/** Lee la página principal y hasta 3 páginas internas útiles (servicios, contacto...). */
export async function scrapeWebsiteFull(rawUrl: string): Promise<{ text: string; images: SiteImages }> {
  const start = assertPublicUrl(rawUrl);
  const html = await fetchHtml(start);
  const images = extractImages(html, start);
  const parts = [`## ${start.href}\n${htmlToText(html)}`];

  const links = new Set<string>();
  for (const m of html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const u = new URL(m[1], start);
      if (u.hostname !== start.hostname) continue;
      if (u.href === start.href) continue;
      if (USEFUL_LINK.test(u.pathname) || USEFUL_LINK.test(m[2])) links.add(u.href.split('#')[0]);
    } catch {
      /* link inválido */
    }
  }

  for (const link of [...links].slice(0, MAX_PAGES - 1)) {
    try {
      const page = await fetchHtml(assertPublicUrl(link));
      parts.push(`## ${link}\n${htmlToText(page)}`);
      if (images.gallery.length < 8) {
        const more = extractImages(page, new URL(link));
        for (const g of [more.cover, ...more.gallery]) {
          if (g && !images.gallery.includes(g) && g !== images.cover && images.gallery.length < 8) images.gallery.push(g);
        }
      }
    } catch {
      /* ignoramos páginas que fallen */
    }
  }

  return { text: parts.join('\n\n').slice(0, MAX_TOTAL_CHARS), images };
}

export async function scrapeWebsite(rawUrl: string): Promise<string> {
  return (await scrapeWebsiteFull(rawUrl)).text;
}
