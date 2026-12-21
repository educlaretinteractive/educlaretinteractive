create table public.tutorial_vistos (
 usuario_id uuid not null references public.perfiles(id) on delete cascade,
 version smallint not null default 2 check (version = 2),
 recorrido text not null check (recorrido in ('estudiante','docente')),
 visto_en timestamptz not null default now(),
 primary key (usuario_id, version, recorrido)
);
alter table public.tutorial_vistos enable row level security;
revoke all on public.tutorial_vistos from public, anon, authenticated;
grant select on public.tutorial_vistos to authenticated;
grant insert (usuario_id, version, recorrido) on public.tutorial_vistos to authenticated;
create policy tutorial_propio_lectura on public.tutorial_vistos for select to authenticated
 using (usuario_id = (select auth.uid()));
create policy tutorial_propio_insertar on public.tutorial_vistos for insert to authenticated
 with check (usuario_id = (select auth.uid()) and exists (
  select 1 from public.perfiles p where p.id = (select auth.uid()) and p.acceso_activo
   and ((p.rol = 'estudiante' and recorrido = 'estudiante') or (p.rol in ('docente','admin') and recorrido = 'docente'))
 ));
create function public.reclamar_tutorial(p_recorrido text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
 insert into public.tutorial_vistos (usuario_id, version, recorrido)
 values ((select auth.uid()), 2, p_recorrido)
 on conflict (usuario_id, version, recorrido) do nothing;
 return found;
end;
$$;
revoke all on function public.reclamar_tutorial(text) from public, anon, authenticated;
grant execute on function public.reclamar_tutorial(text) to authenticated;
