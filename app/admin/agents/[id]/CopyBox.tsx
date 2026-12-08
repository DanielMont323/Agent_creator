'use client';

import { useState } from 'react';

export default function CopyBox({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="field">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <label style={{ margin: 0 }}>{label}</label>
        <button
          className="btn secondary sm"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? 'Copiado ✓' : 'Copiar'}
        </button>
      </div>
      <div className="code" style={{ marginTop: '.35rem' }}>{text}</div>
    </div>
  );
}
