'use client';

import { useState } from 'react';
import type { Agent, GalleryItem, HoursRow, ServiceItem } from '@/lib/db';

// Editores de texto simples: una fila por línea, campos separados por " | "
const hoursToText = (h: HoursRow[]) => (h ?? []).map((r) => `${r.days} | ${r.hours}`).join('\n');
const servicesToText = (s: ServiceItem[]) =>
  (s ?? []).map((r) => [r.name, r.price, r.duration, r.description].join(' | ').replace(/( \| )+$/, '')).join('\n');

function parseHours(t: string): HoursRow[] {
  return t
    .split('\n')
    .map((l) => l.split('|').map((x) => x.trim()))
    .filter((p) => p[0] && p[1])
    .map(([days, hours]) => ({ days, hours }));
}
function parseServices(t: string): ServiceItem[] {
  return t
    .split('\n')
    .map((l) => l.split('|').map((x) => x.trim()))
    .filter((p) => p[0])
    .map(([name, price = '', duration = '', description = '']) => ({ name, price, duration, description }));
}

function ImageSlot({
  label,
  url,
  kind,
  agentId,
  onUploaded,
  onClear,
  round,
}: {
  label: string;
  url: string;
  kind: 'logo' | 'cover' | 'gallery';
  agentId: string;
  onUploaded: (url: string) => void;
  onClear?: () => void;
  round?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function upload(file: File) {
    setBusy(true);
    setErr('');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('kind', kind);
    const res = await fetch(`/api/admin/agents/${agentId}/upload`, { method: 'POST', body: fd });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setErr(data.error || 'Error al subir');
    onUploaded(data.url);
  }
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row" style={{ alignItems: 'center' }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            style={{
              width: kind === 'cover' ? 160 : 72,
              height: 72,
              objectFit: kind === 'logo' ? 'contain' : 'cover',
              borderRadius: round ? '50%' : 8,
              border: '1px solid var(--border)',
              background: '#fff',
            }}
          />
        ) : (
          <span className="muted small">Sin imagen</span>
        )}
        <label className="btn secondary sm" style={{ cursor: 'pointer', margin: 0 }}>
          {busy ? 'Subiendo…' : url && kind !== 'gallery' ? 'Cambiar' : 'Subir imagen'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            disabled={busy}
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
        </label>
        {url && onClear && (
          <button type="button" className="btn danger sm" onClick={onClear}>
            Quitar
          </button>
        )}
      </div>
      {err && <div className="alert error">{err}</div>}
    </div>
  );
}

export default function PageEditor({ agent }: { agent: Agent }) {
  const [f, setF] = useState({
    tagline: agent.tagline ?? '',
    about: agent.about ?? '',
    address: agent.address ?? '',
    maps_url: agent.maps_url ?? '',
    whatsapp: agent.whatsapp ?? '',
    facebook: agent.facebook ?? '',
    instagram: agent.instagram ?? '',
    logo_url: agent.logo_url ?? '',
    cover_url: agent.cover_url ?? '',
    gallery: (agent.gallery ?? []) as GalleryItem[],
    hoursText: hoursToText(agent.hours),
    servicesText: servicesToText(agent.services),
  });
  const [saving, setSaving] = useState(false);
  const [enriching, setEnriching] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function patch(body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/agents/${agent.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok ? null : (await res.json()).error || 'Error';
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    const err = await patch({
      tagline: f.tagline,
      about: f.about,
      address: f.address,
      maps_url: f.maps_url,
      whatsapp: f.whatsapp,
      facebook: f.facebook,
      instagram: f.instagram,
      logo_url: f.logo_url,
      cover_url: f.cover_url,
      gallery: f.gallery,
      hours: parseHours(f.hoursText),
      services: parseServices(f.servicesText),
    });
    setSaving(false);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: 'Página guardada' });
  }

  async function enrich() {
    setEnriching(true);
    setMsg(null);
    const res = await fetch(`/api/admin/agents/${agent.id}/enrich`, { method: 'POST' });
    const data = await res.json();
    setEnriching(false);
    if (!res.ok) return setMsg({ ok: false, text: data.error });
    if (!data.updated?.length) return setMsg({ ok: true, text: 'No había campos vacíos que completar.' });
    window.location.reload();
  }

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Página del negocio</h2>
        <button type="button" className="btn secondary sm" onClick={enrich} disabled={enriching}>
          {enriching ? 'Completando…' : 'Completar con IA'}
        </button>
      </div>
      <p className="muted">
        Lo que se ve en la demo. &quot;Completar con IA&quot; llena los campos vacíos con la base de conocimiento y la web; no
        toca lo que ya escribiste.
      </p>

      <div className="grid2">
        <ImageSlot
          label="Logo"
          url={f.logo_url}
          kind="logo"
          agentId={agent.id}
          round
          onUploaded={(url) => setF((x) => ({ ...x, logo_url: url }))}
          onClear={() => setF((x) => ({ ...x, logo_url: '' }))}
        />
        <ImageSlot
          label="Portada"
          url={f.cover_url}
          kind="cover"
          agentId={agent.id}
          onUploaded={(url) => setF((x) => ({ ...x, cover_url: url }))}
          onClear={() => setF((x) => ({ ...x, cover_url: '' }))}
        />
      </div>

      <div className="field">
        <label>Galería ({f.gallery.length})</label>
        <div className="row">
          {f.gallery.map((g, i) => (
            <div key={g.url + i} style={{ position: 'relative' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.url} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8 }} />
              <button
                type="button"
                onClick={() => setF((x) => ({ ...x, gallery: x.gallery.filter((_, j) => j !== i) }))}
                aria-label="Quitar foto"
                style={{
                  position: 'absolute', top: 2, right: 2, border: 'none', borderRadius: '50%', width: 22, height: 22,
                  background: 'rgba(0,0,0,.6)', color: '#fff', cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <ImageSlot
          label=""
          url=""
          kind="gallery"
          agentId={agent.id}
          onUploaded={(url) => setF((x) => ({ ...x, gallery: [...x.gallery, { url }] }))}
        />
      </div>

      <div className="field">
        <label>Frase del encabezado</label>
        <input value={f.tagline} onChange={set('tagline')} maxLength={90} placeholder="Uñas que duran, citas sin esperar" />
      </div>
      <div className="field">
        <label>Sobre el negocio</label>
        <textarea value={f.about} onChange={set('about')} rows={3} />
      </div>
      <div className="grid2">
        <div className="field">
          <label>Dirección</label>
          <input value={f.address} onChange={set('address')} />
        </div>
        <div className="field">
          <label>Link de Google Maps (opcional)</label>
          <input value={f.maps_url} onChange={set('maps_url')} placeholder="Si lo dejas vacío se usa la dirección" />
        </div>
        <div className="field">
          <label>WhatsApp / teléfono</label>
          <input value={f.whatsapp} onChange={set('whatsapp')} placeholder="311 123 4567" />
        </div>
        <div className="field">
          <label>Instagram</label>
          <input value={f.instagram} onChange={set('instagram')} placeholder="@negocio" />
        </div>
        <div className="field">
          <label>Facebook</label>
          <input value={f.facebook} onChange={set('facebook')} placeholder="https://facebook.com/..." />
        </div>
      </div>
      <div className="field">
        <label>Horario (una línea por fila: días | horas)</label>
        <textarea value={f.hoursText} onChange={set('hoursText')} rows={3} placeholder={'Lunes a viernes | 9:00 a 19:00\nSábado | 9:00 a 14:00'} />
      </div>
      <div className="field">
        <label>Servicios (una línea cada uno: nombre | precio | duración | descripción)</label>
        <textarea
          className="tall"
          style={{ minHeight: 180 }}
          value={f.servicesText}
          onChange={set('servicesText')}
          placeholder={'Pedicure spa con gel | $449 | 60 min\nLimpieza dental | $600 | 45 min | Incluye revisión'}
        />
      </div>

      {msg && <div className={`alert ${msg.ok ? '' : 'error'}`}>{msg.text}</div>}
      <div className="row">
        <button className="btn" onClick={save} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar página'}
        </button>
        <a className="btn secondary" href={`/demo/${agent.slug}`} target="_blank">
          Ver página
        </a>
      </div>
    </div>
  );
}
