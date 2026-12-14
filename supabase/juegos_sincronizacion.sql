-- Sincronización con el sitio de juegos (educlaret-juegos.vercel.app), que vive en otro dominio.
--
-- Cómo funciona:
--  1. En educlaret.vercel.app, con sesión, el enlace "Juegos" pide un pase de un solo uso (juegos_crear_pase)
--     y lo pone en el fragmento de la URL (#pase=...), que el navegador nunca envía a ningún servidor.
--  2. El sitio de juegos lo canjea (juegos_canjear_pase) por un vínculo: un token que solo sirve para el
--     monedero de juegos y el águila equipada de esa cuenta, nada más. Caduca tras 60 días sin uso.
--  3. Con el vínculo, el sitio de juegos lee el saldo y el águila (juegos_estado), gasta o gana diamanticos
--     (juegos_mover, con topes e idempotencia) y equipa águilas que la cuenta ya tiene (juegos_equipar).
--  4. Lo ganado como invitado se puede pasar a la cuenta una sola vez (juegos_reclamar_invitado, con tope).
-- Las tablas no tienen políticas: solo se tocan a través de estas funciones.

create table if not exists public.juegos_pases (
  codigo uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  creado_en timestamptz not null default now(),
  usado boolean not null default false
);
create index if not exists juegos_pases_usuario on public.juegos_pases (usuario_id, creado_en);

create table if not exists public.juegos_vinculos (
  token uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  creado_en timestamptz not null default now(),
  usado_en timestamptz not null default now()
);
create index if not exists juegos_vinculos_usuario on public.juegos_vinculos (usuario_id, usado_en);

create table if not exists public.juegos_movimientos (
  id uuid primary key,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,
  delta integer not null,
  motivo text not null check (motivo in ('partida', 'poder', 'invitado')),
  creado_en timestamptz not null default now()
);
create index if not exists juegos_movimientos_usuario on public.juegos_movimientos (usuario_id, creado_en);

alter table public.juegos_pases enable row level security;
alter table public.juegos_vinculos enable row level security;
alter table public.juegos_movimientos enable row level security;
revoke all on public.juegos_pases, public.juegos_vinculos, public.juegos_movimientos from anon, authenticated;

-- Lo que el sitio de juegos necesita saber de la cuenta.
create or replace function public.juegos_estado_de(p_uid uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'diamanticos', p.diamanticos,
    'avatar', coalesce(nullif(g.avatar, ''), 'basica-amarilla'),
    'rp', coalesce(g.rp, 0),
    'nombre', split_part(coalesce(p.nombre_completo, ''), ' ', 1),
    'skins', coalesce((select jsonb_agg(i.item_id) from public.inventario_items i where i.usuario_id = p.id and i.item_id like 'tienda-%'), '[]'::jsonb),
    'ganado_hoy', coalesce((select sum(m.delta) from public.juegos_movimientos m where m.usuario_id = p.id and m.delta > 0 and m.motivo = 'partida' and m.creado_en > now() - interval '1 day'), 0),
    'tope_diario', 80
  )
  from public.perfiles p
  left join public.progreso_juegos g on g.usuario_id = p.id
  where p.id = p_uid;
$$;
revoke all on function public.juegos_estado_de(uuid) from public, anon, authenticated;

-- El usuario de un vínculo vigente (y marca su uso), o error.
create or replace function public.juegos_usuario_de(p_token uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  update public.juegos_vinculos set usado_en = now()
   where token = p_token and usado_en > now() - interval '60 days'
  returning usuario_id into v_uid;
  if v_uid is null then raise exception 'Vínculo no válido o caducado' using errcode = 'P0001'; end if;
  return v_uid;
end $$;
revoke all on function public.juegos_usuario_de(uuid) from public, anon, authenticated;

create or replace function public.juegos_crear_pase()
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_codigo uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid) then raise exception 'Perfil no encontrado'; end if;
  delete from public.juegos_pases where usuario_id = v_uid and (usado or creado_en < now() - interval '10 minutes');
  if (select count(*) from public.juegos_pases where usuario_id = v_uid) >= 20 then
    raise exception 'Demasiados pases seguidos; espera unos minutos';
  end if;
  insert into public.juegos_pases (usuario_id) values (v_uid) returning codigo into v_codigo;
  return v_codigo;
end $$;

create or replace function public.juegos_canjear_pase(p_codigo uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid; v_token uuid;
begin
  update public.juegos_pases set usado = true
   where codigo = p_codigo and not usado and creado_en > now() - interval '10 minutes'
  returning usuario_id into v_uid;
  if v_uid is null then raise exception 'Pase no válido o caducado' using errcode = 'P0001'; end if;
  insert into public.juegos_vinculos (usuario_id) values (v_uid) returning token into v_token;
  -- Como mucho 8 dispositivos vinculados a la vez: se olvidan los más viejos.
  delete from public.juegos_vinculos where usuario_id = v_uid and token in (
    select token from public.juegos_vinculos where usuario_id = v_uid order by usado_en desc offset 8);
  return public.juegos_estado_de(v_uid) || jsonb_build_object('token', v_token);
end $$;

create or replace function public.juegos_estado(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return public.juegos_estado_de(public.juegos_usuario_de(p_token));
end $$;

-- Gana (partida) o gasta (poder) diamanticos. p_id hace la llamada idempotente: repetirla no cuenta dos veces.
create or replace function public.juegos_mover(p_token uuid, p_id uuid, p_delta integer, p_motivo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := public.juegos_usuario_de(p_token);
  v_saldo integer;
  v_hoy integer;
  v_aplicado integer := p_delta;
begin
  if p_id is null then raise exception 'Falta el identificador del movimiento'; end if;
  if exists (select 1 from public.juegos_movimientos where id = p_id) then
    return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', 0, 'repetido', true);
  end if;
  if p_motivo = 'partida' then
    if p_delta is null or p_delta not between 1 and 30 then raise exception 'Ganancia no válida'; end if;
  elsif p_motivo = 'poder' then
    if p_delta is null or p_delta not between -10 and -1 then raise exception 'Gasto no válido'; end if;
  else
    raise exception 'Motivo no válido';
  end if;
  select diamanticos into v_saldo from public.perfiles where id = v_uid for update;
  if p_motivo = 'partida' then
    select coalesce(sum(delta), 0) into v_hoy from public.juegos_movimientos
     where usuario_id = v_uid and motivo = 'partida' and creado_en > now() - interval '1 day';
    v_aplicado := greatest(0, least(p_delta, 80 - v_hoy));
  elsif v_saldo + p_delta < 0 then
    raise exception 'Saldo insuficiente' using errcode = 'P0002';
  end if;
  insert into public.juegos_movimientos (id, usuario_id, delta, motivo) values (p_id, v_uid, v_aplicado, p_motivo);
  update public.perfiles set diamanticos = diamanticos + v_aplicado where id = v_uid;
  return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', v_aplicado, 'repetido', false);
end $$;

-- Equipa un águila que la cuenta ya tiene: las básicas siempre, las de rango con sus RP, las de tienda compradas.
create or replace function public.juegos_equipar(p_token uuid, p_avatar text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := public.juegos_usuario_de(p_token);
  v_rp integer;
  v_prestigio integer;
  v_req integer;
begin
  select coalesce(rp, 0), coalesce(prestigio, 1) into v_rp, v_prestigio from public.progreso_juegos where usuario_id = v_uid;
  v_rp := coalesce(v_rp, 0);
  v_prestigio := coalesce(v_prestigio, 1);
  if p_avatar in ('basica-amarilla', 'basica-morada', 'basica-azul', 'basica-verde', 'rango-bronce-rojo') then
    null;
  elsif p_avatar like 'rango-%' then
    v_req := case p_avatar when 'rango-plata' then 150 when 'rango-oro' then 350 when 'rango-platino' then 600 when 'rango-diamante' then 900 end;
    if v_req is null then raise exception 'Águila desconocida'; end if;
    if v_rp < v_req and v_prestigio <= 1 then raise exception 'Esa águila aún no está desbloqueada'; end if;
  elsif p_avatar like 'tienda-%' then
    if not exists (select 1 from public.inventario_items where usuario_id = v_uid and item_id = p_avatar) then
      raise exception 'Esa águila se compra en la tienda';
    end if;
  else
    raise exception 'Águila desconocida';
  end if;
  insert into public.progreso_juegos (usuario_id, etapa, avatar, actualizado_en) values (v_uid, 1, p_avatar, now())
  on conflict (usuario_id) do update set avatar = excluded.avatar, actualizado_en = now();
  return public.juegos_estado_de(v_uid);
end $$;

create or replace function public.juegos_desvincular(p_token uuid)
returns void language sql security definer set search_path = public as $$
  delete from public.juegos_vinculos where token = p_token;
$$;

-- Pasa a la cuenta lo ganado como invitado en el sitio de juegos: una sola vez por cuenta y por invitado, con tope.
create or replace function public.juegos_reclamar_invitado(p_invitado uuid, p_cantidad integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_n integer := greatest(0, least(coalesce(p_cantidad, 0), 40));
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_invitado is null then raise exception 'Falta el invitado'; end if;
  if exists (select 1 from public.juegos_movimientos where usuario_id = v_uid and motivo = 'invitado')
     or exists (select 1 from public.juegos_movimientos where id = p_invitado) then
    return jsonb_build_object('reclamado', 0, 'diamanticos', (select diamanticos from public.perfiles where id = v_uid));
  end if;
  insert into public.juegos_movimientos (id, usuario_id, delta, motivo) values (p_invitado, v_uid, v_n, 'invitado');
  update public.perfiles set diamanticos = diamanticos + v_n where id = v_uid;
  return jsonb_build_object('reclamado', v_n, 'diamanticos', (select diamanticos from public.perfiles where id = v_uid));
end $$;

revoke all on function public.juegos_crear_pase(), public.juegos_canjear_pase(uuid), public.juegos_estado(uuid),
  public.juegos_mover(uuid, uuid, integer, text), public.juegos_equipar(uuid, text), public.juegos_desvincular(uuid),
  public.juegos_reclamar_invitado(uuid, integer) from public;
grant execute on function public.juegos_crear_pase(), public.juegos_reclamar_invitado(uuid, integer) to authenticated;
-- Supabase da EXECUTE a anon por defecto en las funciones nuevas: estas dos son solo para sesiones.
revoke execute on function public.juegos_crear_pase(), public.juegos_reclamar_invitado(uuid, integer) from anon;
grant execute on function public.juegos_canjear_pase(uuid), public.juegos_estado(uuid), public.juegos_mover(uuid, uuid, integer, text),
  public.juegos_equipar(uuid, text), public.juegos_desvincular(uuid) to anon, authenticated;
