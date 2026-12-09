-- Simula lo mínimo de Supabase (auth, storage, roles) para probar la migración en un Postgres común.
do $$ begin create role authenticated; create role anon; create role service_role; exception when duplicate_object then null; end $$;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid());
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true),'') $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
create publication supabase_realtime;
-- Vault y pg_net de mentira: guardamos las llamadas para revisarlas en las pruebas
create schema vault;
create table vault.secretos (name text primary key, decrypted_secret text);
create view vault.decrypted_secrets as select name, decrypted_secret from vault.secretos;
create schema net;
create table net.llamadas (id serial primary key, url text, headers jsonb, body jsonb);
create or replace function net.http_post(url text, headers jsonb, body jsonb) returns bigint language sql as $$
  insert into net.llamadas (url, headers, body) values (url, headers, body) returning id::bigint
$$;
