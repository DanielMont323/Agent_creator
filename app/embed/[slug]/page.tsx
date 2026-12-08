import { notFound } from 'next/navigation';
import { getAgentBySlug } from '@/lib/db';
import Chat from '@/components/Chat';

export const dynamic = 'force-dynamic';

// Solo el chat, para mostrarse dentro del widget en la web del cliente
export default async function EmbedPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent || !agent.active) notFound();

  return (
    <div className="embed-root">
      <Chat
        slug={agent.slug}
        agentName={agent.agent_name}
        businessName={agent.business_name}
        welcomeMessage={agent.welcome_message}
        suggestedQuestions={agent.suggested_questions ?? []}
        color={agent.primary_color}
      />
    </div>
  );
}
