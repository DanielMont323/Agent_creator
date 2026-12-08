'use client';

export default function LogoutButton() {
  return (
    <button
      className="btn secondary sm"
      onClick={async () => {
        await fetch('/api/admin/login', { method: 'DELETE' });
        window.location.href = '/admin/login';
      }}
    >
      Salir
    </button>
  );
}
