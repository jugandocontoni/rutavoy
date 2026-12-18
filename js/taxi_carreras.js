
try { if (localStorage.getItem('rt_modo_activo') === 'taxi') localStorage.removeItem('rt_contrato_activo'); } catch (_) {}
(function () {
  const PUENTE = "http://127.0.0.1:8765";
  const ESCALA_ETS2 = 19;
  const RADIO_PARADA_M = 45;
  let carrera = null;
  let npc = null;

  function distMundo(a, b) {
    return Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y));
  }

  async function cargarParadas(sb) {
    const { data } = await sb
      .from("rt_nodos")
      .select("codigo,nombre,pais,x,y")
      .eq("cat", "PARADA_TAXI");
    return data || [];
  }

  async function leerTarifa(sb) {
    const { data } = await sb.from("rt_config").select("*").eq("id", 1).maybeSingle();
    const fija = Number(data?.tarifa_fija ?? 250);
    const porKm = Number(data?.tarifa_km ?? data?.tarifa_por_km ?? 12);
    return { fija, porKm };
  }

  async function iniciarCarrera(sb, pilotoId) {
    const tel = await fetch(`${PUENTE}/telemetry`).then((r) => r.json());
    const paradas = await cargarParadas(sb);
    if (paradas.length < 2) return null;

    const pos = { x: tel.x, y: tel.z };
    const ordenadas = [...paradas].sort((a, b) => distMundo(pos, a) - distMundo(pos, b));
    const origen = ordenadas[0];
    const conKm = ordenadas.slice(1).map((p) => ({ p, km: (distMundo(origen, p) * ESCALA_ETS2) / 1000 })); const enRango = conKm.filter((x) => x.km >= 50 && x.km <= 100).map((x) => x.p); const candidatas = enRango.length ? enRango : conKm.sort((a, b) => Math.abs(a.km - 75) - Math.abs(b.km - 75)).slice(0, 3).map((x) => x.p);
    const destino = candidatas[Math.floor(Math.random() * Math.min(8, candidatas.length))] || ordenadas[1];

    const kmGps = Math.round(((distMundo(origen, destino) * ESCALA_ETS2) / 1000) * 10) / 10;
    const { fija, porKm } = await leerTarifa(sb);
    const pagoBase = Math.round(fija + kmGps * porKm);

    npc = window.RUTAVOY_TAXI.crearPasajeroNPC();
    carrera = { origen, destino, kmGps, pagoBase, inicioMs: Date.now() }; if (window.RUTAVOY_TAXI_PINES) window.RUTAVOY_TAXI_PINES.pintar(origen, destino);

    await sb.from("rt_taxi_carreras").insert({
      piloto_id: pilotoId,
      parada_origen_codigo: origen.codigo,
      parada_destino_codigo: destino.codigo,
      pasajero_nombre: npc.nombre,
      pasajero_humor: npc.humor,
      usa_gemini: Boolean(window.GEMINI_API_KEY || localStorage.getItem("rt_gemini_key")),
      km_gps: kmGps,
      pago_base: pagoBase,
      estado: "activa"
    });

    await window.RUTAVOY_TAXI.generarFraseNPC("saludo", npc, { ciudad: origen.nombre });
    return carrera;
  }

  async function comprobarLlegada(sb, pilotoId) {
    if (!carrera) return false;
    const tel = await fetch(`${PUENTE}/telemetry`).then((r) => r.json());
    const d = distMundo({ x: tel.x, y: tel.z }, carrera.destino);
    if (d <= RADIO_PARADA_M && Number(tel.vel_kmh || 0) < 3 && (Date.now() - carrera.inicioMs) > 15000 && Number(tel.km_viaje || 0) >= 0) {
      const done = carrera; carrera = null; if (window.RUTAVOY_TAXI_PINES) window.RUTAVOY_TAXI_PINES.limpiar();
      await window.RUTAVOY_TAXI.generarFraseNPC("llegada", npc, { ciudad: done.destino.nombre });
      await sb.from("rt_taxi_carreras")
        .update({ estado: "completada", completada_en: new Date().toISOString() })
        .eq("piloto_id", pilotoId)
        .eq("estado", "activa");
      return done;
    }
    return false;
  }

  async function subirParadaAdmin(sb, ciudad, pais) {
    const tel = await fetch(`${PUENTE}/telemetry`).then((r) => r.json());
    const p = tel.ultima_parada_admin || { x: tel.x, y: tel.z };
    const slug = String(ciudad || "CIUDAD").toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    const codigo = `ADM_${slug}_TAXI_${Date.now().toString().slice(-4)}`;
    await sb.from("rt_nodos").insert({
      codigo,
      nombre: `${ciudad} - Parada Admin`,
      pais: pais || "España",
      cat: "PARADA_TAXI",
      detalle: `Parada fijada por Admin en ${ciudad}`,
      x: Math.round(Number(p.x) * 100) / 100,
      y: Math.round(Number(p.y) * 100) / 100
    });
    return codigo;
  }

  window.RUTAVOY_TAXI_CARRERAS = { iniciarCarrera, comprobarLlegada, subirParadaAdmin };
})();
setInterval(async () => { try { const sb = window.sb || window.supabaseClient; const pid = window.perfil && window.perfil.id; if (sb && pid && window.RUTAVOY_TAXI_CARRERAS) await window.RUTAVOY_TAXI_CARRERAS.comprobarLlegada(sb, pid); } catch (_) {} }, 2000);
