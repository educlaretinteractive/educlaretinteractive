-- Run after migrations. Synthetic fixtures roll back.
begin;
do $t$
declare u uuid:='5bc312ff-69fd-44fb-8aa3-82054b0d1d10'; pase uuid; pendiente uuid; viejo uuid; nuevo uuid; saldo int;
begin
 insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) values
 (u,'00000000-0000-0000-0000-000000000000','authenticated','authenticated','lifecycle-qa-a@example.invalid',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"nombre_completo":"Prueba Seguridad"}');
 update public.perfiles set diamanticos=27 where id=u;
 perform set_config('request.jwt.claim.sub',u::text,true);
 pase:=public.juegos_crear_pase(); viejo:=(public.juegos_canjear_pase(pase)->>'token')::uuid;
 pendiente:=public.juegos_crear_pase();
 if (public.juegos_estado(viejo)->>'diamanticos')::int<>27 then raise exception 'Initial game state unexpected';end if;
 update public.perfiles set acceso_activo=false where id=u;
 begin perform public.juegos_estado(viejo);raise exception 'Suspended token accepted';exception when others then if sqlerrm<>'Vínculo no válido o caducado' then raise;end if;end;
 begin perform public.juegos_canjear_pase(pendiente);raise exception 'Suspended pass accepted';exception when others then if sqlerrm<>'Pase no válido o caducado' then raise;end if;end;
 update public.perfiles set acceso_activo=true where id=u;
 begin perform public.juegos_estado(viejo);raise exception 'Old token resurrected';exception when others then if sqlerrm<>'Vínculo no válido o caducado' then raise;end if;end;
 begin perform public.juegos_canjear_pase(pendiente);raise exception 'Old pass resurrected';exception when others then if sqlerrm<>'Pase no válido o caducado' then raise;end if;end;
 pase:=public.juegos_crear_pase();nuevo:=(public.juegos_canjear_pase(pase)->>'token')::uuid;
 if nuevo is null or nuevo=viejo or (public.juegos_estado(nuevo)->>'diamanticos')::int<>27 then raise exception 'New link failed or balance changed';end if;
 if (select juegos_generacion from public.perfiles where id=u)<>1 then raise exception 'Generation mismatch';end if;
 update public.perfiles set rol='docente' where id=u;
 begin perform public.juegos_estado(nuevo);raise exception 'Old role link accepted';exception when others then if sqlerrm<>'Vínculo no válido o caducado' then raise;end if;end;
 if (select diamanticos from public.perfiles where id=u)<>27 then raise exception 'Balance changed';end if;
end $t$;
select 'PASS: 9 game-link lifecycle checks' as result;
rollback;
