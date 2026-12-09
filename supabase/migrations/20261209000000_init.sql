-- Docta Date: esquema inicial
-- Citas y amigos solo para gente que está en la provincia de Córdoba.

create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- Catálogos
-- ─────────────────────────────────────────────────────────────

create type public.intencion as enum ('amigos', 'chongueo', 'seria');
create type public.tipo_chongueo as enum ('circunstancial', 'fijo');
create type public.mazo as enum ('citas', 'amigos');
create type public.estado_selfie as enum ('pendiente', 'en_revision', 'verificada', 'rechazada');
create type public.estado_plan as enum ('propuesto', 'confirmado', 'cancelado');

create table public.barrios (
  id text primary key,
  nombre text not null,
  cercanos text[] not null default '{}'
);

create table public.lugares (
  id text primary key,
  nombre text not null,
  direccion text not null,
  barrio_id text not null references public.barrios(id),
  categoria text not null check (categoria in (
    'Bares', 'Cafés y meriendas', 'Ferias y bazares', 'Parques y plazas',
    'Cines', 'Cancha', 'Animé', 'Juegos de mesa'
  )),
  aliado boolean not null default false,
  activo boolean not null default true
);

-- ─────────────────────────────────────────────────────────────
-- Perfiles
-- ─────────────────────────────────────────────────────────────

create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text check (char_length(nombre) between 1 and 30),
  nacimiento date,
  genero text check (genero in ('Mujer', 'Varón', 'Mujer trans', 'Varón trans', 'No binarix', 'Otra identidad')),
  genero_texto text check (char_length(genero_texto) <= 40),
  pronombres text check (pronombres in ('Ella', 'Él', 'Ellx', 'Prefiero no decir')),
  orientaciones text[] not null default '{}',
  quiero_ver text[] not null default '{}', -- 'Chicas', 'Chicos', 'Chicxs no binarixs', 'Todo el mundo'
  edad_min int not null default 18 check (edad_min >= 18),
  edad_max int not null default 99 check (edad_max <= 99),
  intenciones public.intencion[] not null default '{}',
  tipo_chongueo public.tipo_chongueo,
  barrio_id text references public.barrios(id),
  laburo text check (char_length(laburo) <= 60),
  altura int check (altura between 120 and 230),
  fernet text,
  tabaco text,
  hijos text,
  mascotas text,
  preguntas jsonb not null default '{}'::jsonb,        -- preguntas cordobesas {fernet, mona, ulises, sierras, lomito, futbol}
  prompts jsonb not null default '[]'::jsonb,           -- [{pregunta, respuesta}] máx. 3
  fotos text[] not null default '{}',                   -- rutas en el bucket "fotos"
  -- Política: apagada por defecto, dato sensible (Ley 25.326). Solo con consentimiento explícito.
  politica_activa boolean not null default false,
  politica_consentida_at timestamptz,
  politica text,
  politica_preguntas jsonb not null default '{}'::jsonb,
  politica_filtro boolean not null default false,
  politica_quiero text[] not null default '{}',
  politica_incluir_ocultos boolean not null default true,
  -- Verificaciones: solo las escriben las Edge Functions (service role).
  selfie_estado public.estado_selfie not null default 'pendiente',
  en_cordoba_hasta timestamptz,
  ultimo_chequeo_at timestamptz,
  -- Privacidad
  pausado boolean not null default false,
  modo_discreto boolean not null default false,
  reglas_aceptadas_at timestamptz,
  creado_at timestamptz not null default now(),
  actualizado_at timestamptz not null default now(),
  constraint rango_edad check (edad_min <= edad_max),
  constraint max_prompts check (jsonb_array_length(prompts) <= 3),
  constraint max_fotos check (cardinality(fotos) <= 6),
  constraint chongueo_con_tipo check (
    not ('chongueo' = any(intenciones)) or tipo_chongueo is not null
  )
);

create table public.perfil_lugares (
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  lugar_id text not null references public.lugares(id),
  primary key (perfil_id, lugar_id)
);

-- Edad en años cumplidos
create or replace function public.edad(nac date)
returns int language sql stable as $$
  select extract(year from age(current_date, nac))::int
$$;

-- Perfil completo = puede aparecer en Descubrir
create or replace function public.perfil_completo(p public.perfiles)
returns boolean language sql stable as $$
  select p.nombre is not null
     and p.nacimiento is not null
     and public.edad(p.nacimiento) >= 18
     and p.genero is not null
     and cardinality(p.intenciones) > 0
     and p.barrio_id is not null
     and cardinality(p.fotos) >= 2
     and p.reglas_aceptadas_at is not null
$$;

-- Validaciones que dependen de la fecha o del rol
create or replace function public.validar_perfil()
returns trigger language plpgsql as $$
declare
  rol text := coalesce(auth.role(), '');
begin
  if new.nacimiento is not null and public.edad(new.nacimiento) < 18 then
    raise exception 'Docta Date es solo para mayores de 18.' using errcode = 'check_violation';
  end if;

  if tg_op = 'UPDATE' then
    -- La fecha de nacimiento no se puede cambiar una vez cargada
    if old.nacimiento is not null and new.nacimiento is distinct from old.nacimiento then
      raise exception 'La fecha de nacimiento no se puede cambiar.' using errcode = 'check_violation';
    end if;
    -- Los sellos de verificación solo los cambia el backend
    if rol <> 'service_role' and current_user not in ('postgres', 'supabase_admin') and (
         new.selfie_estado is distinct from old.selfie_estado
      or new.en_cordoba_hasta is distinct from old.en_cordoba_hasta
      or new.ultimo_chequeo_at is distinct from old.ultimo_chequeo_at
    ) then
      raise exception 'No podés cambiar tus verificaciones a mano.' using errcode = 'insufficient_privilege';
    end if;
  end if;

  if new.politica_activa and new.politica_consentida_at is null then
    new.politica_consentida_at := now();
  end if;
  if not new.politica_activa then
    -- Al apagarla se borra todo lo político
    new.politica := null;
    new.politica_preguntas := '{}'::jsonb;
    new.politica_consentida_at := null;
  end if;

  new.actualizado_at := now();
  return new;
end $$;

create trigger perfiles_validar
before insert or update on public.perfiles
for each row execute function public.validar_perfil();

-- Máximo 5 lugares favoritos
create or replace function public.validar_lugares()
returns trigger language plpgsql as $$
begin
  if (select count(*) from public.perfil_lugares where perfil_id = new.perfil_id) >= 5 then
    raise exception 'Podés elegir hasta 5 lugares favoritos.' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger perfil_lugares_max
before insert on public.perfil_lugares
for each row execute function public.validar_lugares();

-- Al registrarse se crea el perfil vacío
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger al_registrarse
after insert on auth.users
for each row execute function public.crear_perfil();

-- ─────────────────────────────────────────────────────────────
-- Verificación de ubicación (no guardamos coordenadas)
-- ─────────────────────────────────────────────────────────────

create table public.chequeos_ubicacion (
  id bigint generated always as identity primary key,
  perfil_id uuid not null references public.perfiles(id) on delete cascade,
  creado_at timestamptz not null default now(),
  dentro_provincia boolean not null,
  gps_falso boolean not null,
  pais_ip text,
  aprobado boolean not null
);

create index on public.chequeos_ubicacion (perfil_id, creado_at desc);

-- ─────────────────────────────────────────────────────────────
-- Likes, matches, chat
-- ─────────────────────────────────────────────────────────────

create table public.swipes (
  autor uuid not null references public.perfiles(id) on delete cascade,
  destino uuid not null references public.perfiles(id) on delete cascade,
  mazo public.mazo not null,
  le_gusta boolean not null,
  creado_at timestamptz not null default now(),
  primary key (autor, destino, mazo),
  check (autor <> destino)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  persona_a uuid not null references public.perfiles(id) on delete cascade,
  persona_b uuid not null references public.perfiles(id) on delete cascade,
  mazo public.mazo not null,
  creado_at timestamptz not null default now(),
  vence_at timestamptz not null default now() + interval '72 hours',
  cerrado boolean not null default false,
  plan_lugar_id text references public.lugares(id),
  plan_cuando text,
  plan_propuesto_por uuid references public.perfiles(id),
  plan_estado public.estado_plan,
  unique (persona_a, persona_b, mazo),
  check (persona_a < persona_b)
);

create table public.mensajes (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  autor uuid not null references public.perfiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 1000),
  creado_at timestamptz not null default now()
);

create index on public.mensajes (match_id, creado_at);

create table public.bloqueos (
  autor uuid not null references public.perfiles(id) on delete cascade,
  bloqueado uuid not null references public.perfiles(id) on delete cascade,
  creado_at timestamptz not null default now(),
  primary key (autor, bloqueado)
);

create table public.reportes (
  id bigint generated always as identity primary key,
  autor uuid not null references public.perfiles(id) on delete cascade,
  reportado uuid not null references public.perfiles(id) on delete cascade,
  motivo text not null,
  detalle text,
  creado_at timestamptz not null default now()
);

create or replace function public.es_parte(m uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.matches
    where id = m and auth.uid() in (persona_a, persona_b)
  )
$$;

-- Seguridad del chat: en los primeros 10 mensajes no se pueden pasar links, teléfonos ni usuarios
create or replace function public.validar_mensaje()
returns trigger language plpgsql as $$
declare
  previos int;
  m public.matches;
begin
  select * into m from public.matches where id = new.match_id;
  if m.cerrado or (m.vence_at < now() and not exists (select 1 from public.mensajes where match_id = new.match_id)) then
    raise exception 'Este match ya se cerró.' using errcode = 'check_violation';
  end if;

  select count(*) into previos from public.mensajes where match_id = new.match_id;
  if previos < 10 and (
       new.texto ~* '(https?://|www\.|\.com\b|\.ar\b)'
    or new.texto ~ '(\+?54)?[\s-]?(9)?[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{4}'
    or new.texto ~ '(^|\s)@[A-Za-z0-9_.]{3,}'
    or new.texto ~* '\b(ig|insta|instagram|wpp|whatsapp|telegram|tiktok)\b'
  ) then
    raise exception 'Por seguridad, en los primeros 10 mensajes no se pueden mandar links, teléfonos ni usuarios de otras redes.'
      using errcode = 'check_violation';
  end if;

  -- Con el primer mensaje el match deja de vencer
  if previos = 0 then
    update public.matches set vence_at = 'infinity' where id = new.match_id;
  end if;
  return new;
end $$;

create trigger mensajes_validar
before insert on public.mensajes
for each row execute function public.validar_mensaje();

-- ─────────────────────────────────────────────────────────────
-- Funciones que usa la app
-- ─────────────────────────────────────────────────────────────

-- ¿El perfil tiene el sello "En Córdoba", selfie verificada y está completo?
create or replace function public.habilitado(p public.perfiles)
returns boolean language sql stable as $$
  select public.perfil_completo(p)
     and p.selfie_estado = 'verificada'
     and p.en_cordoba_hasta is not null and p.en_cordoba_hasta > now()
     and not p.pausado
$$;

-- Géneros que entran en cada opción de "Quiero ver"
create or replace function public.quiere_ver(quiero text[], genero text)
returns boolean language sql immutable as $$
  select 'Todo el mundo' = any(quiero)
      or ('Chicas' = any(quiero) and genero in ('Mujer', 'Mujer trans'))
      or ('Chicos' = any(quiero) and genero in ('Varón', 'Varón trans'))
      or ('Chicxs no binarixs' = any(quiero) and genero in ('No binarix', 'Otra identidad'))
$$;

-- Mazo de Descubrir, ordenado por afinidad
create or replace function public.descubrir(p_mazo public.mazo, p_limite int default 20)
returns table (
  id uuid,
  nombre text,
  edad int,
  genero text,
  genero_texto text,
  pronombres text,
  orientaciones text[],
  barrio text,
  cercania text,
  laburo text,
  altura int,
  fernet text,
  mascotas text,
  hijos text,
  intenciones public.intencion[],
  tipo_chongueo public.tipo_chongueo,
  preguntas jsonb,
  prompts jsonb,
  fotos text[],
  politica text,
  lugares_en_comun text[],
  preguntas_en_comun text[],
  puntaje int
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  yo public.perfiles;
  romanticas public.intencion[];
begin
  select * into yo from public.perfiles where perfiles.id = auth.uid();
  if yo is null or not public.habilitado(yo) then
    return;
  end if;
  romanticas := array(select unnest(yo.intenciones) except select 'amigos'::public.intencion);

  return query
  with base as (
    select o.*,
      array(
        select pl.lugar_id from public.perfil_lugares pl
        where pl.perfil_id = o.id
          and pl.lugar_id in (select lugar_id from public.perfil_lugares where perfil_id = yo.id)
      ) as comunes,
      array(
        select k from jsonb_object_keys(yo.preguntas) k
        where o.preguntas ->> k is not null and o.preguntas ->> k = yo.preguntas ->> k
      ) as preg_comunes,
      (select count(*)::int from jsonb_object_keys(yo.politica_preguntas) k
        where yo.politica_activa and o.politica_activa
          and o.politica_preguntas ->> k = yo.politica_preguntas ->> k) as pol_comunes,
      case
        when o.barrio_id = yo.barrio_id then 2
        when exists (select 1 from public.barrios b where b.id = yo.barrio_id and o.barrio_id = any(b.cercanos)) then 1
        else 0
      end as cerca
    from public.perfiles o
    where o.id <> yo.id
      and public.habilitado(o)
      and not exists (select 1 from public.swipes s where s.autor = yo.id and s.destino = o.id and s.mazo = p_mazo)
      and not exists (select 1 from public.bloqueos b where (b.autor = yo.id and b.bloqueado = o.id) or (b.autor = o.id and b.bloqueado = yo.id))
      -- Modo discreto: solo lo ven las personas a las que les dio like
      and (not o.modo_discreto or exists (
        select 1 from public.swipes s2 where s2.autor = o.id and s2.destino = yo.id and s2.le_gusta
      ))
      and (
        case when p_mazo = 'amigos' then
          'amigos' = any(yo.intenciones) and 'amigos' = any(o.intenciones)
        else
          o.intenciones && romanticas
          and public.quiere_ver(yo.quiero_ver, o.genero)
          and public.quiere_ver(o.quiero_ver, yo.genero)
          and public.edad(o.nacimiento) between yo.edad_min and yo.edad_max
          and public.edad(yo.nacimiento) between o.edad_min and o.edad_max
        end
      )
      and (
        not yo.politica_filtro or cardinality(yo.politica_quiero) = 0
        or (o.politica_activa and o.politica = any(yo.politica_quiero))
        or (not o.politica_activa and yo.politica_incluir_ocultos)
      )
  )
  select
    base.id, base.nombre, public.edad(base.nacimiento), base.genero, base.genero_texto, base.pronombres,
    base.orientaciones, br.nombre,
    case base.cerca when 2 then 'a menos de 1 km' when 1 then 'a menos de 3 km' else 'a menos de 8 km' end,
    base.laburo, base.altura, base.fernet, base.mascotas, base.hijos,
    base.intenciones, base.tipo_chongueo, base.preguntas, base.prompts, base.fotos,
    case when base.politica_activa then base.politica end,
    base.comunes, base.preg_comunes,
    (cardinality(base.comunes) * 3 + base.cerca + cardinality(base.preg_comunes) + base.pol_comunes)::int
  from base
  join public.barrios br on br.id = base.barrio_id
  order by 23 desc, random()
  limit least(p_limite, 50);
end $$;

-- Like o paso. Devuelve el id del match si fue mutuo.
create or replace function public.swipear(p_destino uuid, p_mazo public.mazo, p_like boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  yo uuid := auth.uid();
  hoy int;
  nuevo uuid;
  a uuid;
  b uuid;
begin
  if yo is null then raise exception 'Tenés que iniciar sesión.'; end if;
  if not public.habilitado((select p from public.perfiles p where p.id = yo)) then
    raise exception 'Tu perfil todavía no está habilitado.';
  end if;

  if p_like then
    select count(*) into hoy from public.swipes
    where autor = yo and le_gusta and creado_at > date_trunc('day', now() at time zone 'America/Argentina/Cordoba') at time zone 'America/Argentina/Cordoba';
    if hoy >= 50 then
      raise exception 'Llegaste a los 50 likes de hoy. Mañana seguimos.';
    end if;
  end if;

  insert into public.swipes (autor, destino, mazo, le_gusta)
  values (yo, p_destino, p_mazo, p_like)
  on conflict (autor, destino, mazo) do update set le_gusta = excluded.le_gusta, creado_at = now();

  if p_like and exists (
    select 1 from public.swipes where autor = p_destino and destino = yo and mazo = p_mazo and le_gusta
  ) then
    a := least(yo, p_destino);
    b := greatest(yo, p_destino);
    insert into public.matches (persona_a, persona_b, mazo)
    values (a, b, p_mazo)
    on conflict (persona_a, persona_b, mazo) do nothing
    returning id into nuevo;
    if nuevo is null then
      select id into nuevo from public.matches where persona_a = a and persona_b = b and mazo = p_mazo;
    end if;
    return nuevo;
  end if;
  return null;
end $$;

-- Lista de matches con la otra persona y el último mensaje
create or replace function public.mis_matches()
returns table (
  id uuid,
  mazo public.mazo,
  otra_id uuid,
  nombre text,
  edad int,
  barrio text,
  foto text,
  ultimo_mensaje text,
  ultimo_at timestamptz,
  vence_at timestamptz,
  plan_estado public.estado_plan
)
language sql stable security definer set search_path = public as $$
  select m.id, m.mazo, o.id, o.nombre, public.edad(o.nacimiento), br.nombre, o.fotos[1],
    um.texto, coalesce(um.creado_at, m.creado_at), m.vence_at, m.plan_estado
  from public.matches m
  join public.perfiles o on o.id = case when m.persona_a = auth.uid() then m.persona_b else m.persona_a end
  left join public.barrios br on br.id = o.barrio_id
  left join lateral (
    select texto, creado_at from public.mensajes where match_id = m.id order by creado_at desc limit 1
  ) um on true
  where auth.uid() in (m.persona_a, m.persona_b)
    and not m.cerrado
    and (m.vence_at > now() or um.texto is not null)
    and not exists (select 1 from public.bloqueos b where b.autor = auth.uid() and b.bloqueado = o.id)
  order by coalesce(um.creado_at, m.creado_at) desc
$$;

-- Datos públicos de la otra persona en un match (para el encabezado del chat)
create or replace function public.perfil_de_match(p_match uuid)
returns table (id uuid, nombre text, edad int, barrio text, fotos text[], lugares_en_comun text[])
language sql stable security definer set search_path = public as $$
  select o.id, o.nombre, public.edad(o.nacimiento), br.nombre, o.fotos,
    array(
      select pl.lugar_id from public.perfil_lugares pl
      where pl.perfil_id = o.id
        and pl.lugar_id in (select lugar_id from public.perfil_lugares where perfil_id = auth.uid())
    )
  from public.matches m
  join public.perfiles o on o.id = case when m.persona_a = auth.uid() then m.persona_b else m.persona_a end
  left join public.barrios br on br.id = o.barrio_id
  where m.id = p_match and auth.uid() in (m.persona_a, m.persona_b)
$$;

-- Proponer o aceptar un plan
create or replace function public.proponer_plan(p_match uuid, p_lugar text, p_cuando text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_parte(p_match) then raise exception 'No es tu match.'; end if;
  update public.matches
  set plan_lugar_id = p_lugar, plan_cuando = p_cuando, plan_propuesto_por = auth.uid(), plan_estado = 'propuesto'
  where id = p_match;
end $$;

create or replace function public.aceptar_plan(p_match uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.es_parte(p_match) then raise exception 'No es tu match.'; end if;
  update public.matches set plan_estado = 'confirmado'
  where id = p_match and plan_estado = 'propuesto' and plan_propuesto_por <> auth.uid();
end $$;

create or replace function public.deshacer_match(p_match uuid, p_bloquear boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare m public.matches;
begin
  select * into m from public.matches where id = p_match and auth.uid() in (persona_a, persona_b);
  if m is null then raise exception 'No es tu match.'; end if;
  update public.matches set cerrado = true where id = p_match;
  if p_bloquear then
    insert into public.bloqueos (autor, bloqueado)
    values (auth.uid(), case when m.persona_a = auth.uid() then m.persona_b else m.persona_a end)
    on conflict do nothing;
  end if;
end $$;

-- Likes usados hoy (hora de Córdoba)
create or replace function public.likes_de_hoy()
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.swipes
  where autor = auth.uid() and le_gusta
    and creado_at > date_trunc('day', now() at time zone 'America/Argentina/Cordoba') at time zone 'America/Argentina/Cordoba'
$$;

-- ─────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────

alter table public.barrios enable row level security;
alter table public.lugares enable row level security;
alter table public.perfiles enable row level security;
alter table public.perfil_lugares enable row level security;
alter table public.chequeos_ubicacion enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.mensajes enable row level security;
alter table public.bloqueos enable row level security;
alter table public.reportes enable row level security;

create policy "catalogo barrios" on public.barrios for select to authenticated using (true);
create policy "catalogo lugares" on public.lugares for select to authenticated using (activo);

-- Cada persona lee y edita solo su perfil. A los demás los ve por las funciones de arriba.
create policy "mi perfil: leer" on public.perfiles for select to authenticated using (id = auth.uid());
create policy "mi perfil: editar" on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "mis lugares: leer" on public.perfil_lugares for select to authenticated using (perfil_id = auth.uid());
create policy "mis lugares: agregar" on public.perfil_lugares for insert to authenticated with check (perfil_id = auth.uid());
create policy "mis lugares: sacar" on public.perfil_lugares for delete to authenticated using (perfil_id = auth.uid());

create policy "mis chequeos" on public.chequeos_ubicacion for select to authenticated using (perfil_id = auth.uid());

create policy "mis swipes" on public.swipes for select to authenticated using (autor = auth.uid());

create policy "mis matches" on public.matches for select to authenticated using (auth.uid() in (persona_a, persona_b));

create policy "chat: leer" on public.mensajes for select to authenticated using (public.es_parte(match_id));
create policy "chat: escribir" on public.mensajes for insert to authenticated
  with check (autor = auth.uid() and public.es_parte(match_id));

create policy "mis bloqueos: leer" on public.bloqueos for select to authenticated using (autor = auth.uid());
create policy "mis bloqueos: crear" on public.bloqueos for insert to authenticated with check (autor = auth.uid());

create policy "reportar" on public.reportes for insert to authenticated with check (autor = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- Realtime para el chat y los matches
-- ─────────────────────────────────────────────────────────────

alter publication supabase_realtime add table public.mensajes;
alter publication supabase_realtime add table public.matches;

-- ─────────────────────────────────────────────────────────────
-- Storage: fotos de perfil y selfies de verificación (privados)
-- ─────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('fotos', 'fotos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('selfies', 'selfies', false, 8388608, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Fotos: cada quien sube a su carpeta; cualquier persona logueada puede verlas con URL firmada
create policy "fotos: subir las mias" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: borrar las mias" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: actualizar las mias" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos');

-- Selfies: se suben y solo las lee la Edge Function, que las borra al verificar
create policy "selfies: subir la mia" on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies' and (storage.foldername(name))[1] = auth.uid()::text);
