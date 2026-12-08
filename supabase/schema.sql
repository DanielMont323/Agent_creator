-- Esquema para la plataforma de agentes de IA
-- Ejecútalo en Supabase: SQL Editor > New query > pegar > Run

create extension if not exists "pgcrypto";

-- Un agente por negocio (clínica, estética, etc.)
create table if not exists agents (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,                 -- se usa en /demo/<slug>
  business_name text not null,
  agent_name text not null default 'Asistente',
  business_type text,                        -- "clínica dental", "estética", ...
  city text,
  website_url text,
  instagram text,
  phone text,                                -- teléfono/WhatsApp del negocio para escalar a humano
  personality text not null default '',      -- tono y estilo del agente
  knowledge text not null default '',        -- servicios, horarios, ubicación, políticas, FAQ
  extra_instructions text not null default '',
  welcome_message text not null default '¡Hola! ¿En qué te puedo ayudar?',
  suggested_questions jsonb not null default '[]'::jsonb,
  primary_color text not null default '#0f766e',
  is_demo boolean not null default true,     -- true = demo de prospección; false = cliente activo
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Una conversación = una persona hablando con un agente en un canal
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references agents(id) on delete cascade,
  channel text not null default 'web',       -- web | whatsapp | instagram | messenger
  external_user_id text,                     -- número de WhatsApp, IGSID, etc. (null en web)
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);
create index if not exists conversations_agent_idx on conversations(agent_id, last_message_at desc);
create unique index if not exists conversations_channel_user_idx
  on conversations(agent_id, channel, external_user_id) where external_user_id is not null;

create table if not exists messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on messages(conversation_id, id);

-- Citas / prospectos que captura el agente
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references agents(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete set null,
  name text,
  phone text,
  service text,
  preferred_date text,
  notes text,
  status text not null default 'nuevo',      -- nuevo | contactado | agendado | descartado
  created_at timestamptz not null default now()
);
create index if not exists leads_agent_idx on leads(agent_id, created_at desc);

-- La app accede solo desde el servidor con la service role key.
-- Activamos RLS sin políticas para que la anon key no pueda leer nada.
alter table agents enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table leads enable row level security;

-- Permisos explícitos solo para el servidor (service_role); anon y authenticated no tienen acceso
grant usage on schema public to service_role;
grant all on agents, conversations, messages, leads to service_role;
grant usage, select on all sequences in schema public to service_role;
revoke all on agents, conversations, messages, leads from anon, authenticated;
