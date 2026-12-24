-- RUTAVOY Reparto independiente: usuarios, saldo, empresas
create table if not exists public.rt_reparto_usuarios (
  id uuid primary key default gen_random_uuid(),
  apodo text unique not null,
  email text unique not null,
  saldo bigint not null default 100000,
  nivel int not null default 1,
  vehiculo text not null default 'caminando',
  ultimo_juego timestamptz not null default now(),
  creado_at timestamptz not null default now()
);
create table if not exists public.rt_reparto_empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  dueno_id uuid references public.rt_reparto_usuarios(id),
  lng double precision not null,
  lat double precision not null,
  coste bigint not null default 35000,
  comision_pct int not null default 20,
  creada_at timestamptz not null default now()
);
alter table public.rt_reparto_usuarios enable row level security;
alter table public.rt_reparto_empresas enable row level security;
drop policy if exists rt_rep_usu_lectura on public.rt_reparto_usuarios;
create policy rt_rep_usu_lectura on public.rt_reparto_usuarios for select using (true);
drop policy if exists rt_rep_emp_lectura on public.rt_reparto_empresas;
create policy rt_rep_emp_lectura on public.rt_reparto_empresas for select using (true);
