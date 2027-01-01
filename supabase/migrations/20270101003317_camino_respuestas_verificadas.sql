-- Answer receipts are owned by the server; raw answers never enter this table.
create table if not exists integridad_control.camino_respuestas(
 usuario uuid not null references public.perfiles(id) on delete cascade,
 seccion text not null, semilla bigint not null, posicion integer not null check(posicion between 0 and 15),
 nota integer not null check(nota between -1 and 1), creado timestamptz not null default now(),
 primary key(usuario,seccion,semilla,posicion)
);
create table if not exists integridad_control.camino_finalizaciones(
 usuario uuid not null references public.perfiles(id) on delete cascade,
 seccion text not null, semilla bigint not null, resultado jsonb not null, creado timestamptz not null default now(),
 primary key(usuario,seccion,semilla)
);
alter table integridad_control.camino_respuestas enable row level security;
alter table integridad_control.camino_finalizaciones enable row level security;
revoke all on integridad_control.camino_respuestas,integridad_control.camino_finalizaciones from public,anon,authenticated;

create or replace function public.camino_guardar_verificado(p_usuario uuid,p_seccion text,p_semilla bigint,p_notas jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare n jsonb; i integer; v integer;
begin
 if p_usuario is null or not exists(select 1 from public.perfiles where id=p_usuario and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible'; end if;
 if p_seccion is null or p_seccion !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' or p_semilla is null or p_semilla<0 or p_semilla>9007199254740991 or p_notas is null or jsonb_typeof(p_notas)<>'array' then raise exception 'Intento no válido';end if;
 if jsonb_array_length(p_notas) not between 1 and 16 then raise exception 'Intento no válido';end if;
 perform pg_advisory_xact_lock(hashtextextended('camino-player:'||p_usuario::text,0));
 if not integridad_control.seccion_disponible(p_usuario,p_seccion) then raise exception 'Sección bloqueada';end if;
 if not exists(select 1 from integridad_control.camino_finalizaciones where usuario=p_usuario and seccion=p_seccion and semilla=p_semilla) then
  for n in select value from jsonb_array_elements(p_notas) loop
   i:=(n->>'posicion')::integer; v:=(n->>'nota')::integer;
   if i is null or i not between 0 and 15 or v is null or v not between -1 and 1 then raise exception 'Respuesta no válida';end if;
   insert into integridad_control.camino_respuestas(usuario,seccion,semilla,posicion,nota) values(p_usuario,p_seccion,p_semilla,i,v) on conflict do nothing;
  end loop;
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('posicion',posicion,'nota',nota) order by posicion) from integridad_control.camino_respuestas where usuario=p_usuario and seccion=p_seccion and semilla=p_semilla),'[]'::jsonb);
end $fn$;
revoke all on function public.camino_guardar_verificado(uuid,text,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.camino_guardar_verificado(uuid,text,bigint,jsonb) to service_role;

create or replace function public.camino_estado_verificado(p_seccion text,p_semilla bigint)
returns jsonb language plpgsql stable security definer set search_path to '' as $fn$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 return coalesce((select jsonb_agg(jsonb_build_object('posicion',posicion,'nota',nota) order by posicion) from integridad_control.camino_respuestas where usuario=u and seccion=p_seccion and semilla=p_semilla),'[]'::jsonb);
end $fn$;
revoke all on function public.camino_estado_verificado(text,bigint) from public,anon;
grant execute on function public.camino_estado_verificado(text,bigint) to authenticated;

create or replace function public.camino_finalizar_verificado(p_seccion text,p_semilla bigint)
returns jsonb language plpgsql security definer set search_path to '' as $fn$
declare u uuid:=auth.uid(); r jsonb; n integer; a integer; t integer; p public.perfiles%rowtype;
begin
 if u is null or not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then raise exception 'Acceso no disponible';end if;
 if p_seccion is null or p_seccion !~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$' or p_semilla is null then raise exception 'Intento no válido';end if;
 perform pg_advisory_xact_lock(hashtextextended('camino-player:'||u::text,0));
 select resultado into r from integridad_control.camino_finalizaciones where usuario=u and seccion=p_seccion and semilla=p_semilla;
 if found then
  select * into p from public.perfiles where id=u;
  return r||jsonb_build_object('es_nueva',false,'xp_ganado',0,'diamanticos_ganados',0,'congelante_usado',false,'xp_total',p.xp_total,'nivel',p.nivel,'racha_dias',p.racha_dias,'diamanticos_total',p.diamanticos,'congelantes_racha',p.congelantes_racha,'secciones_completadas',coalesce((select jsonb_agg(seccion_id order by seccion_id) from public.secciones_extendidas where usuario_id=u),'[]'::jsonb));
 end if;
 select count(*),count(*) filter(where nota=1),count(*) filter(where nota<>-1) into n,a,t from integridad_control.camino_respuestas where usuario=u and seccion=p_seccion and semilla=p_semilla;
 if n<>16 then return jsonb_build_object('error','respuestas_pendientes','recibidas',n);end if;
 if a<1 or t-a>4 then return jsonb_build_object('error','sin_vidas','aciertos',a,'total',t);end if;
 if exists(select 1 from public.lecciones_en_curso where usuario_id=u and seccion_id=p_seccion and semilla<>p_semilla) then return jsonb_build_object('error','intento_cambiado');end if;
 r:=public.registrar_seccion_extendida(p_seccion,a,t,0)||jsonb_build_object('aciertos_verificados',a,'total_verificado',t);
 insert into integridad_control.camino_finalizaciones(usuario,seccion,semilla,resultado) values(u,p_seccion,p_semilla,r);
 return r;
end $fn$;
revoke all on function public.camino_finalizar_verificado(text,bigint) from public,anon;
grant execute on function public.camino_finalizar_verificado(text,bigint) to authenticated;
