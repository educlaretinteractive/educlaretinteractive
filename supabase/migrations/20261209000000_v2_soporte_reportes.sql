-- Soporte: reportes de bugs enviados por estudiantes y docentes.
--
-- * Cada usuario autenticado puede INSERTAR su reporte y leer solo los suyos;
--   es_admin() lee todos. Nadie edita ni borra desde la app.
-- * Límite de 5 reportes por usuario y hora (anti-spam).
-- * Cada INSERT dispara un webhook (pg_net) a la Edge Function
--   `enviar-reporte-soporte`, que manda el correo. Si el webhook falla, el
--   reporte se guarda igual: el envío nunca bloquea al usuario.
-- La revisión de lenguaje ofensivo se hace en la ruta /api/soporte (cliente y
-- servidor); la tabla solo impone formas y longitudes.

create extension if not exists pg_net with schema extensions;

create table if not exists public.reportes_soporte (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre_usuario text not null default '' check (char_length(nombre_usuario) <= 120),
  correo_usuario text not null default '' check (char_length(correo_usuario) <= 254),
  rol text not null default '' check (char_length(rol) <= 20),
  titulo text not null check (char_length(titulo) between 5 and 120),
  categoria text not null check (categoria in (
    'inicio_sesion', 'camino', 'practica', 'ranked', 'tienda', 'tareas',
    'perfil', 'configuracion', 'docente', 'otro'
  )),
  descripcion text not null check (char_length(descripcion) between 10 and 2000),
  pasos text not null default '' check (char_length(pasos) <= 2000),
  ruta text not null default '' check (char_length(ruta) <= 300),
  agente text not null default '' check (char_length(agente) <= 300),
  creado_en timestamptz not null default now(),
  correo_enviado_en timestamptz,
  correo_error text
);

create index if not exists reportes_soporte_usuario_idx
  on public.reportes_soporte (usuario_id, creado_en desc);

alter table public.reportes_soporte enable row level security;

drop policy if exists reportes_soporte_insertar on public.reportes_soporte;
create policy reportes_soporte_insertar on public.reportes_soporte
  for insert to authenticated
  with check (usuario_id = (select auth.uid()));

drop policy if exists reportes_soporte_leer on public.reportes_soporte;
create policy reportes_soporte_leer on public.reportes_soporte
  for select to authenticated
  using (usuario_id = (select auth.uid()) or public.es_admin());

-- Los campos de control del envío no los puede fijar el cliente.
revoke all on public.reportes_soporte from anon, authenticated;
grant select on public.reportes_soporte to authenticated;
grant insert (
  nombre_usuario, correo_usuario, rol, titulo, categoria, descripcion, pasos, ruta, agente
) on public.reportes_soporte to authenticated;

-- Límite de reportes por usuario.
create or replace function public.limitar_reportes_soporte()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if (
    select count(*) from public.reportes_soporte
    where usuario_id = new.usuario_id and creado_en > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Demasiados reportes en poco tiempo. Inténtalo más tarde.'
      using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists reportes_soporte_limite on public.reportes_soporte;
create trigger reportes_soporte_limite
  before insert on public.reportes_soporte
  for each row execute function public.limitar_reportes_soporte();

-- Webhook de INSERT → Edge Function que envía el correo. Solo manda el id; la
-- función lee el reporte con su propia clave de servicio.
create or replace function public.notificar_reporte_soporte()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  begin
    perform net.http_post(
      url := 'https://zvnglompbqyqnivbihep.supabase.co/functions/v1/enviar-reporte-soporte',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp2bmdsb21wYnF5cW5pdmJpaGVwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTY1NDEsImV4cCI6MjExMTIzMjU0MX0.N4BMs8evucjK4AwWuutqvGcgne0_qj8TPZ1TgX10QfM'
      ),
      body := jsonb_build_object('record', jsonb_build_object('id', new.id))
    );
  exception when others then
    update public.reportes_soporte
       set correo_error = left('webhook: ' || sqlerrm, 300)
     where id = new.id;
  end;
  return new;
end $$;

drop trigger if exists reportes_soporte_correo on public.reportes_soporte;
create trigger reportes_soporte_correo
  after insert on public.reportes_soporte
  for each row execute function public.notificar_reporte_soporte();

revoke all on function public.limitar_reportes_soporte() from public, anon, authenticated;
revoke all on function public.notificar_reporte_soporte() from public, anon, authenticated;
