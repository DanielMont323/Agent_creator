'use client';

import { useState } from 'react';

const EMPTY = {
  business_name: '',
  business_type: 'Clínica dental',
  city: 'Tepic, Nayarit',
  website_url: '',
  instagram: '',
  phone: '',
  extra_info: '',
};

export default function NewAgentForm() {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const q = data.warnings?.length ? `?avisos=${encodeURIComponent(data.warnings.join(' | '))}` : '';
      window.location.href = `/admin/agents/${data.id}${q}`;
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Crear agente / demo</h2>
      <p className="muted">
        Pon la web del negocio y lo que sepas (servicios, horarios, precios de su Instagram o Google Maps). La IA
        arma el agente y te da el link de demo para mandárselo.
      </p>
      <div className="grid2">
        <div className="field">
          <label>Nombre del negocio *</label>
          <input required value={form.business_name} onChange={set('business_name')} placeholder="Clínica Dental Sonrisas" />
        </div>
        <div className="field">
          <label>Giro</label>
          <input value={form.business_type} onChange={set('business_type')} />
        </div>
        <div className="field">
          <label>Ciudad</label>
          <input value={form.city} onChange={set('city')} />
        </div>
        <div className="field">
          <label>Página web</label>
          <input value={form.website_url} onChange={set('website_url')} placeholder="https://..." />
        </div>
        <div className="field">
          <label>Instagram</label>
          <input value={form.instagram} onChange={set('instagram')} placeholder="@clinica" />
        </div>
        <div className="field">
          <label>Teléfono / WhatsApp del negocio</label>
          <input value={form.phone} onChange={set('phone')} placeholder="311 123 4567" />
        </div>
      </div>
      <div className="field">
        <label>Información adicional (copia y pega de Instagram, Google Maps, reseñas, menú de servicios…)</label>
        <textarea value={form.extra_info} onChange={set('extra_info')} rows={5} />
      </div>
      {error && <div className="alert error">{error}</div>}
      <button className="btn" disabled={loading}>
        {loading ? 'Generando agente (30-60 s)…' : 'Generar agente con IA'}
      </button>
    </form>
  );
}
