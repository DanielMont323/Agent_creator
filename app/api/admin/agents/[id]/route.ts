import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const EDITABLE = [
  'business_name', 'agent_name', 'business_type', 'city', 'website_url', 'instagram', 'phone',
  'personality', 'knowledge', 'extra_instructions', 'welcome_message', 'suggested_questions',
  'primary_color', 'is_demo', 'active', 'tagline', 'about', 'address', 'maps_url', 'whatsapp', 'facebook',
  'logo_url', 'cover_url', 'gallery', 'hours', 'services',
] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of EDITABLE) if (k in body) update[k] = body[k];

  const { error } = await db().from('agents').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { error } = await db().from('agents').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
