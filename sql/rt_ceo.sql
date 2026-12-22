-- RUTAVOY CEO: saldo unico seguro + partida guardada. Ejecutar en SQL Editor de Supabase.
create table if not exists public.rt_ceo_partida (
  piloto_id uuid primary key references public.rt_pilotos(id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  actualizado_at timestamptz not null default now()
);
alter table public.rt_ceo_partida enable row level security;
drop policy if exists rt_ceo_partida_propia on public.rt_ceo_partida;
create policy rt_ceo_partida_propia on public.rt_ceo_partida
  for all using (auth.uid() = piloto_id) with check (auth.uid() = piloto_id);

create or replace function public.rt_ceo_mover_saldo(p_delta bigint, p_motivo text default 'CEO')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_saldo bigint;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'error','sin sesion'); end if;
  if p_delta is null or p_delta = 0 or abs(p_delta) > 200000 then
    return jsonb_build_object('ok',false,'error','importe no valido');
  end if;
  perform set_config('rutavoy.permitir_bajada_saldo','1',true);
  update public.rt_pilotos set saldo = saldo + p_delta
   where id = auth.uid() and saldo + p_delta >= 0
  returning saldo into v_saldo;
  if v_saldo is null then return jsonb_build_object('ok',false,'error','saldo insuficiente'); end if;
  return jsonb_build_object('ok',true,'saldo',v_saldo);
end $$;
grant execute on function public.rt_ceo_mover_saldo(bigint,text) to authenticated;
