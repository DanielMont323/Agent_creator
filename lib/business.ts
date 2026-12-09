// Utilidades para la página pública del negocio (sin dependencias de servidor)

export type PublicBusiness = {
  slug: string;
  businessName: string;
  agentName: string;
  businessType: string;
  city: string;
  color: string;
  isDemo: boolean;
  tagline: string;
  about: string;
  address: string;
  mapsUrl: string;
  mapsEmbedUrl: string;
  whatsappUrl: string;
  phoneUrl: string;
  phoneLabel: string;
  instagramUrl: string;
  instagramLabel: string;
  facebookUrl: string;
  logoUrl: string;
  coverUrl: string;
  gallery: string[];
  hours: { days: string; hours: string }[];
  services: { name: string; price: string; duration: string; description: string }[];
  welcomeMessage: string;
  suggestedQuestions: string[];
  giro: Giro;
};

export type Giro = 'dental' | 'nails' | 'spa' | 'derma' | 'beauty';

export function detectGiro(text: string): Giro {
  const t = text.toLowerCase();
  if (/dent|odont|ortodon|sonrisa/.test(t)) return 'dental';
  if (/derma|piel/.test(t)) return 'derma';
  if (/uña|nail|manicur|pedicur/.test(t)) return 'nails';
  if (/spa|masaje|facial|sauna/.test(t)) return 'spa';
  return 'beauty';
}

export function digits(s: string): string {
  return (s || '').replace(/\D/g, '');
}

/** Teléfono mexicano de 10 dígitos → formato internacional para wa.me */
export function waNumber(phone: string): string {
  const d = digits(phone);
  if (d.length === 10) return `52${d}`;
  if (d.length === 12 && d.startsWith('52')) return d;
  if (d.length === 13 && d.startsWith('521')) return `52${d.slice(3)}`;
  return d;
}

export function prettyPhone(phone: string): string {
  const d = digits(phone).slice(-10);
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : phone;
}

export function instagramHandle(raw: string | null | undefined): string {
  if (!raw) return '';
  const m = raw.match(/instagram\.com\/([^/?#]+)/i);
  const h = (m ? m[1] : raw).replace(/^@/, '').trim();
  return /^[\w.]+$/.test(h) ? h : '';
}

export function initials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, '')
    .replace(/\b(dra?|dr|clínica|clinica|de|la|el|los|las|y|&|-)\b\.?/gi, ' ')
    .split(/\s+/)
    .filter((w) => /^[a-záéíóúñ]/i.test(w));
  return (words[0]?.[0] ?? name[0] ?? '?').toUpperCase() + (words[1]?.[0] ?? '').toUpperCase();
}
