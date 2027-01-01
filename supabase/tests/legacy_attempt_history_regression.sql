-- Run in a privileged SQL session after the migration. All synthetic fixtures roll back.
begin;
insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
values ('c308a5b4-5ab2-4ce8-83bc-81052a13dc51','00000000-0000-0000-0000-000000000000','authenticated','authenticated','security-regression-camino-20270101@example.invalid',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"nombre_completo":"Prueba de seguridad"}');
update public.perfiles set rol='estudiante',acceso_activo=true where id='c308a5b4-5ab2-4ce8-83bc-81052a13dc51';
insert into public.modulos(id,titulo,tema_gramatical,tipo) values ('5c52bb23-81a9-4466-8e90-5da47849c2f1','Fixture QA','Fixture','practica_libre');
insert into public.ejercicios(id,modulo_id,pregunta,opciones,respuesta_correcta,explicacion_error,xp_recompensa)
values ('450af387-7d57-4935-bbee-58bf607fa9f2','5c52bb23-81a9-4466-8e90-5da47849c2f1','Fixture?','["yes","no"]','yes','Fixture',10);
insert into public.intentos(usuario_id,ejercicio_id,es_correcto)
select 'c308a5b4-5ab2-4ce8-83bc-81052a13dc51','450af387-7d57-4935-bbee-58bf607fa9f2',true from generate_series(1,119);
insert into public.respuestas_camino(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado)
select 'c308a5b4-5ab2-4ce8-83bc-81052a13dc51','e1-s01',i,0,'{}'::jsonb,'correcta' from generate_series(1,4095) i;
select set_config('request.jwt.claim.sub','c308a5b4-5ab2-4ce8-83bc-81052a13dc51',true);
set local role authenticated;
do $test$
declare u uuid:='c308a5b4-5ab2-4ce8-83bc-81052a13dc51'; e uuid:='450af387-7d57-4935-bbee-58bf607fa9f2'; r jsonb;
begin
 r:=public.registrar_intento(e,'yes',false);
 if r->>'es_correcto'<>'true' then raise exception 'Normal exercise failed';end if;
 begin perform public.registrar_intento(e,'yes',false); raise exception 'Rate limit failed';
 exception when others then if sqlerrm not like 'Demasiados intentos.%' then raise;end if;end;
 if (select count(*) from public.intentos where usuario_id=u)<>120 then raise exception 'Attempt count mismatch';end if;
 insert into public.respuestas_camino(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado) values(u,'e1-s01',4096,0,'{}','correcta');
 insert into public.respuestas_camino(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado) values(u,'e1-s01',4096,0,'{}','incorrecta') on conflict do nothing;
 if (select count(*) from public.respuestas_camino where usuario_id=u)<>4096 then raise exception 'Duplicate changed count';end if;
 if (select resultado from public.respuestas_camino where usuario_id=u and semilla=4096)<>'correcta' then raise exception 'Duplicate changed content';end if;
 begin insert into public.respuestas_camino(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado) values(u,'e1-s02',4097,0,'{}','correcta'); raise exception 'Locked section accepted';
 exception when insufficient_privilege then if sqlerrm<>'Sección bloqueada' then raise;end if;end;
 begin insert into public.respuestas_camino(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado) values(u,'e1-s01',4097,0,'{}','correcta'); raise exception 'History limit failed';
 exception when others then if sqlerrm<>'Límite temporal de historial alcanzado' then raise;end if;end;
 raise notice '7 regression checks passed';
end $test$;
select 'PASS: normal submission, rate cap, attempt count, history cap, duplicate count, duplicate immutability, locked section' as result;
rollback;
