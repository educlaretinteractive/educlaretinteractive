-- Registro sin código de salón.
-- Antes: handle_new_user lanzaba 'Código de acceso obligatorio' si el estudiante
-- no traía código, y la cuenta no se creaba. Ahora el código es opcional:
--   * Sin código: se crea un perfil de estudiante activo, sin salón. Puede
--     vincularlo después en /activar (activar_codigo_para_usuario ya lo admite).
--   * Con código: se valida y consume exactamente igual que antes; un código
--     escrito pero inválido sigue rechazando el registro, para no perderlo en silencio.
-- Solo reemplaza la función; no toca filas existentes.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_codigo text := upper(btrim(coalesce(new.raw_user_meta_data->>'codigo_acceso', '')));
  v_item public.codigos_acceso%rowtype;
  v_salon public.salones%rowtype;
  v_numero integer;
  v_prefijo text;
begin
  -- Las cuentas de personal se crean desde Supabase Auth con metadata
  -- {"rol": "docente"} o {"rol": "admin"}; no consumen códigos de estudiantes.
  if lower(coalesce(new.raw_user_meta_data->>'rol', '')) in ('docente', 'admin') then
    insert into public.perfiles (
      id, codigo_anonimo, nombre_completo, rol, acceso_activo
    ) values (
      new.id,
      'DOC-' || upper(replace(substring(new.id::text from 1 for 8), '-', '')),
      coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Docente'),
      lower(new.raw_user_meta_data->>'rol'),
      true
    );
    return new;
  end if;

  -- Estudiante sin código: entra a la plataforma y se une a un salón más adelante.
  if v_codigo = '' then
    insert into public.perfiles (
      id, codigo_anonimo, nombre_completo, rol, acceso_activo
    ) values (
      new.id,
      'EST-' || upper(substring(replace(new.id::text, '-', '') from 1 for 12)),
      coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Estudiante'),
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
    coalesce(nullif(trim(new.raw_user_meta_data->>'nombre_completo'), ''), 'Estudiante'),
    'estudiante',
    v_salon.grado,
    v_salon.letra,
    v_salon.id,
    v_item.id,
    true
  );

  return new;
end $function$;
