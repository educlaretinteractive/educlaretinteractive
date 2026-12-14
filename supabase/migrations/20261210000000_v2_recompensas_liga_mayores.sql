-- Recompensas de temporada más generosas en las ligas altas: más Diamanticos,
-- congelantes de racha y un título nuevo para Oro. Solo afecta a temporadas
-- aún sin reclamar; las ya reclamadas no se tocan.
insert into public.catalogo_tienda (id, nombre, categoria, precio, consumible, slot, racha_requerida, en_venta)
values ('titulo-temporada-oro', 'Oro de temporada', 'titulo', 0, false, 'titulo', null, false)
on conflict (id) do nothing;

create or replace function public.reclamar_recompensas_temporada()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  t record;
  v_liga text;
  v_diamanticos integer := 0;
  v_congelantes integer := 0;
  v_items text[] := array[]::text[];
  v_temporadas jsonb := '[]'::jsonb;
begin
  if v_uid is null then raise exception 'No autenticado'; end if;
  for t in
    select * from public.temporadas_ranked
     where usuario_id = v_uid and reclamada_en is null and temporada < public.temporada_actual()
     order by temporada
     for update
  loop
    v_liga := public.rango_por_rp(t.rp_max);
    v_diamanticos := v_diamanticos + case v_liga
      when 'Bronce' then 5 when 'Plata' then 20 when 'Oro' then 50 when 'Platino' then 120 else 250 end;
    v_congelantes := v_congelantes + case v_liga
      when 'Oro' then 1 when 'Platino' then 2 when 'Diamante' then 3 else 0 end;
    if v_liga in ('Oro', 'Platino', 'Diamante') then
      v_items := array_append(v_items, 'titulo-temporada-oro'::text);
    end if;
    if v_liga in ('Platino', 'Diamante') then
      v_items := array_append(v_items, 'titulo-temporada-elite'::text);
    end if;
    if v_liga = 'Diamante' then
      v_items := array_append(v_items, 'titulo-temporada-diamante'::text);
      v_items := array_append(v_items, 'marco-campeon'::text);
    end if;
    update public.temporadas_ranked set reclamada_en = now()
     where usuario_id = v_uid and temporada = t.temporada;
    v_temporadas := v_temporadas || jsonb_build_object('temporada', t.temporada, 'liga', v_liga);
  end loop;

  if v_diamanticos > 0 or v_congelantes > 0 then
    update public.perfiles
       set diamanticos = diamanticos + v_diamanticos,
           congelantes_racha = congelantes_racha + v_congelantes
     where id = v_uid;
  end if;
  if array_length(v_items, 1) > 0 then
    insert into public.inventario_items (usuario_id, item_id)
    select v_uid, i from unnest(v_items) i
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'temporadas', v_temporadas,
    'diamanticos', v_diamanticos,
    'congelantes', v_congelantes,
    'items', to_jsonb(v_items)
  );
end
$function$;
