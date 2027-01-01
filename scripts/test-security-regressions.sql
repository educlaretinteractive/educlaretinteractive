-- Transactional regression suite: all synthetic users, codes and wallets are rolled back.
do $regression$
declare
  teacher uuid:=gen_random_uuid(); student uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); admin uuid:=gen_random_uuid();
  a public.salones%rowtype; b public.salones%rowtype; code_a uuid:=gen_random_uuid(); code_b uuid:=gen_random_uuid(); tok uuid:=gen_random_uuid();
  txt_a text; txt_b text; n integer; result jsonb; balance integer; task_id uuid; deny boolean; tests integer:=0; task public.tareas_practica%rowtype;
begin
 begin
  select * into a from public.salones order by grado,letra limit 1;
  select * into b from public.salones where grado=a.grado and id<>a.id order by letra limit 1;
  if a.id is null or b.id is null then raise exception 'Missing classroom fixture';end if;
  insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values
    (teacher,teacher||'@example.invalid','{"nombre_completo":"Docente Prueba"}','{"rol":"docente"}'),
    (admin,admin||'@example.invalid','{"nombre_completo":"Admin Prueba"}','{"rol":"admin"}'),
    (student,student||'@example.invalid','{"nombre_completo":"Estudiante Prueba"}','{}'),
    (outsider,outsider||'@example.invalid','{"nombre_completo":"Persona Prueba"}','{}');
  insert into public.salon_profesores(salon_id,profesor_id) values(a.id,teacher);
  update public.perfiles set salon_id=a.id,grado=a.grado,seccion=a.letra,diamanticos=20 where id=student;
  update public.perfiles set salon_id=b.id,grado=b.grado,seccion=b.letra where id=outsider;
  txt_a:=public.nuevo_codigo_acceso(a.grado,a.letra);txt_b:=public.nuevo_codigo_acceso(b.grado,b.letra);
  insert into public.codigos_acceso(id,codigo,salon_id,estado,creado_por) values(code_a,txt_a,a.id,'disponible',teacher),(code_b,txt_b,b.id,'disponible',admin);
  perform set_config('request.jwt.claim.sub',teacher::text,true);
  execute 'set local role authenticated';
  if not public.cuenta_activa() or not public.puede_gestionar_salon(a.id) or public.puede_gestionar_salon(b.id) then raise exception 'Teacher scope failed';end if; tests:=tests+1;
  select count(*) into n from public.listar_codigos_salon(a.grado,a.letra) where id=code_a;
  if n<>1 then raise exception 'Assigned classroom read failed'; end if;tests:=tests+1;
  select count(*) into n from public.listar_codigos_salon(b.grado,b.letra);
  if n<>0 then raise exception 'Cross-classroom read failed';end if;tests:=tests+1;
  deny:=false;begin perform public.regenerar_codigo_acceso(code_b);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Unauthorized code regeneration succeeded';end if;tests:=tests+1;
  deny:=false;begin perform public.revocar_codigo_acceso(code_b,true);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Unauthorized revocation succeeded';end if;tests:=tests+1;
  deny:=false;begin perform public.generar_codigos_acceso(b.grado,b.letra,1);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Unauthorized code creation succeeded';end if;tests:=tests+1;
  deny:=false;begin perform public.asignarme_salon(b.grado,b.letra);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Unauthorized self-assignment succeeded';end if;tests:=tests+1;
  task_id:=public.crear_tarea_practica('Prueba temporal','', '[{"habilidad":"reading","item":"test-item"}]'::jsonb,1,now()+interval '1 day','grado',null,a.grado,'{}'::uuid[]);
  execute 'reset role';
  select * into task from public.tareas_practica where id=task_id;
  if not public.tarea_es_para(task,student) or public.tarea_es_para(task,outsider) then raise exception 'Grade task scope failed';end if;tests:=tests+1;
  perform set_config('request.jwt.claim.sub',admin::text,true);
  if not public.puede_gestionar_salon(b.id) then raise exception 'Admin scope failed';end if;tests:=tests+1;
  insert into public.juegos_vinculos(token,usuario_id) values(tok,student);
  perform set_config('request.jwt.claim.sub',student::text,true);
  execute 'set local role authenticated';
  result:=public.juegos_mover(tok,gen_random_uuid(),10,'partida');
  if (result->>'aplicado')::integer<>0 then raise exception 'Unverified mint succeeded';end if;tests:=tests+1;
  result:=public.juegos_mover(tok,gen_random_uuid(),10,'partida');
  if (result->>'aplicado')::integer<>0 then raise exception 'Repeated unverified mint succeeded';end if;tests:=tests+1;
  execute 'reset role';
  select diamanticos into balance from public.perfiles where id=student;
  if balance<>20 then raise exception 'Shared wallet balance changed';end if;tests:=tests+1;
  update public.perfiles set acceso_activo=false where id=student;
  execute 'set local role authenticated';
  if public.cuenta_activa() then raise exception 'Suspended account deemed active';end if;tests:=tests+1;
  deny:=false;begin perform public.panel_ranked();exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Suspended Ranked access succeeded';end if;tests:=tests+1;
  deny:=false;begin perform public.fijar_meta_diaria(50);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Suspended preference mutation succeeded';end if;tests:=tests+1;
  deny:=false;begin perform public.activar_codigo_para_usuario(txt_a);exception when insufficient_privilege then deny:=true;end;
  if not deny then raise exception 'Suspended account reactivation succeeded';end if;tests:=tests+1;
  select count(*) into n from public.modulos;
  if n<>0 then raise exception 'Suspended account table read succeeded';end if;tests:=tests+1;
  execute 'reset role';
  deny:=false;begin insert into auth.users(id,email,raw_user_meta_data,raw_app_meta_data) values(gen_random_uuid(),gen_random_uuid()||'@example.invalid','{"nombre_completo":"123"}','{}');exception when invalid_parameter_value then deny:=true;end;
  if not deny then raise exception 'Invalid signup metadata accepted';end if;tests:=tests+1;
  raise exception using errcode='PZ001',message='Rollback synthetic security fixtures';
 exception when sqlstate 'PZ001' then
  execute 'reset role';
  raise notice 'Security regression checks passed: %',tests;
 end;
 if tests<>18 then raise exception 'Expected 18 successful assertions, got %',tests;end if;
 perform set_config('request.jwt.claim.sub','',true);
end $regression$;
select '18 security regression checks passed; synthetic fixtures rolled back' as result;