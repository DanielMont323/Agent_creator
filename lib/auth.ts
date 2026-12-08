// Autenticación mínima del panel: una sola contraseña (ADMIN_PASSWORD).
// La cookie guarda un hash, nunca la contraseña.
export const ADMIN_COOKIE = 'admin_session';

export async function sessionToken(): Promise<string> {
  const pwd = process.env.ADMIN_PASSWORD || '';
  const data = new TextEncoder().encode(`agentes-ia:${pwd}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function isValidSession(value: string | undefined): Promise<boolean> {
  if (!value || !process.env.ADMIN_PASSWORD) return false;
  return value === (await sessionToken());
}
