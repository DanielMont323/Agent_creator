'use client';

import { useState } from 'react';
import type { Agent } from '@/lib/db';

export default function AgentEditor({ agent }: { agent: Agent }) {
  const [a, setA] = useState({
    ...agent,
    suggested_text: (agent.suggested_questions ?? []).join('\n'),
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set =
    (k: keyof typeof a) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setA({ ...a, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  async function save() {
    setSaving(true);
    setMsg(null);
    // Solo los campos de esta sección, para no pisar lo que se edita en "Página del negocio"
    const res = await fetch(`/api/admin/agents/${agent.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agent_name: a.agent_name,
        business_name: a.business_name,
        business_type: a.business_type,
        city: a.city,
        phone: a.phone,
        primary_color: a.primary_color,
        welcome_message: a.welcome_message,
        personality: a.personality,
        knowledge: a.knowledge,
        extra_instructions: a.extra_instructions,
        is_demo: a.is_demo,
        active: a.active,
        suggested_questions: a.suggested_text.split('\n').map((s) => s.trim()).filter(Boolean),
      }),
    });
    setSaving(false);
    setMsg(res.ok ? { ok: true, text: 'Guardado' } : { ok: false, text: (await res.json()).error });
  }

  async function remove() {
    if (!confirm(`¿Borrar el agente de ${agent.business_name} con todas sus conversaciones y citas? No se puede deshacer.`)) return;
    const res = await fetch(`/api/admin/agents/${agent.id}`, { method: 'DELETE' });
    if (res.ok) window.location.href = '/admin';
  }

  return (
    <div className="card">
      <h2>Configuración del agente</h2>
      <div className="grid2">
        <div className="field">
          <label>Nombre del asistente</label>
          <input value={a.agent_name} onChange={set('agent_name')} />
        </div>
        <div className="field">
          <label>Nombre del negocio</label>
          <input value={a.business_name} onChange={set('business_name')} />
        </div>
        <div className="field">
          <label>Giro</label>
          <input value={a.business_type ?? ''} onChange={set('business_type')} />
        </div>
        <div className="field">
          <label>Ciudad</label>
          <input value={a.city ?? ''} onChange={set('city')} />
        </div>
        <div className="field">
          <label>Teléfono para escalar a humano</label>
          <input value={a.phone ?? ''} onChange={set('phone')} />
        </div>
        <div className="field">
          <label>Color</label>
          <div className="row">
            <input type="color" value={a.primary_color} onChange={set('primary_color')} style={{ width: 50, padding: 2 }} />
            <input value={a.primary_color} onChange={set('primary_color')} style={{ flex: 1 }} />
          </div>
        </div>
      </div>

      <div className="field">
        <label>Mensaje de bienvenida</label>
        <input value={a.welcome_message} onChange={set('welcome_message')} />
      </div>
      <div className="field">
        <label>Preguntas sugeridas (una por línea)</label>
        <textarea value={a.suggested_text} onChange={set('suggested_text')} rows={4} />
      </div>
      <div className="field">
        <label>Personalidad y tono</label>
        <textarea value={a.personality} onChange={set('personality')} rows={4} />
      </div>
      <div className="field">
        <label>Base de conocimiento (servicios, precios, horarios, ubicación, políticas, FAQ)</label>
        <textarea className="tall" value={a.knowledge} onChange={set('knowledge')} />
        <div className="muted small">Revísala antes de mandar la demo: el agente solo dice lo que está aquí.</div>
      </div>
      <div className="field">
        <label>Instrucciones adicionales (opcional)</label>
        <textarea
          value={a.extra_instructions}
          onChange={set('extra_instructions')}
          rows={3}
          placeholder="Ej. Siempre ofrece la valoración gratuita. No agendes los domingos."
        />
      </div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <label className="row" style={{ fontWeight: 400 }}>
          <input type="checkbox" checked={a.is_demo} onChange={set('is_demo')} style={{ width: 'auto' }} />
          Es demo (limita mensajes por conversación)
        </label>
        <label className="row" style={{ fontWeight: 400 }}>
          <input type="checkbox" checked={a.active} onChange={set('active')} style={{ width: 'auto' }} />
          Activo
        </label>
      </div>

      {msg && <div className={`alert ${msg.ok ? '' : 'error'}`}>{msg.text}</div>}
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <button className="btn" onClick={save} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button className="btn danger sm" onClick={remove}>
          Borrar agente
        </button>
      </div>
    </div>
  );
}
