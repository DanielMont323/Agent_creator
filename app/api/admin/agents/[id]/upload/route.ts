import { NextResponse } from 'next/server';
import { db, getAgentById } from '@/lib/db';

export const runtime = 'nodejs';

const BUCKET = 'agent-assets';
const MAX_BYTES = 4 * 1024 * 1024; // Vercel acepta hasta ~4.5 MB por petición
const TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/**
 * Sube una imagen del negocio. Campos del formulario:
 * - file: la imagen (png, jpg, webp o gif; máx. 4 MB)
 * - kind: "logo" | "cover" | "gallery"
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = await getAgentById(id);
  if (!agent) return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 });

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  const kind = String(form?.get('kind') || '');
  if (!(file instanceof File)) return NextResponse.json({ error: 'Falta el archivo' }, { status: 400 });
  if (!['logo', 'cover', 'gallery'].includes(kind)) {
    return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 });
  }
  const ext = TYPES[file.type];
  if (!ext) return NextResponse.json({ error: 'Usa una imagen PNG, JPG, WEBP o GIF' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'La imagen pesa más de 4 MB' }, { status: 400 });

  const path = `${agent.slug}/${kind}-${Date.now()}.${ext}`;
  const storage = db().storage.from(BUCKET);
  const { error: upErr } = await storage.upload(path, Buffer.from(await file.arrayBuffer()), {
    contentType: file.type,
    upsert: false,
  });
  if (upErr) return NextResponse.json({ error: `No se pudo subir: ${upErr.message}` }, { status: 500 });

  const url = storage.getPublicUrl(path).data.publicUrl;
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (kind === 'logo') update.logo_url = url;
  if (kind === 'cover') update.cover_url = url;
  if (kind === 'gallery') update.gallery = [...(agent.gallery ?? []), { url }].slice(0, 12);

  const { error } = await db().from('agents').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, url });
}
