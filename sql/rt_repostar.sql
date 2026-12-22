-- rt_repostar - definicion sacada de Supabase el 2026-12-22

CREATE OR REPLACE FUNCTION public.rt_repostar(p_litros numeric, p_nodo_codigo text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_precio_litro numeric := 1.45;
  v_total bigint;
  v_dueno_id uuid;
  v_comision bigint := 0;
  v_apodo text;
  v_saldo bigint;
begin
  if v_user_id is null then raise exception 'No autenticado'; end if;
  if p_litros is null or p_litros <= 0 or p_litros > 2000 then
    raise exception 'Cantidad de litros no valida';
  end if;

  v_total := round(p_litros * v_precio_litro);
  select apodo into v_apodo from public.rt_pilotos where id = v_user_id;

  perform set_config('rutavoy.permitir_bajada_saldo', '1', true);
  update public.rt_pilotos
     set saldo = greatest(0, coalesce(saldo,0) - v_total)
   where id = v_user_id
   returning saldo into v_saldo;
  if not found then raise exception 'Piloto no encontrado'; end if;

  if p_nodo_codigo is not null then
    select dueno_id into v_dueno_id from public.rt_nodos where codigo = p_nodo_codigo;
    if v_dueno_id is not null and v_dueno_id <> v_user_id then
      v_comision := round(v_total * 0.25);
      update public.rt_pilotos set saldo = coalesce(saldo,0) + v_comision where id = v_dueno_id;
    end if;
  end if;

  insert into public.rt_repostajes (piloto_id, piloto_apodo, litros, coste_total, gasolinera_codigo, dueno_id, pago_dueno)
  values (v_user_id, v_apodo, p_litros, v_total, p_nodo_codigo, v_dueno_id, v_comision);

  return json_build_object('ok', true, 'litros', p_litros, 'coste', v_total, 'comision', v_comision, 'saldo', v_saldo);
end;
$function$;

revoke all on function public.rt_repostar(numeric, text) from public, anon;
grant execute on function public.rt_repostar(numeric, text) to authenticated;
