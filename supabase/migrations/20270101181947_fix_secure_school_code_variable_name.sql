create or replace function public.nuevo_codigo_acceso(p_grado integer,p_letra text)
returns text language plpgsql security definer set search_path='' as $$
declare
 alfabeto constant text:='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 bytes bytea; sufijo text; v_codigo text; i integer;
begin
 perform pg_advisory_xact_lock(hashtextextended('school-code-issue:'||p_grado::text||upper(p_letra),0));
 loop
  bytes:=extensions.gen_random_bytes(5);sufijo:='';
  for i in 0..4 loop
   sufijo:=sufijo||substr(alfabeto,1+mod(get_byte(bytes,i),length(alfabeto)),1);
  end loop;
  v_codigo:='CLR-'||p_grado::text||upper(p_letra)||'-'||sufijo;
  exit when not exists(select 1 from public.codigos_acceso ca where ca.codigo=v_codigo);
 end loop;
 return v_codigo;
end $$;
revoke all on function public.nuevo_codigo_acceso(integer,text) from public,anon,authenticated;
