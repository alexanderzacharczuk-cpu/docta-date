-- Selfie con desafío de gesto y notificaciones push.

-- ─────────────────────────────────────────────────────────────
-- Desafío de la selfie: el backend elige el gesto, la app no puede elegirlo
-- ─────────────────────────────────────────────────────────────

create table public.selfie_desafios (
  perfil_id uuid primary key references public.perfiles(id) on delete cascade,
  gesto text not null,
  creado_at timestamptz not null default now(),
  intentos int not null default 0
);

alter table public.selfie_desafios enable row level security;
-- Sin políticas: solo la Edge Function (service role) lo lee y escribe.

-- Registro de cada verificación (sin la foto ni datos biométricos)
create table public.selfie_verificaciones (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  creado_at timestamptz not null default now(),
  gesto text not null,
  gesto_ok boolean,
  similitud numeric,
  resultado public.estado_selfie not null,
  motivo text
);

alter table public.selfie_verificaciones enable row level security;
create policy "mis verificaciones" on public.selfie_verificaciones for select to authenticated using (perfil_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- Notificaciones push (Expo Push)
-- ─────────────────────────────────────────────────────────────

create table public.dispositivos (
  token text primary key,
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  plataforma text not null check (plataforma in ('android', 'ios')),
  actualizado_at timestamptz not null default now()
);

create index on public.dispositivos (perfil_id);

alter table public.dispositivos enable row level security;
create policy "mis dispositivos: ver" on public.dispositivos for select to authenticated using (perfil_id = auth.uid());
create policy "mis dispositivos: borrar" on public.dispositivos for delete to authenticated using (perfil_id = auth.uid());

-- Registrar el token del celu (si el token era de otra cuenta en el mismo celu, pasa a esta)
create or replace function public.registrar_dispositivo(p_token text, p_plataforma text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
  if p_token !~ '^Expo(nent)?PushToken\[.+\]$' then raise exception 'Token inválido.'; end if;
  insert into public.dispositivos (token, perfil_id, plataforma)
  values (p_token, auth.uid(), p_plataforma)
  on conflict (token) do update set perfil_id = excluded.perfil_id, plataforma = excluded.plataforma, actualizado_at = now();
end $$;

-- Las notificaciones las manda la Edge Function "notificar". La base la llama con pg_net.
-- Necesita dos secretos en Vault (ver README):
--   project_url       → https://TU-PROYECTO.supabase.co
--   notificar_secreto → el mismo valor que NOTIFICAR_SECRETO en las Edge Functions
create extension if not exists pg_net;

create or replace function public.avisar(p_evento text, p_datos jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  url text;
  secreto text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into secreto from vault.decrypted_secrets where name = 'notificar_secreto';
  if url is null or secreto is null then
    return; -- sin configurar: no se mandan notificaciones, pero la app sigue andando
  end if;
  perform net.http_post(
    url := url || '/functions/v1/notificar',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notificar-secreto', secreto),
    body := jsonb_build_object('evento', p_evento, 'datos', p_datos)
  );
exception when others then
  -- Una falla al notificar nunca tiene que frenar un match o un mensaje
  raise warning 'No se pudo notificar: %', sqlerrm;
end $$;

create or replace function public.avisar_match()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.avisar('match', jsonb_build_object('match_id', new.id));
  return new;
end $$;

create trigger matches_avisar
after insert on public.matches
for each row execute function public.avisar_match();

create or replace function public.avisar_mensaje()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.avisar('mensaje', jsonb_build_object('match_id', new.match_id, 'autor', new.autor));
  return new;
end $$;

create trigger mensajes_avisar
after insert on public.mensajes
for each row execute function public.avisar_mensaje();

create or replace function public.avisar_plan()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.plan_estado in ('propuesto', 'confirmado') and (
       new.plan_estado is distinct from old.plan_estado
    or new.plan_lugar_id is distinct from old.plan_lugar_id
    or new.plan_cuando is distinct from old.plan_cuando
  ) then
    perform public.avisar('plan_' || new.plan_estado::text, jsonb_build_object('match_id', new.id, 'autor', new.plan_propuesto_por));
  end if;
  return new;
end $$;

create trigger matches_avisar_plan
after update of plan_estado, plan_lugar_id, plan_cuando on public.matches
for each row execute function public.avisar_plan();
