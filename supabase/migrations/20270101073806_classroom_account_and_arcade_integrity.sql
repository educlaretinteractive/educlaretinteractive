-- Classroom authorization and account lifecycle integrity.
create or replace function public.cuenta_activa()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.perfiles p where p.id=auth.uid() and p.acceso_activo is true) $$;
revoke all on function public.cuenta_activa() from public, anon;
grant execute on function public.cuenta_activa() to authenticated;

create or replace function integridad_control.gestiona_salon(u uuid, s uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.perfiles p where p.id=u and p.acceso_activo is true and
 (p.rol='admin' or (p.rol='docente' and exists(select 1 from public.salon_profesores sp where sp.salon_id=s and sp.profesor_id=u)))) 
 and exists(select 1 from public.salones x where x.id=s) $$;
revoke all on function integridad_control.gestiona_salon(uuid,uuid) from public, anon, authenticated;

create or replace function public.puede_gestionar_salon(p_salon uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select integridad_control.gestiona_salon(auth.uid(),p_salon) $$;
revoke all on function public.puede_gestionar_salon(uuid) from public, anon;
grant execute on function public.puede_gestionar_salon(uuid) to authenticated;

create or replace function public.salones_de_docente(p_uid uuid)
returns setof uuid language sql stable security definer set search_path=''
as $$ select s.id from public.salones s where integridad_control.gestiona_salon(p_uid,s.id) $$;

-- Only admins can establish a new classroom assignment. Existing assignments are retained.
create or replace function public.asignarme_salon(p_grado integer,p_letra text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare s uuid;
begin
 select id into s from public.salones where grado=p_grado and letra=upper(btrim(p_letra));
 if s is null then raise exception 'No existe ese salón.'; end if;
 if public.puede_gestionar_salon(s) and not public.es_admin() then return true; end if;
 if not public.es_admin() then raise exception 'Pide a un administrador que te asigne este salón.' using errcode='42501'; end if;
 insert into public.salon_profesores(salon_id,profesor_id) values(s,auth.uid()) on conflict do nothing;
 return true;
end $$;

-- Scope both task assignment and subsequent task visibility to authorized classrooms.
create or replace function public.destinatarios_tarea(t public.tareas_practica)
returns setof uuid language sql stable security definer set search_path=''
as $$ select p.id from public.perfiles p where p.rol='estudiante' and p.acceso_activo is true
 and integridad_control.gestiona_salon(t.docente_id,p.salon_id)
 and ((t.destino='salon' and p.salon_id=t.salon_id) or (t.destino='grado' and p.grado=t.grado)
 or (t.destino='estudiantes' and p.id=any(t.estudiantes))) $$;
create or replace function public.tarea_es_para(t public.tareas_practica,p_uid uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select not t.archivada and exists(select 1 from public.destinatarios_tarea(t) d(id) where d.id=p_uid) $$;

drop policy if exists "salon_profesores lectura" on public.salon_profesores;
create policy "salon_profesores lectura" on public.salon_profesores for select to authenticated
using (public.puede_gestionar_salon(salon_id) or exists(select 1 from public.perfiles p where p.id=auth.uid() and p.acceso_activo and p.salon_id=salon_profesores.salon_id));

CREATE OR REPLACE FUNCTION public.revocar_codigo_acceso(p_id uuid, p_restringir_acceso boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_item public.codigos_acceso%rowtype;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  select * into v_item from public.codigos_acceso where id = p_id for update;
  if not found then
    raise exception 'No encontramos ese código.';
  end if;

  if not public.puede_gestionar_salon(v_item.salon_id) then raise exception 'Ese salón no está entre los tuyos' using errcode='42501'; end if;
  if v_item.estado = 'usado' and coalesce(p_restringir_acceso, false) then
    update public.perfiles
    set acceso_activo = false
    where codigo_acceso_id = v_item.id;
  end if;

  update public.codigos_acceso
  set estado = 'revocado', revocado_en = now()
  where id = v_item.id;

  return true;
end $function$;
CREATE OR REPLACE FUNCTION public.regenerar_codigo_acceso(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_codigo text;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  select * into v_item from public.codigos_acceso where id = p_id for update;
  if not found then
    raise exception 'No encontramos ese código.';
  end if;
  if not public.puede_gestionar_salon(v_item.salon_id) then raise exception 'Ese salón no está entre los tuyos' using errcode='42501'; end if;
  if v_item.estado = 'usado' then
    raise exception 'Un código activado no se puede regenerar. Revócalo primero si necesitas restringir el acceso.';
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;
  v_codigo := public.nuevo_codigo_acceso(v_salon.grado, v_salon.letra);

  update public.codigos_acceso
  set codigo = v_codigo,
      estado = 'disponible',
      revocado_en = null,
      expira_en = null
  where id = v_item.id;

  return v_codigo;
end $function$;
CREATE OR REPLACE FUNCTION public.generar_codigos_acceso(p_grado integer, p_letra text, p_cantidad integer DEFAULT 1, p_nombre_estudiante text DEFAULT NULL::text, p_correo_referencia text DEFAULT NULL::text, p_nota text DEFAULT NULL::text)
 RETURNS TABLE(codigo text, salon text, estado text, nombre_estudiante text, creado_en timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_letra text := upper(btrim(p_letra));
  v_salon public.salones%rowtype;
  v_codigo text;
  v_i integer;
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;
  if p_grado is null or p_grado not between 1 and 11 then
    raise exception 'El grado debe estar entre 1 y 11.';
  end if;
  if v_letra not in ('A', 'B', 'C', 'D', 'E') then
    raise exception 'La sección debe ser A, B, C, D o E.';
  end if;
  if p_cantidad is null or p_cantidad not between 1 and 40 then
    raise exception 'Puedes generar entre 1 y 40 códigos a la vez.';
  end if;

  select * into v_salon
  from public.salones
  where grado = p_grado and letra = v_letra;

  if not found then
    raise exception 'No existe ese salón.';
  end if;

  if not public.puede_gestionar_salon(v_salon.id) then raise exception 'Ese salón no está entre los tuyos' using errcode='42501'; end if;
  if length(coalesce(p_nombre_estudiante,''))>120 or length(coalesce(p_correo_referencia,''))>254 or length(coalesce(p_nota,''))>600 then raise exception 'Datos demasiado largos';end if;
  perform public.consumir_intento('generar_codigos', 20, interval '10 minutes');
  perform pg_advisory_xact_lock(hashtext('codigos-' || p_grado::text || v_letra));

  for v_i in 1..p_cantidad loop
    v_codigo := public.nuevo_codigo_acceso(p_grado, v_letra);
    insert into public.codigos_acceso (
      codigo, salon_id, estado, nombre_estudiante, correo_referencia, nota, creado_por
    ) values (
      v_codigo, v_salon.id, 'disponible',
      nullif(btrim(coalesce(p_nombre_estudiante, '')), ''),
      nullif(btrim(coalesce(p_correo_referencia, '')), ''),
      nullif(btrim(coalesce(p_nota, '')), ''),
      auth.uid()
    );

    return query select
      v_codigo,
      v_salon.nombre,
      'disponible'::text,
      nullif(btrim(coalesce(p_nombre_estudiante, '')), ''),
      now();
  end loop;
end $function$;
CREATE OR REPLACE FUNCTION public.listar_codigos_salon(p_grado integer, p_letra text)
 RETURNS TABLE(id uuid, codigo text, estado text, nombre_estudiante text, correo_referencia text, nota text, creado_en timestamp with time zone, usado_en timestamp with time zone, nombre_usuario text, correo_usuario text, xp_total integer, nivel integer, racha_dias integer, ultima_practica date)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_letra text := upper(btrim(p_letra));
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    c.id,
    c.codigo,
    c.estado,
    c.nombre_estudiante,
    c.correo_referencia,
    c.nota,
    c.creado_en,
    c.usado_en,
    pr.nombre_completo,
    u.email::text,
    pr.xp_total,
    pr.nivel,
    pr.racha_dias,
    pr.ultima_practica
  from public.codigos_acceso c
  join public.salones s on s.id = c.salon_id
  left join public.perfiles pr on pr.codigo_acceso_id = c.id
  left join auth.users u on u.id = c.usado_por
  where s.grado = p_grado and s.letra = v_letra and public.puede_gestionar_salon(s.id)
  order by c.creado_en desc, c.codigo;
end $function$;
CREATE OR REPLACE FUNCTION public.listar_profesores_salon(p_grado integer, p_letra text)
 RETURNS TABLE(codigo_anonimo text, nombre_completo text, correo text, asignado_en timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_letra text := upper(btrim(p_letra));
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    p.codigo_anonimo,
    p.nombre_completo,
    u.email::text,
    sp.asignado_en
  from public.salon_profesores sp
  join public.salones s on s.id = sp.salon_id
  join public.perfiles p on p.id = sp.profesor_id
  left join auth.users u on u.id = p.id
  where s.grado = p_grado and s.letra = v_letra and public.puede_gestionar_salon(s.id)
  order by sp.asignado_en;
end $function$;
CREATE OR REPLACE FUNCTION public.resumen_salones_docente()
 RETURNS TABLE(grado smallint, letra text, nombre text, total integer, disponibles integer, usados integer, revocados integer, inscritos integer, profesores integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.es_docente() then
    raise exception 'No autorizado';
  end if;

  return query
  select
    s.grado,
    s.letra,
    s.nombre,
    count(distinct c.id)::integer,
    count(distinct c.id) filter (where c.estado = 'disponible')::integer,
    count(distinct c.id) filter (where c.estado = 'usado')::integer,
    count(distinct c.id) filter (where c.estado in ('revocado', 'expirado'))::integer,
    count(distinct p.id)::integer,
    count(distinct sp.profesor_id)::integer
  from public.salones s
  left join public.codigos_acceso c on c.salon_id = s.id
  left join public.perfiles p on p.salon_id = s.id and p.rol = 'estudiante'
  left join public.salon_profesores sp on sp.salon_id = s.id
  where public.puede_gestionar_salon(s.id)
  group by s.id, s.grado, s.letra, s.nombre
  order by s.grado, s.letra;
end $function$;
CREATE OR REPLACE FUNCTION public.activar_codigo_para_usuario(p_codigo text)
 RETURNS TABLE(grado smallint, letra text, salon text, codigo text, cambio boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_codigo text := upper(btrim(coalesce(p_codigo, '')));
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_perfil public.perfiles%rowtype;
  v_codigo_anterior text;
  v_salon_anterior text;
  v_prefijo text;
  v_numero integer;
  v_cambio boolean := false;
begin

  perform public.consumir_intento('activar_codigo', 10, interval '10 minutes');
  if v_uid is null then
    raise exception 'Debes iniciar sesión para activar tu código.';
  end if;

  -- Serialize all classroom-code changes for the same student.
  perform pg_advisory_xact_lock(hashtextextended('school-code:'||v_uid::text,0));
  select * into v_perfil from public.perfiles where id = v_uid for update;
  if not found then
    raise exception 'No encontramos tu perfil. Vuelve a entrar a la aplicación.';
  end if;

  if not v_perfil.acceso_activo then raise exception 'Acceso suspendido. Contacta a tu administrador.' using errcode='42501';end if;
  if v_perfil.rol <> 'estudiante' then
    raise exception 'Solo los estudiantes pueden activar un código de acceso.';
  end if;

  select * into v_item
  from public.codigos_acceso ca
  where ca.codigo = v_codigo
  for update;

  if not found then
    return;
  end if;

  if v_item.estado <> 'disponible'
     or (v_item.expira_en is not null and v_item.expira_en < now()) then
    return;
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;

  -- Si la cuenta ya tenía otro código, se invalida y queda registrado el cambio.
  if v_perfil.codigo_acceso_id is not null
     and v_perfil.codigo_acceso_id <> v_item.id then
    v_cambio := true;
    select ca.codigo into v_codigo_anterior
    from public.codigos_acceso ca
    where ca.id = v_perfil.codigo_acceso_id;
    select sa.grado::text || sa.letra into v_salon_anterior
    from public.salones sa
    where sa.id = v_perfil.salon_id;

    update public.codigos_acceso
    set estado = 'revocado', revocado_en = now()
    where id = v_perfil.codigo_acceso_id
      and usado_por = v_uid
      and estado = 'usado';

    insert into public.historial_cambios_salon (
      usuario_id, salon_anterior, salon_nuevo, codigo_anterior, codigo_nuevo
    ) values (
      v_uid,
      v_salon_anterior,
      v_salon.grado::text || v_salon.letra,
      v_codigo_anterior,
      v_item.codigo
    );
  end if;

  update public.codigos_acceso
  set estado = 'usado', usado_por = v_uid, usado_en = now()
  where id = v_item.id and estado = 'disponible';

  if not found then
    raise exception 'Ese código ya fue usado.';
  end if;

  v_prefijo := 'EST-' || v_salon.grado::text || v_salon.letra || '-';
  perform pg_advisory_xact_lock(hashtext(v_prefijo));

  select coalesce(
    max(substring(codigo_anonimo from '([0-9]+)$')::integer), 0
  ) + 1
  into v_numero
  from public.perfiles
  where codigo_anonimo like v_prefijo || '%';

  update public.perfiles
  set grado = v_salon.grado,
      seccion = v_salon.letra,
      salon_id = v_salon.id,
      codigo_anonimo = v_prefijo || lpad(v_numero::text, 2, '0'),
      codigo_acceso_id = v_item.id,
      acceso_activo = true
  where id = v_uid;

  return query select
    v_salon.grado,
    v_salon.letra,
    v_salon.grado::text || v_salon.letra,
    v_item.codigo,
    v_cambio;
end $function$;
CREATE OR REPLACE FUNCTION public.archivar_tarea_practica(p_tarea uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not public.es_docente() then raise exception 'Acceso no disponible' using errcode='42501';end if;
  update public.tareas_practica set archivada = true
   where id = p_tarea and (docente_id = v_uid or public.es_admin());
  if not found then raise exception 'Esa tarea no existe o no es tuya'; end if;
end $function$;
CREATE OR REPLACE FUNCTION public.crear_tarea_practica(p_titulo text, p_instrucciones text, p_items jsonb, p_meta integer, p_fecha_limite timestamp with time zone, p_destino text, p_salon uuid DEFAULT NULL::uuid, p_grado smallint DEFAULT NULL::smallint, p_estudiantes uuid[] DEFAULT '{}'::uuid[])
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_items jsonb;
  v_total integer;
  v_id uuid;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  if not public.es_docente() then raise exception 'Solo los docentes pueden asignar tareas'; end if;

  if p_titulo is null or char_length(btrim(p_titulo)) not between 3 and 120 then
    raise exception 'Escribe un título de al menos 3 letras';
  end if;
  if p_fecha_limite is null or p_fecha_limite <= now() then
    raise exception 'La fecha límite debe ser futura';
  end if;
  if p_fecha_limite > now() + interval '180 days' then
    raise exception 'La fecha límite no puede pasar de 6 meses';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Elige al menos un ejercicio';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('habilidad', habilidad, 'item', item) order by orden), '[]'::jsonb)
    into v_items
    from (
      select distinct on (e ->> 'habilidad', e ->> 'item')
             e ->> 'habilidad' as habilidad, e ->> 'item' as item, o as orden
        from jsonb_array_elements(p_items) with ordinality as x (e, o)
       order by e ->> 'habilidad', e ->> 'item', o
    ) d
   where habilidad in ('listening', 'reading', 'writing', 'speaking', 'gramatica')
     and item ~ '^[a-z0-9:_-]{3,60}$';
  v_total := jsonb_array_length(v_items);
  if v_total = 0 or v_total <> jsonb_array_length(p_items) then
    raise exception 'Hay ejercicios repetidos o no válidos en la tarea';
  end if;
  if v_total > 60 then raise exception 'Una tarea admite hasta 60 ejercicios'; end if;
  if p_meta is null or p_meta < 1 or p_meta > v_total then
    raise exception 'La meta debe estar entre 1 y el número de ejercicios';
  end if;

  if p_destino = 'salon' then
    if p_salon is null or p_salon not in (select public.salones_de_docente(v_uid)) then
      raise exception 'Ese salón no está entre los tuyos';
    end if;
  elsif p_destino = 'grado' then
    if p_grado is null or not exists (
      select 1 from public.salones s where s.grado = p_grado and s.id in (select public.salones_de_docente(v_uid))
    ) then
      raise exception 'No tienes salones de ese grado';
    end if;
  elsif p_destino = 'estudiantes' then
    if p_estudiantes is null or cardinality(p_estudiantes) = 0 then
      raise exception 'Elige al menos un estudiante';
    end if;
    if exists (
      select 1 from unnest(p_estudiantes) as u (id)
       where not exists (
         select 1 from public.perfiles p
          where p.id = u.id and p.rol = 'estudiante'
            and p.salon_id in (select public.salones_de_docente(v_uid))
       )
    ) then
      raise exception 'Algún estudiante no está en tus salones';
    end if;
  else
    raise exception 'Elige a quién va la tarea';
  end if;

  insert into public.tareas_practica (
    docente_id, titulo, instrucciones, items, meta, fecha_limite, destino, salon_id, grado, estudiantes
  ) values (
    v_uid, btrim(p_titulo), left(coalesce(btrim(p_instrucciones), ''), 600), v_items, p_meta, p_fecha_limite,
    p_destino,
    case when p_destino = 'salon' then p_salon end,
    case when p_destino = 'grado' then p_grado end,
    case when p_destino = 'estudiantes' then (select array_agg(distinct x) from unnest(p_estudiantes) x) else '{}' end
  )
  returning id into v_id;
  return v_id;
end $function$;
CREATE OR REPLACE FUNCTION public.abandonar_duelo_ranked(p_duelo uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); d public.duelos_ranked%rowtype;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
 if u is null then raise exception 'No autenticado'; end if;
 select * into d from public.duelos_ranked where id=p_duelo for update;
 if not found or u not in(d.jugador_a,coalesce(d.jugador_b,d.jugador_a)) then raise exception 'Duelo no encontrado'; end if;
 if d.estado not in('buscando','jugando') then return public.vista_duelo_ranked(p_duelo,u); end if;
 if d.modalidad='bot' then perform ranked_control.cerrar_bot(p_duelo);
 elsif d.jugador_b is null and d.jugador_a=u and d.respondidas_a=0 and not exists(select 1 from ranked_control.intentos where duelo=p_duelo and usuario=u) then
   update public.duelos_ranked set estado='cancelado',actualizado_en=now() where id=p_duelo;
 else
   if d.jugador_a=u then update public.duelos_ranked set respondidas_a=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d;
   else update public.duelos_ranked set respondidas_b=total_preguntas,actualizado_en=now() where id=p_duelo returning * into d; end if;
   if d.jugador_b is not null and d.respondidas_a>=d.total_preguntas and d.respondidas_b>=d.total_preguntas then perform public.cerrar_duelo_ranked(p_duelo); end if;
 end if;
 return public.vista_duelo_ranked(p_duelo,u);
end $function$;
CREATE OR REPLACE FUNCTION public.aplicar_resultado_duelo(p_duelo uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_cambio integer;
  v_ganador text;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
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
end $function$;
CREATE OR REPLACE FUNCTION public.cerrar_intentos_previos_ranked()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); i record; n int:=0;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
 if u is null then raise exception 'No autenticado';end if;
 perform pg_advisory_xact_lock(hashtextextended('ranked-player:'||u::text,0));
 for i in select d.id from public.duelos_ranked d where d.estado in ('buscando','jugando')
   and ((d.jugador_a=u and d.respondidas_a<d.total_preguntas) or(d.jugador_b=u and d.respondidas_b<d.total_preguntas))
   and (d.modalidad='bot' or exists(select 1 from ranked_control.intentos t where t.duelo=d.id and t.usuario=u)) order by d.id
 loop perform public.abandonar_duelo_ranked(i.id);n:=n+1;end loop;
 return n;
end $function$;
CREATE OR REPLACE FUNCTION public.equipar_cosmetico(p_slot text, p_item_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_slot not in ('marco', 'fondo', 'titulo') then
    raise exception 'Espacio no válido';
  end if;

  if p_item_id is null then
    update public.perfiles set equipados = equipados - p_slot where id = v_uid;
  elsif p_item_id like 'liga:%' then
    if p_slot <> 'titulo' or not exists (
      select 1 from public.temporadas_ranked t
       where t.usuario_id = v_uid
         and t.reclamada_en is not null
         and p_item_id = 'liga:' || public.rango_por_rp(t.rp_max) || ':' || t.temporada
    ) then
      raise exception 'Primero consigue este artículo';
    end if;
    update public.perfiles
       set equipados = jsonb_set(equipados, array[p_slot], to_jsonb(p_item_id))
     where id = v_uid;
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
end $function$;
CREATE OR REPLACE FUNCTION public.fijar_meta_diaria(p_meta integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_meta is null or p_meta not between 10 and 500 then
    raise exception 'Meta no válida';
  end if;
  update public.perfiles set meta_diaria_xp = p_meta where id = v_uid;
  return p_meta;
end $function$;
CREATE OR REPLACE FUNCTION public.guardar_preferencias(p_preferencias jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_limpio jsonb := '{}'::jsonb;
  v_clave text;
  v_valor jsonb;
  v_numero numeric;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  if p_preferencias is null or jsonb_typeof(p_preferencias) <> 'object' then
    raise exception 'Preferencias no válidas';
  end if;
  if length(p_preferencias::text) > 2000 then
    raise exception 'Preferencias demasiado grandes';
  end if;

  for v_clave, v_valor in select key, value from jsonb_each(p_preferencias) loop
    if v_clave in ('sonido', 'mensajes', 'audio', 'recordatorio', 'textoGrande', 'altoContraste')
       and jsonb_typeof(v_valor) = 'boolean' then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'velocidadVoz' and jsonb_typeof(v_valor) = 'number' then
      v_numero := least(1.3, greatest(0.5, (v_valor #>> '{}')::numeric));
      v_limpio := v_limpio || jsonb_build_object(v_clave, round(v_numero, 2));
    elsif v_clave = 'acento' and v_valor #>> '{}' in ('en-US', 'en-GB') then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'movimiento' and v_valor #>> '{}' in ('sistema', 'reducido') then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    elsif v_clave = 'horaRecordatorio' and jsonb_typeof(v_valor) = 'string'
          and (v_valor #>> '{}') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
      v_limpio := v_limpio || jsonb_build_object(v_clave, v_valor);
    end if;
  end loop;

  update public.perfiles
     set preferencias = coalesce(preferencias, '{}'::jsonb) || v_limpio
   where id = v_uid
  returning preferencias into v_limpio;
  return coalesce(v_limpio, '{}'::jsonb);
end $function$;
CREATE OR REPLACE FUNCTION public.estado_duelo_ranked(p_duelo uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_vista jsonb;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  v_vista := public.vista_duelo_ranked(p_duelo, v_uid);
  if v_vista is null then raise exception 'Duelo no encontrado'; end if;
  perform ranked_control.expirar_duelo(p_duelo);
  return public.vista_duelo_ranked(p_duelo,v_uid);
end $function$;
CREATE OR REPLACE FUNCTION public.mi_inventario()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_items jsonb;
  v_gastado integer;
  v_titulos jsonb;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;

  select * into v_perfil from public.perfiles where id = v_uid;
  if not found then raise exception 'Perfil no encontrado'; end if;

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

  select coalesce(jsonb_agg(jsonb_build_object(
           'temporada', t.temporada,
           'liga', public.rango_por_rp(t.rp_max)
         ) order by t.temporada desc), '[]'::jsonb)
    into v_titulos
    from public.temporadas_ranked t
   where t.usuario_id = v_uid and t.reclamada_en is not null;

  return jsonb_build_object(
    'diamanticos', v_perfil.diamanticos,
    'congelantes', v_perfil.congelantes_racha,
    'ganados_total', v_perfil.diamanticos + v_gastado,
    'items', v_items,
    'equipados', v_perfil.equipados,
    'titulos_liga', v_titulos
  );
end $function$;
CREATE OR REPLACE FUNCTION public.mi_tarea_practica(p_tarea uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  t public.tareas_practica;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  select * into t from public.tareas_practica where id = p_tarea;
  if not found or not public.tarea_es_para(t, v_uid) then
    raise exception 'Esa tarea no existe o no es para ti';
  end if;
  return public.vista_tarea_estudiante(t, v_uid);
end $function$;
CREATE OR REPLACE FUNCTION public.mis_tareas_practica()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  return coalesce((
    select jsonb_agg(public.vista_tarea_estudiante(t, v_uid) order by t.fecha_limite)
      from public.tareas_practica t
     where public.tarea_es_para(t, v_uid)
       and t.fecha_limite > now() - interval '30 days'
  ), '[]'::jsonb);
end $function$;
CREATE OR REPLACE FUNCTION public.obtener_progreso_juego()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_progreso public.progreso_juegos%rowtype;
  v_completadas jsonb;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then
    raise exception 'No autenticado';
  end if;

  select * into v_progreso from public.progreso_juegos where usuario_id = v_uid;
  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(seccion_id order by seccion_id), '[]'::jsonb)
    into v_completadas
    from public.secciones_extendidas
   where usuario_id = v_uid;

  return jsonb_build_object(
    'etapa', integridad_control.etapa_real(v_uid),
    'rp', v_progreso.rp,
    'prestigio', v_progreso.prestigio,
    'victorias', v_progreso.victorias,
    'derrotas', v_progreso.derrotas,
    'avatar', v_progreso.avatar,
    'secciones_completadas', v_completadas
  );
end $function$;
CREATE OR REPLACE FUNCTION public.panel_ranked()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_grado smallint;
  v_historial jsonb;
  v_ligas jsonb;
  v_temporada jsonb;
  v_por_reclamar boolean;
  v_rp_max integer;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;
  perform public.limpiar_duelos_ranked();
  select grado into v_grado from public.perfiles where id = v_uid;

  select coalesce(jsonb_agg(public.vista_duelo_ranked(id, v_uid) order by creado_en desc), '[]'::jsonb)
    into v_historial
    from (
      select id, creado_en from public.duelos_ranked
       where (jugador_a = v_uid or jugador_b = v_uid) and estado <> 'cancelado'
       order by creado_en desc
       limit 12
    ) h;

  select coalesce(jsonb_object_agg(liga, n), '{}'::jsonb) into v_ligas
    from (
      select public.rango_por_rp(coalesce(pj.rp, 0)) as liga, count(*) as n
        from public.perfiles p
        join public.progreso_juegos pj on pj.usuario_id = p.id
       where p.rol = 'estudiante' and p.acceso_activo is not false
         and (v_grado is null or p.grado = v_grado)
       group by 1
    ) l;

  -- La liga en la que ya estás cuenta para la temporada aunque aún no juegues este mes.
  insert into public.temporadas_ranked as t (usuario_id, temporada, rp_max)
  select pj.usuario_id, public.temporada_actual(), greatest(0, coalesce(pj.rp, 0))
    from public.progreso_juegos pj
   where pj.usuario_id = v_uid
  on conflict (usuario_id, temporada) do update
    set rp_max = greatest(t.rp_max, excluded.rp_max);

  select rp_max into v_rp_max from public.temporadas_ranked
   where usuario_id = v_uid and temporada = public.temporada_actual();
  select exists (
    select 1 from public.temporadas_ranked
     where usuario_id = v_uid and reclamada_en is null and temporada < public.temporada_actual()
  ) into v_por_reclamar;

  v_temporada := jsonb_build_object(
    'id', public.temporada_actual(),
    'termina', (date_trunc('month', now() at time zone 'America/Bogota') + interval '1 month')::date,
    'rp_max', coalesce(v_rp_max, 0),
    'por_reclamar', v_por_reclamar
  );

  return jsonb_build_object(
    'historial', v_historial,
    'ligas', v_ligas,
    'alcance_ligas', case when v_grado is null then 'colegio' else 'grado' end,
    'temporada', v_temporada
  );
end $function$;
CREATE OR REPLACE FUNCTION public.ranking_estudiantes(p_alcance text DEFAULT 'salon'::text, p_periodo text DEFAULT 'total'::text)
 RETURNS TABLE(puesto integer, nombre text, xp integer, racha integer, avatar text, es_yo boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_salon uuid;
  v_grado smallint;
  v_desde date := (now() at time zone 'America/Bogota')::date - 6;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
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
end $function$;
CREATE OR REPLACE FUNCTION public.resumen_estudiante()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_hoy date := (now() at time zone 'America/Bogota')::date;
  v_meta integer;
  v_semana jsonb;
  v_secciones jsonb;
  v_leccion jsonb;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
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
end $function$;
CREATE OR REPLACE FUNCTION public.resumen_practica()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_habilidades jsonb;
  v_pendientes jsonb;
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
  if v_uid is null then raise exception 'No autenticado'; end if;

  select coalesce(jsonb_object_agg(habilidad, datos), '{}'::jsonb) into v_habilidades
    from (
      select habilidad,
             jsonb_build_object(
               'respondidas', sum(aciertos + fallos),
               'correctas', sum(aciertos),
               'items', count(*),
               'dominados', count(*) filter (where ultima_correcta and aciertos > fallos)
             ) as datos
        from public.practica_items
       where usuario_id = v_uid
       group by habilidad
    ) h;

  select coalesce(jsonb_agg(jsonb_build_object(
           'habilidad', habilidad, 'item', item_id, 'fallos', fallos, 'aciertos', aciertos
         ) order by actualizado_en desc), '[]'::jsonb)
    into v_pendientes
    from (
      select * from public.practica_items
       where usuario_id = v_uid and ultima_correcta = false
       order by actualizado_en desc
       limit 40
    ) p;

  return jsonb_build_object('habilidades', v_habilidades, 'pendientes', v_pendientes);
end $function$;
CREATE OR REPLACE FUNCTION public.juegos_reclamar_invitado(p_invitado uuid, p_cantidad integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid:=auth.uid();
begin
  if not public.cuenta_activa() then raise exception 'Acceso no disponible' using errcode='42501'; end if;
 if v_uid is null then raise exception 'No autenticado'; end if;
 -- Guest balance is not independently verified. Keep Rally playable, but do not mint currency from a client claim.
 return jsonb_build_object('reclamado',0,'diamanticos',(select diamanticos from public.perfiles where id=v_uid));
end $function$;
CREATE OR REPLACE FUNCTION public.descartar_leccion_en_curso()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from public.lecciones_en_curso where usuario_id = auth.uid() and public.cuenta_activa();
$function$;
CREATE OR REPLACE FUNCTION public.ranking_mi_salon()
 RETURNS TABLE(puesto integer, nombre text, xp integer, es_yo boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with yo as (
    select id, salon_id from perfiles where id = auth.uid() and acceso_activo is true
  )
  select
    (row_number() over (order by p.xp_total desc, p.id))::int as puesto,
    split_part(p.nombre_completo, ' ', 1)
      || coalesce(' ' || left(nullif(split_part(p.nombre_completo, ' ', 2), ''), 1) || '.', '') as nombre,
    p.xp_total as xp,
    (p.id = yo.id) as es_yo
  from perfiles p
  join yo on p.salon_id = yo.salon_id
  where yo.salon_id is not null
    and p.rol = 'estudiante'
    and p.acceso_activo is not false
  order by p.xp_total desc, p.id
  limit 10;
$function$;
-- Leave own profile, settings reads, and support available for suspended users to understand status and appeal.
do $$ declare t text; begin
 foreach t in array array['codigos_acceso','compras_tienda','curso_versiones','duelos_ranked','ejercicios','historial_cambios_salon','intentos','inventario_items','lecciones_en_curso','modulos','practica_items','progreso_juegos','respuestas_camino','salon_profesores','salones','secciones_extendidas','tareas_practica_respuestas','temporadas_ranked','tutorial_vistos','xp_diario'] loop
 execute format('create policy cuenta_activa_requerida on public.%I as restrictive for all to authenticated using (public.cuenta_activa()) with check (public.cuenta_activa())',t);
 end loop;
end $$;

-- Arcade client receipts cannot prove a race happened. Fail closed on shared-wallet minting until an authoritative game server exists.
-- Existing balances, guest/local play, and validated debits remain untouched.
CREATE OR REPLACE FUNCTION public.juegos_mover(p_token uuid, p_id uuid, p_delta integer, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := public.juegos_usuario_de(p_token);
  v_saldo integer;
  v_hoy integer;
  v_intentos integer;
  v_aplicado integer := p_delta;
begin
  if p_id is null then raise exception 'Falta el identificador del movimiento'; end if;
  select diamanticos into v_saldo from public.perfiles where id = v_uid and acceso_activo is true for update;
  if not found then raise exception 'Acceso no disponible' using errcode='42501';end if;
  if exists (select 1 from public.juegos_movimientos where id = p_id and usuario_id=v_uid) then
    return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', 0, 'repetido', true);
  end if;
  if p_motivo = 'partida' then
    if p_delta is null or p_delta not between 1 and 30 then raise exception 'Ganancia no válida'; end if;
  elsif p_motivo = 'poder' then
    if p_delta is null or p_delta not between -10 and -1 then raise exception 'Gasto no válido'; end if;
  else
    raise exception 'Motivo no válido';
  end if;
  if p_motivo = 'partida' then
    select coalesce(sum(delta), 0), count(*) into v_hoy,v_intentos from public.juegos_movimientos
     where usuario_id = v_uid and motivo = 'partida' and creado_en > now() - interval '1 day';
    if v_intentos>=100 then raise exception 'Límite temporal de recompensas de juego' using errcode='P0001'; end if;
    return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado',0,'repetido',false,'verificado',false);
  elsif v_saldo + p_delta < 0 then
    raise exception 'Saldo insuficiente' using errcode = 'P0002';
  end if;
  insert into public.juegos_movimientos (id, usuario_id, delta, motivo) values (p_id, v_uid, v_aplicado, p_motivo);
  if v_aplicado<>0 then update public.perfiles set diamanticos = diamanticos + v_aplicado where id = v_uid; end if;
  return public.juegos_estado_de(v_uid) || jsonb_build_object('aplicado', v_aplicado, 'repetido', false);
end $function$;
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_codigo text := upper(btrim(coalesce(new.raw_user_meta_data->>'codigo_acceso', '')));
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_numero integer;
  v_prefijo text;
  v_nombre text := regexp_replace(btrim(coalesce(new.raw_user_meta_data->>'nombre_completo','')), '[[:space:]]+', ' ', 'g');
begin
  if lower(coalesce(new.raw_app_meta_data->>'rol', '')) in ('docente', 'admin') then
    insert into public.perfiles (
      id, codigo_anonimo, nombre_completo, rol, acceso_activo
    ) values (
      new.id,
      'DOC-' || upper(replace(substring(new.id::text from 1 for 8), '-', '')),
      coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Docente'),
      lower(new.raw_app_meta_data->>'rol'),
      true
    );
    return new;
  end if;

  -- Validate the minimum registration shape at the database boundary.
  if char_length(v_nombre) not between 5 and 60 or v_nombre !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+([ ''’-][A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)+$'
    or position(' ' in v_nombre)=0 or v_nombre ~ '[[:cntrl:]]'
    or exists(select 1 from regexp_split_to_table(v_nombre,' ') as n(part) where char_length(n.part)<2) then
    raise exception 'Nombre completo no válido' using errcode='22023';
  end if;
  if v_codigo <> '' and v_codigo !~ '^CLR-(1[01]|[1-9])[A-E]-[A-HJ-NP-Z2-9]{5}$' then
    raise exception 'Código de acceso no válido' using errcode='22023';
  end if;

  -- Estudiante sin código: entra a la plataforma y se une a un salón más adelante.
  if v_codigo = '' then
    insert into public.perfiles (
      id, codigo_anonimo, nombre_completo, rol, acceso_activo
    ) values (
      new.id,
      'EST-' || upper(substring(replace(new.id::text, '-', '') from 1 for 12)),
      v_nombre,
      'estudiante',
      true
    );
    return new;
  end if;

  select * into v_item
  from public.codigos_acceso
  where codigo = v_codigo
  for update;

  if not found then
    raise exception 'Código de acceso no encontrado';
  end if;

  if v_item.estado <> 'disponible'
     or (v_item.expira_en is not null and v_item.expira_en < now()) then
    raise exception 'Código de acceso no disponible';
  end if;

  select * into v_salon from public.salones where id = v_item.salon_id;

  update public.codigos_acceso
  set estado = 'usado', usado_por = new.id, usado_en = now()
  where id = v_item.id and estado = 'disponible';

  if not found then
    raise exception 'Código de acceso no disponible';
  end if;

  v_prefijo := 'EST-' || v_salon.grado::text || v_salon.letra || '-';
  perform pg_advisory_xact_lock(hashtext(v_prefijo));

  select coalesce(
    max(substring(codigo_anonimo from '([0-9]+)$')::integer), 0
  ) + 1
  into v_numero
  from public.perfiles
  where codigo_anonimo like v_prefijo || '%';

  insert into public.perfiles (
    id, codigo_anonimo, nombre_completo, rol,
    grado, seccion, salon_id, codigo_acceso_id, acceso_activo
  ) values (
    new.id,
    v_prefijo || lpad(v_numero::text, 2, '0'),
    v_nombre,
    'estudiante',
    v_salon.grado,
    v_salon.letra,
    v_salon.id,
    v_item.id,
    true
  );

  return new;
end $function$;
