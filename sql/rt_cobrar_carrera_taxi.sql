-- rt_cobrar_carrera_taxi - definicion sacada de Supabase el 2026-12-22

CREATE OR REPLACE FUNCTION public.rt_cobrar_carrera_taxi(p_pago integer, p_dest_x double precision DEFAULT NULL::double precision, p_dest_y double precision DEFAULT NULL::double precision, p_destino_txt text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_saldo numeric;
  v_dueno_id uuid;
  v_dueno_apodo text;
  v_comision integer := 0;
begin
  if v_uid is null then
    raise exception 'Sesion no valida';
  end if;
  if p_pago is null or p_pago <= 0 or p_pago > 10000 then
    raise exception 'Pago de carrera no valido';
  end if;

  update public.rt_pilotos
     set saldo = coalesce(saldo, 0) + p_pago
   where id = v_uid
   returning saldo into v_saldo;

  if not found then
    raise exception 'Piloto no encontrado';
  end if;

  if p_dest_x is not null and p_dest_y is not null then
    select n.dueno_id, p.apodo
      into v_dueno_id, v_dueno_apodo
      from public.rt_nodos n
      left join public.rt_pilotos p on p.id = n.dueno_id
     where n.dueno_id is not null
       and n.dueno_id <> v_uid
       and ((n.x - p_dest_x) ^ 2 + (n.y - p_dest_y) ^ 2) <= 623000
     order by ((n.x - p_dest_x) ^ 2 + (n.y - p_dest_y) ^ 2) asc
     limit 1;

    if v_dueno_id is not null then
      v_comision := greatest(15, round(p_pago * 0.20));
      update public.rt_pilotos
         set saldo = coalesce(saldo, 0) + v_comision
       where id = v_dueno_id;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'saldo', v_saldo,
    'pago', p_pago,
    'comision', v_comision,
    'dueno_apodo', v_dueno_apodo,
    'destino', p_destino_txt
  );
end;
$function$;

revoke all on function public.rt_cobrar_carrera_taxi(integer, double precision, double precision, text) from public, anon;
grant execute on function public.rt_cobrar_carrera_taxi(integer, double precision, double precision, text) to authenticated;
