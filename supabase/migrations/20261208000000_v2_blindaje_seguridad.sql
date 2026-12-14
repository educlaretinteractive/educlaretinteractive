-- Blindaje de seguridad (revisión 2026-12-04). Aditivo: no borra datos.
--
-- 1. Rol en el registro: el rol docente/admin solo sale de app_metadata, que
--    únicamente se puede fijar con la clave de servicio. Antes se leía de
--    user_metadata, que el propio cliente manda en signUp.
-- 2. RP y récord de ranked los aplica el servidor. guardar_progreso_juego ya no
--    acepta RP, prestigio, victorias ni derrotas del cliente; los duelos (en línea
--    y contra el bot) y el prestigio los suman/restan en la base.
-- 3. Secciones: solo ids reales (e1..e8, s01..s50) y la XP la calcula el servidor.
--    Reemplaza la versión de 20261204000000_v2_soporte_diseno.sql.
-- 4. registrar_intento: candado por usuario+ejercicio para que dos envíos
--    simultáneos no den la XP dos veces.
-- 5. ejercicios: la respuesta correcta y la explicación ya no se pueden leer.
-- 6. Códigos de salón: límite de intentos por IP (sin sesión) o por cuenta.
-- 7. codigos_acceso: un docente solo lee los códigos de sus salones.
-- 8. Sin TRUNCATE/TRIGGER/REFERENCES para anon y authenticated.

-- ── 1. Rol solo desde app_metadata ─────────────────────────────────────────
do $$
declare v_def text;
begin
  v_def := pg_get_functiondef('public.handle_new_user()'::regprocedure);
  v_def := replace(v_def, $r$new.raw_user_meta_data->>'rol'$r$, $r$new.raw_app_meta_data->>'rol'$r$);
  if position($r$raw_user_meta_data->>'rol'$r$ in v_def) > 0 then
    raise exception 'No se pudo reemplazar la lectura del rol';
  end if;
  execute v_def;
end $$;

-- ── 2. RP en el servidor ──────────────────────────────────────────────────
create or replace function public.aplicar_rp_jugador(p_uid uuid, p_cambio integer, p_resultado text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  insert into public.progreso_juegos as g (usuario_id, rp, victorias, derrotas, actualizado_en)
  values (
    p_uid,
    greatest(0, p_cambio),
    case when p_resultado = 'victoria' then 1 else 0 end,
    case when p_resultado = 'derrota' then 1 else 0 end,
    now()
  )
  on conflict (usuario_id) do update set
    rp = greatest(0, g.rp + p_cambio),
    victorias = g.victorias + case when p_resultado = 'victoria' then 1 else 0 end,
    derrotas = g.derrotas + case when p_resultado = 'derrota' then 1 else 0 end,
    actualizado_en = now();
end $$;
revoke execute on function public.aplicar_rp_jugador(uuid, integer, text) from public, anon, authenticated;

create or replace function public.progreso_como_json(p public.progreso_juegos)
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'ok', true, 'etapa', p.etapa, 'rp', p.rp, 'prestigio', p.prestigio,
    'victorias', p.victorias, 'derrotas', p.derrotas, 'avatar', p.avatar
  );
$$;
revoke execute on function public.progreso_como_json(public.progreso_juegos) from public, anon, authenticated;

-- Misma firma que antes; los valores de ranked que manda el cliente se ignoran.
create or replace function public.guardar_progreso_juego(
  p_etapa integer, p_rp integer, p_prestigio integer,
  p_victorias integer, p_derrotas integer, p_avatar text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_avatar text := btrim(coalesce(p_avatar, ''));
  v_p public.progreso_juegos%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid) then raise exception 'Perfil no encontrado'; end if;
  if p_etapa is null or p_etapa not between 1 and 8 then raise exception 'Etapa no válida'; end if;
  if char_length(v_avatar) not between 1 and 80 then raise exception 'Avatar no válido'; end if;

  insert into public.progreso_juegos as g (usuario_id, etapa, avatar, actualizado_en)
  values (v_uid, p_etapa, v_avatar, now())
  on conflict (usuario_id) do update set etapa = excluded.etapa, avatar = excluded.avatar, actualizado_en = now()
  returning * into v_p;

  return public.progreso_como_json(v_p);
end $$;

create or replace function public.aplicar_resultado_duelo(p_duelo uuid)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_cambio integer;
  v_ganador text;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;

  update public.duelos_ranked set aplicado_a = true
   where id = p_duelo and jugador_a = v_uid and estado = 'terminado' and not aplicado_a
  returning rp_a, ganador into v_cambio, v_ganador;
  if found then
    perform public.aplicar_rp_jugador(v_uid, coalesce(v_cambio, 0),
      case v_ganador when 'a' then 'victoria' when 'b' then 'derrota' else 'empate' end);
    return coalesce(v_cambio, 0);
  end if;

  update public.duelos_ranked set aplicado_b = true
   where id = p_duelo and jugador_b = v_uid and estado = 'terminado' and not aplicado_b
  returning rp_b, ganador into v_cambio, v_ganador;
  if found then
    perform public.aplicar_rp_jugador(v_uid, coalesce(v_cambio, 0),
      case v_ganador when 'b' then 'victoria' when 'a' then 'derrota' else 'empate' end);
    return coalesce(v_cambio, 0);
  end if;

  return null;
end $$;

-- Duelo contra el bot: 3 por cada 15 minutos (antes solo lo limitaba el navegador)
-- y el RP se aplica aquí. Ganar RP exige haber hecho más puntos que el bot.
create or replace function public.registrar_duelo_bot_ranked(
  p_bot text, p_puntos integer, p_puntos_bot integer, p_aciertos integer,
  p_aciertos_bot integer, p_total integer, p_rp_cambio integer
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_bot not in ('Bronce', 'Plata', 'Oro', 'Platino', 'Diamante')
     or p_total not between 4 and 12
     or p_puntos not between 0 and 300 or p_puntos_bot not between 0 and 300
     or p_aciertos not between 0 and p_total or p_aciertos_bot not between 0 and p_total
     or p_rp_cambio not between -200 and 60
     or (p_rp_cambio > 0 and p_puntos <= p_puntos_bot) then
    raise exception 'Duelo no válido';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('duelo-bot:' || v_uid::text, 0));
  if (select count(*) from public.duelos_ranked
       where jugador_a = v_uid and modalidad = 'bot' and terminado_en > now() - interval '15 minutes') >= 3 then
    raise exception 'Ya jugaste 3 duelos contra el bot. Espera unos minutos o reta a un estudiante.';
  end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;

  insert into public.duelos_ranked (
    modalidad, estado, rango, semilla, total_preguntas, jugador_a, bot_nivel,
    puntos_a, puntos_b, aciertos_a, aciertos_b, respondidas_a, respondidas_b,
    ganador, rp_a, aplicado_a, emparejado_en, terminado_en
  ) values (
    'bot', 'terminado', public.rango_por_rp(coalesce(v_rp, 0)), 0, p_total, v_uid, p_bot,
    p_puntos, p_puntos_bot, p_aciertos, p_aciertos_bot, p_total, p_total,
    case when p_puntos > p_puntos_bot then 'a' when p_puntos < p_puntos_bot then 'b' else 'empate' end,
    p_rp_cambio, true, now(), now()
  ) returning id into v_id;

  perform public.aplicar_rp_jugador(v_uid, p_rp_cambio,
    case when p_rp_cambio > 0 then 'victoria' when p_rp_cambio < 0 then 'derrota' else 'empate' end);

  return public.vista_duelo_ranked(v_id, v_uid);
end $$;

-- Prestigio: con 900 RP o más, vuelve a 0 y sube un prestigio.
create or replace function public.subir_prestigio_ranked()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_p public.progreso_juegos%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into v_p from public.progreso_juegos where usuario_id = v_uid for update;
  if not found or v_p.rp < 900 then
    raise exception 'Necesitas 900 RP para subir de prestigio.';
  end if;
  update public.progreso_juegos
     set rp = 0, prestigio = prestigio + 1, actualizado_en = now()
   where usuario_id = v_uid
  returning * into v_p;
  return public.progreso_como_json(v_p);
end $$;
revoke execute on function public.subir_prestigio_ranked() from public, anon;
grant execute on function public.subir_prestigio_ranked() to authenticated;

-- El progreso ya no se escribe directo en la tabla: solo por las funciones.
drop policy if exists "progreso propio (escritura)" on public.progreso_juegos;
drop policy if exists "progreso propio (actualización)" on public.progreso_juegos;
drop policy if exists "progreso propio (borrado)" on public.progreso_juegos;
revoke insert, update, delete on public.progreso_juegos from anon, authenticated;

-- ── 3. Secciones reales y XP del servidor ────────────────────────────────
create or replace function public.registrar_seccion_extendida(
  p_seccion_id text, p_aciertos integer, p_total integer, p_xp integer
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_es_nueva boolean;
  v_xp integer := 0;
  v_xp_seccion integer;
  v_diamantes integer := 0;
  v_racha integer;
  v_congelante_usado boolean := false;
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_completadas jsonb;
  v_mejor integer;
  v_intentos integer;
  v_etapa integer;
  v_numero integer;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  -- Mismas secciones que contenidoExtendido.ts: 8 etapas de 50 secciones.
  if p_seccion_id is null or p_seccion_id !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' then
    raise exception 'Sección no válida';
  end if;
  if p_total is null or p_total < 1 or p_total > 40 then raise exception 'Total de ejercicios no válido'; end if;
  if p_aciertos is null or p_aciertos < 0 or p_aciertos > p_total then raise exception 'Aciertos no válidos'; end if;
  if p_xp is null or p_xp < 0 then raise exception 'XP no válida'; end if;

  -- XP_BASE por nivel de la etapa (A1 A1 A2 A2 B1 B1 B2 C1) + 2 por posición en el bloque de 5.
  v_etapa := substring(p_seccion_id from 2 for 1)::integer;
  v_numero := substring(p_seccion_id from '-s([0-9]{2})$')::integer;
  v_xp_seccion := (array[10, 10, 12, 12, 14, 14, 16, 18])[v_etapa] + ((v_numero - 1) % 5) * 2;

  insert into public.secciones_extendidas as s
    (usuario_id, seccion_id, aciertos, total, xp_ganado, mejor_aciertos, intentos, actualizado_en)
  values (v_uid, p_seccion_id, p_aciertos, p_total, v_xp_seccion, p_aciertos, 1, now())
  on conflict (usuario_id, seccion_id) do update set
    intentos = s.intentos + 1,
    mejor_aciertos = greatest(s.mejor_aciertos, excluded.mejor_aciertos),
    actualizado_en = now()
  returning (xmax = 0), s.mejor_aciertos, s.intentos into v_es_nueva, v_mejor, v_intentos;

  delete from public.lecciones_en_curso where usuario_id = v_uid and seccion_id = p_seccion_id;

  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then raise exception 'Perfil no encontrado'; end if;

  if v_es_nueva then
    v_xp := v_xp_seccion;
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
    update public.perfiles set
      xp_total = xp_total + v_xp,
      nivel = 1 + ((xp_total + v_xp) / 100),
      racha_dias = v_racha,
      ultima_practica = v_hoy,
      diamanticos = diamanticos + v_diamantes,
      congelantes_racha = congelantes_racha - case when v_congelante_usado then 1 else 0 end
    where id = v_uid
    returning * into v_perfil;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb) into v_completadas
    from public.secciones_extendidas where usuario_id = v_uid;

  return jsonb_build_object(
    'es_nueva', v_es_nueva, 'xp_ganado', v_xp, 'xp_total', v_perfil.xp_total,
    'nivel', v_perfil.nivel, 'racha_dias', v_perfil.racha_dias,
    'diamanticos_ganados', v_diamantes, 'diamanticos_total', v_perfil.diamanticos,
    'congelantes_racha', v_perfil.congelantes_racha, 'congelante_usado', v_congelante_usado,
    'secciones_completadas', v_completadas, 'mejor_aciertos', v_mejor, 'intentos', v_intentos
  );
end $$;

-- ── 4. registrar_intento sin doble XP por envíos simultáneos ─────────────
do $$
declare
  f regprocedure;
  v_def text;
  v_nuevo text;
begin
  for f in select oid::regprocedure from pg_proc where proname = 'registrar_intento' and pronamespace = 'public'::regnamespace loop
    v_def := pg_get_functiondef(f);
    if position('pg_advisory_xact_lock' in v_def) > 0 then continue; end if;
    v_nuevo := regexp_replace(
      v_def,
      $r$(raise exception 'Ejercicio no encontrado';\s*end if;)$r$,
      $r$\1
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || p_ejercicio_id::text, 0));$r$
    );
    if v_nuevo = v_def then raise exception 'No se pudo proteger %', f; end if;
    execute v_nuevo;
  end loop;
end $$;

-- ── 5. La respuesta correcta no se puede leer desde el cliente ───────────
revoke select on public.ejercicios from anon, authenticated;
grant select (id, modulo_id, pregunta, opciones, xp_recompensa) on public.ejercicios to authenticated;
alter table public.ejercicios drop constraint if exists ejercicios_xp_recompensa_rango;
alter table public.ejercicios add constraint ejercicios_xp_recompensa_rango check (xp_recompensa between 0 and 100);

-- ── 6. Límite de intentos para códigos de salón ──────────────────────────
create table if not exists public.limites_intentos (
  id bigint generated always as identity primary key,
  accion text not null,
  clave text not null,
  creado_en timestamptz not null default now()
);
create index if not exists limites_intentos_busqueda on public.limites_intentos (accion, clave, creado_en desc);
alter table public.limites_intentos enable row level security;
revoke all on public.limites_intentos from anon, authenticated;

-- Cuenta un intento de la cuenta (o de la IP si no hay sesión) y corta al pasar el máximo.
create or replace function public.consumir_intento(p_accion text, p_max integer, p_ventana interval)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_cabeceras json := nullif(current_setting('request.headers', true), '')::json;
  v_clave text;
begin
  v_clave := coalesce(
    'cuenta:' || auth.uid()::text,
    'ip:' || nullif(btrim(coalesce(
      v_cabeceras->>'cf-connecting-ip',
      v_cabeceras->>'x-real-ip',
      split_part(v_cabeceras->>'x-forwarded-for', ',', 1)
    )), ''),
    'ip:desconocida'
  );
  perform pg_advisory_xact_lock(hashtextextended(p_accion || '|' || v_clave, 0));
  if (select count(*) from public.limites_intentos
       where accion = p_accion and clave = v_clave and creado_en > now() - p_ventana) >= p_max then
    raise exception 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
  end if;
  insert into public.limites_intentos (accion, clave) values (p_accion, v_clave);
  delete from public.limites_intentos where accion = p_accion and creado_en < now() - interval '1 day';
end $$;
revoke execute on function public.consumir_intento(text, integer, interval) from public, anon, authenticated;

-- validar_codigo_acceso (también sin sesión): 60 cada 10 min por IP o cuenta.
-- Un salón entero detrás de la misma IP del colegio cabe holgado.
do $$
declare v_def text; v_nuevo text;
begin
  v_def := pg_get_functiondef('public.validar_codigo_acceso(text)'::regprocedure);
  if position('consumir_intento' in v_def) = 0 then
    v_nuevo := regexp_replace(v_def, '(\n\s*begin\s)',
      E'\\1\n  perform public.consumir_intento(''validar_codigo'', 60, interval ''10 minutes'');\n');
    if v_nuevo = v_def then raise exception 'No se pudo limitar validar_codigo_acceso'; end if;
    execute v_nuevo;
  end if;
end $$;
alter function public.validar_codigo_acceso(text) volatile;

-- activar_codigo_para_usuario: 10 cada 10 min por cuenta. Un código que no existe
-- o no está disponible devuelve vacío en vez de lanzar error, para que el intento
-- quede contado (un error desharía el registro del intento).
do $$
declare v_def text; v_nuevo text;
begin
  v_def := pg_get_functiondef('public.activar_codigo_para_usuario(text)'::regprocedure);
  if position('consumir_intento' in v_def) = 0 then
    v_nuevo := regexp_replace(v_def, '(\n\s*begin\s)',
      E'\\1\n  perform public.consumir_intento(''activar_codigo'', 10, interval ''10 minutes'');\n');
    v_nuevo := replace(v_nuevo, $r$raise exception 'No encontramos ese código.';$r$, 'return;');
    v_nuevo := replace(v_nuevo, $r$raise exception 'Ese código no está disponible.';$r$, 'return;');
    if v_nuevo = v_def or position('consumir_intento' in v_nuevo) = 0 then
      raise exception 'No se pudo limitar activar_codigo_para_usuario';
    end if;
    execute v_nuevo;
  end if;
end $$;

-- ── 7. Códigos: cada docente ve los de sus salones (admin, todos) ─────────
drop policy if exists "codigos docente lectura" on public.codigos_acceso;
create policy "codigos docente lectura" on public.codigos_acceso
  for select to authenticated
  using (
    (select public.es_admin())
    or exists (
      select 1 from public.salon_profesores sp
       where sp.salon_id = codigos_acceso.salon_id and sp.profesor_id = (select auth.uid())
    )
  );

-- ── 8. Privilegios que la API nunca necesita ─────────────────────────────
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t.tablename);
  end loop;
end $$;
