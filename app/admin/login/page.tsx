'use client';

import { useState } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.href = '/admin';
    } else {
      setError((await res.json()).error || 'Error');
      setLoading(false);
    }
  }

  return (
    <div className="admin" style={{ maxWidth: 380, paddingTop: '15vh' }}>
      <form className="card" onSubmit={submit}>
        <h1>Panel de agentes</h1>
        <div className="field">
          <label htmlFor="pwd">Contraseña</label>
          <input id="pwd" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </div>
        {error && <div className="alert error">{error}</div>}
        <button className="btn" disabled={loading}>
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
