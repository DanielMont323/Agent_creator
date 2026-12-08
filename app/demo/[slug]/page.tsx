import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAgentBySlug } from '@/lib/db';
import Chat from '@/components/Chat';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  return {
    title: agent ? `Asistente virtual · ${agent.business_name}` : 'Asistente virtual',
    robots: { index: false },
  };
}

export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = await getAgentBySlug(slug);
  if (!agent || !agent.active) notFound();

  return (
    <main className="demo-page">
      <section
        className="demo-info"
        style={{ background: `linear-gradient(135deg, ${agent.primary_color}, #111827)` }}
      >
        <p className="small" style={{ textTransform: 'uppercase', letterSpacing: '.1em', opacity: 0.8 }}>
          {agent.is_demo ? 'Demo personalizada' : 'Asistente virtual'}
        </p>
        <h1>El asistente virtual de {agent.business_name}</h1>
        <p>
          Atiende a tus pacientes las 24 horas: responde dudas sobre servicios, horarios y ubicación, y registra
          citas para que tu equipo solo tenga que confirmarlas.
        </p>
        <ul>
          <li>Responde al instante, también de noche y en fin de semana</li>
          <li>Funciona en WhatsApp, Instagram, Facebook y tu página web</li>
          <li>Captura nombre, teléfono y servicio de cada interesado</li>
          <li>Nunca deja un mensaje sin contestar</li>
        </ul>
        <p className="small" style={{ opacity: 0.75 }}>Pruébalo en el chat como si fueras un paciente →</p>
      </section>
      <section className="demo-chat">
        <Chat
          slug={agent.slug}
          agentName={agent.agent_name}
          businessName={agent.business_name}
          welcomeMessage={agent.welcome_message}
          suggestedQuestions={agent.suggested_questions ?? []}
          color={agent.primary_color}
        />
      </section>
    </main>
  );
}
