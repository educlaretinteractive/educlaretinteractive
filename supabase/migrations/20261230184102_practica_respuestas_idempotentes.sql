create schema if not exists practica_control;
revoke all on schema practica_control from public,anon,authenticated;
create table practica_control.envios (
 usuario uuid not null references auth.users(id) on delete cascade,
 envio uuid not null,
 habilidad text not null,
 item_id text not null,
 correcta boolean not null,
 creado_en timestamptz not null default now(),
 primary key(usuario,envio)
);
alter table practica_control.envios enable row level security;
revoke all on practica_control.envios from public,anon,authenticated;
create or replace function public.registrar_respuesta_practica_v2(p_usuario uuid,p_envio uuid,p_habilidad text,p_item_id text,p_correcta boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n int;
begin
 if u is null or p_usuario is distinct from u or p_envio is null then raise exception 'Sesión no válida'; end if;
 if p_habilidad is null or p_habilidad not in ('listening','reading','writing','speaking','gramatica') or p_item_id is null or p_item_id !~ '^[a-z0-9:_-]{3,60}$' or p_correcta is null then raise exception 'Respuesta de práctica no válida'; end if;
 insert into practica_control.envios(usuario,envio,habilidad,item_id,correcta) values(u,p_envio,p_habilidad,p_item_id,p_correcta) on conflict(usuario,envio) do nothing;
 get diagnostics n=row_count;
 if n=1 then
   perform public.registrar_respuesta_practica(p_habilidad,p_item_id,p_correcta);
 elsif not exists(select 1 from practica_control.envios where usuario=u and envio=p_envio and habilidad=p_habilidad and item_id=p_item_id and correcta=p_correcta) then
   raise exception 'Identificador de respuesta ya utilizado';
 end if;
 return true;
end $$;
revoke all on function public.registrar_respuesta_practica_v2(uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.registrar_respuesta_practica_v2(uuid,uuid,text,text,boolean) to authenticated;
