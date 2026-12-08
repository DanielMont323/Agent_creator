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

/** Lee la página principal y hasta 3 páginas internas útiles (servicios, contacto...). */
export async function scrapeWebsite(rawUrl: string): Promise<string> {
  const start = assertPublicUrl(rawUrl);
  const html = await fetchHtml(start);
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
      parts.push(`## ${link}\n${htmlToText(await fetchHtml(assertPublicUrl(link)))}`);
    } catch {
      /* ignoramos páginas que fallen */
    }
  }

  return parts.join('\n\n').slice(0, MAX_TOTAL_CHARS);
}
