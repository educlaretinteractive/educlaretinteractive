create table if not exists public.respuestas_camino (
 usuario_id uuid not null references public.perfiles(id) on delete cascade,
 seccion_id text not null check(seccion_id ~ '^e[1-8]-s(0[1-9]|[1-4][0-9]|50)$'),
 semilla bigint not null check(semilla between 0 and 9007199254740991),
 posicion smallint not null check(posicion between 0 and 15),
 ejercicio jsonb not null check(jsonb_typeof(ejercicio)='object' and octet_length(ejercicio::text)<16000),
 resultado text not null check(resultado in ('correcta','incorrecta','omitida')),
 respuesta text check(length(respuesta)<=1000),
 fecha timestamptz not null default now(),
 revisiones integer not null default 0 check(revisiones between 0 and 1000),
 proximo_repaso timestamptz not null default now(),
 primary key(usuario_id,seccion_id,semilla,posicion)
);
alter table public.respuestas_camino enable row level security;
revoke all on public.respuestas_camino from public, anon, authenticated;
grant select, insert on public.respuestas_camino to authenticated;
revoke insert on public.respuestas_camino from authenticated;
grant insert(usuario_id,seccion_id,semilla,posicion,ejercicio,resultado,respuesta) on public.respuestas_camino to authenticated;
grant update(revisiones,proximo_repaso) on public.respuestas_camino to authenticated;
create policy camino_respuestas_propias on public.respuestas_camino for select to authenticated using (usuario_id=(select auth.uid()));
create policy camino_respuestas_insertar on public.respuestas_camino for insert to authenticated with check(usuario_id=(select auth.uid()) and exists(select 1 from public.perfiles p where p.id=(select auth.uid()) and p.rol='estudiante' and p.acceso_activo));
create policy camino_repaso_propio on public.respuestas_camino for update to authenticated using(usuario_id=(select auth.uid()) and resultado='incorrecta') with check(usuario_id=(select auth.uid()) and resultado='incorrecta');
create index respuestas_camino_repaso_idx on public.respuestas_camino(usuario_id,proximo_repaso) where resultado='incorrecta';

create or replace function curso_interno.resumen_integrado()
returns jsonb language sql stable security definer set search_path='' as $$
 with permitidos as (
 select p.id,p.codigo_anonimo,p.xp_total,p.ultima_practica,coalesce(s.nombre,'Sin salón') aula
 from public.perfiles p left join public.salones s on s.id=p.salon_id
 where p.rol='estudiante' and p.acceso_activo and (select auth.uid()) is not null
 and (public.es_admin() or (public.es_docente() and exists(select 1 from public.salon_profesores sp where sp.salon_id=p.salon_id and sp.profesor_id=(select auth.uid()))))
 ),  camino as (
 select se.usuario_id,count(*) secciones,sum(se.total) total,sum(least(se.aciertos,se.total)) aciertos
 from public.secciones_extendidas se join permitidos p on p.id=se.usuario_id group by se.usuario_id
 ), detalle as (
 select r.usuario_id,r.seccion_id,count(*) filter(where r.resultado<>'omitida') total,count(*) filter(where r.resultado='correcta') aciertos
 from public.respuestas_camino r join permitidos p on p.id=r.usuario_id group by r.usuario_id,r.seccion_id
 ), modulo as (
 select i.usuario_id,count(*) total,count(*) filter(where i.es_correcto) aciertos from public.intentos i join permitidos p on p.id=i.usuario_id group by i.usuario_id
 ), practica as (
 select i.usuario_id,sum(i.aciertos+i.fallos) total,sum(i.aciertos) aciertos from public.practica_items i join permitidos p on p.id=i.usuario_id group by i.usuario_id
 ), tareas as (
 select r.usuario_id,count(*) total,count(*) filter(where r.correcta) aciertos from public.tareas_practica_respuestas r join permitidos p on p.id=r.usuario_id group by r.usuario_id
 ), habilidades as (
 select i.usuario_id,i.habilidad,sum(i.aciertos+i.fallos) total,sum(i.aciertos) aciertos from public.practica_items i join permitidos p on p.id=i.usuario_id group by i.usuario_id,i.habilidad
 )
 select coalesce(jsonb_agg(jsonb_build_object('codigo',p.codigo_anonimo,'salon',p.aula,'xp',p.xp_total,'ultima',p.ultima_practica,
 'secciones',coalesce(c.secciones,0),'camino',jsonb_build_object('total',coalesce(c.total,0),'aciertos',coalesce(c.aciertos,0)),
 'modulos',jsonb_build_object('total',coalesce(m.total,0),'aciertos',coalesce(m.aciertos,0)),
 'practica',jsonb_build_object('total',coalesce(pr.total,0),'aciertos',coalesce(pr.aciertos,0)),
 'tareas',jsonb_build_object('total',coalesce(t.total,0),'aciertos',coalesce(t.aciertos,0)),
 'temas',coalesce((select jsonb_agg(jsonb_build_object('id',d.seccion_id,'total',d.total,'aciertos',d.aciertos)) from detalle d where d.usuario_id=p.id),'[]'::jsonb),
 'habilidades',coalesce((select jsonb_agg(jsonb_build_object('id',h.habilidad,'total',h.total,'aciertos',h.aciertos)) from habilidades h where h.usuario_id=p.id),'[]'::jsonb)
 ) order by p.aula,p.codigo_anonimo),'[]'::jsonb)
 from permitidos p left join camino c on c.usuario_id=p.id left join modulo m on m.usuario_id=p.id left join practica pr on pr.usuario_id=p.id left join tareas t on t.usuario_id=p.id
$$;
revoke all on function curso_interno.resumen_integrado() from public,anon,authenticated;
grant execute on function curso_interno.resumen_integrado() to authenticated;
create or replace function public.resumen_integrado_docente() returns jsonb language sql stable security invoker set search_path='' as $$select curso_interno.resumen_integrado()$$;
revoke all on function public.resumen_integrado_docente() from public,anon,authenticated;
grant execute on function public.resumen_integrado_docente() to authenticated;
