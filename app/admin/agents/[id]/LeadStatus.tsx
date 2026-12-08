'use client';

import { useState } from 'react';

const OPTIONS = ['nuevo', 'contactado', 'agendado', 'descartado'];

export default function LeadStatus({ id, status }: { id: string; status: string }) {
  const [value, setValue] = useState(status);
  return (
    <select
      value={value}
      onChange={async (e) => {
        const next = e.target.value;
        setValue(next);
        const res = await fetch(`/api/admin/leads/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: next }),
        });
        if (!res.ok) setValue(status);
      }}
    >
      {OPTIONS.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}
