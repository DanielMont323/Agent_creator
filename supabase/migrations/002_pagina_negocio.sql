-- Página del negocio: marca, contacto, horario, servicios e imágenes.
-- Ejecútalo en Supabase: SQL Editor > New query > pegar > Run

alter table agents add column if not exists tagline text not null default '';
alter table agents add column if not exists about text not null default '';
alter table agents add column if not exists address text not null default '';
alter table agents add column if not exists maps_url text not null default '';
alter table agents add column if not exists whatsapp text not null default '';
alter table agents add column if not exists facebook text not null default '';
alter table agents add column if not exists logo_url text not null default '';
alter table agents add column if not exists cover_url text not null default '';
-- [{ "url": "..." }]
alter table agents add column if not exists gallery jsonb not null default '[]'::jsonb;
-- [{ "days": "Lunes a viernes", "hours": "9:00 a 19:00" }]
alter table agents add column if not exists hours jsonb not null default '[]'::jsonb;
-- [{ "name": "...", "price": "$449", "duration": "60 min", "description": "..." }]
alter table agents add column if not exists services jsonb not null default '[]'::jsonb;

-- Bucket público para logos y fotos (solo el servidor sube archivos con la service role key)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('agent-assets', 'agent-assets', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'])
on conflict (id) do update set public = true;
