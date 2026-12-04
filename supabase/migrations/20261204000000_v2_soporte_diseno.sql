-- EduClaret v2: soporte para el nuevo diseño.
-- Cambios aditivos y compatibles: no se borra ni renombra nada existente.

-- ─────────────────────────────────────────────────────────────
-- 1. Preferencias y cosméticos equipados en perfiles
-- ─────────────────────────────────────────────────────────────
alter table public.perfiles
  add column if not exists meta_diaria_xp integer not null default 50,
  add column if not exists equipados jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'perfiles_meta_diaria_xp_chk'
  ) then
    alter table public.perfiles
      add constraint perfiles_meta_diaria_xp_chk check (meta_diaria_xp between 10 and 500);
  end if;
end $$;

create index if not exists perfiles_grado_estudiante_idx
  on public.perfiles (grado) where rol = 'estudiante';

-- ─────────────────────────────────────────────────────────────
-- 2. XP por día (alimenta la meta diaria, la semana y la liga semanal)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.xp_diario (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  dia date not null,
  xp integer not null default 0 check (xp >= 0),
  primary key (usuario_id, dia)
);
alter table public.xp_diario enable row level security;
drop policy if exists "xp diario propio (lectura)" on public.xp_diario;
create policy "xp diario propio (lectura)" on public.xp_diario
  for select using (usuario_id = (select auth.uid()));
create index if not exists xp_diario_dia_idx on public.xp_diario (dia);

create or replace function public.registrar_xp_diario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_delta integer := coalesce(new.xp_total, 0) - coalesce(old.xp_total, 0);
begin
  if v_delta > 0 then
    insert into public.xp_diario (usuario_id, dia, xp)
    values (new.id, (now() at time zone 'America/Bogota')::date, v_delta)
    on conflict (usuario_id, dia) do update set xp = public.xp_diario.xp + excluded.xp;
  end if;
  return new;
end $$;
revoke all on function public.registrar_xp_diario() from public, anon, authenticated;

drop trigger if exists perfiles_xp_diario on public.perfiles;
create trigger perfiles_xp_diario
  after update of xp_total on public.perfiles
  for each row execute function public.registrar_xp_diario();

-- Histórico aproximado a partir de lo ya registrado.
insert into public.xp_diario (usuario_id, dia, xp)
select usuario_id, dia, sum(xp)::int
from (
  select s.usuario_id,
         (s.registrado_en at time zone 'America/Bogota')::date as dia,
         s.xp_ganado as xp
  from public.secciones_extendidas s
  union all
  select primero.usuario_id, primero.dia, e.xp_recompensa
  from (
    select distinct on (i.usuario_id, i.ejercicio_id)
           i.usuario_id, i.ejercicio_id,
           (i.fecha_intento at time zone 'America/Bogota')::date as dia
    from public.intentos i
    where i.es_correcto
    order by i.usuario_id, i.ejercicio_id, i.fecha_intento
  ) primero
  join public.ejercicios e on e.id = primero.ejercicio_id
) historico
where xp > 0
group by usuario_id, dia
on conflict (usuario_id, dia) do nothing;

-- ─────────────────────────────────────────────────────────────
-- 3. Mejor puntaje e intentos por sección (estrellas)
-- ─────────────────────────────────────────────────────────────
alter table public.secciones_extendidas
  add column if not exists mejor_aciertos integer,
  add column if not exists intentos integer not null default 1,
  add column if not exists actualizado_en timestamptz not null default now();

update public.secciones_extendidas
   set mejor_aciertos = aciertos,
       actualizado_en = registrado_en
 where mejor_aciertos is null;

alter table public.secciones_extendidas
  alter column mejor_aciertos set default 0,
  alter column mejor_aciertos set not null;

create index if not exists secciones_extendidas_usuario_fecha_idx
  on public.secciones_extendidas (usuario_id, registrado_en desc);

-- ─────────────────────────────────────────────────────────────
-- 4. Lección en curso (retomar en cualquier dispositivo)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.lecciones_en_curso (
  usuario_id uuid primary key references public.perfiles (id) on delete cascade,
  seccion_id text not null check (seccion_id ~ '^[a-z0-9_-]{1,60}$'),
  semilla bigint not null,
  indice integer not null check (indice between 0 and 200),
  aciertos integer not null check (aciertos between 0 and 200),
  vidas integer not null check (vidas between 0 and 10),
  actualizado_en timestamptz not null default now()
);
alter table public.lecciones_en_curso enable row level security;
drop policy if exists "leccion en curso propia (lectura)" on public.lecciones_en_curso;
create policy "leccion en curso propia (lectura)" on public.lecciones_en_curso
  for select using (usuario_id = (select auth.uid()));

create or replace function public.guardar_leccion_en_curso(
  p_seccion_id text, p_semilla bigint, p_indice integer, p_aciertos integer, p_vidas integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_seccion_id is null or p_seccion_id !~ '^[a-z0-9_-]{1,60}$' then
    raise exception 'Sección no válida';
  end if;
  if p_indice not between 0 and 200 or p_aciertos not between 0 and 200
     or p_aciertos > p_indice or p_vidas not between 0 and 10 then
    raise exception 'Progreso de lección no válido';
  end if;

  insert into public.lecciones_en_curso
    (usuario_id, seccion_id, semilla, indice, aciertos, vidas, actualizado_en)
  values (v_uid, p_seccion_id, p_semilla, p_indice, p_aciertos, p_vidas, now())
  on conflict (usuario_id) do update
    set seccion_id = excluded.seccion_id,
        semilla = excluded.semilla,
        indice = excluded.indice,
        aciertos = excluded.aciertos,
        vidas = excluded.vidas,
        actualizado_en = now();
end $$;

create or replace function public.descartar_leccion_en_curso()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.lecciones_en_curso where usuario_id = auth.uid();
$$;

-- registrar_seccion_extendida: misma firma y mismo JSON de respuesta,
-- ahora además guarda el mejor puntaje, cuenta intentos y limpia la lección en curso.
create or replace function public.registrar_seccion_extendida(
  p_seccion_id text, p_aciertos integer, p_total integer, p_xp integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_es_nueva boolean;
  v_xp integer := 0;
  v_diamantes integer := 0;
  v_racha integer;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_completadas jsonb;
  v_mejor integer;
  v_intentos integer;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if p_seccion_id is null or p_seccion_id !~ '^[a-z0-9_-]{1,60}$' then
    raise exception 'Sección no válida';
  end if;
  if p_total is null or p_total < 1 or p_total > 200 then
    raise exception 'Total de ejercicios no válido';
  end if;
  if p_aciertos is null or p_aciertos < 0 or p_aciertos > p_total then
    raise exception 'Aciertos no válidos';
  end if;
  if p_xp is null or p_xp < 0 or p_xp > 1000 then
    raise exception 'XP no válida';
  end if;

  insert into public.secciones_extendidas as s
    (usuario_id, seccion_id, aciertos, total, xp_ganado, mejor_aciertos, intentos, actualizado_en)
  values (v_uid, p_seccion_id, p_aciertos, p_total, p_xp, p_aciertos, 1, now())
  on conflict (usuario_id, seccion_id) do update
    set intentos = s.intentos + 1,
        mejor_aciertos = greatest(s.mejor_aciertos, excluded.mejor_aciertos),
        actualizado_en = now()
  returning (xmax = 0), s.mejor_aciertos, s.intentos
    into v_es_nueva, v_mejor, v_intentos;

  delete from public.lecciones_en_curso
   where usuario_id = v_uid and seccion_id = p_seccion_id;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'Perfil no encontrado';
  end if;

  if v_es_nueva then
    v_xp := p_xp;
    v_diamantes := 5;

    if v_perfil.ultima_practica = v_hoy then
      v_racha := greatest(v_perfil.racha_dias, 1);
    elsif v_perfil.ultima_practica = v_hoy - 1 then
      v_racha := v_perfil.racha_dias + 1;
    elsif v_perfil.congelantes_racha > 0 then
      v_congelante_usado := true;
      v_racha := greatest(v_perfil.racha_dias, 1);
    else
      v_racha := 1;
    end if;

    update public.perfiles
       set xp_total = xp_total + v_xp,
           nivel = 1 + ((xp_total + v_xp) / 100),
           racha_dias = v_racha,
           ultima_practica = v_hoy,
           diamanticos = diamanticos + v_diamantes,
           congelantes_racha = congelantes_racha
             - case when v_congelante_usado then 1 else 0 end
     where id = v_uid
    returning * into v_perfil;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb)
    into v_completadas
    from public.secciones_extendidas
   where usuario_id = v_uid;

  return jsonb_build_object(
    'es_nueva', v_es_nueva,
    'xp_ganado', v_xp,
    'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel,
    'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamantes,
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha,
    'congelante_usado', v_congelante_usado,
    'secciones_completadas', v_completadas,
    'mejor_aciertos', v_mejor,
    'intentos', v_intentos
  );
end $$;

-- ─────────────────────────────────────────────────────────────
-- 5. Tienda con saldo y compras en el servidor
-- ─────────────────────────────────────────────────────────────
create table if not exists public.catalogo_tienda (
  id text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  nombre text not null,
  categoria text not null
    check (categoria in ('proteccion', 'skin', 'marco', 'fondo', 'titulo', 'utilidad')),
  precio integer not null check (precio >= 0),
  consumible boolean not null default false,
  slot text check (slot in ('marco', 'fondo', 'titulo')),
  racha_requerida integer,
  en_venta boolean not null default true
);
alter table public.catalogo_tienda enable row level security;
drop policy if exists "catalogo lectura" on public.catalogo_tienda;
create policy "catalogo lectura" on public.catalogo_tienda for select using (true);

insert into public.catalogo_tienda (id, nombre, categoria, precio, consumible, slot, racha_requerida, en_venta) values
  ('congelante-racha',   'Congelante de racha',        'proteccion', 25,  true,  null,     null, true),
  ('recordatorio-racha', 'Recordatorio de racha',      'utilidad',   0,   false, null,     null, true),
  ('skin-carmesi',       'Águila Carmesí',             'skin',       80,  false, null,     null, true),
  ('skin-esmeralda',     'Águila Esmeralda',           'skin',       80,  false, null,     null, true),
  ('skin-zafiro',        'Águila Zafiro',              'skin',       100, false, null,     null, true),
  ('skin-obsidiana',     'Águila Obsidiana',           'skin',       140, false, null,     null, true),
  ('marco-dorado',       'Marco dorado',               'marco',      40,  false, 'marco',  null, true),
  ('marco-claret',       'Marco Claret',               'marco',      35,  false, 'marco',  null, true),
  ('fondo-atardecer',    'Fondo atardecer',            'fondo',      50,  false, 'fondo',  null, true),
  ('fondo-bosque',       'Fondo bosque',               'fondo',      50,  false, 'fondo',  null, true),
  ('titulo-constante',   'Título: Aprendiz constante', 'titulo',     30,  false, 'titulo', null, true),
  ('titulo-leyenda',     'Título: Leyenda Claret',     'titulo',     90,  false, 'titulo', null, true),
  ('racha-7',            'Racha de una semana',        'titulo',     0,   false, 'titulo', 7,    false),
  ('racha-14',           'Racha de quincena',          'titulo',     0,   false, 'titulo', 14,   false),
  ('racha-30',           'Racha de mes',               'titulo',     0,   false, 'titulo', 30,   false),
  ('racha-60',           'Racha de dos meses',         'titulo',     0,   false, 'titulo', 60,   false),
  ('racha-100',          'Racha centenario',           'titulo',     0,   false, 'titulo', 100,  false)
on conflict (id) do update
  set nombre = excluded.nombre,
      categoria = excluded.categoria,
      precio = excluded.precio,
      consumible = excluded.consumible,
      slot = excluded.slot,
      racha_requerida = excluded.racha_requerida,
      en_venta = excluded.en_venta;

create table if not exists public.inventario_items (
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  item_id text not null references public.catalogo_tienda (id),
  adquirido_en timestamptz not null default now(),
  primary key (usuario_id, item_id)
);
alter table public.inventario_items enable row level security;
drop policy if exists "inventario propio (lectura)" on public.inventario_items;
create policy "inventario propio (lectura)" on public.inventario_items
  for select using (usuario_id = (select auth.uid()));
create index if not exists inventario_items_item_idx on public.inventario_items (item_id);

create table if not exists public.compras_tienda (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles (id) on delete cascade,
  item_id text not null references public.catalogo_tienda (id),
  precio integer not null check (precio >= 0),
  comprado_en timestamptz not null default now()
);
alter table public.compras_tienda enable row level security;
drop policy if exists "compras propias (lectura)" on public.compras_tienda;
create policy "compras propias (lectura)" on public.compras_tienda
  for select using (usuario_id = (select auth.uid()));
create index if not exists compras_tienda_usuario_idx
  on public.compras_tienda (usuario_id, comprado_en desc);
create index if not exists compras_tienda_item_idx on public.compras_tienda (item_id);

-- El congelante comprado por la RPC anterior también queda en el historial.
create or replace function public.comprar_congelante_racha()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_precio constant integer := 25;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'Perfil no encontrado';
  end if;
  if v_perfil.diamanticos < v_precio then
    raise exception 'No tienes suficientes Diamanticos';
  end if;

  update public.perfiles
     set diamanticos = diamanticos - v_precio,
         congelantes_racha = congelantes_racha + 1
   where id = v_uid
  returning * into v_perfil;

  insert into public.compras_tienda (usuario_id, item_id, precio)
  values (v_uid, 'congelante-racha', v_precio);

  return jsonb_build_object(
    'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha
  );
end $$;

create or replace function public.mi_inventario()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_items jsonb;
  v_gastado integer;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select * into v_perfil from public.perfiles where id = v_uid;
  if not found then raise exception 'Perfil no encontrado'; end if;

  -- Los títulos de racha se conceden solos y se conservan.
  insert into public.inventario_items (usuario_id, item_id)
  select v_uid, c.id
    from public.catalogo_tienda c
   where c.racha_requerida is not null
     and v_perfil.racha_dias >= c.racha_requerida
  on conflict do nothing;

  select coalesce(jsonb_agg(item_id order by adquirido_en), '[]'::jsonb)
    into v_items
    from public.inventario_items
   where usuario_id = v_uid;

  select coalesce(sum(precio), 0)::int into v_gastado
    from public.compras_tienda
   where usuario_id = v_uid;

  return jsonb_build_object(
    'diamanticos', v_perfil.diamanticos,
    'congelantes', v_perfil.congelantes_racha,
    'ganados_total', v_perfil.diamanticos + v_gastado,
    'items', v_items,
    'equipados', v_perfil.equipados
  );
end $$;

create or replace function public.comprar_item_tienda(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item public.catalogo_tienda%rowtype;
  v_perfil public.perfiles%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select * into v_item from public.catalogo_tienda where id = p_item_id;
  if not found or not v_item.en_venta then
    raise exception 'Ese artículo no está a la venta';
  end if;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then raise exception 'Perfil no encontrado'; end if;

  if not v_item.consumible and exists (
    select 1 from public.inventario_items where usuario_id = v_uid and item_id = v_item.id
  ) then
    raise exception 'Ya tienes este artículo';
  end if;
  if v_perfil.diamanticos < v_item.precio then
    raise exception 'No tienes suficientes Diamanticos';
  end if;

  update public.perfiles
     set diamanticos = diamanticos - v_item.precio,
         congelantes_racha = congelantes_racha
           + case when v_item.categoria = 'proteccion' then 1 else 0 end
   where id = v_uid;

  if not v_item.consumible then
    insert into public.inventario_items (usuario_id, item_id) values (v_uid, v_item.id);
  end if;

  insert into public.compras_tienda (usuario_id, item_id, precio)
  values (v_uid, v_item.id, v_item.precio);

  return public.mi_inventario();
end $$;

create or replace function public.equipar_cosmetico(p_slot text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_slot not in ('marco', 'fondo', 'titulo') then
    raise exception 'Espacio no válido';
  end if;

  if p_item_id is null then
    update public.perfiles set equipados = equipados - p_slot where id = v_uid;
  else
    if not exists (
      select 1
        from public.inventario_items i
        join public.catalogo_tienda c on c.id = i.item_id
       where i.usuario_id = v_uid and i.item_id = p_item_id and c.slot = p_slot
    ) then
      raise exception 'Primero consigue este artículo';
    end if;
    update public.perfiles
       set equipados = jsonb_set(equipados, array[p_slot], to_jsonb(p_item_id))
     where id = v_uid;
  end if;

  return public.mi_inventario();
end $$;

-- ─────────────────────────────────────────────────────────────
-- 6. Meta diaria y resumen del estudiante
-- ─────────────────────────────────────────────────────────────
create or replace function public.fijar_meta_diaria(p_meta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_meta is null or p_meta not between 10 and 500 then
    raise exception 'Meta no válida';
  end if;
  update public.perfiles set meta_diaria_xp = p_meta where id = v_uid;
  return p_meta;
end $$;

create or replace function public.resumen_estudiante()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_meta integer;
  v_semana jsonb;
  v_secciones jsonb;
  v_leccion jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  select meta_diaria_xp into v_meta from public.perfiles where id = v_uid;

  select jsonb_agg(jsonb_build_object('dia', d.dia::date, 'xp', coalesce(x.xp, 0)) order by d.dia)
    into v_semana
    from generate_series(v_hoy - 6, v_hoy, interval '1 day') as d(dia)
    left join public.xp_diario x on x.usuario_id = v_uid and x.dia = d.dia::date;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', seccion_id,
           'mejor', mejor_aciertos,
           'total', total,
           'intentos', intentos
         ) order by seccion_id), '[]'::jsonb)
    into v_secciones
    from public.secciones_extendidas
   where usuario_id = v_uid;

  select to_jsonb(l) - 'usuario_id' into v_leccion
    from public.lecciones_en_curso l
   where l.usuario_id = v_uid;

  return jsonb_build_object(
    'meta_diaria_xp', coalesce(v_meta, 50),
    'xp_hoy', coalesce((select xp from public.xp_diario where usuario_id = v_uid and dia = v_hoy), 0),
    'semana', coalesce(v_semana, '[]'::jsonb),
    'secciones', v_secciones,
    'leccion_en_curso', v_leccion
  );
end $$;

-- ─────────────────────────────────────────────────────────────
-- 7. Rankings por salón o grado, total o semanal
-- ─────────────────────────────────────────────────────────────
create or replace function public.ranking_estudiantes(
  p_alcance text default 'salon', p_periodo text default 'total'
)
returns table (puesto integer, nombre text, xp integer, racha integer, avatar text, es_yo boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_salon uuid;
  v_grado smallint;
  v_desde date := (now() at time zone 'America/Bogota')::date - 6;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_alcance not in ('salon', 'grado') or p_periodo not in ('total', 'semana') then
    raise exception 'Ranking no válido';
  end if;

  select p.salon_id, p.grado into v_salon, v_grado from public.perfiles p where p.id = v_uid;

  return query
  with base as (
    select p.id,
           p.nombre_completo,
           p.racha_dias,
           case
             when p_periodo = 'semana' then coalesce((
               select sum(x.xp) from public.xp_diario x
                where x.usuario_id = p.id and x.dia >= v_desde
             ), 0)
             else p.xp_total
           end::int as puntos
      from public.perfiles p
     where p.rol = 'estudiante'
       and p.acceso_activo is not false
       and (
         (p_alcance = 'salon' and v_salon is not null and p.salon_id = v_salon)
         or (p_alcance = 'grado' and v_grado is not null and p.grado = v_grado)
       )
  ), ordenado as (
    select b.*, (row_number() over (order by b.puntos desc, b.id))::int as pos
      from base b
  )
  select o.pos,
         split_part(o.nombre_completo, ' ', 1)
           || coalesce(' ' || left(nullif(split_part(o.nombre_completo, ' ', 2), ''), 1) || '.', ''),
         o.puntos,
         o.racha_dias,
         pj.avatar,
         o.id = v_uid
    from ordenado o
    left join public.progreso_juegos pj on pj.usuario_id = o.id
   where o.pos <= 25 or o.id = v_uid
   order by o.pos;
end $$;

-- ─────────────────────────────────────────────────────────────
-- 8. Permisos: solo usuarios autenticados ejecutan las RPC nuevas
-- ─────────────────────────────────────────────────────────────
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.guardar_leccion_en_curso(text, bigint, integer, integer, integer)',
    'public.descartar_leccion_en_curso()',
    'public.registrar_seccion_extendida(text, integer, integer, integer)',
    'public.comprar_congelante_racha()',
    'public.mi_inventario()',
    'public.comprar_item_tienda(text)',
    'public.equipar_cosmetico(text, text)',
    'public.fijar_meta_diaria(integer)',
    'public.resumen_estudiante()',
    'public.ranking_estudiantes(text, text)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
