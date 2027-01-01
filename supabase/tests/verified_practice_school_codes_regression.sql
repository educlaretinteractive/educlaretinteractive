-- Execute as a privileged SQL session after migrations. All fixture writes roll back.
begin;
insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) values
('27dcbb40-15bb-42ed-9c91-a338ca14a7b0','00000000-0000-0000-0000-000000000000','authenticated','authenticated','practice-qa-student@example.invalid',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"nombre_completo":"Prueba de práctica"}'),
('73de12a6-e9a5-4aa8-9150-37693affb4e1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','practice-qa-admin@example.invalid',now(),now(),now(),'{"provider":"email","providers":["email"]}','{"nombre_completo":"Prueba de docente"}');
update public.perfiles set rol='estudiante',acceso_activo=true,salon_id=(select id from public.salones order by id limit 1) where id='27dcbb40-15bb-42ed-9c91-a338ca14a7b0';
update public.perfiles set rol='admin',acceso_activo=true where id='73de12a6-e9a5-4aa8-9150-37693affb4e1';
insert into public.tareas_practica(id,docente_id,titulo,items,meta,fecha_limite,destino,estudiantes)
values('27dcbb40-15bb-42ed-9c91-a338ca14a7b2','73de12a6-e9a5-4aa8-9150-37693affb4e1','Prueba de práctica','[{"habilidad":"reading","item":"fixture-item"}]',1,now()+interval '1 day','estudiantes',array['27dcbb40-15bb-42ed-9c91-a338ca14a7b0'::uuid]);
insert into practica_control.envios(usuario,envio,habilidad,item_id,correcta)
select '27dcbb40-15bb-42ed-9c91-a338ca14a7b0',gen_random_uuid(),'reading','fixture-item',true from generate_series(1,238);
set local role service_role;
do $t$ declare
 u uuid:='27dcbb40-15bb-42ed-9c91-a338ca14a7b0'; t uuid:='27dcbb40-15bb-42ed-9c91-a338ca14a7b2';
 a uuid:='27dcbb40-15bb-42ed-9c91-a338ca14a7b3'; b uuid:='27dcbb40-15bb-42ed-9c91-a338ca14a7b4';
begin
 if not public.registrar_practica_verificada(u,a,null,'reading','fixture-item',true) then raise exception 'Normal practice rejected';end if;
 if not public.registrar_practica_verificada(u,b,t,'reading','fixture-item',true) then raise exception 'Normal task rejected';end if;
 if not public.registrar_practica_verificada(u,a,null,'reading','fixture-item',true) then raise exception 'Duplicate practice rejected';end if;
 if not public.registrar_practica_verificada(u,b,t,'reading','fixture-item',true) then raise exception 'Duplicate task rejected';end if;
 begin perform public.registrar_practica_verificada(u,a,null,'reading','fixture-item',false);raise exception 'Conflicting receipt accepted';
 exception when others then if sqlerrm<>'Identificador de respuesta ya utilizado' then raise;end if;end;
 begin perform public.registrar_practica_verificada(u,gen_random_uuid(),null,'reading','fixture-item',true);raise exception 'Practice limit failed';
 exception when others then if sqlerrm<>'Límite temporal de respuestas de práctica alcanzado' then raise;end if;end;
 begin perform public.registrar_practica_verificada(u,gen_random_uuid(),t,'reading','fixture-item',true);raise exception 'Task limit failed';
 exception when others then if sqlerrm<>'Límite temporal de respuestas de práctica alcanzado' then raise;end if;end;
end $t$;
reset role;
do $t$ begin
 if (select count(*) from practica_control.envios where usuario='27dcbb40-15bb-42ed-9c91-a338ca14a7b0')<>239 then raise exception 'Practice receipt count mismatch';end if;
 if (select count(*) from integridad_control.tareas where usuario='27dcbb40-15bb-42ed-9c91-a338ca14a7b0')<>1 then raise exception 'Task receipt count mismatch';end if;
 if (select aciertos from public.practica_items where usuario_id='27dcbb40-15bb-42ed-9c91-a338ca14a7b0' and habilidad='reading' and item_id='fixture-item')<>2 then raise exception 'Practice counter mismatch';end if;
end $t$;
select set_config('request.jwt.claim.sub','',true);
insert into practica_control.envios(usuario,envio,habilidad,item_id,correcta,creado_en)
select '27dcbb40-15bb-42ed-9c91-a338ca14a7b0',gen_random_uuid(),'reading','fixture-item',true,now()-interval '2 minutes' from generate_series(1,3856);
update practica_control.envios set creado_en=now()-interval '2 minutes' where usuario='27dcbb40-15bb-42ed-9c91-a338ca14a7b0';
update integridad_control.tareas set creado_en=now()-interval '2 minutes' where usuario='27dcbb40-15bb-42ed-9c91-a338ca14a7b0';
set local role service_role;
do $t$ begin
 begin perform public.registrar_practica_verificada('27dcbb40-15bb-42ed-9c91-a338ca14a7b0',gen_random_uuid(),null,'reading','fixture-item',true);raise exception 'Daily limit failed';
 exception when others then if sqlerrm<>'Límite temporal de respuestas de práctica alcanzado' then raise;end if;end;
end $t$;
reset role;
select 'PASS: 11 practice and task regression assertions including daily limit' as result;
rollback;
-- Generate sample codes only; never save or reveal them.
select count(*) generated,count(distinct c) distinct_codes,count(*) filter(where c ~ '^CLR-10A-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{5}$') format_valid from (select public.nuevo_codigo_acceso(10,'A') c from generate_series(1,100)) s;
