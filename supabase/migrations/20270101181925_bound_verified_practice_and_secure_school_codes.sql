-- Prevent excessive verified practice/task receipts without breaking offline retries.
alter table integridad_control.tareas add column if not exists creado_en timestamptz not null default now();
create index if not exists practica_envios_usuario_fecha_idx on practica_control.envios(usuario,creado_en desc);
create index if not exists tareas_envios_usuario_fecha_idx on integridad_control.tareas(usuario,creado_en desc);

create or replace function integridad_control.limitar_envios_practica()
returns trigger language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); recientes bigint; diarios bigint;
begin
 if u is null then return new; end if;
 if new.usuario is distinct from u or not exists(select 1 from public.perfiles where id=u and rol='estudiante' and acceso_activo) then
  raise exception 'Acceso no disponible' using errcode='42501';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('verified-practice-receipts:'||u::text,0));
 -- The calling RPC validates the existing receipt's contents after ON CONFLICT.
 if tg_table_schema='practica_control' then
  if exists(select 1 from practica_control.envios where usuario=u and envio=new.envio) then return new;end if;
 elsif tg_table_schema='integridad_control' then
  if exists(select 1 from integridad_control.tareas where usuario=u and envio=new.envio) then return new;end if;
 else raise exception 'Tabla no válida';
 end if;
 select count(*) filter(where creado_en>now()-interval '1 minute'),count(*) into recientes,diarios
 from (
   select creado_en from practica_control.envios where usuario=u and creado_en>now()-interval '24 hours'
   union all
   select creado_en from integridad_control.tareas where usuario=u and creado_en>now()-interval '24 hours'
 ) s;
 if recientes>=240 or diarios>=4096 then raise exception 'Límite temporal de respuestas de práctica alcanzado';end if;
 new.creado_en:=now();
 return new;
end $$;
revoke all on function integridad_control.limitar_envios_practica() from public,anon,authenticated;
create trigger limitar_envios_practica before insert on practica_control.envios
for each row execute function integridad_control.limitar_envios_practica();
create trigger limitar_envios_tareas before insert on integridad_control.tareas
for each row execute function integridad_control.limitar_envios_practica();

-- Preserve the familiar five-character code format while using secure random bytes.
create or replace function public.nuevo_codigo_acceso(p_grado integer,p_letra text)
returns text language plpgsql security definer set search_path='' as $$
declare
 alfabeto constant text:='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 bytes bytea; sufijo text; codigo text; i integer;
begin
 perform pg_advisory_xact_lock(hashtextextended('school-code-issue:'||p_grado::text||upper(p_letra),0));
 loop
  bytes:=extensions.gen_random_bytes(5);sufijo:='';
  for i in 0..4 loop
   sufijo:=sufijo||substr(alfabeto,1+mod(get_byte(bytes,i),length(alfabeto)),1);
  end loop;
  codigo:='CLR-'||p_grado::text||upper(p_letra)||'-'||sufijo;
  exit when not exists(select 1 from public.codigos_acceso ca where ca.codigo=codigo);
 end loop;
 return codigo;
end $$;
revoke all on function public.nuevo_codigo_acceso(integer,text) from public,anon,authenticated;
