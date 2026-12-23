-- Consultorio Vocal · nube privada (pega esto en Supabase → SQL Editor → Run)
create table if not exists public.records (
  id text primary key,
  owner uuid not null default auth.uid(),
  kind text not null,
  pid text,
  doc text not null,                       -- siempre texto cifrado desde el navegador
  deleted boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists records_owner_upd on public.records (owner, updated_at);
-- permisos de la API (los proyectos nuevos de Supabase ya no los dan solos)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.records to authenticated;
alter table public.records enable row level security;
drop policy if exists "solo lo mio" on public.records;
create policy "solo lo mio" on public.records for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create or replace function public.touch_updated() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_updated();

-- almacenamiento privado de audios (archivos cifrados)
insert into storage.buckets (id, name, public) values ('audio', 'audio', false) on conflict (id) do nothing;
drop policy if exists "audio solo mio" on storage.objects;
create policy "audio solo mio" on storage.objects for all to authenticated
  using (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'audio' and (storage.foldername(name))[1] = auth.uid()::text);
