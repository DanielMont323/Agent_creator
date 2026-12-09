import Link from 'next/link';
import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import { db, getAgentById, type Lead } from '@/lib/db';
import AgentEditor from './AgentEditor';
import PageEditor from './PageEditor';
import LeadStatus from './LeadStatus';
import CopyBox from './CopyBox';

export const dynamic = 'force-dynamic';

type ConvRow = {
  id: string;
  channel: string;
  last_message_at: string;
  messages: { id: number; role: string; content: string }[];
};

const fmt = (d: string) =>
  new Date(d).toLocaleString('es-MX', { timeZone: process.env.TIMEZONE || 'America/Mazatlan', dateStyle: 'short', timeStyle: 'short' });

export default async function AgentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avisos?: string }>;
}) {
  const { id } = await params;
  const { avisos } = await searchParams;
  const agent = await getAgentById(id);
  if (!agent) notFound();

  const [{ data: leads }, { data: convs }] = await Promise.all([
    db().from('leads').select('*').eq('agent_id', id).order('created_at', { ascending: false }).limit(100),
    db()
      .from('conversations')
      .select('id, channel, last_message_at, messages(id, role, content)')
      .eq('agent_id', id)
      .order('last_message_at', { ascending: false })
      .limit(20),
  ]);

  // URL pública: APP_URL si está definida; si no, el dominio desde el que se abrió el panel
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  const appUrl = (process.env.APP_URL || `${proto}://${host}`).replace(/\/$/, '');
  const demoUrl = `${appUrl}/demo/${agent.slug}`;
  const widget = `<script src="${appUrl}/widget.js" data-agent="${agent.slug}" data-color="${agent.primary_color}" async></script>`;
  const pitch = `Hola, preparé un asistente virtual de prueba para ${agent.business_name}: responde dudas de sus pacientes y agenda citas 24/7, ya con la información de su negocio. Pueden probarlo aquí: ${demoUrl}\n\n¿Les gustaría que lo conectemos a su WhatsApp e Instagram?`;

  return (
    <div className="admin">
      <div className="topbar">
        <div>
          <Link href="/admin" className="small">← Volver</Link>
          <h1 style={{ marginTop: '.4rem' }}>{agent.business_name}</h1>
        </div>
        <a className="btn" href={`/demo/${agent.slug}`} target="_blank">
          Abrir demo
        </a>
      </div>

      {avisos?.split(' | ').map((a) => (
        <div key={a} className="alert">{a}</div>
      ))}

      <div className="card">
        <h2>Compartir</h2>
        <CopyBox label="Link de demo" text={demoUrl} />
        <CopyBox label="Mensaje para el prospecto (Instagram / WhatsApp)" text={pitch} />
        <CopyBox label="Widget para su página web (pegar antes de </body>)" text={widget} />
      </div>

      <div className="card">
        <h2>Citas y prospectos ({leads?.length ?? 0})</h2>
        {!leads?.length ? (
          <p className="muted">Cuando el agente registre una cita aparecerá aquí.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Servicio</th>
                <th>Preferencia</th>
                <th>Notas</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {(leads as Lead[]).map((l) => (
                <tr key={l.id}>
                  <td className="small">{fmt(l.created_at)}</td>
                  <td>{l.name}</td>
                  <td>
                    {l.phone && (
                      <a href={`https://wa.me/${l.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '52$1')}`} target="_blank">
                        {l.phone}
                      </a>
                    )}
                  </td>
                  <td>{l.service}</td>
                  <td>{l.preferred_date}</td>
                  <td className="small">{l.notes}</td>
                  <td>
                    <LeadStatus id={l.id} status={l.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <PageEditor agent={agent} />

      <AgentEditor agent={agent} />

      <div className="card">
        <h2>Conversaciones recientes</h2>
        {!convs?.length ? (
          <p className="muted">Sin conversaciones todavía.</p>
        ) : (
          (convs as ConvRow[]).map((c) => {
            const msgs = [...c.messages].sort((a, b) => a.id - b.id);
            const first = msgs.find((m) => m.role === 'user')?.content ?? '';
            return (
              <details key={c.id}>
                <summary>
                  <span className="small muted">{fmt(c.last_message_at)} · {c.channel} · {msgs.length} msjs</span>{' '}
                  {first.slice(0, 80)}
                </summary>
                <div className="transcript">
                  {msgs.map((m) => (
                    <p key={m.id}>
                      <strong>{m.role === 'user' ? 'Cliente' : agent.agent_name}:</strong> {m.content}
                    </p>
                  ))}
                </div>
              </details>
            );
          })
        )}
      </div>
    </div>
  );
}
