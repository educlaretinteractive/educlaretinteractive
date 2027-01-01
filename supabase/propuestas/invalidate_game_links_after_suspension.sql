-- Tested with a rollback-only fixture. NOT yet applied in production.
-- Invalidate pre-suspension game links and passes after an account is reinstated.
alter table public.perfiles add column if not exists juegos_generacion bigint not null default 0;
alter table public.juegos_pases add column if not exists generacion bigint not null default 0;
alter table public.juegos_vinculos add column if not exists generacion bigint not null default 0;
update public.perfiles set juegos_generacion=1 where not acceso_activo and juegos_generacion=0;
create or replace function integridad_control.renovar_generacion_juegos()
returns trigger language plpgsql set search_path='' as $$
begin
 if (old.acceso_activo and not new.acceso_activo) or new.rol is distinct from old.rol then
   new.juegos_generacion:=old.juegos_generacion+1;
 else
   new.juegos_generacion:=old.juegos_generacion;
 end if;
 return new;
end $$;
revoke all on function integridad_control.renovar_generacion_juegos() from public,anon,authenticated;
create trigger renovar_generacion_juegos before update of acceso_activo,rol,juegos_generacion on public.perfiles
for each row execute function integridad_control.renovar_generacion_juegos();
create or replace function public.juegos_crear_pase()
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_codigo uuid; v_gen bigint;
begin
 if v_uid is null then raise exception 'No autenticado';end if;
 perform pg_advisory_xact_lock(hashtextextended('juegos-pase:'||v_uid::text,0));
 select juegos_generacion into v_gen from public.perfiles where id=v_uid and acceso_activo;
 if not found then raise exception 'Perfil no encontrado';end if;
 delete from public.juegos_pases where usuario_id=v_uid and
  (usado or creado_en<now()-interval '10 minutes' or generacion<v_gen);
 if (select count(*) from public.juegos_pases where usuario_id=v_uid and generacion=v_gen)>=20 then
  raise exception 'Demasiados pases seguidos; espera unos minutos';
 end if;
 insert into public.juegos_pases(usuario_id,generacion) values(v_uid,v_gen) returning codigo into v_codigo;
 return v_codigo;
end $$;
create or replace function public.juegos_canjear_pase(p_codigo uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid; v_token uuid; v_gen bigint;
begin
 update public.juegos_pases jp set usado=true
 where codigo=p_codigo and not usado and creado_en>now()-interval '10 minutes'
 and exists(select 1 from public.perfiles p where p.id=jp.usuario_id and p.acceso_activo and p.juegos_generacion=jp.generacion)
 returning usuario_id,generacion into v_uid,v_gen;
 if v_uid is null then raise exception 'Pase no válido o caducado' using errcode='P0001';end if;
 perform pg_advisory_xact_lock(hashtextextended('juegos-vinculos:'||v_uid::text,0));
 insert into public.juegos_vinculos(usuario_id,generacion) values(v_uid,v_gen) returning token into v_token;
 delete from public.juegos_vinculos where usuario_id=v_uid and generacion<v_gen;
 delete from public.juegos_vinculos where usuario_id=v_uid and token in (
   select token from public.juegos_vinculos where usuario_id=v_uid and generacion=v_gen
   order by (token=v_token) desc, usado_en desc, creado_en desc, token offset 8);
 return public.juegos_estado_de(v_uid)||jsonb_build_object('token',v_token);
end $$;
create or replace function public.juegos_usuario_de(p_token uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid;
begin
 update public.juegos_vinculos jv set usado_en=now()
 where token=p_token and usado_en>now()-interval '60 days'
 and exists(select 1 from public.perfiles p where p.id=jv.usuario_id and p.acceso_activo and p.juegos_generacion=jv.generacion)
 returning usuario_id into v_uid;
 if v_uid is null then raise exception 'Vínculo no válido o caducado' using errcode='P0001';end if;
 return v_uid;
end $$;