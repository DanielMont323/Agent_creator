import { NextResponse } from 'next/server';
import { db, getAgentBySlug } from '@/lib/db';
import { getOrCreateConversation, runAgent } from '@/lib/agent';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_MESSAGE_LENGTH = 1500;
const DEMO_LIMIT = Number(process.env.DEMO_MAX_MESSAGES_PER_CONVERSATION || 30);

export async function POST(req: Request) {
  let body: { slug?: string; message?: string; conversationId?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const slug = body.slug?.trim();
  const message = body.message?.trim();
  if (!slug || !message) {
    return NextResponse.json({ error: 'Faltan slug o message' }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json({ error: 'Mensaje demasiado largo' }, { status: 400 });
  }

  try {
    const agent = await getAgentBySlug(slug);
    if (!agent || !agent.active) {
      return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 });
    }

    const conversationId = await getOrCreateConversation({
      agentId: agent.id,
      channel: 'web',
      conversationId: body.conversationId,
    });

    if (agent.is_demo) {
      const { count } = await db()
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', conversationId);
      if ((count ?? 0) >= DEMO_LIMIT * 2) {
        return NextResponse.json({
          conversationId,
          reply:
            'Esta es una demo y llegaste al límite de mensajes. ¡Gracias por probarla! Si te gustó, escríbenos para activarlo en tu negocio.',
          limitReached: true,
        });
      }
    }

    const reply = await runAgent({ agent, conversationId, userMessage: message, channel: 'web' });
    return NextResponse.json({ conversationId, reply });
  } catch (err) {
    console.error('[chat]', err);
    return NextResponse.json(
      { error: 'Error del servidor. Intenta de nuevo en un momento.' },
      { status: 500 }
    );
  }
}
