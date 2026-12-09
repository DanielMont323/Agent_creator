import { NextResponse } from 'next/server';
import { db, uniqueSlug } from '@/lib/db';
import { scrapeWebsiteFull, type SiteImages } from '@/lib/scrape';
import { generateAgentProfile } from '@/lib/generator';

export const runtime = 'nodejs';
export const maxDuration = 120;

type Body = {
  business_name?: string;
  business_type?: string;
  city?: string;
  website_url?: string;
  instagram?: string;
  phone?: string;
  extra_info?: string;
};

/** Crea un agente nuevo: lee la web (si hay), genera el perfil con IA y lo guarda. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Body;
  const business_name = b.business_name?.trim();
  if (!business_name) return NextResponse.json({ error: 'Falta el nombre del negocio' }, { status: 400 });

  const warnings: string[] = [];
  let website_text: string | undefined;
  let images: SiteImages | null = null;
  if (b.website_url?.trim()) {
    try {
      const site = await scrapeWebsiteFull(b.website_url.trim());
      website_text = site.text;
      images = site.images;
    } catch (e) {
      warnings.push(`No se pudo leer la web (${(e as Error).message}). Se generó con la información manual.`);
    }
  }
  if (!website_text && !b.extra_info?.trim()) {
    warnings.push('Sin web ni información manual: el agente tendrá muy pocos datos. Agrega información en "Base de conocimiento".');
  }

  try {
    const profile = await generateAgentProfile({
      business_name,
      business_type: b.business_type?.trim(),
      city: b.city?.trim(),
      instagram: b.instagram?.trim(),
      phone: b.phone?.trim(),
      website_text,
      extra_info: b.extra_info?.trim(),
    });

    const { data, error } = await db()
      .from('agents')
      .insert({
        slug: await uniqueSlug(business_name),
        business_name,
        business_type: b.business_type?.trim() || null,
        city: b.city?.trim() || null,
        website_url: b.website_url?.trim() || null,
        instagram: b.instagram?.trim() || null,
        phone: b.phone?.trim() || null,
        ...profile,
        logo_url: images?.logo || '',
        cover_url: images?.cover || '',
        gallery: (images?.gallery ?? []).map((url) => ({ url })),
      })
      .select('id, slug')
      .single();
    if (error) throw error;

    return NextResponse.json({ ...data, warnings });
  } catch (e) {
    console.error('[create agent]', e);
    return NextResponse.json({ error: `No se pudo crear el agente: ${(e as Error).message}` }, { status: 500 });
  }
}
