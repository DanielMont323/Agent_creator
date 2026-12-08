import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Diagnóstico: dice qué está configurado y si la base responde. Nunca muestra valores de llaves.
export async function GET() {
  const env = process.env;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const result: Record<string, unknown> = {
    supabase_url: Boolean(env.SUPABASE_URL),
    supabase_key: key ? (key.startsWith('sb_secret_') ? 'secret' : key.startsWith('sb_publishable_') ? 'PUBLISHABLE (incorrecta)' : key.startsWith('eyJ') ? 'jwt' : 'formato desconocido') : false,
    admin_password: Boolean(env.ADMIN_PASSWORD),
    ia: ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'ANTHROPIC_API_KEY'].filter((k) => env[k]),
  };
  try {
    const { error, count } = await db().from('agents').select('id', { count: 'exact', head: true });
    result.db = error ? `error: ${error.message || error.code || JSON.stringify(error)}` : `ok (${count ?? 0} agentes)`;
  } catch (e) {
    result.db = `error: ${(e as Error).message}`;
  }
  return NextResponse.json(result);
}
