import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type HoursRow = { days: string; hours: string };
export type ServiceItem = { name: string; price: string; duration: string; description: string };
export type GalleryItem = { url: string };

export type Agent = {
  id: string;
  slug: string;
  business_name: string;
  agent_name: string;
  business_type: string | null;
  city: string | null;
  website_url: string | null;
  instagram: string | null;
  phone: string | null;
  personality: string;
  knowledge: string;
  extra_instructions: string;
  welcome_message: string;
  suggested_questions: string[];
  primary_color: string;
  tagline: string;
  about: string;
  address: string;
  maps_url: string;
  whatsapp: string;
  facebook: string;
  logo_url: string;
  cover_url: string;
  gallery: GalleryItem[];
  hours: HoursRow[];
  services: ServiceItem[];
  is_demo: boolean;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type Lead = {
  id: string;
  agent_id: string;
  conversation_id: string | null;
  name: string | null;
  phone: string | null;
  service: string | null;
  preferred_date: string | null;
  notes: string | null;
  status: string;
  created_at: string;
};

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en las variables de entorno');
  }
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

export async function getAgentBySlug(slug: string): Promise<Agent | null> {
  const { data, error } = await db().from('agents').select('*').eq('slug', slug).maybeSingle();
  if (error) throw error;
  return data as Agent | null;
}

export async function getAgentById(id: string): Promise<Agent | null> {
  const { data, error } = await db().from('agents').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as Agent | null;
}

/** Convierte "Clínica Dental Sonrisas" -> "clinica-dental-sonrisas" y evita duplicados */
export async function uniqueSlug(name: string): Promise<string> {
  const base =
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'agente';
  let slug = base;
  for (let i = 2; i < 100; i++) {
    const { data } = await db().from('agents').select('id').eq('slug', slug).maybeSingle();
    if (!data) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}
