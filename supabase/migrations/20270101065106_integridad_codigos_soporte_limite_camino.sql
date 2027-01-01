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

  if v_perfil.rol <> 'estudiante' then
    raise exception 'Solo los estudiantes pueden activar un código de acceso.';
  end if;

  select * into v_item
  from public.codigos_acceso
  where codigo = v_codigo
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
    select codigo into v_codigo_anterior
    from public.codigos_acceso
    where id = v_perfil.codigo_acceso_id;
    select grado::text || letra into v_salon_anterior
    from public.salones
    where id = v_perfil.salon_id;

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
end $function$
;

create or replace function public.limitar_reportes_soporte()
returns trigger language plpgsql security definer set search_path to '' as $fn$
declare v_uid uuid:=auth.uid(); v_nombre text; v_rol text; v_correo text;
begin
 if new.usuario_id is null or (v_uid is not null and new.usuario_id is distinct from v_uid) then raise exception 'Identidad del reporte no válida';end if;
 perform pg_advisory_xact_lock(hashtextextended('support-report:'||new.usuario_id::text,0));
 select p.nombre_completo,p.rol,u.email into v_nombre,v_rol,v_correo
 from auth.users u left join public.perfiles p on p.id=u.id where u.id=new.usuario_id;
 if not found then raise exception 'Cuenta no disponible';end if;
 new.nombre_usuario:=left(coalesce(v_nombre,''),120);
 new.rol:=left(coalesce(v_rol,''),20);
 new.correo_usuario:=left(coalesce(v_correo,''),254);
 if (select count(*) from public.reportes_soporte where usuario_id=new.usuario_id and creado_en>now()-interval '1 hour')>=5 then
  raise exception 'Demasiados reportes en poco tiempo. Inténtalo más tarde.' using errcode='P0001';
 end if;
 return new;
end $fn$;

create index if not exists camino_respuestas_usuario_creado_idx on integridad_control.camino_respuestas(usuario,creado desc);
create or replace function public.camino_guardar_verificado(p_usuario uuid,p_seccion text,p_semilla bigint,p_notas jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare n jsonb; i integer; v integer; nuevos integer; recientes integer;
begin
 if p_usuario is null or not exists(select 1 from public.perfiles where id=p_usuario and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible'; end if;
 if p_seccion is null or p_seccion !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' or p_semilla is null or p_semilla<0 or p_semilla>9007199254740991 or p_notas is null or jsonb_typeof(p_notas)<>'array' then raise exception 'Intento no válido';end if;
 if jsonb_array_length(p_notas) not between 1 and 16 then raise exception 'Intento no válido';end if;
 perform pg_advisory_xact_lock(hashtextextended('camino-player:'||p_usuario::text,0));
 if not integridad_control.seccion_disponible(p_usuario,p_seccion) then raise exception 'Sección bloqueada';end if;
 if not exists(select 1 from integridad_control.camino_finalizaciones where usuario=p_usuario and seccion=p_seccion and semilla=p_semilla) then
  -- Duplicate receipts remain harmless even when the daily safety cap is reached.
  select count(distinct (j->>'posicion')::integer) into nuevos
  from jsonb_array_elements(p_notas) j
  where not exists(select 1 from integridad_control.camino_respuestas r where r.usuario=p_usuario and r.seccion=p_seccion and r.semilla=p_semilla and r.posicion=(j->>'posicion')::integer);
  if nuevos>0 then
   select count(*) into recientes from integridad_control.camino_respuestas where usuario=p_usuario and creado>now()-interval '24 hours';
   if recientes+nuevos>2048 then raise exception 'Límite temporal de respuestas alcanzado';end if;
  end if;
  for n in select value from jsonb_array_elements(p_notas) loop
   i:=(n->>'posicion')::integer; v:=(n->>'nota')::integer;
   if i is null or i not between 0 and 15 or v is null or v not between -1 and 1 then raise exception 'Respuesta no válida';end if;
   insert into integridad_control.camino_respuestas(usuario,seccion,semilla,posicion,nota) values(p_usuario,p_seccion,p_semilla,i,v) on conflict do nothing;
  end loop;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('posicion',posicion,'nota',nota) order by posicion) from integridad_control.camino_respuestas where usuario=p_usuario and seccion=p_seccion and semilla=p_semilla),'[]'::jsonb);
end $fn$;

alter function public.progreso_como_json(public.progreso_juegos) set search_path to '';
