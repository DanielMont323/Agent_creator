import Link from 'next/link';
import { db, type Agent } from '@/lib/db';
import NewAgentForm from './NewAgentForm';
import LogoutButton from './LogoutButton';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const { data: agents, error } = await db()
    .from('agents')
    .select('id, slug, business_name, business_type, city, is_demo, active, created_at')
    .order('created_at', { ascending: false });

  const { data: leadRows } = await db().from('leads').select('agent_id, status');
  const leadCount = new Map<string, { total: number; nuevos: number }>();
  for (const l of leadRows ?? []) {
    const c = leadCount.get(l.agent_id) ?? { total: 0, nuevos: 0 };
    c.total++;
    if (l.status === 'nuevo') c.nuevos++;
    leadCount.set(l.agent_id, c);
  }

  return (
    <div className="admin">
      <div className="topbar">
        <h1>Agentes de IA</h1>
        <LogoutButton />
      </div>

      <NewAgentForm />

      <div className="card">
        <h2>Tus agentes</h2>
        {error && <div className="alert error">Error de base de datos: {error.message}</div>}
        {!agents?.length ? (
          <p className="muted">Todavía no hay agentes. Crea el primero arriba.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Negocio</th>
                <th>Tipo</th>
                <th>Citas / prospectos</th>
                <th>Demo</th>
              </tr>
            </thead>
            <tbody>
              {(agents as Pick<Agent, 'id' | 'slug' | 'business_name' | 'business_type' | 'city' | 'is_demo' | 'active'>[]).map((a) => {
                const c = leadCount.get(a.id);
                return (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/admin/agents/${a.id}`}>
                        <strong>{a.business_name}</strong>
                      </Link>
                      <div className="muted small">
                        {[a.business_type, a.city].filter(Boolean).join(' · ')}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${a.is_demo ? 'gray' : ''}`}>{a.is_demo ? 'Demo' : 'Cliente'}</span>
                      {!a.active && <span className="badge gray" style={{ marginLeft: 4 }}>Pausado</span>}
                    </td>
                    <td>
                      {c ? `${c.total}` : '0'}
                      {c?.nuevos ? <span className="badge" style={{ marginLeft: 6 }}>{c.nuevos} nuevos</span> : null}
                    </td>
                    <td>
                      <a href={`/demo/${a.slug}`} target="_blank">
                        /demo/{a.slug}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
