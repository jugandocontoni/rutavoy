-- RUTAVOY Repartidor real: jugadores en el mapa
create table if not exists public.rt_reparto_jugadores (
  id uuid primary key default gen_random_uuid(),
  apodo text not null,
  saldo bigint not null default 0,
  nivel int not null default 1,
  vehiculo text not null default 'caminando',
  lng double precision,
  lat double precision,
  rumbo double precision,
  actualizado_at timestamptz not null default now()
);
alter table public.rt_reparto_jugadores enable row level security;
drop policy if exists rt_reparto_lectura on public.rt_reparto_jugadores;
create policy rt_reparto_lectura on public.rt_reparto_jugadores for select using (true);
drop policy if exists rt_reparto_escritura on public.rt_reparto_jugadores;
create policy rt_reparto_escritura on public.rt_reparto_jugadores for all using (true) with check (true);
