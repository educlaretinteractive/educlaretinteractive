-- Invalidate pre-suspension game links and passes after an account is reinstated.
alter table public.perfiles add column if not exists juegos_generacion bigint not null default 0;
alter table public.juegos_pases add column if not exists generacion bigint not null default 0;
alter table public.juegos_vinculos add column if not exists generacion bigint not null default 0;
