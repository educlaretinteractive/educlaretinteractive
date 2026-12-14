-- Títulos de liga por temporada: cada temporada reclamada da un título propio
-- (id "liga:<Liga>:<AAAA-MM>") que se puede equipar. Se validan contra
-- temporadas_ranked, no contra el catálogo.
create or replace function public.mi_inventario()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_perfil public.perfiles%rowtype;
  v_items jsonb;
  v_gastado integer;
  v_titulos jsonb;
begin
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

create or replace function public.equipar_cosmetico(p_slot text, p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
begin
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
