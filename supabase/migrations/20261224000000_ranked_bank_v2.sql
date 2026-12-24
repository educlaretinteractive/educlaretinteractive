CREATE OR REPLACE FUNCTION public.buscar_duelo_ranked()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_rango text;
  v_orden integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform public.limpiar_duelos_ranked();

  select id into v_id from public.duelos_ranked
   where semilla < 4294967296 and modalidad = 'online' and estado in ('buscando', 'jugando')
     and ((jugador_a = v_uid and respondidas_a < total_preguntas)
       or (jugador_b = v_uid and respondidas_b < total_preguntas))
   order by creado_en desc limit 1;
  if v_id is not null then return public.vista_duelo_ranked(v_id, v_uid); end if;

  if (select count(*) from public.duelos_ranked
       where jugador_a = v_uid and estado = 'buscando') >= 3 then
    raise exception 'Ya tienes 3 retos esperando rival';
  end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  v_rango := public.rango_por_rp(coalesce(v_rp, 0));
  v_orden := array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], v_rango);

  select id into v_id from public.duelos_ranked
   where semilla < 4294967296 and estado = 'buscando' and jugador_b is null and privado = false
     and modalidad = 'online' and jugador_a <> v_uid
     and abs(array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], rango) - v_orden) <= 1
   order by (rango = v_rango) desc, creado_en
   limit 1
   for update skip locked;

  if v_id is not null then
    update public.duelos_ranked
       set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
     where id = v_id;
    return public.vista_duelo_ranked(v_id, v_uid);
  end if;

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a)
  values ('online', 'buscando', v_rango, floor(random() * 2147483646)::bigint + 1, v_uid)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$;

CREATE OR REPLACE FUNCTION public.unirse_sala_ranked(p_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  d public.duelos_ranked%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if v_codigo !~ '^[A-Z2-9]{6}$' then raise exception 'Código de sala no válido'; end if;
  select * into d from public.duelos_ranked where codigo = v_codigo for update;
  if not found or d.estado not in ('buscando', 'jugando') then
    raise exception 'Esa sala no existe o ya terminó';
  end if;
  if d.semilla >= 4294967296 then raise exception 'Actualiza EduClaret para unirte a esta sala'; end if;
  if d.jugador_a = v_uid or d.jugador_b = v_uid then
    return public.vista_duelo_ranked(d.id, v_uid);
  end if;
  if d.jugador_b is not null then raise exception 'La sala ya está llena'; end if;
  update public.duelos_ranked
     set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
   where id = d.id;
  return public.vista_duelo_ranked(d.id, v_uid);
end $function$;

CREATE OR REPLACE FUNCTION public.buscar_duelo_ranked_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_rango text;
  v_orden integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform public.limpiar_duelos_ranked();

  select id into v_id from public.duelos_ranked
   where modalidad = 'online' and estado in ('buscando', 'jugando')
     and ((jugador_a = v_uid and respondidas_a < total_preguntas)
       or (jugador_b = v_uid and respondidas_b < total_preguntas))
   order by creado_en desc limit 1;
  if v_id is not null then return public.vista_duelo_ranked(v_id, v_uid); end if;

  if (select count(*) from public.duelos_ranked
       where jugador_a = v_uid and estado = 'buscando') >= 3 then
    raise exception 'Ya tienes 3 retos esperando rival';
  end if;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  v_rango := public.rango_por_rp(coalesce(v_rp, 0));
  v_orden := array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], v_rango);

  select id into v_id from public.duelos_ranked
   where semilla >= 4294967296 and estado = 'buscando' and jugador_b is null and privado = false
     and modalidad = 'online' and jugador_a <> v_uid
     and abs(array_position(array['Bronce', 'Plata', 'Oro', 'Platino', 'Diamante'], rango) - v_orden) <= 1
   order by (rango = v_rango) desc, creado_en
   limit 1
   for update skip locked;

  if v_id is not null then
    update public.duelos_ranked
       set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
     where id = v_id;
    return public.vista_duelo_ranked(v_id, v_uid);
  end if;

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a)
  values ('online', 'buscando', v_rango, 4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$;

CREATE OR REPLACE FUNCTION public.crear_sala_ranked_v2()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_rp integer;
  v_codigo text;
  v_id uuid;
  v_letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_intento integer := 0;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  perform public.limpiar_duelos_ranked();
  update public.duelos_ranked set estado = 'cancelado', actualizado_en = now()
   where jugador_a = v_uid and privado and estado = 'buscando' and jugador_b is null;

  select coalesce(rp, 0) into v_rp from public.progreso_juegos where usuario_id = v_uid;
  loop
    v_intento := v_intento + 1;
    v_codigo := '';
    for i in 1..6 loop
      v_codigo := v_codigo || substr(v_letras, 1 + floor(random() * length(v_letras))::int, 1);
    end loop;
    exit when not exists (select 1 from public.duelos_ranked where codigo = v_codigo);
    if v_intento > 20 then raise exception 'No se pudo crear la sala'; end if;
  end loop;

  insert into public.duelos_ranked (modalidad, estado, rango, semilla, jugador_a, privado, codigo)
  values ('online', 'buscando', public.rango_por_rp(coalesce(v_rp, 0)),
          4294967296 + floor(random() * 2147483646)::bigint + 1, v_uid, true, v_codigo)
  returning id into v_id;
  return public.vista_duelo_ranked(v_id, v_uid);
end $function$;

CREATE OR REPLACE FUNCTION public.unirse_sala_ranked_v2(p_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  d public.duelos_ranked%rowtype;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not exists (select 1 from public.perfiles where id = v_uid and rol = 'estudiante') then
    raise exception 'Solo los estudiantes juegan ranked';
  end if;
  if v_codigo !~ '^[A-Z2-9]{6}$' then raise exception 'Código de sala no válido'; end if;
  select * into d from public.duelos_ranked where codigo = v_codigo for update;
  if not found or d.estado not in ('buscando', 'jugando') then
    raise exception 'Esa sala no existe o ya terminó';
  end if;
  if d.jugador_a = v_uid or d.jugador_b = v_uid then
    return public.vista_duelo_ranked(d.id, v_uid);
  end if;
  if d.jugador_b is not null then raise exception 'La sala ya está llena'; end if;
  update public.duelos_ranked
     set jugador_b = v_uid, estado = 'jugando', emparejado_en = now(), actualizado_en = now()
   where id = d.id;
  return public.vista_duelo_ranked(d.id, v_uid);
end $function$;

REVOKE EXECUTE ON FUNCTION public.buscar_duelo_ranked_v2() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.buscar_duelo_ranked_v2() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.crear_sala_ranked_v2() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.crear_sala_ranked_v2() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.unirse_sala_ranked_v2(text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.unirse_sala_ranked_v2(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
