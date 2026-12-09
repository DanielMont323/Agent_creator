import { NextResponse } from 'next/server';
import { db, getAgentById } from '@/lib/db';
import { extractPageInfo } from '@/lib/generator';
import { scrapeWebsiteFull } from '@/lib/scrape';

export const runtime = 'nodejs';
export const maxDuration = 120;

/**
 * Completa los datos de la página (servicios, horario, dirección, imágenes...) de un agente existente.
 * Solo llena los campos vacíos: nunca pisa lo que ya editaste a mano.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = await getAgentById(id);
  if (!agent) return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 });

  let website_text: string | undefined;
  let images: Awaited<ReturnType<typeof scrapeWebsiteFull>>['images'] | null = null;
  if (agent.website_url) {
    try {
      const site = await scrapeWebsiteFull(agent.website_url);
      website_text = site.text;
      images = site.images;
    } catch {
      /* seguimos solo con la base de conocimiento */
    }
  }

  try {
    const info = await extractPageInfo({
      business_name: agent.business_name,
      business_type: agent.business_type ?? undefined,
      city: agent.city ?? undefined,
      instagram: agent.instagram ?? undefined,
      phone: agent.phone ?? undefined,
      website_text,
      knowledge: agent.knowledge,
    });

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const fill = (key: string, current: unknown, value: unknown) => {
      const empty = current == null || current === '' || (Array.isArray(current) && current.length === 0);
      const hasValue = value != null && value !== '' && !(Array.isArray(value) && value.length === 0);
      if (empty && hasValue) update[key] = value;
    };
    fill('tagline', agent.tagline, info.tagline);
    fill('about', agent.about, info.about);
    fill('address', agent.address, info.address);
    fill('whatsapp', agent.whatsapp, info.whatsapp || agent.phone || '');
    fill('facebook', agent.facebook, info.facebook);
    fill('hours', agent.hours, info.hours);
    fill('services', agent.services, info.services);
    fill('logo_url', agent.logo_url, images?.logo);
    fill('cover_url', agent.cover_url, images?.cover);
    fill('gallery', agent.gallery, (images?.gallery ?? []).map((url) => ({ url })));

    const { error } = await db().from('agents').update(update).eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true, updated: Object.keys(update).filter((k) => k !== 'updated_at') });
  } catch (e) {
    console.error('[enrich]', e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
