-- Preserve identifiers above 99 on registration and classroom activation.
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
      codigo_anonimo = v_prefijo || lpad(v_numero::text, greatest(2,length(v_numero::text)), '0'),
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
    v_prefijo || lpad(v_numero::text, greatest(2,length(v_numero::text)), '0'),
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