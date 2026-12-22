const HL = "http://127.0.0.1:8765";
const SB_URL = "https://dbpfmdxmssiwlcacctec.supabase.co";
const SB_KEY = "sb_publishable_EvCwe5H5O0okTMO-eiyXxw_-E1vWdx5";
const CACHE_KEY = 'rt_nodos_v1';
const CACHE_ESTADOS_KEY = 'rt_nodos_estados_v1';
const APODOS_RESERVADOS = ['admin', 'administrador', 'soporte', 'rutavoy', 'staff'];

let CFG = {
  moneda: 'R$', saldo_inicial: 0, camion_inicial: 'RENAULT_T',
  tarifa_fija: 350, tarifa_km: 6.8, tope_base: 65000, mult_evento: 1.0,
  tramo1_km: 300, tramo2_km: 900, tramo3_km: 2000, tramo2_pct: 0.55, tramo3_pct: 0.30, tramo4_pct: 0.15,
  vip_dano_max: 0.5, vip_pct: 0.15, realista_vel_max: 92, realista_pct: 0.20, convoy_pct: 0.15,
  duro_dano_min: 5.0, duro_pct: 0.25,
  caliente_pct: 0, caliente_tope: 0, caliente_cantidad: 0,
  min_km_bono: 25, cooldown_dueno_horas: 4,
  dueno_area_pct: 0.20, dueno_area_tope: 15000, piloto_area_pct: 0.20, piloto_area_tope: 15000,
  dueno_base_pct: 0.20, dueno_base_tope: 15000, piloto_base_pct: 0.20, piloto_base_tope: 15000,
  dueno_puerto_pct: 0.20, dueno_puerto_tope: 15000, piloto_puerto_pct: 0.20, piloto_puerto_tope: 15000,
precio_gasolinera: 35000, precio_area: 45000, precio_empresa: 65000, precio_taller: 90000, precio_base: 220000, precio_puerto: 550000,
  precio_gasolinera_eur: 1.50, precio_area_eur: 2.00, precio_empresa_eur: 2.50, precio_taller_eur: 3.50, precio_base_eur: 6.00, precio_puerto_eur: 12.00,
  icon_size_puerto: 26, icon_size_base: 20, icon_size_area: 14, icon_size_gas: 16, icon_size_empresa: 15, icon_size_taller: 17,
  notam_activo: false, notam_texto: '', notam_tipo: 'info',
  mantenimiento: false, mantenimiento_msg: 'Servidor en mantenimiento.',
  catalogo_version: 1,
  tile_x1: -94621.8047, tile_x2: 68698.48, tile_y1: -75039.13, tile_y2: 88281.15,
  tile_min_zoom: 0, tile_max_zoom: 6
};

let FLOTA = [
  { id: 'RENAULT_T', n: 'Renault Trucks T', t: '4x2', desc: 'Tractora equilibrada para rutas europeas.', m: 1.0, maxKM: 1400, potencia: '480 CV', chasis: '4x2', pesoMaxT: 24, p: 0, p_alq_dia: 300, p_alq_sem: 1800, eur: 0, soloPesadas: false, activo: true, alias: ['RENAULT', 'T RANGE', 'RENAULT T'] },
  { id: 'IVECO_S', n: 'Iveco S-Way / Stralis', t: '4x2', desc: 'Económico para distribución regional e ibérica.', m: 1.1, maxKM: 1300, potencia: '460 CV', chasis: '4x2', pesoMaxT: 24, p: 35000, p_alq_dia: 280, p_alq_sem: 1650, eur: 1.5, soloPesadas: false, activo: true, alias: ['IVECO', 'STRALIS', 'S-WAY', 'SWAY'] },
  { id: 'DAF_XG', n: 'DAF XG+ 530', t: '4x2', desc: 'Gran cabina y depósito largo alcance.', m: 1.3, maxKM: 2100, potencia: '530 CV', chasis: '4x2', pesoMaxT: 26, p: 75000, p_alq_dia: 600, p_alq_sem: 3600, eur: 2.5, soloPesadas: false, activo: true, alias: ['DAF', 'XG', 'XF'] },
  { id: 'MAN_TGX', n: 'MAN TGX Euro 6', t: '4x2', desc: 'Fiabilidad alemana para rutas medias y largas.', m: 1.4, maxKM: 1800, potencia: '510 CV', chasis: '4x2', pesoMaxT: 28, p: 110000, p_alq_dia: 900, p_alq_sem: 5400, eur: 3.5, soloPesadas: false, activo: true, alias: ['MAN', 'TGX'] },
  { id: 'ACTROS', n: 'Mercedes-Benz Actros MP5', t: '6x2', desc: 'Gran estabilidad en autopista.', m: 1.6, maxKM: 2000, potencia: '530 CV', chasis: '6x2', pesoMaxT: 32, p: 175000, p_alq_dia: 1400, p_alq_sem: 8400, eur: 5.0, soloPesadas: false, activo: true, alias: ['MERCEDES', 'ACTROS', 'NEW ACTROS'] },
  { id: 'SCANIA_S', n: 'Scania S 770 V8', t: '6x4', desc: 'Chasis 6x4 para cargas pesadas.', m: 2.1, maxKM: 2200, potencia: '770 CV V8', chasis: '6x4', pesoMaxT: 55, p: 420000, p_alq_dia: 3200, p_alq_sem: 19000, eur: 8.0, soloPesadas: false, activo: true, alias: ['SCANIA', 'S770', 'S 770', 'R730'] },
  { id: 'VOLVO_FH16', n: 'Volvo FH16 750', t: '8x4', desc: 'Chasis 8x4 para transportes especiales extremos.', m: 2.5, maxKM: 2400, potencia: '750 CV', chasis: '8x4', pesoMaxT: 90, p: 780000, p_alq_dia: 5500, p_alq_sem: 33000, eur: 11.0, soloPesadas: false, activo: true, alias: ['VOLVO', 'FH16', 'FH 16'] }
];
let FLOTA_ALL = FLOTA.slice();

let sb = null, perfil = null, fotosFlota = {}, leafletListo = false;
let map = null, capaNodos = null, capaRadar = null;
window.rtEsMovilTablet = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || '') || ((navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width || 9999, screen.height || 9999) <= 1180);
window._rvRadarJugadores = {}; window._rvYoEnRadar = false; window._rvSiguiendoJugador = null;
window.rtSeguirJugador = function(id) {
  if (!id || window._rvSiguiendoJugador === id) { window._rvSiguiendoJugador = null; if (typeof toast === 'function') toast('Mapa libre', 'info'); return; }
  window._rvSiguiendoJugador = id;
  if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(false);
  const j = window._rvRadarJugadores[id];
  if (j && map) map.setView(etsToLatLng(j.x, j.y), Math.max(map.getZoom(), 5), { animate: true });
  if (typeof toast === 'function') toast('🎯 Siguiendo a ' + ((j && j.apodo) || 'jugador'), 'ok');
};
window.rtSeguirMiCamion = function() {
  window._rvSiguiendoJugador = null;
  if (miMarker && map) { if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true); else { seguirCamion = true; map.setView(miMarker.getLatLng(), Math.max(map.getZoom(), 5)); } if (typeof toast === 'function') toast('🎯 Siguiendo tu camión', 'ok'); }
  else if (typeof toast === 'function') toast('👁️ Aún no apareces en ruta: entra a conducir en el PC y te sigo desde aquí', 'info');
};
let miMarker = null, lineaSalida = null, lineaDestino = null, markerOrigen = null, markerDestino = null;
let capaRutasGps = null, grafoRutas = null, grafoAdj = null, grafoValido = null;
let rutasCalculadas = [], rutaElegidaIdx = 0, rutaCalcClave = '';

class MinHeapGps {
  constructor() { this.a = []; }
  push(item) {
    this.a.push(item);
    let i = this.a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.a[p][0] <= this.a[i][0]) break;
      const t = this.a[p]; this.a[p] = this.a[i]; this.a[i] = t; i = p;
    }
  }
  pop() {
    const top = this.a[0], last = this.a.pop();
    if (this.a.length) {
      this.a[0] = last;
      let i = 0, n = this.a.length;
      while (true) {
        let l = (i << 1) + 1, r = l + 1, s = i;
        if (l < n && this.a[l][0] < this.a[s][0]) s = l;
        if (r < n && this.a[r][0] < this.a[s][0]) s = r;
        if (s === i) break;
        const t = this.a[i]; this.a[i] = this.a[s]; this.a[s] = t; i = s;
      }
    }
    return top;
  }
}

async function cargarGrafoRutas() {
  if (grafoRutas) return;
  try {
    const ver = Number(CFG.catalogo_version || 1);
    const cached = await idbLeer('rt_grafo_v1');
    let data = (cached && Number(cached.ver || 1) === ver && cached.data && cached.data.n) ? cached.data : null;
    if (!data) {
      const res = await fetch('rutas_ets2.json');
      if (!res.ok) return;
      data = await res.json();
      if (data && data.n) await idbGuardar('rt_grafo_v1', { ver: ver, data: data });
    }
    if (!data || !data.n || !data.e) return;

    const N = data.n.length, adj = new Array(N);
    for (let i = 0; i < N; i++) adj[i] = [];
    for (let ei = 0; ei < data.e.length; ei++) {
      const ed = data.e[ei], u = ed[0], v = ed[1];
      adj[u].push([v, ei]);
      adj[v].push([u, ei]);
    }

    // Marcar solo red principal conectada (>= 25 cruces) para no encallar en islotes sueltos
    const valido = new Uint8Array(N), vis = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (vis[i] || adj[i].length === 0) continue;
      const comp = [i]; vis[i] = 1;
      for (let q = 0; q < comp.length; q++) {
        const cur = comp[q], list = adj[cur];
        for (let j = 0; j < list.length; j++) {
          const nb = list[j][0];
          if (!vis[nb]) { vis[nb] = 1; comp.push(nb); }
        }
      }
      if (comp.length >= 25) {
        for (let k = 0; k < comp.length; k++) valido[comp[k]] = 1;
      }
    }

    grafoRutas = data;
    grafoAdj = adj;
    grafoValido = valido;
    rutaCalcClave = '';
    toast('🧭 Red GPS de carreteras cargada (' + N.toLocaleString('es-ES') + ' cruces)', 'ok');
  } catch (err) {
    console.warn('GPS no disponible:', err);
  }
}

function nodoGpsMasCercano(x, y) {
  if (!grafoRutas || !grafoValido) return -1;
  const nodes = grafoRutas.n;
  let best = -1, minD2 = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    if (!grafoValido[i]) continue;
    const dx = nodes[i][0] - x, dy = nodes[i][1] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < minD2) { minD2 = d2; best = i; }
  }
  return best;
}

function calcularRutaAStar(startIdx, goalIdx, penSet) {
  const nodes = grafoRutas.n, edges = grafoRutas.e, adj = grafoAdj, N = nodes.length;
  const gx = nodes[goalIdx][0], gy = nodes[goalIdx][1];
  const gScore = new Float64Array(N); gScore.fill(Infinity);
  const prevNode = new Int32Array(N); prevNode.fill(-1);
  const prevEdge = new Int32Array(N); prevEdge.fill(-1);
  const closed = new Uint8Array(N);
  const heap = new MinHeapGps();

  gScore[startIdx] = 0;
  heap.push([(Math.hypot(gx - nodes[startIdx][0], gy - nodes[startIdx][1]) * 19) / 1000, startIdx]);

  while (heap.a.length > 0) {
    const top = heap.pop(), u = top[1];
    if (u === goalIdx) break;
    if (closed[u]) continue;
    closed[u] = 1;

    const list = adj[u], gu = gScore[u];
    for (let i = 0; i < list.length; i++) {
      const v = list[i][0], ei = list[i][1];
      if (closed[v]) continue;
      const ed = edges[ei];
      let w = ed[2] * (ed[3] ? 1.15 : 1.0);
      if (penSet && penSet.has(ei)) w *= 2.6;
      const alt = gu + w;
      if (alt < gScore[v]) {
        gScore[v] = alt;
        prevNode[v] = u;
        prevEdge[v] = ei;
        const h = (Math.hypot(gx - nodes[v][0], gy - nodes[v][1]) * 19) / 1000;
        heap.push([alt + h, v]);
      }
    }
  }

  if (prevNode[goalIdx] === -1 && startIdx !== goalIdx) return null;

  const edgeSeq = [], nodeSeq = [];
  let cur = goalIdx;
  while (cur !== startIdx && cur !== -1) {
    edgeSeq.push(prevEdge[cur]);
    nodeSeq.push(cur);
    cur = prevNode[cur];
  }
  edgeSeq.reverse();
  nodeSeq.reverse();

  const latLngs = [];
  let totalKm = 0, ferries = 0, prevU = startIdx;
  for (let i = 0; i < edgeSeq.length; i++) {
    const ei = edgeSeq[i], ed = edges[ei], pts = ed[4];
    totalKm += ed[2];
    if (ed[3]) ferries++;
    const forward = (ed[0] === prevU);
    if (forward) {
      for (let k = (i === 0 ? 0 : 2); k < pts.length; k += 2) latLngs.push(etsToLatLng(pts[k], pts[k + 1]));
    } else {
      for (let k = pts.length - (i === 0 ? 2 : 4); k >= 0; k -= 2) latLngs.push(etsToLatLng(pts[k], pts[k + 1]));
    }
    prevU = nodeSeq[i];
  }

    const curvas = [];
  if (latLngs.length >= 2) {
    curvas.push(latLngs[0]);
    for (let i = 0; i < latLngs.length - 1; i++) {
      const p0 = latLngs[Math.max(0, i - 1)];
      const p1 = latLngs[i];
      const p2 = latLngs[i + 1];
      const p3 = latLngs[Math.min(latLngs.length - 1, i + 2)];
      for (let step = 1; step <= 4; step++) {
        const t = step / 4, t2 = t * t, t3 = t2 * t;
        const lat = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const lng = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        curvas.push([lat, lng]);
      }
    }
  }
  return { km: Math.max(1, Math.round(totalKm)), ferries: ferries, edges: edgeSeq, latLngs: curvas.length ? curvas : latLngs };
}

function calcularRutasAlternativas(x1, y1, x2, y2) {
  if (!grafoRutas) return [];
  const s = nodoGpsMasCercano(x1, y1), g = nodoGpsMasCercano(x2, y2);
  if (s === -1 || g === -1 || s === g) return [];

  const r1 = calcularRutaAStar(s, g, null);
  if (!r1) return [];
  const rutas = [r1];

  const pen = new Set();
  const marcarMedio = function(edList) {
    const ini = Math.floor(edList.length * 0.12), fin = Math.ceil(edList.length * 0.88);
    for (let i = ini; i < fin; i++) pen.add(edList[i]);
  };

  marcarMedio(r1.edges);
  const r2 = calcularRutaAStar(s, g, pen);
  if (r2 && r2.km <= r1.km * 1.48) {
    const set1 = new Set(r1.edges);
    let dif = 0;
    for (let i = 0; i < r2.edges.length; i++) if (!set1.has(r2.edges[i])) dif++;
    if (dif > Math.max(4, r2.edges.length * 0.12)) {
      rutas.push(r2);
      marcarMedio(r2.edges);
      const r3 = calcularRutaAStar(s, g, pen);
      if (r3 && r3.km <= r1.km * 1.55) {
        const set2 = new Set(r2.edges);
        let dif3 = 0;
        for (let i = 0; i < r3.edges.length; i++) if (!set1.has(r3.edges[i]) && !set2.has(r3.edges[i])) dif3++;
        if (dif3 > Math.max(4, r3.edges.length * 0.12)) rutas.push(r3);
      }
    }
  }
  return rutas;
}
window.calcularRutasAlternativas = calcularRutasAlternativas; window.cargarGrafoRutas = cargarGrafoRutas;

let radarPropioChannel = null, ultimoSyncCambioTs = 0;


async function sincronizarRutaRemota(destCod, rIdx) {
  if (/taxi\.html$/i.test(location.pathname)) return;
  if (!perfil || !sb) return;

  ultimoSyncCambioTs = Date.now();

  const cod = destCod ? String(destCod).toUpperCase().trim() : null; let _cFijo = null; try { _cFijo = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {} const _mismoContrato = Boolean(cod && _cFijo && String(_cFijo.destinoCod || '').toUpperCase() === cod && Number(_cFijo.km || 0) > 0 && Number(_cFijo.pago || 0) > 0);
  let origCod = (typeof origenViaje !== 'undefined' && origenViaje && origenViaje.codigo) ? origenViaje.codigo : null;
  if (perfil && perfil.origen_activo && perfil.origen_x != null && perfil.origen_y != null) { origCod = perfil.origen_activo; if (typeof nodosMap !== 'undefined' && nodosMap[origCod]) origenViaje = nodosMap[origCod]; } else if (_mismoContrato && _cFijo.origenCod) { origCod = _cFijo.origenCod; if (typeof nodosMap !== 'undefined' && nodosMap[origCod]) origenViaje = nodosMap[origCod]; } else if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null && typeof nodosCache !== 'undefined' && typeof distKmEts === 'function') {
    const cx = ultimaTelemetria.x, cz = ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0;
    let mejor = null, dMin = Infinity;
    for (const n of nodosCache) {
      if (n.x == null || n.y == null) continue;
      const d = distKmEts(cx, cz, n.x, n.y);
      if (d < dMin) { dMin = d; mejor = n; }
    }
    if (mejor) { origCod = mejor.codigo; origenViaje = mejor; }
  }
  if (!origCod) origCod = perfil.ubicacion || null;
  try { const oxVal = (perfil && perfil.origen_x != null) ? Number(perfil.origen_x) : ((typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) ? Number(ultimaTelemetria.x) : null);
  const oyVal = (perfil && perfil.origen_y != null) ? Number(perfil.origen_y) : ((typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null) ? Number(ultimaTelemetria.z ?? ultimaTelemetria.y) : null);
    let kmGrafoReal = (window._rvRutaTarifaFija && window._rvRutaTarifaFija.cod === cod) ? Math.round(window._rvRutaTarifaFija.km) : 0;
  if (cod && !kmGrafoReal && typeof nodosMap !== 'undefined' && nodosMap[origCod] && nodosMap[cod] && typeof calcularRutasAlternativas === 'function') {
    const _rs = calcularRutasAlternativas(nodosMap[origCod].x, nodosMap[origCod].y, nodosMap[cod].x, nodosMap[cod].y);
    if (_rs && _rs[0] && _rs[0].km) kmGrafoReal = Math.round(Number(_rs[0].km));
  }
  const kmGuardar = _mismoContrato ? Math.round(Number(_cFijo.km)) : (kmGrafoReal > 0 ? kmGrafoReal : Number((perfil && perfil.km_fijados) || 0));
  if (!_mismoContrato && cod && kmGuardar > 0 && typeof nodosMap !== 'undefined' && nodosMap[origCod] && nodosMap[cod]) {
    const _estReal = typeof estimarPremio === 'function' ? estimarPremio(kmGuardar, 0, true, 0) : { pagoBase: Math.round(350 + kmGuardar * 6.8) };
    const _cNuevo = { origenCod: origCod, origenNom: nodosMap[origCod].nombre || origCod, destinoCod: cod, destinoNom: nodosMap[cod].nombre || cod, km: kmGuardar, pago: Number(_estReal.pagoBase || 0), ts: Date.now() };
    localStorage.setItem('rt_contrato_activo', JSON.stringify(_cNuevo));
  }
  if (perfil) {
    perfil.destino_activo = cod;
    perfil.origen_activo = cod ? origCod : null;
    perfil.km_fijados = cod ? kmGuardar : 0;
    perfil.origen_x = cod ? oxVal : null;
    perfil.origen_y = cod ? oyVal : null;
  }
  await sb.rpc('rt_guardar_ruta_activa', {
    p_origen: cod ? origCod : null,
    p_destino: cod,
    p_km: cod ? kmGuardar : 0,
    p_ox: cod ? oxVal : null,
    p_oy: cod ? oyVal : null
  }); } catch (_) {}
  const idx = Number(rIdx || 0);

  try {
    const { data, error } = await sb.from('rt_radar')
      .update({ destino_codigo: cod, ruta_idx: idx })
      .eq('piloto_id', perfil.id)
      .select('piloto_id');

    if (!error && (!data || data.length === 0)) {
      const def = nodosMap[perfil.ubicacion] ||
        nodosMap['ES_MADRID'] ||
        { x: -61000, y: 46000 };

      const px = (ultimaTelemetria && ultimaTelemetria.x != null)
        ? Number(ultimaTelemetria.x)
        : Number(def.x || 0);

      const py = (ultimaTelemetria &&
        (ultimaTelemetria.z != null || ultimaTelemetria.y != null))
        ? Number(ultimaTelemetria.z != null
            ? ultimaTelemetria.z
            : ultimaTelemetria.y)
        : Number(def.y || 0);

      await sb.from('rt_radar').upsert({
        piloto_id: perfil.id,
        apodo: perfil.apodo,
        camion: perfil.camion_actual,
        x: px,
        y: py,
        vel: 0,
        hdg: 0,
        destino_codigo: cod, modo: /taxi\.html$/i.test(location.pathname) ? 'taxi' : 'camion',
        ruta_idx: idx,
        actualizado_at: new Date().toISOString()
      });
     }
    } catch (_) {}
}

function suscribirRadarPropioRealtime() {
  if (radarPropioChannel || !perfil || !sb) return;
  radarPropioChannel = sb.channel('rt-radar-propio-' + perfil.id)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rt_radar', filter: 'piloto_id=eq.' + perfil.id }, function(payload) {
      if (Date.now() - ultimoSyncCambioTs < 1500) return;
      const row = payload.new || {};
      const nuevoDest = row.destino_codigo ? String(row.destino_codigo).toUpperCase().trim() : '';
      const nuevaRuta = Number(row.ruta_idx || 0);
      if (nuevoDest !== destinoManualCod || nuevaRuta !== rutaElegidaIdx) {
        destinoManualCod = nuevoDest;
        rutaElegidaIdx = nuevaRuta;
        rutaCalcClave = '';
        const inp = document.getElementById('inp-dest-manual');
        if (inp) inp.value = destinoManualCod;
        leerSimulador();
      }
    }).subscribe();
}

function seleccionarRutaGps(idx) {
  rutaElegidaIdx = idx;
  sincronizarRutaRemota(destinoManualCod || null, idx);
  leerSimulador();
}
let cobrando = false, ultimoRadarTs = 0, ultimoRadarX = null, ultimoRadarY = null;
let centradoInicial = false, simInterval = null, radarInterval = null, audioCtx = null;
let soporteChannel = null, intentosLoginFallidos = 0, bloqueoLoginHasta = 0, timerBloqueoLogin = null;
let nodosCache = [], nodosMap = {}, filtroMapa = 'todos', seguirCamion = false;
let origenViaje = null, claveOrigenBuscada = '', destinoManualCod = '', despachoClave = '';
let ultimaTelemetria = null, modoPinMapa = false, admAvFotoData = '', admApFotoData = '', admApFotoActual = '';
let configCargadaTs = 0, pilotoAutocompTimer = null, ofertasP2PCache = [];
let ultimoViajeProcesadoId = '';
let monumentosCache = [], misPostalesSet = new Set(), capaMonumentos = null, reclamandoPostal = false, ultimoAvisoPostal = {};

function M() { return (CFG && CFG.moneda) ? CFG.moneda : 'R$'; }
function esc(str) { return String(str ?? '').replace(/[&<>"']/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function argEnc(str) { return 'decodeURIComponent(\'' + encodeURIComponent(String(str ?? '')) + '\')'; }
function linkPiloto(apodo) { return '<button type="button" class="btn-link" onclick="abrirFichaPiloto(' + argEnc(apodo || '') + ')">' + esc(apodo || 'Conductor') + '</button>'; }

function nombreNodo(cod) { if (!cod) return ''; if (typeof nodosMap !== 'undefined' && nodosMap[cod]) return nodosMap[cod].nombre || cod; const alt = String(cod).replace('_REAL_', '_'); if (typeof nodosMap !== 'undefined' && nodosMap[alt]) return nodosMap[alt].nombre || cod; const suf = '_' + String(cod).split('_').pop(); const n = (typeof nodosCache !== 'undefined' && Array.isArray(nodosCache)) ? nodosCache.find(function(x){ return x.codigo && x.codigo.endsWith(suf); }) : null; return n ? (n.nombre || cod) : cod; }
function distKmEts(x1, y1, x2, y2) {
  return (Math.hypot(Number(x2) - Number(x1), Number(y2) - Number(y1)) * 19) / 1000;
}

function etsToLatLng(x, y) {
  const x1 = Number(CFG.tile_x1 ?? -94621.8047), x2 = Number(CFG.tile_x2 ?? 68698.48);
  const y1 = Number(CFG.tile_y1 ?? -75039.13), y2 = Number(CFG.tile_y2 ?? 88281.15);
  const lng = ((Number(x) - x1) / (x2 - x1)) * 256;
  const lat = -((Number(y) - y1) / (y2 - y1)) * 256;
  return [lat, lng];
}

function latLngToEts(lat, lng) {
  const x1 = Number(CFG.tile_x1 ?? -94621.8047), x2 = Number(CFG.tile_x2 ?? 68698.48);
  const y1 = Number(CFG.tile_y1 ?? -75039.13), y2 = Number(CFG.tile_y2 ?? 88281.15);
  const x = x1 + (Number(lng) / 256) * (x2 - x1);
  const y = y1 + ((-Number(lat)) / 256) * (y2 - y1);
  return { x: x, y: y };
}

function formatEur(val) { return Number(val || 0).toFixed(2).replace('.', ',') + ' €'; }

function calificarEntrega(dano, multas) {
  const d = Number(dano ?? 0), m = Number(multas ?? 0);
  if (d === 0 && m === 0) return '';
  if (d <= 0.5 && m === 0) return '<span class="fpm-badge fpm-limpio">✅ Limpia (' + d + '% daño)</span>';
  if (d < 5) return '<span class="fpm-badge fpm-firme">⚠️ Con roces (' + d + '% | ' + m + ' multas)</span>';
  return '<span class="fpm-badge fpm-duro">💥 Siniestro (' + d + '% daño)</span>';
}

function togglePass(id) { const inp = document.getElementById(id); if (inp) inp.type = inp.type === 'password' ? 'text' : 'password'; }

function toast(msg, tipo) {
  const wrap = document.getElementById('toast-wrap'); if (!wrap) return;
  const el = document.createElement('div'); el.className = 'toast ' + (tipo || 'info'); el.textContent = msg; wrap.appendChild(el);
  setTimeout(function() { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(function() { el.remove(); }, 260); }, 4200);
}

function mostrarAuthMsg(msg, tipo) {
  const el = document.getElementById('auth-msg'); if (!el) return;
  el.textContent = msg || ''; el.className = 'auth-msg ' + (tipo === 'ok' ? 'ok' : 'err');
}

function verAuthTab(tab) {
  const esLogin = tab === 'login';
  document.getElementById('auth-panel-login').classList.toggle('hidden', !esLogin);
  document.getElementById('auth-panel-registro').classList.toggle('hidden', esLogin);
  document.getElementById('auth-tab-login').classList.toggle('active', esLogin);
  document.getElementById('auth-tab-registro').classList.toggle('active', !esLogin);
  mostrarAuthMsg('', 'err');
}

function actualizarBloqueoLogin() {
  const btn = document.getElementById('btn-login'); if (!btn) return false;
  const restante = Math.ceil((bloqueoLoginHasta - Date.now()) / 1000);
  if (restante > 0) { btn.disabled = true; btn.textContent = 'Bloqueado (' + restante + 's)...'; return true; }
  btn.disabled = false; btn.textContent = 'Arrancar motor (Entrar)';
  if (timerBloqueoLogin) { clearInterval(timerBloqueoLogin); timerBloqueoLogin = null; }
  return false;
}

document.addEventListener('click', function() {
  try {
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  } catch (_) {}
}, { passive: true });

function reproducirSonidoEntrega() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!audioCtx) audioCtx = new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [{ freq: 783.99, start: 0.00, dur: 0.35 }, { freq: 1046.50, start: 0.18, dur: 0.55 }].forEach(function(n) {
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start); gain.gain.exponentialRampToValueAtTime(0.22, now + n.start + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
      osc.connect(gain); gain.connect(audioCtx.destination); osc.start(now + n.start); osc.stop(now + n.start + n.dur + 0.02);
    });
  } catch (_) {}
}

function reproducirSonidoNotif() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!audioCtx) audioCtx = new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(880, now); osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12);
    gain.gain.setValueAtTime(0.001, now); gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.27);
  } catch (_) {}
}

function idbAbrir() {
  return new Promise(function(resolve, reject) {
    try {
      const req = indexedDB.open('rutavoy_db', 1);
      req.onupgradeneeded = function(e) { const db = e.target.result; if (!db.objectStoreNames.contains('cache')) db.createObjectStore('cache'); };
      req.onsuccess = function(e) { resolve(e.target.result); }; req.onerror = function(e) { reject(e.target.error); };
    } catch (err) { reject(err); }
  });
}

async function idbLeer(key) {
  try {
    const db = await idbAbrir();
    return await new Promise(function(resolve, reject) {
      const req = db.transaction('cache', 'readonly').objectStore('cache').get(key);
      req.onsuccess = function() { resolve(req.result || null); }; req.onerror = function() { reject(req.error); };
    });
  } catch (_) { return null; }
}

async function idbGuardar(key, val) {
  try {
    const db = await idbAbrir();
    return await new Promise(function(resolve, reject) {
      const req = db.transaction('cache', 'readwrite').objectStore('cache').put(val, key);
      req.onsuccess = function() { resolve(true); }; req.onerror = function() { reject(req.error); };
    });
  } catch (_) { return false; }
}

function cargarLibrerias() {
  const refParam = new URLSearchParams(window.location.search).get('ref');
  if (refParam && /^[A-Za-z0-9_]{3,20}$/.test(refParam.trim())) {
    localStorage.setItem('rt_ref', refParam.trim());
    const inpPad = document.getElementById('reg-padrino');
    if (inpPad) inpPad.value = refParam.trim();
  } else if (localStorage.getItem('rt_ref')) {
    const inpPad = document.getElementById('reg-padrino');
    if (inpPad && !inpPad.value) inpPad.value = localStorage.getItem('rt_ref');
  }
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
  const s1 = document.createElement('script'); s1.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  s1.onerror = function() { toast('No se pudo cargar Leaflet', 'err'); };
  s1.onload = function() { leafletListo = true; if (perfil && !map) { initMapa(); cargarNodosZona(); renderMonumentosMapa(); cargarRadarGlobal(); } };
  document.head.appendChild(s1);
  const s2 = document.createElement('script'); s2.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s2.onerror = function() { mostrarAuthMsg('Error cargando conexión con Supabase. Revisa tu internet.', 'err'); };
  s2.onload = function() { sb = window.supabase.createClient(SB_URL, SB_KEY); cargarConfig(true).then(iniciarApp); };
  document.head.appendChild(s2);
}

async function cargarConfig(forzar) {
  if (!forzar && Date.now() - configCargadaTs < 15000) return;
  try {
    const { data } = await sb.from('rt_config').select('*').eq('id', 1).maybeSingle();
    if (data) { Object.assign(CFG, data); configCargadaTs = Date.now(); }
  } catch (_) {}
  document.querySelectorAll('.ui-moneda').forEach(function(el) { el.textContent = M(); });

  const nb = document.getElementById('notam-bar');
  if (nb) {
    if (CFG.mantenimiento) {
      nb.className = 'notam-bar notam-alerta'; nb.textContent = '🔒 MANTENIMIENTO: ' + (CFG.mantenimiento_msg || 'Vuelve en unos minutos'); nb.classList.remove('hidden');
    } else if (CFG.notam_activo && CFG.notam_texto) {
      nb.className = 'notam-bar notam-' + (CFG.notam_tipo || 'info'); nb.textContent = '📢 NOTAM: ' + CFG.notam_texto; nb.classList.remove('hidden');
    } else nb.classList.add('hidden');
  }
}

async function cargarFlotaDb() {
  try {
    const { data, error } = await sb.from('rt_flota').select('*').order('orden', { ascending: true }).order('precio_vm', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      FLOTA_ALL = data.map(function(r) {
        if (r.foto) fotosFlota[r.id] = r.foto;
        const toks = String(r.alias || r.id || '').split(',').map(function(x) { return x.trim().toUpperCase(); }).filter(Boolean);
        return {
          id: r.id, n: r.nombre || r.id, t: r.categoria || '4x2', desc: r.descripcion || '',
          m: Number(r.multiplicador || 1.0), maxKM: Number(r.max_km || 1500), potencia: r.potencia || '480 CV',
          chasis: r.chasis || '4x2', pesoMaxT: Number(r.peso_max_t || 24), soloPesadas: !!r.solo_pesadas,
          p: Number(r.precio_vm || 0), p_alq_dia: Number(r.precio_alq_dia || 350), p_alq_sem: Number(r.precio_alq_sem || 2000),
          eur: Number(r.precio_eur || 0), activo: r.activo !== false, orden: Number(r.orden || 100), aliasStr: r.alias || '', alias: toks
        };
      });
      FLOTA = FLOTA_ALL.filter(function(f) { return f.activo; });
      if (perfil) { renderFlota(); poblarSelectFlotaAdmin(); }
    }
  } catch (_) {}
}

function precioNodo(cat) { return 35000;
  const c = (cat || '').toUpperCase();
  if (c === 'GASOLINERA') return Number(CFG.precio_gasolinera || 35000);
  if (c === 'AREA') return Number(CFG.precio_area || 45000);
  if (c === 'EMPRESA') return Number(CFG.precio_empresa || 65000);
  if (c === 'TALLER') return Number(CFG.precio_taller || 90000);
  if (c === 'BASE') return Number(CFG.precio_base || 220000);
  return Number(CFG.precio_puerto || 550000);
}

function precioNodoEur(cat) {
  const c = (cat || '').toUpperCase();
  if (c === 'GASOLINERA') return Number(CFG.precio_gasolinera_eur ?? 1.50);
  if (c === 'AREA') return Number(CFG.precio_area_eur ?? 2.00);
  if (c === 'EMPRESA') return Number(CFG.precio_empresa_eur ?? 2.50);
  if (c === 'TALLER') return Number(CFG.precio_taller_eur ?? 3.50);
  if (c === 'BASE') return Number(CFG.precio_base_eur ?? 6.00);
  return Number(CFG.precio_puerto_eur ?? 12.00);
}

async function login() {
  if (!sb) return mostrarAuthMsg('Conectando con el servidor, espera un segundo...', 'err');
  if (actualizarBloqueoLogin()) return mostrarAuthMsg('Demasiados intentos fallidos. Espera unos segundos.', 'err');
  const email = document.getElementById('login-email').value.trim(), password = document.getElementById('login-pass').value;
  mostrarAuthMsg('', 'err');
  if (!email || !password) return mostrarAuthMsg('Introduce tu correo y contraseña.', 'err');
  const btn = document.getElementById('btn-login'); btn.disabled = true; btn.textContent = 'Entrando...';
  try {
    const { error } = await sb.auth.signInWithPassword({ email: email, password: password });
    if (error) {
      intentosLoginFallidos += 1;
      if (intentosLoginFallidos >= 5) {
        intentosLoginFallidos = 0; bloqueoLoginHasta = Date.now() + 10000;
        if (timerBloqueoLogin) clearInterval(timerBloqueoLogin);
        timerBloqueoLogin = setInterval(actualizarBloqueoLogin, 500); actualizarBloqueoLogin();
        mostrarAuthMsg('5 intentos fallidos. Botón bloqueado 10 segundos.', 'err');
      } else mostrarAuthMsg('Credenciales incorrectas (' + intentosLoginFallidos + '/5): ' + error.message, 'err');
      toast(error.message, 'err');
    } else { intentosLoginFallidos = 0; await iniciarApp(); }
  } catch (e) { mostrarAuthMsg('Error de conexión: ' + (e.message || e), 'err'); }
  finally { if (!actualizarBloqueoLogin()) { btn.disabled = false; btn.textContent = 'Arrancar motor (Entrar)'; } }
}

async function registro() {
  if (!sb) return mostrarAuthMsg('Conectando con el servidor, espera un segundo...', 'err');
  const apodo = document.getElementById('reg-apodo').value.trim(), email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value, password2 = document.getElementById('reg-pass2').value;
  mostrarAuthMsg('', 'err');
  if (!/^[A-Za-z0-9_]{3,20}$/.test(apodo)) return mostrarAuthMsg('El apodo debe tener entre 3 y 20 caracteres (solo letras, números y _).', 'err');
  if (APODOS_RESERVADOS.indexOf(apodo.toLowerCase()) !== -1) return mostrarAuthMsg('Ese apodo está reservado.', 'err');
  if (!email || email.indexOf('@') === -1) return mostrarAuthMsg('Introduce un correo electrónico válido.', 'err');
  if (password.length < 6) return mostrarAuthMsg('La contraseña debe tener al menos 6 caracteres.', 'err');
  if (password !== password2) return mostrarAuthMsg('Las contraseñas no coinciden.', 'err');
  const aceptoEl = document.getElementById('reg-acepto');
  if (aceptoEl && !aceptoEl.checked) return mostrarAuthMsg('Debes aceptar los Términos de Uso y la Política de Privacidad.', 'err');
  const btn = document.getElementById('btn-registro'); btn.disabled = true; btn.textContent = 'Verificando...';
  try {
    let apodoOcupado = false;
    const rpcCheck = await sb.rpc('rt_apodo_disponible', { p_apodo: apodo });
    if (!rpcCheck.error && rpcCheck.data === false) apodoOcupado = true;
    if (apodoOcupado) return mostrarAuthMsg('Ese apodo ya está en uso, elige otro.', 'err');
    const refManual = (document.getElementById('reg-padrino-fixed') && !document.getElementById('padrino-display-wrap').classList.contains('hidden'))
      ? document.getElementById('reg-padrino-fixed').value
      : (document.getElementById('reg-padrino') ? document.getElementById('reg-padrino').value : '');
    const refGuardado = refManual.trim() || localStorage.getItem('rt_ref') || '';
    if (refGuardado) localStorage.setItem('rt_ref', refGuardado);
    const { data, error } = await sb.auth.signUp({ email: email, password: password, options: { data: { apodo: apodo, padrino: refGuardado } } });
    if (error) return mostrarAuthMsg(error.message, 'err');
    if (data && data.session) { toast('🎉 ¡Cuenta creada! Bienvenido, ' + apodo, 'ok'); await iniciarApp(); }
    else { verAuthTab('login'); document.getElementById('login-email').value = email; mostrarAuthMsg('¡Cuenta creada! Revisa tu correo o inicia sesión ahora.', 'ok'); toast('Cuenta creada correctamente', 'ok'); }
  } finally { btn.disabled = false; btn.textContent = 'Crear cuenta gratis (Acceso inmediato)'; }
}

async function recuperarPass() {
  if (!sb) return mostrarAuthMsg('Conectando con el servidor...', 'err');
  const email = document.getElementById('login-email').value.trim();
  if (!email || email.indexOf('@') === -1) return mostrarAuthMsg('Escribe tu correo electrónico arriba para enviarte el enlace.', 'err');
  const opts = window.location.protocol.indexOf('http') === 0 ? { redirectTo: window.location.href.split('#')[0] } : undefined;
  const { error } = await sb.auth.resetPasswordForEmail(email, opts);
  if (error) mostrarAuthMsg(error.message, 'err');
  else { mostrarAuthMsg('📩 Revisa tu correo para restablecer la contraseña.', 'ok'); toast('Correo de recuperación enviado', 'ok'); }
}

async function salir() { await sb.auth.signOut(); location.reload(); }

async function iniciarApp() {
  try {
    if (window.location.hash && window.location.hash.includes('access_token')) {
      const { data: sData } = await sb.auth.getSession();
      if (sData && sData.session) { window.history.replaceState(null, '', window.location.pathname); toast('🎉 ¡Correo confirmado! Bienvenido a cabina.', 'ok'); }
    }
    const { data, error } = await sb.auth.getUser();
    if (error || !data || !data.user) return;
    await cargarConfig(false);
    await cargarPerfil();
    if (!perfil) { document.getElementById('auth-overlay').classList.remove('hidden'); return; }
    document.getElementById('auth-overlay').classList.add('hidden');
    await cargarFlotaDb();
    await cargarCacheNodos(false);
cargarGrafoRutas();
    try { await sb.rpc('rt_rotar_calientes'); } catch (_) {}
    try { await sb.rpc('rt_rotar_emergencias'); } catch (_) {}
    await sincronizarEstadosNodos();
    await cargarMonumentosYPostales();
    if (leafletListo && typeof L !== 'undefined') { initMapa(); cargarNodosZona(); renderMonumentosMapa(); cargarRadarGlobal(); }
    cargarMisNodos(); generarDespacho(false); suscribirSoporteRealtime(); contarSoportePendiente(); suscribirChatRealtime(); suscribirRadarPropioRealtime();
    if (perfil.es_admin) { llenarFormsAdminConfig(); poblarSelectFlotaAdmin(); }
    if (!simInterval) simInterval = setInterval(leerSimulador, 2000);
    if (!radarInterval) radarInterval = setInterval(function() { if (!document.hidden) cargarRadarGlobal(); }, window.rtEsMovilTablet ? 10000 : 30000);
  } catch (e) {
    document.getElementById('auth-overlay').classList.remove('hidden');
    mostrarAuthMsg('Error al iniciar sesión: ' + (e.message || e), 'err');
  }
}

async function restaurarRutaDesdeSupabase() { if (localStorage.getItem('rt_modo_activo') === 'taxi') return;
  if (!perfil || !perfil.destino_activo || typeof nodosMap === 'undefined' || !nodosMap[perfil.destino_activo]) return;
  if (destinoManualCod === perfil.destino_activo) return;
  destinoManualCod = perfil.destino_activo;
  if (Number(perfil.km_fijados || 0) > 0) {
    window._rvRutaTarifaFija = {
      cod: perfil.destino_activo,
      km: Number(perfil.km_fijados),
      ox: perfil.origen_x != null ? Number(perfil.origen_x) : null,
      oy: perfil.origen_y != null ? Number(perfil.origen_y) : null
    };
  }
  if (perfil.origen_activo && nodosMap[perfil.origen_activo]) origenViaje = nodosMap[perfil.origen_activo];
  const inp = document.getElementById('inp-dest-manual'); if (inp) inp.value = destinoManualCod;
  if (typeof leerSimulador === 'function') leerSimulador();
}
setInterval(restaurarRutaDesdeSupabase, 1500);
window.cargarPerfil = cargarPerfil; window.setSaldoReal = function(v) { if (perfil) perfil.saldo = Number(v); const el = document.getElementById('ui-saldo'); if (el) el.textContent = Number(v || 0).toLocaleString('es-ES') + ' ' + M(); };
async function cargarPerfil() {
  const { data: { user } } = await sb.auth.getUser(); if (!user) return;
  try { await sb.rpc('rt_asegurar_piloto'); } catch (_) {}
  const { data, error } = await sb.from('rt_pilotos').select('*').eq('id', user.id).single();
  if (error || !data) return mostrarAuthMsg('No se pudo cargar tu perfil: ' + (error ? error.message : 'sin datos'), 'err');
  if (data.baneado_hasta && new Date(data.baneado_hasta) > new Date()) {
    mostrarAuthMsg('Cuenta sancionada hasta ' + new Date(data.baneado_hasta).toLocaleString('es-ES') + (data.ban_motivo ? ' (' + data.ban_motivo + ')' : ''), 'err');
    await sb.auth.signOut(); return;
  }
  perfil = data; perfil.camiones = Array.isArray(perfil.camiones) ? perfil.camiones : [];
  if (document.getElementById('ui-apodo')) document.getElementById('ui-apodo').textContent = perfil.apodo || '-';
  try { if (perfil && perfil.id) localStorage.setItem('rt_uid_taxi', perfil.id); } catch(_) {} document.getElementById('ui-saldo').textContent = Number(perfil.saldo || 0).toLocaleString('es-ES') + ' ' + M();
  document.getElementById('ui-ubic').textContent = nombreNodo(perfil.ubicacion) || 'MADRID';
  if (!/taxi\.html$/i.test(location.pathname)) document.getElementById('ui-camion').textContent = perfil.camion_actual || 'RENAULT_T';
  const rachaActual = Number(perfil.racha_limpia || 0);
  const multRacha = 1 + Math.min(0.50, rachaActual * 0.05);
  if (document.getElementById('ui-racha')) document.getElementById('ui-racha').textContent = '0';
const desgVal = Number((perfil.hangares && perfil.hangares[perfil.camion_actual] && perfil.hangares[perfil.camion_actual].desgaste) || 0);
  const elDesg = document.getElementById('ui-desgaste');
  if (elDesg) {
    if (elDesg) elDesg.textContent = "0%";
    elDesg.style.color = desgVal >= 50 ? 'var(--red)' : desgVal >= 25 ? 'var(--gold)' : 'var(--green)';
  }
  document.getElementById('btn-admin-millon').classList.toggle('hidden', !perfil.es_admin);
  document.getElementById('tab-btn-admin').classList.toggle('hidden', !perfil.es_admin);

  const refPend = localStorage.getItem('rt_ref') || (user.user_metadata && user.user_metadata.padrino) || '';
  if (refPend && !perfil.padrino_id && Number(perfil.viajes_totales || 0) === 0 && refPend.toLowerCase() !== String(perfil.apodo || '').toLowerCase()) {
    try {
      const { data: vRes } = await sb.rpc('rt_vincular_padrino', { p_padrino_apodo: refPend });
      if (vRes && vRes.ok) { perfil.padrino_apodo = vRes.padrino; toast('🤝 Vinculado con tu padrino ' + vRes.padrino, 'ok'); }
      localStorage.removeItem('rt_ref');
    } catch (_) {}
  } else if (perfil.padrino_id) localStorage.removeItem('rt_ref');
  renderFlota();
}

async function cargarMonumentosYPostales() {
  try {
    const [{ data: mons }, { data: postales }] = await Promise.all([
      sb.from('rt_monumentos').select('*').order('nombre', { ascending: true }),
      perfil ? sb.from('rt_postales').select('monumento_id').eq('piloto_id', perfil.id) : Promise.resolve({ data: [] })
    ]);
    if (Array.isArray(mons)) monumentosCache = mons;
    misPostalesSet = new Set((postales || []).map(function(p) { return p.monumento_id; }));
    renderMonumentosMapa();
  } catch (_) {}
}

function renderMonumentosMapa() {
  if (!map || !capaMonumentos) return;
  capaMonumentos.clearLayers();
  monumentosCache.forEach(function(m) {
    const sellada = misPostalesSet.has(m.id);
    const bg = sellada ? 'rgba(20,83,45,0.88)' : 'rgba(126,34,206,0.85)';
    const border = sellada ? '#4ade80' : '#f0abfc';
    const icon = L.divIcon({
      html: '<div style="width:30px;height:30px;border-radius:50%;background:' + bg + ';border:1.5px solid ' + border + ';display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 6px rgba(0,0,0,0.7)">' + (sellada ? '✅' : (m.icono || '📸')) + '</div>',
      className: '', iconSize: [22, 22], iconAnchor: [11, 11]
    });
    const mk = L.marker(etsToLatLng(m.x, m.y), { icon: icon, zIndexOffset: 250 });
    mk.bindTooltip((m.icono || '📸') + ' ' + esc(m.nombre) + ' — ' + (sellada ? '✅ Postal sellada' : '+' + Number(m.premio || 0).toLocaleString('es-ES') + ' ' + M() + ' (<95 km/h)'));
    mk.bindPopup('<div style="min-width:190px"><b>' + (m.icono || '📸') + ' ' + esc(m.nombre) + '</b><br><small style="color:var(--muted)">' + esc(m.pais || '') + '</small><br><br>' + (sellada ? '<span style="color:var(--green);font-weight:800">✅ Ya tienes esta postal</span>' : '🎁 Premio: <b style="color:var(--gold)">+' + Number(m.premio || 0).toLocaleString('es-ES') + ' ' + M() + '</b><br><small style="color:var(--cyan)">🚛 Pasa cerca a menos de 95 km/h para hacer la foto</small>') + '</div>');
    mk.addTo(capaMonumentos);
  });
}

async function cargarCacheNodos(forzar) {
  const infoEl = document.getElementById('cache-info');
  const cached = forzar ? null : await idbLeer(CACHE_KEY);
  const verActual = Number(CFG.catalogo_version || 1);

  if (cached && Array.isArray(cached.items) && cached.items.length > 0 && Number(cached.ver || 1) === verActual) {
    nodosCache = cached.items;
    if (infoEl) infoEl.textContent = 'Caché local: ' + nodosCache.length.toLocaleString('es-ES') + ' nodos (v' + verActual + ').';
  } else {
    toast('📦 Descargando mapa logístico a caché local...', 'info');
    const porCod = new Map();
    let desde = 0;
    try {
      while (true) {
        const res = await sb.from('rt_nodos').select('codigo,nombre,pais,cat,detalle,x,y').order('codigo', { ascending: true }).range(desde, desde + 999);
        if (res.error) throw new Error(res.error.message);
        const rows = res.data || [];
        if (!rows.length) break;
        rows.forEach(function(a) {
          const k = String(a.codigo).toUpperCase().trim();
          porCod.set(k, { codigo: k, nombre: a.nombre || '', pais: a.pais || '', cat: a.cat || 'BASE', detalle: a.detalle || '', x: a.x, y: a.y, dueno_id: null, dueno_apodo: null, es_caliente: false, es_emergencia: false, visitas: 0, foto: '' });
        });
        if (rows.length < 1000) break;
        desde += rows.length;
      }
    } catch (err) { toast('Error descargando nodos: ' + (err.message || err), 'err'); }

    nodosCache = Array.from(porCod.values());
    if (nodosCache.length > 0) {
      await idbGuardar(CACHE_KEY, { ts: Date.now(), ver: verActual, items: nodosCache });
      if (infoEl) infoEl.textContent = 'Caché local: ' + nodosCache.length.toLocaleString('es-ES') + ' nodos (v' + verActual + ').';
    }
  }

  const _porPos = new Map();
  nodosCache.forEach(function(a) {
    const k = (a.cat || '') + '|' + Math.round(Number(a.x) * 10) + '|' + Math.round(Number(a.y) * 10);
    const prev = _porPos.get(k);
    const esReal = /_REAL_/.test(String(a.codigo || ''));
    if (!prev || (esReal && !/_REAL_/.test(String(prev.codigo || '')))) _porPos.set(k, a);
  });
  nodosCache = Array.from(_porPos.values());
  nodosMap = {};
  nodosCache.forEach(function(a) { const k = String(a.codigo || '').toUpperCase().trim(); a.codigo = k; nodosMap[k] = a; });
  const estCache = await idbLeer(CACHE_ESTADOS_KEY);
  if (estCache && Array.isArray(estCache.items)) aplicarEstadosEnMemoria(estCache.items);
  if (forzar) await sincronizarEstadosNodos();
}

function aplicarEstadosEnMemoria(lista) {
  nodosCache.forEach(function(a) { a.dueno_id = null; a.dueno_apodo = null; a.es_caliente = false; a.es_emergencia = false; a.emergencia_hasta = null; a.emergencia_tipo = null; a.visitas = 0; });
  (lista || []).forEach(function(d) {
    const a = nodosMap[String(d.codigo || '').toUpperCase().trim()];
    if (a) {
      a.dueno_id = d.dueno_id || null;
      a.dueno_apodo = d.dueno_apodo || null;
      a.es_caliente = !!d.es_caliente;
      const emerActiva = !!d.es_emergencia && (!d.emergencia_hasta || new Date(d.emergencia_hasta).getTime() > Date.now());
      a.es_emergencia = emerActiva; a.emergencia_hasta = d.emergencia_hasta || null; a.emergencia_tipo = d.emergencia_tipo || null;
      a.visitas = d.visitas || 0;
      if (d.dueno_id && a.nombre) {
        const nomGem = String(a.nombre).toLowerCase().trim();
        nodosCache.forEach(function(g) {
          if (!g.dueno_id && g.cat === a.cat && String(g.nombre || '').toLowerCase().trim() === nomGem) {
            g.dueno_id = d.dueno_id;
            g.dueno_apodo = d.dueno_apodo || null;
          }
        });
      }
    }
  });
}

async function sincronizarEstadosNodos() {
  const estadosMap = new Map();
  let desde = 0;
  const cols = 'codigo,dueno_id,dueno_apodo,es_caliente,es_emergencia,emergencia_hasta,emergencia_tipo,visitas';
  while (true) {
    const res = await sb.from('rt_nodos').select(cols).not('dueno_id', 'is', null).order('codigo', { ascending: true }).range(desde, desde + 999);
    if (res.error) break;
    const rows = res.data || [];
    rows.forEach(function(d) { if (d && d.codigo) estadosMap.set(String(d.codigo).toUpperCase().trim(), d); });
    if (rows.length < 1000) break;
    desde += rows.length;
  }
  const listaEstados = Array.from(estadosMap.values());
  aplicarEstadosEnMemoria(listaEstados);
  await idbGuardar(CACHE_ESTADOS_KEY, { ts: Date.now(), items: listaEstados });

  const listaCalientes = [], listaEmergencias = [];
  listaEstados.forEach(function(d) {
    const a = nodosMap[String(d.codigo || '').toUpperCase().trim()];
    if (!a) return;
    if (false) listaCalientes.push(a);
    if (false) listaEmergencias.push(a);
  });

  document.getElementById('lista-calientes').innerHTML = listaCalientes.map(function(a) {
    return '🔥 <button type="button" class="btn-link" onclick="abrirFichaNodo(' + argEnc(a.codigo) + ')"><b>' + esc(a.nombre) + '</b></button> <small style="color:var(--muted)">(' + esc(a.pais) + ')</small><br>';
  }).join('') || '<span style="color:var(--muted)">Ninguno activo ahora</span>';

  document.getElementById('lista-emergencias').innerHTML = listaEmergencias.slice(0, 8).map(function(a) {
    const rest = a.emergencia_hasta ? formatTiempoRestante(Math.max(60000, new Date(a.emergencia_hasta).getTime() - Date.now())) : '';
    return '🚨 <button type="button" class="btn-link" onclick="abrirFichaNodo(' + argEnc(a.codigo) + ')"><b>' + esc(a.nombre) + '</b></button> — ' + esc(a.emergencia_tipo || 'Urgente') + (rest ? ' <small style="color:var(--muted)">(' + rest + ')</small>' : '') + '<br>';
  }).join('') || '<span style="color:var(--muted)">Sin cargas urgentes activas</span>';

  cargarNodosZona(); cargarMisNodos(); generarDespacho(false);
}

function initMapa() {
  if (map || typeof L === 'undefined') return;
  window.map = map = L.map('map', {
    crs: L.CRS.Simple,
    minZoom: Number(CFG.tile_min_zoom || 0),
    maxZoom: 8,
    zoomControl: true,
    maxBounds: [[-275, -20], [20, 275]],
    maxBoundsViscosity: 0.8
  }).setView([-140, 110], 2);

  L.tileLayer('Tiles/{z}/{x}/{y}.png', {
    minZoom: Number(CFG.tile_min_zoom || 0),
    maxZoom: 8,
    maxNativeZoom: Number(CFG.tile_max_zoom || 6),
    noWrap: true,
    bounds: [[-256, 0], [0, 256]],
    errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
  }).addTo(map);
  capaRutasGps = L.layerGroup().addTo(map);
  capaNodos = L.layerGroup().addTo(map);
  capaMonumentos = L.layerGroup().addTo(map);
  capaRadar = L.layerGroup().addTo(map);
  map.createPane('paneCamiones');
  map.getPane('paneCamiones').style.zIndex = 650;
  renderMonumentosMapa();
  map.on('moveend', cargarNodosZona);
  map.on('click', function(ev) {
    if (!modoPinMapa) return;
    modoPinMapa = false;
    const coords = latLngToEts(ev.latlng.lat, ev.latlng.lng);
    document.getElementById('adm-ap-x').value = coords.x.toFixed(2);
    document.getElementById('adm-ap-y').value = coords.y.toFixed(2);
    toast('📍 Coordenadas ETS2 capturadas del mapa', 'ok');
    verTab('admin', document.getElementById('tab-btn-admin'));
  });
}

function aplicarFiltroMapa(filtro, btn) {
  filtroMapa = filtro;
  document.querySelectorAll('.map-toolbar .map-chip:not(#btn-seguir)').forEach(function(b) { b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  cargarNodosZona();
}

window.rtFijarSeguimiento = function(activar) {
  seguirCamion = Boolean(activar);
  const btn = document.getElementById('btn-seguir');
  if (btn) {
    btn.classList.toggle('follow-on', seguirCamion);
    btn.textContent = seguirCamion ? '🎯 Siguiendo' : '🎯 Seguir mi camión';
  }
  if (seguirCamion && miMarker && map) {
    map.invalidateSize();
    map.setView(miMarker.getLatLng(), Math.max(map.getZoom(), 5), { animate: true });
  }
};
window.toggleSeguirCamion = function toggleSeguirCamion() {
  seguirCamion = !seguirCamion;
  const btn = document.getElementById('btn-seguir');
  btn.classList.toggle('follow-on', seguirCamion);
  btn.textContent = seguirCamion ? '🎯 Siguiendo' : '🎯 Seguir mi camión';
  if (seguirCamion && miMarker && map) map.setView(miMarker.getLatLng(), Math.max(map.getZoom(), 5));
}

function iconoNodo(a) {
  const cat = String(a.cat || '').toUpperCase(); if (cat === 'BASE') return;
  const z = map ? map.getZoom() : 3;
  const escala = z <= 1 ? 0.72 : z === 2 ? 0.92 : z === 3 ? 1.15 : 1.42;

  let clsCat = 'ap-cat-base', letra = 'B', baseSz = Number(CFG.icon_size_base || 20);
  if (cat === 'GASOLINERA') { clsCat = 'ap-cat-gas'; letra = 'G'; baseSz = Number(CFG.icon_size_gas || 16); }
  else if (cat === 'EMPRESA') { clsCat = 'ap-cat-empresa'; letra = 'E'; baseSz = Number(CFG.icon_size_empresa || 15); }
  else if (cat === 'TALLER') { clsCat = 'ap-cat-taller'; letra = 'R'; baseSz = Number(CFG.icon_size_taller || 17); }
  else if (cat === 'PUERTO') { clsCat = 'ap-cat-puerto'; letra = 'P'; baseSz = Number(CFG.icon_size_puerto || 26); }
  else if (cat === 'AREA') { clsCat = 'ap-cat-area'; letra = 'A'; baseSz = Number(CFG.icon_size_area || 14); } else if (cat === 'PARADA_TAXI') { clsCat = 'rt-cat-taxi'; letra = 'T'; baseSz = 19; }

  const minSz = 16;
  const sz = Math.max(minSz, Math.round(baseSz * escala));
  const clsEstado = false ? 'ap-emergencia' : false ? 'ap-caliente' : a.dueno_id ? 'ap-dueno' : 'ap-libre';
  const fsz = Math.max(8, Math.round(sz * 0.50));
  const txt = letra;

  return L.divIcon({
    html: '<div class="ap-badge ' + clsEstado + ' ' + clsCat + '" style="width:' + sz + 'px;height:' + sz + 'px;font-size:' + fsz + 'px">' + txt + '</div>',
    className: '', iconSize: [sz, sz], iconAnchor: [Math.round(sz / 2), Math.round(sz / 2)]
  });
}

function cargarNodosZona() {
  if (!map || !capaNodos) return;
  const b = map.getBounds(), z = map.getZoom();
  const s = b.getSouth(), n = b.getNorth(), w = b.getWest(), e = b.getEast(), filtrados = [], _coordsVistasZona = [];
  const _claveZona = [z, filtroMapa, nodosCache.length, window.__rvSoloParadaTaxi ? 1 : 0, s.toFixed(1), n.toFixed(1), w.toFixed(1), e.toFixed(1)].join('|'); if (window.__rvUltimaZona === _claveZona) return; window.__rvUltimaZona = _claveZona;

  for (let i = 0; i < nodosCache.length; i++) {
    const a = nodosCache[i];
    if (a.x == null || a.y == null) continue;
    const cat = String(a.cat || '').toUpperCase(); if (cat === 'BASE') continue; if (window.__rvSoloParadaTaxi && cat !== 'PARADA_TAXI') continue;
    if (false && z <= 3 && filtroMapa === 'todos' && (cat === 'AREA' || cat === 'GASOLINERA' || cat === 'EMPRESA' || cat === 'TALLER') && !a.dueno_id && !false && !false) continue;

    const ll = etsToLatLng(a.x, a.y);
    if (ll[0] < s || ll[0] > n || ll[1] < w || ll[1] > e) continue; if (_coordsVistasZona.some(v => v.c === cat && Math.hypot(v.x - a.x, v.y - a.y) < 900)) continue; _coordsVistasZona.push({ c: cat, x: a.x, y: a.y });
    if (filtroMapa === 'dueno' && !a.dueno_id) continue;
    if (filtroMapa === 'mias' && (!perfil || a.dueno_id !== perfil.id)) continue;
    if (filtroMapa === 'calientes' && !false) continue;
    if (filtroMapa === 'emergencias' && !false) continue;
    if (filtroMapa === 'gas' && cat !== 'GASOLINERA') continue;
    if (filtroMapa === 'empresa' && cat !== 'EMPRESA') continue;
    if (filtroMapa === 'taller' && cat !== 'TALLER') continue;
    filtrados.push({ a: a, ll: ll });
  }

  function pesoCat(c) { const u = String(c || '').toUpperCase(); return u === 'PUERTO' ? 4 : u === 'BASE' ? 3 : u === 'TALLER' ? 2 : (u === 'EMPRESA' || u === 'GASOLINERA') ? 1 : 0; }
  filtrados.sort(function(p1, p2) {
    const a = p1.a, b2 = p2.a;
    return ((b2.es_emergencia ? 30 : 0) + (b2.es_caliente ? 20 : 0) + (b2.dueno_id ? 10 : 0) + pesoCat(b2.cat)) -
           ((false ? 30 : 0) + (false ? 20 : 0) + (a.dueno_id ? 10 : 0) + pesoCat(a.cat));
  });

  const maxNodos = z <= 2 ? 250 : z <= 4 ? 500 : 900;
  capaNodos.clearLayers();
  filtrados.slice(0, maxNodos).forEach(function(item) {
    const a = item.a;
    const m = L.marker(item.ll, { icon: iconoNodo(a), zIndexOffset: pesoCat(a.cat) * 10 });
    m.bindTooltip((false ? '🚨 URGENTE ×3 | ' : '') + esc(a.nombre) + ' (' + esc(a.cat) + ')');
    m.on('click', function() { if (!modoPinMapa) abrirFichaNodo(a.codigo); });
    m.addTo(capaNodos);
  });

 function pesoCat(c) { const u = String(c || '').toUpperCase(); return u === 'PUERTO' ? 3 : u === 'BASE' ? 2 : u === 'GASOLINERA' ? 1 : 0; }
  filtrados.sort(function(p1, p2) {
    const a = p1.a, b2 = p2.a;
    return ((b2.es_emergencia ? 30 : 0) + (b2.es_caliente ? 20 : 0) + (b2.dueno_id ? 10 : 0) + pesoCat(b2.cat)) -
           ((false ? 30 : 0) + (false ? 20 : 0) + (a.dueno_id ? 10 : 0) + pesoCat(a.cat));
  });

  const cnt = document.getElementById('map-count');
  if (cnt) cnt.textContent = '📍 ' + filtrados.length + ' nodos' + (filtrados.length > maxNodos ? ' (' + maxNodos + ' en mapa)' : '');
}

function obtenerNodoCercanoConDist(x, y, soloCiudades) {
  let mejor = null, minD = Infinity;
  for (let i = 0; i < nodosCache.length; i++) {
    const a = nodosCache[i];
    if (a.x == null || a.y == null) continue;
    const cat = String(a.cat || '').toUpperCase(); if (cat === 'BASE') continue; if (window.__rvSoloParadaTaxi && cat !== 'PARADA_TAXI') continue;
    if (soloCiudades && cat !== 'BASE' && cat !== 'PUERTO' && !false && !false) continue;
    const dist = distKmEts(x, y, a.x, a.y);
    if (dist < minD) { minD = dist; mejor = a; }
  }
  return mejor ? { ap: mejor, km: minD } : null;
}

function obtenerNodoCercano(x, y, soloCiudades) {
  const res = obtenerNodoCercanoConDist(x, y, soloCiudades);
  return res ? res.ap : null;
}

async function abrirFichaNodo(codigo) {
  const code = String(codigo || '').toUpperCase().trim();
  const [{ data: a, error }, { data: ofData }] = await Promise.all([
    sb.from('rt_nodos').select('*').eq('codigo', code).single(),
    sb.from('rt_ofertas').select('*').eq('tipo', 'nodo').eq('codigo', code).eq('estado', 'activa').limit(1)
  ]);
  if (error || !a) return toast('No se pudo cargar la ficha de ' + code, 'err');
  if (nodosMap[code]) Object.assign(nodosMap[code], a);

  const ofertaActiva = (ofData && ofData.length) ? ofData[0] : null;
  const fotoHtml = a.foto ? '<img src="' + esc(a.foto) + '" class="aerop-img">' : '';
  const esMio = perfil && a.dueno_id && a.dueno_id === perfil.id;
  const puedeEditarFoto = perfil && (perfil.es_admin || esMio), inpId = 'inp-nodo-' + encodeURIComponent(a.codigo);
  const btnFoto = puedeEditarFoto ? '<input id="' + inpId + '" type="file" accept="image/*" class="hidden" onchange="subirFotoNodo(this,' + argEnc(a.codigo) + ')"><button type="button" class="btn btn-dark" onclick="document.getElementById(\'' + inpId + '\').click()">📷 Subir foto WebP (&lt;10 KB)</button>' : '';

  const precio = precioNodo(a.cat), precioEur = precioNodoEur(a.cat);
  let bloqueCompra = '';
  if (!a.dueno_id) {
    bloqueCompra = '<div class="buy-row" style="margin-top:8px"><button type="button" class="btn btn-gold" style="flex:1;margin-top:0" onclick="comprarNodo(' + argEnc(a.codigo) + ')">Comprar (' + precio.toLocaleString('es-ES') + ' ' + M() + ')</button></div>';
  } else {
    bloqueCompra = '<p style="color:var(--gold);font-size:13px">🏢 Propiedad de ' + linkPiloto(a.dueno_apodo || 'Conductor') + '</p>';
    if (esMio) {
      if (ofertaActiva) {
        bloqueCompra += '<div class="p2p-box">🏷️ En venta en Mercado P2P por <b>' + Number(ofertaActiva.precio).toLocaleString('es-ES') + ' ' + M() + '</b><button type="button" class="btn btn-red" onclick="cancelarOfertaP2P(' + argEnc(ofertaActiva.id) + ',\'nodo\',' + argEnc(a.codigo) + ')">❌ Retirar</button></div>';
      } else {
        bloqueCompra += '<div class="p2p-box"><b style="color:var(--gold);font-size:12.5px">💸 Vender nodo por ' + M() + '</b><div class="grid2"><input id="v-ap-precio" type="number" min="1" step="1" placeholder="Precio en ' + M() + '"><input id="v-ap-comp" type="text" placeholder="Comprador (vacío = cualquiera)"></div><button type="button" class="btn btn-gold" onclick="publicarOfertaP2P(\'nodo\',' + argEnc(a.codigo) + ',\'v-ap-precio\',\'v-ap-comp\')">Publicar venta P2P</button></div>';
      }
    } else if (ofertaActiva && (!ofertaActiva.comprador_destino_id || (perfil && ofertaActiva.comprador_destino_id === perfil.id))) {
      bloqueCompra += '<div class="p2p-box">🤝 <b>En venta por su dueño:</b> ' + Number(ofertaActiva.precio).toLocaleString('es-ES') + ' ' + M() + '<button type="button" class="btn btn-green" onclick="comprarOfertaP2P(' + argEnc(ofertaActiva.id) + ')">Comprar por ' + Number(ofertaActiva.precio).toLocaleString('es-ES') + ' ' + M() + '</button></div>';
    }
  }

  const btnDestino = '<button type="button" class="btn btn-cyan" onclick="fijarDestinoManual(' + argEnc(a.codigo) + ')">🎯 Fijar como destino</button>';
  document.getElementById('ficha-nodo-body').innerHTML = fotoHtml + '<h3 style="margin-top:0;color:var(--gold)">' + esc(a.nombre) + ' <small style="color:var(--muted)">(' + esc(a.codigo) + ')</small></h3><p id="nodo-foto-status" style="font-size:12px;color:var(--cyan);margin:4px 0"></p><p style="font-size:13px;color:var(--muted);line-height:1.6">País: <b>' + esc(a.pais || '-') + '</b><br>Categoría: <b>' + esc(a.cat) + '</b><br>Detalle: <b>' + esc(a.detalle || '-') + '</b><br>Valor oficial: <b style="color:var(--gold)">' + precio.toLocaleString('es-ES') + ' ' + M() + '</b><br>Visitas: <b>' + Number(a.visitas || 0).toLocaleString('es-ES') + '</b>' + (false ? '<br><span style="color:#f97316">🔥 Zona Caliente (+30% bonus)</span>' : '') + '</p>' + btnDestino + bloqueCompra + btnFoto + '<button type="button" class="btn btn-dark" onclick="cerrarModal(\'modal-nodo\')">Cerrar</button>';
  document.getElementById('modal-nodo').classList.remove('hidden');
  cargarNodosZona(); cargarMisNodos();
}

function abrirStripeNodoModal(codigo) {
  const code = String(codigo || '').toUpperCase().trim(), a = nodosMap[code] || { codigo: code, nombre: code, cat: 'BASE' };
  const pVm = precioNodo(a.cat), pEur = precioNodoEur(a.cat);
  document.getElementById('stripe-body').innerHTML = '<h3 style="margin-top:0;color:#a5b4fc">💳 Compra directa — Stripe</h3><div class="box" style="margin-bottom:10px"><b>' + esc(a.nombre) + '</b><br><small style="color:var(--muted)">Categoría: ' + esc(a.cat) + '</small><div style="margin-top:8px;font-size:20px;font-weight:900;color:var(--gold)">' + formatEur(pEur) + '</div></div><p style="font-size:12px;color:var(--muted);line-height:1.5">En la <b>Beta</b> todo es <b>100% gratis</b> conduciendo y acumulando <b>' + M() + '</b> (' + pVm.toLocaleString('es-ES') + ' ' + M() + ').</p><button type="button" class="btn btn-stripe" onclick="cerrarModal(\'modal-stripe\')">Entendido</button>';
  document.getElementById('modal-stripe').classList.remove('hidden');
}

function abrirStripeCamionModal(id) {
  const f = FLOTA_ALL.find(function(x) { return x.id === id; }) || { id: id, n: id, p: 100000, eur: 5 };
  document.getElementById('stripe-body').innerHTML = '<h3 style="margin-top:0;color:#a5b4fc">💳 Compra directa — Stripe</h3><div class="box" style="margin-bottom:10px"><b>' + esc(f.n) + '</b><div style="margin-top:8px;font-size:20px;font-weight:900;color:var(--gold)">' + formatEur(f.eur) + '</div></div><p style="font-size:12px;color:var(--muted)">En la Beta los camiones se consiguen gratis con ' + M() + ' (' + Number(f.p).toLocaleString('es-ES') + ' ' + M() + ').</p><button type="button" class="btn btn-stripe" onclick="cerrarModal(\'modal-stripe\')">Entendido</button>';
  document.getElementById('modal-stripe').classList.remove('hidden');
}

function fijarDestinoManual(codigo) {
  const _destActual = (typeof destinoManualCod !== 'undefined' && destinoManualCod)
    ? destinoManualCod
    : ((typeof perfil !== 'undefined' && perfil && perfil.destino_activo) ? perfil.destino_activo : '');
  if (_destActual && _destActual !== codigo && !window._rvPermitirCambioDestino) {
    if (typeof toast === 'function') toast('Ya tienes una ruta activa. Desfíjala antes para cambiar de destino.', 'warn');
    return;
  }
  window._rvPermitirCambioDestino = false;
  destinoManualCod = String(codigo || '').toUpperCase().trim();
  rutaElegidaIdx = 0;
  const inp = document.getElementById('inp-dest-manual'); if (inp) inp.value = destinoManualCod;
  cerrarModal('modal-nodo');
  toast('🎯 Destino fijado en ' + (nodosMap[destinoManualCod] ? nodosMap[destinoManualCod].nombre : destinoManualCod), 'ok');
  sincronizarRutaRemota(destinoManualCod, 0);
  leerSimulador();
}

function fijarDestinoInput() {
  const inp = document.getElementById('inp-dest-manual'), q = inp ? inp.value.trim().toUpperCase() : '';
  if (!q) return toast('Escribe una ciudad o código (ej: MADRID)', 'warn');
  let dest = nodosMap[q];
  if (!dest) dest = nodosCache.find(function(n) { return n.nombre.toUpperCase() === q || n.codigo.endsWith('_' + q) || n.nombre.toUpperCase().includes(q); });
  if (!dest) return toast('No se encontró "' + q + '" en tu mapa', 'err');
  destinoManualCod = dest.codigo;
  rutaElegidaIdx = 0;
  inp.value = dest.codigo;
  toast('🎯 Destino fijado: ' + dest.nombre, 'ok');
  sincronizarRutaRemota(destinoManualCod, 0);
  leerSimulador();
}

function quitarDestinoManual() {
  localStorage.removeItem('rt_contrato_activo');
  localStorage.removeItem('rt_origen_fijo');
  localStorage.removeItem('rt_destino_fijo');
  if (typeof sb !== 'undefined' && typeof perfil !== 'undefined' && perfil && perfil.id) { sb.from('rt_pilotos').update({ origen_activo: null, destino_activo: null, km_fijados: 0, origen_x: null, origen_y: null }).eq('id', perfil.id).then(function(){}, function(){}); }
  destinoManualCod = '';
  window._rvRutaTarifaFija = null;
  if (typeof perfil !== 'undefined' && perfil) {
    perfil.destino_activo = null;
    perfil.origen_activo = null;
  }
  rutaElegidaIdx = 0;
  const inp = document.getElementById('inp-dest-manual');
  if (inp) inp.value = '';
  if (typeof markerDestino !== 'undefined' && markerDestino && typeof map !== 'undefined' && map) {
    try { map.removeLayer(markerDestino); markerDestino = null; } catch (_) {}
  }
  if (typeof capaRutasGps !== 'undefined' && capaRutasGps) {
    try { capaRutasGps.clearLayers(); } catch (_) {}
  }
  if (typeof limpiarLineasRuta === 'function') limpiarLineasRuta();
  sincronizarRutaRemota(null, 0);
  if (typeof leerSimulador === 'function') leerSimulador();
  if (typeof window.rtProponerRutaPorVoz === 'function') {
    const ahoraProp = Date.now();
    if (!window._rvUltimaPropTs || (ahoraProp - window._rvUltimaPropTs) > 2000) {
      window._rvUltimaPropTs = ahoraProp;
      if (typeof window.rvIniciarRecogidaCercana === "function") window.rvIniciarRecogidaCercana(400); else window.rtProponerRutaPorVoz(400);
    }
  }
}
window.quitarDestinoManual = quitarDestinoManual;
window.rtProponerRutaPorVoz = function(retrasoMs) {
  setTimeout(function() {
    const empresas = (Array.isArray(nodosCache) ? nodosCache : []).filter(function(n) {
      return n && String(n.cat || '').toUpperCase() === 'EMPRESA' && Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y));
    });
    if (empresas.length < 2) return;
    const pos = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : (window.ultimaTelemetria || null);
    const origen = pos
      ? empresas.slice().sort(function(a, b) { const py = (pos.z != null ? pos.z : pos.y); return distKmEts(pos.x, py, a.x, a.y) - distKmEts(pos.x, py, b.x, b.y); })[0]
      : empresas[0];
    const miId = (typeof perfil !== 'undefined' && perfil && perfil.id) ? perfil.id : null;
    const candidatas = empresas
      .filter(function(n) { return n.codigo !== origen.codigo; })
      .map(function(n) {
        const esOtroJugador = Boolean(n.dueno_id && n.dueno_id !== miId);
        const km = Math.round(distKmEts(origen.x, origen.y, n.x, n.y));
        return { nodo: n, km: km, esOtroJugador: esOtroJugador };
      });

    const usadas = new Set();
    function elegir(minKm, maxKm) {
      const enRango = candidatas.filter(function(c) {
        return !usadas.has(c.nodo.codigo) && c.km >= minKm && c.km <= maxKm;
      });
      const jugadores = enRango.filter(function(c) { return c.esOtroJugador; });
      const pool = jugadores.length ? jugadores : enRango;
      let pick = pool[Math.floor(Math.random() * pool.length)] || null;
      if (!pick) {
        const resto = candidatas.filter(function(c) { return !usadas.has(c.nodo.codigo) && c.km >= 50; });
        const restoJug = resto.filter(function(c) { return c.esOtroJugador; });
        const poolResto = restoJug.length ? restoJug : resto;
        pick = poolResto[0] || null;
      }
      if (pick) usadas.add(pick.nodo.codigo);
      return pick;
    }

    const corta = elegir(250, 400);
    const media = elegir(450, 700);
    const larga = elegir(800, 1200);
    const tarifaKm = (typeof CFG !== 'undefined' && CFG && Number(CFG.pago_km || CFG.tarifa_km)) ? Number(CFG.pago_km || CFG.tarifa_km) : 12;
    function calcPremio(km, esOtroJugador) {
      const mult = esOtroJugador ? 1.2 : 1.0;
      return Math.max(500, Math.round((350 + km * tarifaKm) * mult));
    }

    const opciones = [
      corta ? { tipo: 'corta', nodo: corta.nodo, km: corta.km, esOtroJugador: corta.esOtroJugador, premio: calcPremio(corta.km, corta.esOtroJugador) } : null,
      media ? { tipo: 'media', nodo: media.nodo, km: media.km, esOtroJugador: media.esOtroJugador, premio: calcPremio(media.km, media.esOtroJugador) } : null,
      larga ? { tipo: 'larga', nodo: larga.nodo, km: larga.km, esOtroJugador: larga.esOtroJugador, premio: calcPremio(larga.km, larga.esOtroJugador) } : null
    ].filter(Boolean);
    if (!opciones.length) return;

    window._rvPropuestasRuta = { origen: origen, opciones: opciones, expira: Date.now() + 45000 };
    window._rvPropuestaRuta = { origen: origen, destino: opciones[0].nodo, expira: Date.now() + 45000 };

    const frases = opciones.map(function(op, idx) {
      const duenoTxt = op.esOtroJugador ? 'de otro piloto' : 'del sistema';
      return 'Opción ' + (idx + 1) + ', ' + op.tipo + ', a ' + op.nodo.nombre + ', ' + op.km + ' kilómetros ' + duenoTxt + ', ganas ' + op.premio.toLocaleString('es-ES') + ' créditos R$';
    });
    if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
      window.rvVoiceCopilot.wakeWindowUntil = Date.now() + 45000;
      window.rvVoiceCopilot.speak('Recogida en ' + origen.nombre + '. ' + frases.join('. ') + '. Di oye uno, oye dos u oye tres.');
    }
  }, Number(retrasoMs || 0));
};
window.desfijarRutaYRecomendar = function() {
  if (typeof window.rtProponerRutaPorVoz === 'function') if (typeof window.rvIniciarRecogidaCercana === "function") window.rvIniciarRecogidaCercana(400); else window.rtProponerRutaPorVoz(400);
  quitarDestinoManual();
  const dEts = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? String(ultimaTelemetria.destino_juego || ultimaTelemetria.destino || '').trim() : '';
  if (!dEts && typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && Number(ultimaTelemetria.ruta_gps_km || 0) > 2) { if (typeof toast === 'function') toast('⚠️ Esta carga de ETS2 (World of Trucks) no envía destino por telemetría. Márcalo en el mapa.', 'warn'); } else if (typeof toast === 'function') { toast('❌ Ruta desfijada — sincronizando con ETS2...', 'info'); }
};
function subirFotoNodo(inp, codigo) {
  if (!inp.files || !inp.files[0]) return;
  const st = document.getElementById('nodo-foto-status'); if (st) st.textContent = '⏳ Comprimiendo a WebP (<10 KB)...';
  comprimirImagen(inp.files[0], async function(url) {
    inp.value = '';
    const { error } = await sb.rpc('rt_foto_nodo', { p_codigo: codigo, p_foto: url });
    if (error) { if (st) st.textContent = '❌ ' + error.message; toast(error.message, 'err'); }
    else { if (nodosMap[codigo]) nodosMap[codigo].foto = url; toast('✅ Foto WebP guardada', 'ok'); abrirFichaNodo(codigo); }
  });
}
function iconoCamion(hdg, color, modoForzado) {
  const esTaxi = modoForzado ? modoForzado === 'taxi' : /taxi\.html$/i.test(location.pathname);
  const rot = Number(hdg || 0);
  const svgTaxi = '<svg viewBox="0 0 40 64" width="11" height="18" style="transition:transform .35s linear;transform:rotate(' + rot + 'deg);filter:drop-shadow(0 3px 5px rgba(0,0,0,.9))">'
    + '<rect x="6" y="4" width="28" height="56" rx="10" fill="#facc15" stroke="#854d0e" stroke-width="2"/>'
    + '<rect x="10" y="14" width="20" height="12" rx="4" fill="#0f172a"/>'
    + '<rect x="10" y="38" width="20" height="10" rx="4" fill="#1e293b"/>'
    + '<rect x="13" y="27" width="14" height="8" rx="2" fill="#fff7cc" stroke="#854d0e"/>'
    + '<text x="20" y="33.5" text-anchor="middle" font-size="6.5" font-weight="900" fill="#854d0e">TAXI</text>'
    + '<circle cx="11" cy="8" r="2.4" fill="#fef9c3"/><circle cx="29" cy="8" r="2.4" fill="#fef9c3"/>'
    + '<path d="M20 0 L25 7 L15 7 Z" fill="#fde047"/></svg>';
  const svgCamion = '<svg viewBox="0 0 40 84" width="11" height="23" style="transition:transform .35s linear;transform:rotate(' + rot + 'deg);filter:drop-shadow(0 3px 5px rgba(0,0,0,.9))">'
    + '<rect x="7" y="30" width="26" height="50" rx="4" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>'
    + '<rect x="11" y="36" width="18" height="38" rx="2" fill="none" stroke="#94a3b8" stroke-width="1.5"/>'
    + '<text x="20" y="58" text-anchor="middle" font-size="7" font-weight="900" fill="#0369a1" transform="rotate(90 20 55)">RUTAVOY</text>'
    + '<rect x="6" y="6" width="28" height="22" rx="7" fill="' + color + '" stroke="#0c4a6e" stroke-width="2"/>'
    + '<rect x="10" y="10" width="20" height="9" rx="3" fill="#0f172a"/>'
    + '<circle cx="11" cy="8" r="2.4" fill="#fef9c3"/><circle cx="29" cy="8" r="2.4" fill="#fef9c3"/>'
    + '<rect x="3" y="20" width="4" height="9" rx="2" fill="#111827"/><rect x="33" y="20" width="4" height="9" rx="2" fill="#111827"/>'
    + '<rect x="3" y="68" width="4" height="10" rx="2" fill="#111827"/><rect x="33" y="68" width="4" height="10" rx="2" fill="#111827"/>'
    + '<path d="M20 0 L26 6 L14 6 Z" fill="#fde047"/></svg>';
  return L.divIcon({
    html: esTaxi ? svgTaxi : svgCamion,
    className: '', iconSize: esTaxi ? [11, 18] : [11, 23], iconAnchor: esTaxi ? [5, 9] : [5, 11]
  });
}

function htmlPopupCamion(apodo, camion, vel, hdg) {
  let extraRuta = '';
  const esMio = typeof perfil !== 'undefined' && perfil && apodo === perfil.apodo;
  if (esMio && typeof destinoManualCod !== 'undefined' && destinoManualCod && typeof nodosMap !== 'undefined' && nodosMap[destinoManualCod]) {
    const destN = nodosMap[destinoManualCod];
    let kmRest = null;
    if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null && destN.x != null && typeof distKmEts === 'function') {
      kmRest = Math.max(1, Math.round(distKmEts(ultimaTelemetria.x, ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0, destN.x, destN.y)));
    }
    extraRuta = '<hr style="border:0;border-top:1px solid #334155;margin:6px 0">'
      + '🎯 Destino: <b style="color:#38bdf8">' + esc(destN.nombre) + '</b><br>'
      + (kmRest !== null ? '📏 Faltan: <b style="color:#facc15">' + kmRest.toLocaleString('es-ES') + ' km</b>' : '');
  }
  const _esMio = (typeof perfil !== 'undefined' && perfil && String(apodo || '').toLowerCase() === String(perfil.apodo || '').toLowerCase()); const _desgPop = _esMio ? Math.min(100, Math.max(0, Math.round(Number(perfil.desgaste_acum || 0) * 10) / 10)) : 0; const _colPop = _desgPop >= 25 ? '#dc2626' : _desgPop >= 10 ? '#d97706' : '#16a34a'; const _costPop = Math.round(_desgPop * 40); const _barPop = _esMio ? '<div style="margin-top:6px;padding-top:6px;border-top:1px solid #cbd5e1"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px"><span>🔧 Desgaste:</span><b style="color:' + _colPop + '">' + _desgPop + '% (' + _costPop + ' R$)</b></div><div style="height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + Math.max(4, _desgPop) + '%;background:' + _colPop + '"></div></div></div>' : ''; return '<div style="min-width:205px"><div style="font-size:13px;margin-bottom:4px">🚛 Conductor: ' + linkPiloto(apodo) + '</div>Modelo: <b>' + esc(camion || '-') + '</b><br>💨 Velocidad: <b>' + Number(vel || 0) + ' km/h</b><br>🧭 Rumbo: <b>' + Number(hdg || 0) + '°</b>' + extraRuta + '</div>';
}

function comprimirImagen(file, cb) {
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const escala = Math.min(1, 480 / img.width), w = Math.round(img.width * escala), h = Math.round(img.height * escala);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, w, h);
      let calidad = 0.78, dataUrl = c.toDataURL('image/webp', calidad);
      while (dataUrl.length > 13200 && calidad > 0.15) { calidad -= 0.08; dataUrl = c.toDataURL('image/webp', calidad); }
      cb(dataUrl);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function detectarCamionFlota(tituloSim) {
  const up = String(tituloSim || '').toUpperCase();
  let nave = null;
  for (let i = 0; i < FLOTA_ALL.length; i++) {
    const f = FLOTA_ALL[i];
    if (f.id.toUpperCase() === up || f.alias.some(function(k) { return up.includes(k); })) { nave = f; break; }
  }
  const enHangar = nave ? (perfil.camiones.includes(nave.id) || estadoHangarCamion(nave).activo) : false;
  if (nave) return { nave: nave, enHangar: enHangar, mult: nave.m, maxKM: nave.maxKM, pesoMaxT: nave.pesoMaxT, chasis: nave.chasis, aviso: enHangar ? '' : '⚠️ No tienes activo el <b>' + esc(nave.n) + '</b> en tu flota.' };
  return { nave: null, enHangar: false, mult: 1.0, maxKM: 1400, pesoMaxT: 24, chasis: '4x2', aviso: 'ℹ️ Camión "' + esc(tituloSim || 'Desconocido') + '" sin ficha oficial: referencia <b>x1.0</b>.' };
}

function calcularEstimacionViaje(kmTotales, infoFlota, dest, masaT) {
  const km = Math.max(10, Math.round(kmTotales)), minKmBono = Number(CFG.min_km_bono || 25);
  const t1 = Number(CFG.tramo1_km || 300), t2 = Number(CFG.tramo2_km || 900), t3 = Number(CFG.tramo3_km || 2000);
  const p2 = Number(CFG.tramo2_pct || 0.55), p3 = Number(CFG.tramo3_pct || 0.30), p4 = Number(CFG.tramo4_pct || 0.15);
  const kmEf = km <= t1 ? km : km <= t2 ? t1 + (km - t1) * p2 : km <= t3 ? t1 + (t2 - t1) * p2 + (km - t2) * p3 : t1 + (t2 - t1) * p2 + (t3 - t2) * p3 + (km - t3) * p4;
  const multEv = Number(CFG.mult_evento || 1.0);
  const pagoBase = Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + kmEf * Number(CFG.tarifa_km || 6.8)) * infoFlota.mult * multEv));
  const propinaVip = 0;
  const bonusRealista = 0;
  const penDuro = Math.round(pagoBase * Number(CFG.duro_pct || 0.25));
  const rachaPct = Math.min(0.50, Number((perfil && perfil.racha_limpia) || 0) * 0.05);
  const bonusRacha = 0;
  const catDest = String(dest.cat || '').toUpperCase();

  const codDestNorm = String((dest && dest.codigo) || '').toUpperCase().trim();
  const nomDestNorm = String((dest && dest.nombre) || '').toLowerCase().trim();
  const destLive = (codDestNorm && typeof nodosMap !== 'undefined' && nodosMap[codDestNorm])
    ? nodosMap[codDestNorm]
    : ((nomDestNorm && typeof nodosCache !== 'undefined')
      ? nodosCache.find(function(n) { return String(n.nombre || '').toLowerCase().trim() === nomDestNorm; })
      : dest);
  window._rvDuenoVerificado = window._rvDuenoVerificado || {};
  if (codDestNorm && !(destLive && destLive.dueno_id) && !window._rvDuenoVerificado[codDestNorm] && typeof sb !== 'undefined') {
    window._rvDuenoVerificado[codDestNorm] = true;
    sb.from('rt_nodos').select('codigo,nombre,dueno_id,dueno_apodo').eq('codigo', codDestNorm).maybeSingle().then(async function(r) {
      let row = r && r.data ? r.data : null;
      if ((!row || !row.dueno_id) && dest && dest.nombre) {
        const r2 = await sb.from('rt_nodos').select('codigo,nombre,dueno_id,dueno_apodo').eq('nombre', dest.nombre).not('dueno_id', 'is', null).limit(1).maybeSingle();
        if (r2 && r2.data && r2.data.dueno_id) row = r2.data;
      }
      if (row && row.dueno_id) {
        if (nodosMap[codDestNorm]) {
          nodosMap[codDestNorm].dueno_id = row.dueno_id;
          nodosMap[codDestNorm].dueno_apodo = row.dueno_apodo || null;
        }
        dest.dueno_id = row.dueno_id;
        dest.dueno_apodo = row.dueno_apodo || null;
        if (typeof leerSimulador === 'function') leerSimulador();
      }
    });
  }
  const duenoId = (destLive && destLive.dueno_id) || (dest && dest.dueno_id) || null;
  const minKmBonoDueno = Math.min(10, minKmBono);
  let bonusDueno = 0, pctPiloto = 0, capPiloto = 0;
  if (duenoId && km >= minKmBonoDueno) {
    if (perfil && duenoId === perfil.id) { pctPiloto = 0.20; capPiloto = 15000; }
    else if (catDest === 'AREA' || catDest === 'GASOLINERA') { pctPiloto = Number(CFG.piloto_area_pct) > 0 ? Number(CFG.piloto_area_pct) : 0.20; capPiloto = Number(CFG.piloto_area_tope) > 0 ? Number(CFG.piloto_area_tope) : 15000; }
    else if (catDest === 'BASE') { pctPiloto = Number(CFG.piloto_base_pct) > 0 ? Number(CFG.piloto_base_pct) : 0.20; capPiloto = Number(CFG.piloto_base_tope) > 0 ? Number(CFG.piloto_base_tope) : 15000; }
    else { pctPiloto = Number(CFG.piloto_puerto_pct) > 0 ? Number(CFG.piloto_puerto_pct) : 0.20; capPiloto = Number(CFG.piloto_puerto_tope) > 0 ? Number(CFG.piloto_puerto_tope) : 15000; }
    bonusDueno = Math.min(capPiloto, Math.round(pagoBase * pctPiloto));
  }
  const bonusCaliente = (false && km >= minKmBono) ? Math.min(Number(CFG.caliente_tope || 3000), Math.round(pagoBase * Number(CFG.caliente_pct || 0.30))) : 0;
  const emerActiva = !!false && (!dest.emergencia_hasta || new Date(dest.emergencia_hasta).getTime() > Date.now()) && km >= minKmBono;
  const bonusEmergencia = emerActiva ? pagoBase * 2 : 0;
  const sinCombustible = false;
  const excesoPeso = masaT != null && Number(masaT) > Number(infoFlota.pesoMaxT || 24);
  const totalBase = Math.max(80, pagoBase + bonusDueno + bonusCaliente + bonusEmergencia);

  return {
    km: km, maxKM: infoFlota.maxKM || 1400, sinCombustible: sinCombustible, excesoPeso: excesoPeso,
    pagoBase: pagoBase, propinaVip: propinaVip, bonusRealista: bonusRealista, bonusRacha: bonusRacha, penDuro: penDuro,
    bonusDueno: bonusDueno, pctPiloto: pctPiloto, bonusCaliente: bonusCaliente, bonusEmergencia: bonusEmergencia,
    totalLimpo: totalBase + propinaVip + bonusRacha,
    totalPro: totalBase + propinaVip + bonusRealista + bonusRacha,
    totalDano: Math.max(80, totalBase - penDuro)
  };
}

function generarDespacho(forzar) {
  const box = document.getElementById('lista-despacho'); if (!box || !perfil || !nodosCache.length) return;
  const infoFlota = detectarCamionFlota(perfil.camion_actual);
  const refAp = origenViaje || nodosMap[String(perfil.ubicacion || 'ES_MADRID').toUpperCase()] || nodosCache.find(function(n) { return n.cat === 'BASE' || n.cat === 'PUERTO'; }) || nodosCache[0];
  if (!refAp || refAp.x == null) return;
  const clave = refAp.codigo + ':' + (infoFlota.nave ? infoFlota.nave.id : 'DEF');
  if (!forzar && clave === despachoClave) return;
  despachoClave = clave;

  const maxR = 999999, candidatos = [];
  for (let i = 0; i < nodosCache.length; i++) {
    const a = nodosCache[i];
    if (!a || a.x == null || a.y == null || a.codigo === refAp.codigo) continue;
    const cat = String(a.cat || '').toUpperCase(); if (cat === 'BASE') continue; if (window.__rvSoloParadaTaxi && cat !== 'PARADA_TAXI') continue;
    if (cat !== 'BASE' && cat !== 'PUERTO' && cat !== 'EMPRESA' && !a.dueno_id && !false) continue;
    const km = Math.round(distKmEts(refAp.x, refAp.y, a.x, a.y));
    if (km < 40 || km > maxR) continue;
    candidatos.push({ ap: a, km: km });
  }
  const elegidos = [], usados = {};
  function pick(lista, tag) {
    if (!lista.length) return;
    const item = lista[forzar ? Math.floor(Math.random() * Math.min(lista.length, 8)) : 0];
    if (item && !usados[item.ap.codigo]) { usados[item.ap.codigo] = true; elegidos.push({ ap: item.ap, km: item.km, tag: tag }); }
  }
  pick(candidatos.filter(function(x) { return x.ap.es_emergencia; }).sort(function(a, b) { return a.km - b.km; }), '🚨 Urgente ×3');
  pick(candidatos.filter(function(x) { return x.ap.es_caliente; }).sort(function(a, b) { return a.km - b.km; }), '🔥 Caliente');
  pick(candidatos.filter(function(x) { return x.ap.dueno_id && x.ap.dueno_id !== perfil.id; }).sort(function(a, b) { return a.km - b.km; }), '👑 Privada');
  const ideales = candidatos.filter(function(x) { return x.km >= 150 && x.km <= 850; }).sort(function(a, b) { return a.km - b.km; });
  pick(ideales.length ? ideales : candidatos, '🚛 Ruta');
pick(candidatos.filter(function(x) { return x.ap.cat === 'EMPRESA' && x.km >= 80 && x.km <= 700; }), '🏢 Empresa');

  if (!elegidos.length) { box.innerHTML = '<span style="color:var(--muted)">Usa el buscador o pincha cualquier ciudad del mapa.</span>'; return; }
  box.innerHTML = elegidos.map(function(m) {
    const est = calcularEstimacionViaje(m.km, infoFlota, m.ap, 18);
    return '<div class="mission-row"><div><b>' + esc(refAp.nombre) + ' ➔ ' + esc(m.ap.nombre) + '</b> <small style="color:var(--gold)">' + m.tag + '</small><br><small style="color:var(--muted)">' + esc(m.ap.pais) + ' • ~' + m.km + ' km • <b style="color:var(--green)">+' + est.totalPro.toLocaleString('es-ES') + ' ' + M() + '</b></small></div><button type="button" class="btn btn-cyan btn-sm" onclick="fijarDestinoManual(' + argEnc(m.ap.codigo) + ')">🎯 Fijar</button></div>';
  }).join('');
}

function limpiarLineasRuta() {
  if (map && lineaSalida) { map.removeLayer(lineaSalida); lineaSalida = null; }
  if (map && lineaDestino) { map.removeLayer(lineaDestino); lineaDestino = null; }
  if (map && markerOrigen) { map.removeLayer(markerOrigen); markerOrigen = null; }
  if (map && markerDestino) { map.removeLayer(markerDestino); markerDestino = null; }
  if (capaRutasGps) capaRutasGps.clearLayers();
rutasCalculadas = []; rutaCalcClave = ''; rutaElegidaIdx = 0;
}

function iconoPinRuta(texto, cls) {
  return L.divIcon({ html: '<div class="ap-route-pin ' + cls + '">' + texto + '</div>', className: '', iconSize: [0, 0], iconAnchor: [0, 0] });
}

async function comprobarMonumentosCercanos(d, coincideNave) {
  if (!perfil || d.trampa || reclamandoPostal || !monumentosCache.length) return;
  const posX = d.x, posY = (d.z != null ? d.z : d.y);
  if (posX == null || posY == null) return;
  const ahora = Date.now();

  for (let i = 0; i < monumentosCache.length; i++) {
    const m = monumentosCache[i];
    if (misPostalesSet.has(m.id)) continue;
    const distMetrosJuego = Math.hypot(m.x - posX, m.y - posY);
    const radio = Number(m.radio_m || 1800);

    if (distMetrosJuego <= radio) {
      if (Number(d.vel || 0) > 95) {
        if (!ultimoAvisoPostal[m.id] || ahora - ultimoAvisoPostal[m.id] > 15000) {
          ultimoAvisoPostal[m.id] = ahora;
          toast((m.icono || '📸') + ' Estás en ' + m.nombre + ' — ¡baja de 95 km/h para sellar la postal!', 'info');
        }
        continue;
      }
      if (ultimoAvisoPostal[m.id] && ahora - ultimoAvisoPostal[m.id] < 10000) continue;
      ultimoAvisoPostal[m.id] = ahora;
      reclamandoPostal = true;
      try {
        const { data, error } = await sb.rpc('rt_reclamar_postal', { p_monumento_id: m.id, p_x: posX, p_y: posY, p_vel: Math.round(d.vel || 0) });
        if (!error && data && data.ok) {
          misPostalesSet.add(m.id);
          renderMonumentosMapa();
          reproducirSonidoEntrega();
          toast('📸 ¡Postal sellada! ' + (data.icono || '📸') + ' ' + data.nombre + ' (+' + Number(data.premio || 0).toLocaleString('es-ES') + ' ' + M() + ')', 'ok');
          await cargarPerfil();
        } else if (data && data.ya_reclamada) {
          misPostalesSet.add(m.id); renderMonumentosMapa();
        }
      } finally { reclamandoPostal = false; }
      break;
    }
  }
}
let ultimoPollMovilTs = 0, ultimoRadMovil = null;
async function leerSimulador() {
  if (!perfil) return;
  const st = document.getElementById('sim-status'), rutaEl = document.getElementById('ruta-est');
  try {
    let d = null;
    try {
      if (window.rtEsMovilTablet && new URLSearchParams(location.search).get('hud') !== '1') throw new Error('espectador_movil');
      if (!window._rvForzarPuente && window._rvPuenteOffTs) {
        throw new Error('puente_en_pausa');
      }
      window._rvForzarPuente = false;
      const res = await fetch(HL + '/telemetry', { signal: AbortSignal.timeout(1200) });
      window._rvPuenteOffTs = 0;
      d = await res.json();
} catch (_) {
      if (!window._rvPuenteOffTs) window._rvPuenteOffTs = Date.now();
      let rad = ultimoRadMovil;
      if (!document.hidden && (!rad || Date.now() - ultimoPollMovilTs >= (window.rtEsMovilTablet ? 8000 : 25000))) {
        ultimoPollMovilTs = Date.now();
        const resRad = await sb.from('rt_radar').select('x,y,vel,hdg,camion,destino_codigo,ruta_idx,actualizado_at').eq('piloto_id', perfil.id).maybeSingle();
        if (resRad && resRad.data) { rad = resRad.data; ultimoRadMovil = rad; }
      }
      const _radFresco = rad && rad.actualizado_at && (Date.now() - new Date(rad.actualizado_at).getTime() < (window.rtEsMovilTablet ? 90000 : 25000)); window._rvYoEnRadar = !!_radFresco; if (rad && _radFresco) {
        d = { conectado: true, en_ruta: Number(rad.vel || 0) > 2 || !!rad.destino_codigo, camion: rad.camion || perfil.camion_actual, x: rad.x, z: rad.y, vel: rad.vel || 0, hdg: rad.hdg || 0, _remoto: true, _remotoTs: rad.actualizado_at || rad.created_at || null };
        if (Date.now() - ultimoSyncCambioTs > 3000) {
          const rDest = rad.destino_codigo ? String(rad.destino_codigo).toUpperCase().trim() : '';
          const rIdx = Number(rad.ruta_idx || 0);
          if (rDest !== destinoManualCod || rIdx !== rutaElegidaIdx) {
            destinoManualCod = rDest;
            rutaElegidaIdx = 0;
            rutaCalcClave = '';
            const inp = document.getElementById('inp-dest-manual');
            if (inp) inp.value = destinoManualCod;
          }
        }
      }
    }
    if (!d || !d.conectado) {
      st.innerHTML = window.rtEsMovilTablet
        ? '👁️ Modo espectador: jugadores en vivo, sin puente'
        : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? '🟡 Puente activo — Esperando a ETS2...'
        : '📱 Modo Espectador / Móvil (Radar remoto activo)';
      return;
    }

    ultimaTelemetria = d;
    const posX = Number(d.x), posY = Number(d.z != null ? d.z : d.y);
    const infoFlota = detectarCamionFlota(d.camion);
    const enRuta = !!d.en_ruta;
    const cercanoActual = nodosCache.length ? obtenerNodoCercanoConDist(posX, posY, false) : null;

    let ubicLiveTxt = '<span style="color:var(--muted)">En carretera abierta</span>';
    if (cercanoActual && cercanoActual.ap) {
      const apA = cercanoActual.ap;
      ubicLiveTxt = '📍 Cerca de: <button type="button" class="btn-link" onclick="abrirFichaNodo(' + argEnc(apA.codigo) + ')"><b>' + esc(apA.nombre) + '</b></button> <small style="color:var(--muted)">(' + esc(apA.cat) + ' • ' + Math.round(cercanoActual.km) + ' km)</small>';
      let rutaActivaTop = null; try { rutaActivaTop = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch(_) {} document.getElementById('ui-ubic').textContent = (rutaActivaTop && rutaActivaTop.origenNom && !/taxi\.html$/i.test(location.pathname)) ? rutaActivaTop.origenNom : (nombreNodo(perfil.ubicacion) || apA.nombre);
    }

    if (infoFlota && infoFlota.nave && infoFlota.nave.id) { const elCam = document.getElementById('ui-camion'); if (elCam) elCam.textContent = infoFlota.nave.id; } const camActivo = (perfil.camion_actual || 'RENAULT_T').toUpperCase();
    const tituloSim = String(d.camion || '').toUpperCase();
    let coincideNave = (infoFlota.nave && infoFlota.nave.id.toUpperCase() === camActivo) || tituloSim.includes(camActivo);
    if (!coincideNave) {
      const naveAct = FLOTA_ALL.find(function(x) { return x.id.toUpperCase() === camActivo; });
      if (naveAct && Array.isArray(naveAct.alias)) coincideNave = naveAct.alias.some(function(al) { return tituloSim.includes(al); });
    }

    let avisoDiscrepanciaHtml = '';
    if (!coincideNave) {
      const esPropiaSim = true; if (!esPropiaSim) { avisoDiscrepanciaHtml = '<div style="margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(245,158,11,0.14);border:1px solid #f59e0b;color:#fde68a;font-size:11.5px;font-weight:700">🏢 Cabina en alquiler en ruta (-20% tarifa base)</div>'; }
    }

    st.innerHTML = (coincideNave ? '🟢' : '🟡') + ' <b>' + esc(d.camion) + '</b> <small style="color:var(--muted)">(' + esc(infoFlota.chasis) + ' • ⛽ ' + infoFlota.maxKM + ' km • máx ' + infoFlota.pesoMaxT + 't)</small><br>' +
      ubicLiveTxt + '<br>' +
      'Vel: <b>' + (d.vel || 0) + ' km/h</b>' + (enRuta ? ' (Máx: <b>' + (d.vel_max || 0) + ' km/h</b>)' : '') + ' | Comb: <b>' + (Number(d.comb_l) > 0 ? (localStorage.setItem('rv_ultimo_comb_l', String(Number(d.comb_l))), Number(d.comb_l)) : Number(localStorage.getItem('rv_ultimo_comb_l') || 0)) + ' L</b><br>' +
      (function(){ if (localStorage.getItem('rt_modo_activo') === 'taxi') return ''; let cAct = null; try { cAct = null; } catch(_) {} if (enRuta) return '📦 Carga: <b>' + esc(d.carga || (cAct && cAct.destinoNom) || '-') + ' (' + (d.masa_t || 0) + ' t)</b> | Daño: <b>' + (d.dano_carga || 0) + '%</b> | Multas: <b>' + (d.multas || 0) + '</b>'; if (cAct && cAct.destinoNom) return '<span style="color:var(--green);font-weight:700">🚛 Contrato activo: ' + esc(cAct.origenNom || '') + ' ➔ ' + esc(cAct.destinoNom) + ' (' + cAct.km + ' km • ' + cAct.pago + ' ' + M() + ')</span>'; if (destinoManualCod && nodosMap[destinoManualCod]) return '<span style="color:var(--green);font-weight:700">🚛 Ruta fijada: ➔ ' + esc(nodosMap[destinoManualCod].nombre || destinoManualCod) + '</span>'; return '🅿️ Sin trabajo activo (busca carga en ETS2)'; })() +
      avisoDiscrepanciaHtml +
      (d.trampa ? '<br><span style="color:var(--red)">⚠️ ' + esc(d.trampa) + '</span>' : '');

    if (!d._remoto) comprobarMonumentosCercanos(d, coincideNave);

    const refX = (enRuta && d.x_ini != null) ? Number(d.x_ini) : posX;
    const refY = (enRuta && (d.z_ini != null || d.y_ini != null)) ? Number(d.z_ini != null ? d.z_ini : d.y_ini) : posY;
    if (nodosCache.length) {
      const clave = (enRuta ? 'R:' : 'P:') + Math.round(refX / 200) + ',' + Math.round(refY / 200);
      if (clave !== claveOrigenBuscada) {
        claveOrigenBuscada = clave;
        const ap = obtenerNodoCercano(refX, refY, true) || obtenerNodoCercano(refX, refY, false);
        if (ap) origenViaje = ap;
        generarDespacho(false);
      }
    }

    if (map) {
      const ll = etsToLatLng(posX, posY);
      // Rumbo real desde el movimiento en carretera (la telemetria no lo da fiable)
      if (window._rvUltPos) {
        const _dx = posX - window._rvUltPos.x, _dy = posY - window._rvUltPos.y;
        if (Math.hypot(_dx, _dy) > 8) {
          d.hdg = (Math.atan2(_dx, -_dy) * 180 / Math.PI + 360) % 360;
          window._rvRumbo = d.hdg;
          try { localStorage.setItem('rt_ultimo_rumbo', String(d.hdg)); } catch (_) {}
          window._rvUltPos = { x: posX, y: posY };
        } else if (window._rvRumbo != null) d.hdg = window._rvRumbo;
      } else {
        window._rvUltPos = { x: posX, y: posY };
        const _rg = Number(localStorage.getItem('rt_ultimo_rumbo') || NaN);
        if (!isNaN(_rg)) { window._rvRumbo = _rg; d.hdg = _rg; }
      }
      const popupHtml = htmlPopupCamion(perfil.apodo, d.camion, d.vel, d.hdg);
      if (!miMarker) { miMarker = L.marker(ll, { icon: iconoCamion(d.hdg, '#38bdf8'), pane: 'paneCamiones', zIndexOffset: 1000 }).addTo(map); miMarker.bindPopup(popupHtml); }
      else { miMarker.setLatLng(ll); miMarker.setIcon(iconoCamion(d.hdg, '#38bdf8')); if (miMarker.isPopupOpen()) miMarker.setPopupContent(popupHtml); else miMarker.bindPopup(popupHtml); }
      if (!centradoInicial) { map.setView(ll, 4); centradoInicial = true; }
      else if (seguirCamion) map.panTo(ll, { animate: true });

      const movido = ultimoRadarX == null || distKmEts(ultimoRadarX, ultimoRadarY, posX, posY) > 1;
      const intervaloRadar = (enRuta || d.vel >= 5 || movido) ? 15000 : 45000;

      let dest = null;
      if (d.destino_juego) {
        const dj = String(d.destino_juego).trim().toLowerCase();
        dest = nodosCache.find(function(n) { return n.nombre.toLowerCase() === dj; }) || null;
      }
      const esManual = !dest && !!destinoManualCod;
      if (!dest && destinoManualCod) dest = nodosMap[destinoManualCod] || null;

const _movRad = (typeof ultimoRadarX !== 'number') || Math.hypot(posX - ultimoRadarX, posY - ultimoRadarY) >= 25 || Number(d.vel || 0) >= 1; if (!d._remoto && !document.hidden && _movRad && Date.now() - ultimoRadarTs > Math.max(25000, Number(intervaloRadar || 0))) {
        ultimoRadarTs = Date.now(); ultimoRadarX = posX; ultimoRadarY = posY;
sb.from('rt_radar').upsert({
          piloto_id: perfil.id, apodo: perfil.apodo, camion: d.camion || perfil.camion_actual,
          x: posX, y: posY, vel: d.vel || 0, hdg: d.hdg || 0,
          destino_codigo: dest ? dest.codigo : null, ruta_idx: rutaElegidaIdx, modo: /taxi\.html$/i.test(location.pathname) ? 'taxi' : 'camion',
          actualizado_at: new Date().toISOString()
        }).then(function(r) {
          if (r && r.error) console.warn('Error enviando radar:', r.error.message);
        });
      }

      if (lineaSalida) { map.removeLayer(lineaSalida); lineaSalida = null; }
      if (lineaDestino) { map.removeLayer(lineaDestino); lineaDestino = null; }
      if (capaRutasGps) capaRutasGps.clearLayers();

      const oxFijo = (perfil && perfil.origen_x != null) ? Number(perfil.origen_x) : ((origenViaje && origenViaje.x != null) ? origenViaje.x : null);
      const oyFijo = (perfil && perfil.origen_y != null) ? Number(perfil.origen_y) : ((origenViaje && origenViaje.y != null) ? origenViaje.y : null);
      if (dest && oxFijo != null && oyFijo != null) {
        const llOrig = etsToLatLng(oxFijo, oyFijo);
        const _tramoSalida = (typeof calcularRutasAlternativas === 'function')
          ? calcularRutasAlternativas(oxFijo, oyFijo, posX, posY)
          : null;
        if (_tramoSalida && _tramoSalida[0] && Array.isArray(_tramoSalida[0].latLngs) && _tramoSalida[0].latLngs.length) {
          /* una sola ruta amarilla */
        }
        const nomOrigPin = (origenViaje && origenViaje.nombre) ? origenViaje.nombre : 'Salida';
        const origPinIcon = iconoPinRuta('🚩 ' + esc(nomOrigPin), 'ap-orig-pin');
        if (!markerOrigen) markerOrigen = L.marker(llOrig, { icon: origPinIcon, zIndexOffset: 900 }).addTo(map);
        else { markerOrigen.setLatLng(llOrig); markerOrigen.setIcon(origPinIcon); }
      } else if (markerOrigen) { map.removeLayer(markerOrigen); markerOrigen = null; }

      if (dest && dest.x != null) {
        const llDest = etsToLatLng(dest.x, dest.y);
        const claveGps = dest.codigo + ':' + Math.round(posX / 350) + ',' + Math.round(posY / 350) + ':' + (grafoRutas ? 1 : 0);
        if (claveGps !== rutaCalcClave) {
          rutaCalcClave = claveGps;
          rutasCalculadas = grafoRutas ? calcularRutasAlternativas(posX, posY, dest.x, dest.y) : [];
          if (rutaElegidaIdx >= rutasCalculadas.length) rutaElegidaIdx = 0;
        }

        const rutaAct = rutasCalculadas[rutaElegidaIdx] || null;
        const kmRestantes = rutaAct ? rutaAct.km : Math.round(distKmEts(posX, posY, dest.x, dest.y));
        const kmYaHechos = (enRuta && refX != null) ? Math.round(distKmEts(refX, refY, posX, posY)) : 0;
        const rutaBase = rutasCalculadas[0] || rutaAct;
        const kmTotales = Math.max(10, rutaBase ? (kmYaHechos + rutaBase.km) : Math.round(distKmEts(refX, refY, dest.x, dest.y)));
        const est = calcularEstimacionViaje(kmTotales, infoFlota, dest, d.masa_t);
        const rutaRoja = est.excesoPeso;

        if (rutasCalculadas.length > 0 && capaRutasGps) {
          const _ptsRuta = [ll].concat(rutaAct.latLngs).concat([llDest]);
          const _suave = (function(pts){ let a=pts; for(let k=0;k<2;k++){ const b=[a[0]]; for(let i=0;i<a.length-1;i++){ const p=a[i],q=a[i+1]; b.push([p[0]*0.75+q[0]*0.25,p[1]*0.75+q[1]*0.25]); b.push([p[0]*0.25+q[0]*0.75,p[1]*0.25+q[1]*0.75]); } b.push(a[a.length-1]); a=b; } return a; })(_ptsRuta);
          const pSel = L.polyline(_suave, {
            color: rutaRoja ? '#ef4444' : '#facc15', weight: 4, opacity: 0.95, smoothFactor: 1, lineJoin: 'round', lineCap: 'round'
          }).addTo(capaRutasGps);
          pSel.bindTooltip('⭐ Ruta ' + (rutaElegidaIdx + 1) + ': ' + rutaAct.km + ' km');
        } else {
          lineaDestino = L.polyline([ll, llDest], { color: rutaRoja ? '#ef4444' : '#facc15', weight: 2.5, dashArray: '8, 8', opacity: 0.95 }).addTo(map);
        }
        const _kmCongelado = (window._rvRutaTarifaFija && window._rvRutaTarifaFija.cod === dest.codigo && Number(window._rvRutaTarifaFija.km) > 0)
          ? Math.round(Number(window._rvRutaTarifaFija.km))
          : ((perfil && perfil.destino_activo === dest.codigo && Number(perfil.km_fijados) > 0)
            ? Math.round(Number(perfil.km_fijados))
            : 0);
        const _kmPago = _kmCongelado > 0 ? _kmCongelado : Number(kmTotales || 0);
        if (_kmCongelado === 0 && _kmPago > 0) {
          window._rvRutaTarifaFija = {
            cod: dest.codigo,
            km: Math.round(_kmPago),
            ox: oxFijo,
            oy: oyFijo
          };
          if (perfil) perfil.km_fijados = Math.round(_kmPago);
        }
        if (typeof calcularPagoViaje === 'function' && _kmPago > 0 && est && typeof est === 'object') {
          Object.assign(est, calcularPagoViaje(_kmPago, d, infoFlota, dest));
        }
        if (!window._rvPagoFijo || window._rvPagoFijo.cod !== dest.codigo) window._rvPagoFijo = { cod: dest.codigo, total: est.totalPro }; est.totalPro = window._rvPagoFijo.total; const pinTexto = false ? '' : est.excesoPeso ? '⛔ ' + esc(dest.nombre) + ' (EXCESO PESO)' : est.sinCombustible ? '⛽⛔ ' + esc(dest.nombre) + ' (NO LLEGA)' : '🎯 ' + esc(dest.nombre) + ' (+' + est.totalPro.toLocaleString('es-ES') + ' ' + M() + ')';
        const destPinIcon = iconoPinRuta(pinTexto, rutaRoja ? 'ap-dest-err' : 'ap-dest-pin');
        if (!markerDestino) { markerDestino = L.marker(llDest, { icon: destPinIcon, zIndexOffset: 1000 }).addTo(map); markerDestino.on('click', function() { abrirFichaNodo(dest.codigo); }); }
        else { markerDestino.setLatLng(llDest); markerDestino.setIcon(destPinIcon); }

        rutaEl.innerHTML = '🧭 <b>' + esc(origenViaje ? origenViaje.nombre : 'ACTUAL') + '</b> ➔ <button type="button" class="btn-link" onclick="abrirFichaNodo(' + argEnc(dest.codigo) + ')"><b>' + esc(dest.nombre) + '</b></button>' + (esManual ? ' <button type="button" class="btn-link" onclick="quitarDestinoManual()">[Quitar]</button>' : ' <small style="color:var(--cyan)">(GPS ETS2)</small>') +
          '<br><small style="color:var(--muted)">Ruta ~<b>' + _kmPago + ' km</b> | Restante: <b>' + kmRestantes + ' km</b> | ⛽ Máx: <b>' + est.maxKM + ' km</b></small>' +
          (est.excesoPeso ? '<div class="aviso-comb">⛔ CARGA DEMASIADO PESADA (' + d.masa_t + 't) para este chasis (máx ' + infoFlota.pesoMaxT + 't).</div>' : '') +
          (est.sinCombustible ? '<div class="aviso-comb">⛔ RUTA SUPERA AUTONOMÍA (' + est.maxKM + ' km).</div>' : '') +
      (rutasCalculadas.length > 0 ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">' + rutasCalculadas.map(function(r, idx) {
            const act = idx === rutaElegidaIdx;
            return '<button type="button" class="btn btn-sm ' + (act ? 'btn-gold' : 'btn-dark') + '" onclick="seleccionarRutaGps(' + idx + ')">' + (idx === 0 ? '⭐ Ruta 1' : '🔀 Ruta ' + (idx + 1)) + ': ' + r.km + ' km' + (r.ferries ? ' ⛴️' : '') + '</button>';
          }).join('') + '</div>' : '') +    
(esManual && !/taxi\.html$/i.test(location.pathname) ? '<div style="background:rgba(56,189,248,0.12);border:1px solid #38bdf8;border-radius:8px;padding:6px 8px;margin:6px 0;font-size:11.5px;color:#bae6fd">💡 <b>Ruta GPS fijada:</b> coge una carga en ETS2 hacia este destino para cobrarla al entregar.</div>' : '') + (/taxi\.html$/i.test(location.pathname) ? '<div class="calc-box" style="display:none">' : '<div class="calc-box">') +
            '<div class="calc-row"><span>Tarifa base ×' + infoFlota.mult.toFixed(1) + '</span><b>' + est.pagoBase.toLocaleString('es-ES') + ' ' + M() + '</b></div>' +
            (est.bonusRacha ? '<div class="calc-row"><span>🔥 Racha Limpia (' + Number(perfil.racha_limpia || 0) + ')</span><b>+' + est.bonusRacha.toLocaleString('es-ES') + ' ' + M() + '</b></div>' : '') +
            '<div class="calc-row"><span>🤝 Bonus propiedad de jugador (+' + Math.round((est.pctPiloto || 0.20) * 100) + '%)</span><b>+' + (est.bonusDueno + est.bonusCaliente).toLocaleString('es-ES') + ' ' + M() + '</b></div>' +
            (est.bonusEmergencia ? '<div class="calc-row" style="color:#fca5a5"><span>🚨 Urgente (×3)</span><b>+' + est.bonusEmergencia.toLocaleString('es-ES') + ' ' + M() + '</b></div>' : '') +
            '<div class="calc-total"><span>Máximo Pro</span><span>+' + est.totalPro.toLocaleString('es-ES') + ' ' + M() + '</span></div>' +
          '</div>';
      } else {
        if (markerDestino) { map.removeLayer(markerDestino); markerDestino = null; }
        rutaEl.innerHTML = (enRuta && origenViaje) ? '🚛 Salida: <b>' + esc(origenViaje.nombre) + '</b>' : '<small style="color:var(--muted)">' + (/taxi\.html$/i.test(location.pathname) ? 'Pide una carrera para empezar.' : 'Coge una carga en ETS2 o fija un destino.') + '</small>';
      }
    }

    if (d.viaje_listo && !cobrando) procesarEntrega(d.viaje_listo);
  } catch (_) {
    st.innerHTML = window.rtEsMovilTablet ? '👁️ Modo espectador: jugadores en vivo, sin puente' : '🔴 Puente desconectado. Ejecuta <code>puente_rutavoy.py</code> en tu PC.';
  }
}

async function procesarEntrega(v) {
  if (/taxi\.html$/i.test(location.pathname)) return;
  try { if (JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null')) return; } catch (_) {} /* con contrato cobra solo contrato_ruta.js */
  const idViaje = `${v.x_ini}_${v.z_ini}_${v.x_fin}_${v.z_fin}_${v.km}_${v.dano}`;
  if (ultimoViajeProcesadoId === idViaje) return;
  ultimoViajeProcesadoId = idViaje;
  cobrando = true;
  reproducirSonidoEntrega();
  try {
    const { data, error } = await sb.rpc('rt_registrar_viaje', {
      p_x_ini: v.x_ini, p_y_ini: (v.z_ini != null ? v.z_ini : v.y_ini),
      p_x_fin: v.x_fin, p_y_fin: (v.z_fin != null ? v.z_fin : v.y_fin),
      p_km: Math.min(Number(v.km || 0), Math.max(15, Math.round(distKmEts(v.x_ini, (v.z_ini != null ? v.z_ini : v.y_ini), v.x_fin, (v.z_fin != null ? v.z_fin : v.y_fin)) * 1.22))), p_dano: v.dano, p_multas: v.multas || 0, p_vel_max: v.vel_max || 0,
      p_camion: v.camion, p_carga: v.carga || '', p_masa_t: v.masa_t || 0,
      p_origen_txt: v.origen || '', p_destino_txt: v.destino || ''
    });
    await fetch(HL + '/limpiar_vuelo').catch(function() {});
    destinoManualCod = '';
    const inpDest = document.getElementById('inp-dest-manual'); if (inpDest) inpDest.value = '';
    origenViaje = null; claveOrigenBuscada = ''; limpiarLineasRuta();
    const box = document.getElementById('cobro-log'), msg = document.getElementById('cobro-msg');
    box.classList.remove('hidden');
    if (error) {
      msg.innerHTML = '🏁 Entrega: <b>' + v.km + ' km</b> ' + calificarEntrega(v.dano, v.multas) + '<br><span style="color:var(--red)">' + esc(error.message) + '</span>' + (data.desgaste != null ? '<br><small style="color:var(--muted)">🔧 Desgaste camión: <b>' + data.desgaste + '%</b>' + (data.pen_desgaste ? ' <span style="color:var(--red)">(-' + data.pen_desgaste + ' ' + M() + ' por falta de taller)</span>' : '') + '</small>' : '');
      toast(error.message, 'err');
    } else {
      const premio = (data && data.premio) ? data.premio : 0;
      const extras = '' +
                     (data.bonus_convoy ? ' | 🚛 Convoy: +' + data.bonus_convoy : '') +
                     (data.bonus_emergencia ? ' | 🚨 Urgente ×3: +' + data.bonus_emergencia : '');
      msg.innerHTML = '🏁 <b>' + esc(data.origen || v.origen) + ' ➔ ' + esc(data.destino || v.destino) + '</b> (' + v.km + ' km)<br>' + calificarEntrega(v.dano, v.multas) + '<br><small style="color:var(--muted)">Base: ' + Number(data.pago_base || 0).toLocaleString('es-ES') + extras + '</small><br>Total ganado: <b style="color:var(--green)">+' + Number(premio).toLocaleString('es-ES') + ' ' + M() + '</b>';
      toast('💰 +' + Number(premio).toLocaleString('es-ES') + ' ' + M() + ' cobrados (' + v.km + ' km)', 'ok');
      if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
        const oriVoz = String(data.origen || v.origen || 'origen');
        const dstVoz = String(data.destino || v.destino || 'destino');
        const kmVoz = Math.round(Number(v.km || 0));
        const rVoz = Math.round(Number(premio || 0)).toLocaleString('es-ES');
        window.rvVoiceCopilot.speak('Entrega completada de ' + oriVoz + ' a ' + dstVoz + ', ' + kmVoz + ' kilómetros, cobrados ' + rVoz + ' créditos R$.');
        if (typeof window.rvMostrarTarjetaEntrega === 'function') window.rvMostrarTarjetaEntrega({ origen: oriVoz, destino: dstVoz, km: kmVoz, premio: Number(premio || 0) });
        setTimeout(function() {
        if (window._rvCadenaActiva && window._rvCadenaActiva.fase === 'recogida' && !window._rvCadenaActiva.cargado && typeof window.rvOfrecerDestinosParaMaterial === 'function') {
          window._rvCadenaActiva.cargado = true;
          window._rvCadenaActiva.fase = 'eligiendo_destino';
          window.rvOfrecerDestinosParaMaterial(window._rvCadenaActiva.origen, window._rvCadenaActiva.material);
          return;
        }
          const empresas = (Array.isArray(nodosCache) ? nodosCache : []).filter(function(n) {
            return n && String(n.cat || '').toUpperCase() === 'EMPRESA' && Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y));
          });
          if (empresas.length < 2) return;
          const pos = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : (window.ultimaTelemetria || null);
          const origen = pos
            ? empresas.slice().sort(function(a, b) { const py = (pos.z != null ? pos.z : pos.y); return distKmEts(pos.x, py, a.x, a.y) - distKmEts(pos.x, py, b.x, b.y); })[0]
            : empresas[0];
          const top = typeof window.rtNodosDemandaAlta === 'function' ? window.rtNodosDemandaAlta() : [];
          const destino = top.find(function(n) { return n && n.codigo !== origen.codigo; })
            || empresas.find(function(n) { return n.codigo !== origen.codigo; });
          if (!destino) return;
          window._rvPropuestaRuta = { origen: origen, destino: destino, expira: Date.now() + 30000 };
          if (window.rvVoiceCopilot) {
            window.rvVoiceCopilot.wakeWindowUntil = Date.now() + 30000;
            window.rvVoiceCopilot.speak('Ahora la ruta más interesante que tienes es desde ' + origen.nombre + ' a ' + destino.nombre + '. Di sí o acepto para fijar la recogida a menos de 300 metros.');
          }
        }, 2500);
      }
      await cargarPerfil(); await sincronizarEstadosNodos();
    }
  } finally { cobrando = false; }
}

window.rtNodosDemandaAlta = function() {
  const lista = Array.isArray(nodosCache) ? nodosCache.filter(function(n) { return n && n.nombre; }) : [];
  if (!lista.length) return [];
  const horaUtc = Math.floor(Date.now() / 3600000);
  const ordenados = lista.slice().sort(function(a, b) {
    const ka = String(a.id || a.nombre);
    const kb = String(b.id || b.nombre);
    let ha = horaUtc, hb = horaUtc;
    for (let i = 0; i < ka.length; i++) ha = (ha * 31 + ka.charCodeAt(i)) >>> 0;
    for (let i = 0; i < kb.length; i++) hb = (hb * 31 + kb.charCodeAt(i)) >>> 0;
    return ha - hb;
  });
  return ordenados.slice(0, 5);
};

async function cargarRadarGlobal() {
  if (!capaRadar || !perfil || document.hidden) return;
  const { data } = await sb.from('rt_radar').select('*').gt('actualizado_at', new Date(Date.now() - 60000).toISOString());
  const filas = data || [];
  window._rvYoEnRadar = filas.some(function(r) { return r.piloto_id === perfil.id; });
  window._rvRadarJugadores = {};
  filas.forEach(function(r) { if (r.piloto_id !== perfil.id) window._rvRadarJugadores[r.piloto_id] = r; });
  const yo = filas.find(function(r) { return r.piloto_id === perfil.id; }) || window.ultimaTelemetria || null;
  if (!window._rvRadarAvisos) window._rvRadarAvisos = {};
  capaRadar.clearLayers();
  filas.forEach(function(p) {
    if (p.piloto_id === perfil.id) return;
    const m = L.marker(etsToLatLng(p.x, p.y), { icon: iconoCamion(p.hdg || 0, '#22d3ee', p.modo || 'camion'), pane: 'paneCamiones', zIndexOffset: 500 });
    m.bindPopup(htmlPopupCamion(p.apodo, p.camion, p.vel, p.hdg) + '<div style="margin-top:6px"><button type="button" onclick="window.rtSeguirJugador(\'' + p.piloto_id + '\')" style="padding:5px 10px;border-radius:999px;border:1px solid #22c55e;background:#052e16;color:#86efac;font-weight:800;cursor:pointer">🎯 Seguir a ' + esc(p.apodo || 'jugador') + '</button></div>');
    if (window._rvSiguiendoJugador === p.piloto_id && map) map.panTo(etsToLatLng(p.x, p.y), { animate: true });
    m.addTo(capaRadar);
    if (yo && Number.isFinite(Number(yo.x)) && Number.isFinite(Number(yo.y)) && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
      const km = Math.round(Math.hypot(Number(p.x) - Number(yo.x), Number(p.y) - Number(yo.y)) / 1000);
      const ahora = Date.now();
      const prev = window._rvRadarAvisos[p.piloto_id] || 0;
      if (km >= 0 && km <= 150 && (ahora - prev) > 900000) {
        window._rvRadarAvisos[p.piloto_id] = ahora;
        if (window.rvVoiceCopilot && typeof window.rvVoiceCopilot.speak === 'function') {
          window.rvVoiceCopilot.speak('Compañero ' + String(p.apodo || 'en ruta') + ' detectado a ' + km + ' kilómetros. Sintoniza Radio CB Canal 19.');
        }
      }
    }
  });
}

function formatTiempoRestante(ms) {
  const minsTot = Math.max(1, Math.floor(ms / 60000)), dias = Math.floor(minsTot / 1440), horas = Math.floor((minsTot % 1440) / 60), mins = minsTot % 60;
  if (dias > 0) return dias + 'd ' + horas + 'h';
  if (horas > 0) return horas + 'h ' + mins + 'm';
  return mins + 'm';
}

function estadoHangarCamion(f) {
  const hangares = (perfil && perfil.hangares) ? perfil.hangares : {}, raw = hangares[f.id];
  if (raw) {
    if (raw.tipo === 'propiedad') return { activo: true, esPropiedad: true, tipo: 'propiedad', badge: '<span style="color:var(--green)">👑 En propiedad</span>' };
    if (raw.tipo === 'aprendiz') {
      const v = Number(raw.viajes_restantes ?? 0);
      if (v > 0) return { activo: true, esPropiedad: false, tipo: 'aprendiz', vuelos: v, badge: '<span style="color:var(--cyan)">🎓 Aprendiz (' + v + ' viaje' + (v === 1 ? '' : 's') + ')</span>' };
      return { activo: false, esPropiedad: false, tipo: 'aprendiz_agotado', vuelos: 0, badge: '<span style="color:var(--red)">🎓 Aprendiz agotado</span>' };
    }
    if (raw.tipo === 'alquiler') {
      const ms = new Date(raw.expira).getTime() - Date.now();
      if (ms > 0) return { activo: true, esPropiedad: false, tipo: 'alquiler', expira: raw.expira, restante: formatTiempoRestante(ms), badge: '<span style="color:var(--gold)">⏳ Alquilado (' + formatTiempoRestante(ms) + ')</span>' };
      return { activo: false, esPropiedad: false, tipo: 'alquiler_expirado', badge: '<span style="color:var(--red)">⌛ Alquiler expirado</span>' };
    }
  }
  if (perfil && Array.isArray(perfil.camiones) && perfil.camiones.includes(f.id)) return { activo: true, esPropiedad: true, tipo: 'propiedad', badge: '<span style="color:var(--green)">👑 En propiedad</span>' };
  return { activo: false, esPropiedad: false, tipo: 'ninguno', badge: '' };
}

function renderFlota() {
  if (!perfil) return;
  const el = document.getElementById('lista-flota');
  if (!el) return;

  const camIdActual = (typeof window.rtDetectarCamionSim === 'function' ? window.rtDetectarCamionSim() : (perfil.camion_actual || 'RENAULT_T')).toUpperCase().trim();
  const infoActual = (typeof FLOTA_ALL !== 'undefined' ? FLOTA_ALL : FLOTA).find(function(x) { return String(x.id).toUpperCase() === camIdActual; });
  const nombreActual = infoActual ? infoActual.n : camIdActual;
  const fotoActual = (typeof fotosFlota !== 'undefined' && fotosFlota[camIdActual])
    ? '<img src="' + esc(fotosFlota[camIdActual]) + '" class="fleet-img">'
    : '<div class="fleet-img" style="display:flex;align-items:center;justify-content:center;font-size:24px">🚛</div>';

  // Buscar el camión más caro del catálogo para ilustrar la Flota Propia
  const listaCat = (typeof FLOTA_ALL !== 'undefined' && FLOTA_ALL.length ? FLOTA_ALL : FLOTA).slice().sort(function(a, b) { return Number(b.p || 0) - Number(a.p || 0); });
  const masCaro = listaCat.find(function(x) { return typeof fotosFlota !== 'undefined' && fotosFlota[x.id]; }) || listaCat[0];
  const fotoPropia = (masCaro && typeof fotosFlota !== 'undefined' && fotosFlota[masCaro.id])
    ? '<img src="' + esc(fotosFlota[masCaro.id]) + '" class="fleet-img">'
    : fotoActual;

  window.rtEsCamionPropio = function() { return true; }; const tienePropia = true;

  const cardAlquiler =
    '<div class="item" style="' + (!tienePropia ? 'border:1.5px solid var(--cyan);background:rgba(56,189,248,0.07)' : 'opacity:0.75') + '">' +
      fotoActual +
      '<div style="flex:1">' +
        '<b>🚛 Flota Libre al 100% (Todos los camiones disponibles)</b><br>' +
        '<small style="color:var(--cyan)">En cabina ahora: <b>' + esc(nombreActual) + '</b></small><br>' +
        '<small style="color:var(--muted)">Conduce <b>cualquier camión</b> de ETS2 sin límite de tiempo ni km. 100% de tarifa base en cada entrega desde el primer kilómetro.</small>' +
      '</div>' +
      '<div>' + (!tienePropia ? '<b style="color:var(--cyan)">✅ Activo (100%)</b>' : '<span style="color:var(--muted);font-size:12px">Superado</span>') + '</div>' +
    '</div>';

  const cardPropia =
    '<div class="item" style="' + (tienePropia ? 'border:1.5px solid var(--green);background:rgba(34,197,94,0.08)' : 'border:1.5px solid var(--gold);background:rgba(250,204,21,0.07)') + '">' +
      fotoPropia +
      '<div style="flex:1">' +
        '<b>🚛 Acceso libre a todas las tractoras</b><br>' +
        '<small style="color:var(--gold)">Conduciendo: <b>' + esc(nombreActual) + '</b> • 100% de ingresos en cada entrega</small><br>' +
        '<small style="color:var(--muted)">Conduce <b>cualquier camión de ETS2</b> gratis desde el primer segundo cobrando el <b>100%</b> de la tarifa.</small>' +
      '</div>' +
      '<div>' + (tienePropia
        ? '<b style="color:var(--green)">✅ Flota Libre Activa (100%)</b>'
        : '<span style="color:var(--green);font-weight:800">✅ Activo (100%)</span>') +
      '</div>' +
    '</div>';

  el.innerHTML = cardAlquiler + cardPropia;
}

async function abrirFichaCamion(id) {
  const f = FLOTA_ALL.find(function(x) { return x.id === id; }); if (!f || !perfil) return;
  const est = estadoHangarCamion(f), uso = perfil.camion_actual === f.id;
  const foto = fotosFlota[f.id] ? '<img src="' + esc(fotosFlota[f.id]) + '" class="fleet-img-lg">' : '<div class="fleet-img-lg" style="display:flex;align-items:center;justify-content:center;font-size:48px">🚛</div>';
  let estadoTexto = '<span style="color:var(--muted)">No está en tu garaje</span>';
  if (est.tipo === 'propiedad') estadoTexto = '👑 <b style="color:var(--green)">En propiedad permanente</b>';
  else if (est.tipo === 'aprendiz') estadoTexto = '🎓 <b style="color:var(--cyan)">Licencia Aprendiz:</b> acceso gratuito al 100% sin límite de viajes';
  else if (est.tipo === 'alquiler') estadoTexto = '⏳ <b style="color:var(--gold)">Alquilado:</b> quedan <b>' + est.restante + '</b>';

  const bloqueAcciones = est.activo ? (uso ? '<div class="btn btn-green" style="cursor:default">✅ Camión actualmente en uso</div>' : '<button type="button" class="btn btn-gold" onclick="usarCamion(' + argEnc(f.id) + ');cerrarModal(\'modal-camion\')">Subir a este camión</button>') : '';
  const bloqueAlquiler = est.esPropiedad ? '' : '<div class="box" style="margin-top:10px"><div style="font-size:12px;font-weight:800;color:var(--gold);margin-bottom:6px">📋 Alquiler y Compra (' + M() + ')</div><div class="grid2"><button type="button" class="btn btn-dark btn-sm" onclick="alquilarCamion(\'' + f.id + '\',1)">Alquilar 24h (' + Number(f.p_alq_dia).toLocaleString('es-ES') + ')</button><button type="button" class="btn btn-dark btn-sm" onclick="alquilarCamion(\'' + f.id + '\',7)">Alquilar 7d (' + Number(f.p_alq_sem).toLocaleString('es-ES') + ')</button></div>' + (f.p > 0 ? '<div style="margin-top:6px;display:flex;gap:6px"><button type="button" class="btn btn-gold btn-sm" style="flex:2;margin-top:0" onclick="comprarCamion(\'' + f.id + '\')">Comprar (' + Number(f.p).toLocaleString('es-ES') + ' ' + M() + ')</button></div>' : '') + '</div>';

  const desgEts = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.dano_camion != null) ? Number(ultimaTelemetria.dano_camion) : 0;
  const desgAcum = (typeof perfil !== 'undefined' && perfil && perfil.desgaste_acum != null) ? Number(perfil.desgaste_acum) : 0;
  const desgTotal = Math.min(100, Math.round(Math.max(desgEts, desgAcum) * 10) / 10);
  const colorDesg = desgTotal >= 25 ? '#ef4444' : desgTotal >= 10 ? '#f59e0b' : '#22c55e';
  const barraDesgHtml = '<div class="box" style="margin:8px 0;padding:8px 10px;border:1px solid ' + colorDesg + '"><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px"><span>🔧 Estado / Desgaste mecánico</span><b style="color:' + colorDesg + '">' + desgTotal + '% desgaste</b></div><div style="height:8px;background:#020617;border-radius:99px;overflow:hidden"><div style="height:100%;width:' + Math.max(4, desgTotal) + '%;background:' + colorDesg + '"></div></div><small style="color:var(--muted);display:block;margin-top:4px">Coste puesta a punto actual: <b>' + costeRepExacto.toLocaleString('es-ES') + ' ' + M() + '</b> (2.000 ' + M() + ' al 100%). Repara en cualquier Taller (T roja) para dejarlo al 0%.</small></div>';
  document.getElementById('ficha-camion-body').innerHTML = foto + '<h3 style="margin-top:0;color:var(--gold)">' + esc(f.n) + '</h3>' + barraDesgHtml + '<p style="font-size:12.5px;color:var(--muted);line-height:1.5">' + esc(f.chasis) + ' • ×' + f.m.toFixed(1) + ' • ⛽ ' + f.maxKM + ' km<br>⚡ ' + esc(f.potencia) + ' • ⚖️ Carga máx: ' + f.pesoMaxT + ' toneladas</p>' + (f.desc ? '<p style="font-size:12px">' + esc(f.desc) + '</p>' : '') + '<div style="font-size:12px;margin:8px 0">' + estadoTexto + '</div>' + bloqueAcciones + bloqueAlquiler + '<button type="button" class="btn btn-dark" style="margin-top:8px" onclick="cerrarModal(\'modal-camion\')">Cerrar</button>';
  document.getElementById('modal-camion').classList.remove('hidden');
}

async function alquilarCamion(id, dias) {
  const { error } = await sb.rpc('rt_alquilar_camion', { p_camion: id, p_dias: parseInt(dias, 10) || 1 });
  if (error) return toast(error.message, 'err');
  toast('🎉 ' + id + ' alquilado por ' + dias + ' día(s)', 'ok');
  cerrarModal('modal-camion'); await cargarPerfil(); renderFlota();
}

async function usarCamion(id) {
  const { error } = await sb.rpc('rt_usar_camion', { p_camion: id });
  if (error) return toast(error.message, 'err');
  toast('🚛 Camión activo: ' + id, 'ok'); await cargarPerfil(); generarDespacho(false);
}

async function comprarCamion(id) {
  const { error } = await sb.rpc('rt_comprar', { p_tipo: 'camion', p_codigo: id });
  if (error) toast(error.message, 'err'); else { toast('🎉 ¡Camión adquirido en propiedad!', 'ok'); cerrarModal('modal-camion'); cargarPerfil(); }
}

async function comprarNodo(codigo) {
  const code = String(codigo || '').toUpperCase().trim();
  const { error } = await sb.rpc('rt_comprar', { p_tipo: 'nodo', p_codigo: code });
  if (error) toast(error.message, 'err');
  else { toast('🏢 ¡Propiedad adquirida! Cobrarás tasas por cada visita.', 'ok'); cerrarModal('modal-nodo'); await cargarPerfil(); await sincronizarEstadosNodos(); }
}

async function publicarOfertaP2P(tipo, codigo, idPrecio, idComp) {
  const precio = parseInt(document.getElementById(idPrecio).value, 10), comp = (document.getElementById(idComp).value || '').trim();
  if (!precio || precio < 1) return toast('Indica un precio válido', 'warn');
  const { error } = await sb.rpc('rt_crear_oferta', { p_tipo: tipo, p_codigo: codigo, p_precio: precio, p_comprador_apodo: comp || null });
  if (error) return toast(error.message, 'err');
  toast('🤝 Oferta publicada', 'ok');
  if (tipo === 'nodo') abrirFichaNodo(codigo); else abrirFichaCamion(codigo);
  cargarMercadoP2P();
}

async function cancelarOfertaP2P(ofertaId, origen, codigo) {
  const { error } = await sb.rpc('rt_cancelar_oferta', { p_oferta_id: ofertaId });
  if (error) return toast(error.message, 'err');
  toast('❌ Oferta retirada', 'info');
  if (origen === 'nodo') abrirFichaNodo(codigo); else if (origen === 'camion') abrirFichaCamion(codigo);
  cargarMercadoP2P();
}

async function comprarOfertaP2P(ofertaId) {
  const { data, error } = await sb.rpc('rt_comprar_oferta', { p_oferta_id: ofertaId });
  if (error) return toast(error.message, 'err');
  toast('🎉 ¡Compra P2P completada!', 'ok');
  cerrarModal('modal-nodo'); cerrarModal('modal-camion');
  await cargarPerfil();
  if (data && data.tipo === 'nodo') await sincronizarEstadosNodos();
  cargarMercadoP2P();
}

async function cargarMercadoP2P() {
  const el = document.getElementById('lista-mercado-p2p'); if (!el || !perfil) return;
  const { data, error } = await sb.from('rt_ofertas').select('*').eq('estado', 'activa').order('creado_at', { ascending: false }).limit(40);
  if (error) { el.innerHTML = '<span style="color:var(--muted)">Mercado P2P en espera</span>'; return; }
  ofertasP2PCache = (data || []).filter(function(o) { return !o.comprador_destino_id || o.comprador_destino_id === perfil.id || o.vendedor_id === perfil.id; });
  el.innerHTML = ofertasP2PCache.map(function(o) {
    const esMio = o.vendedor_id === perfil.id, icono = o.tipo === 'nodo' ? '🏭' : '🚛';
    const accion = esMio ? '<button type="button" class="btn btn-red btn-sm" onclick="cancelarOfertaP2P(' + argEnc(o.id) + ',\'mercado\',' + argEnc(o.codigo) + ')">Cancelar</button>' : '<button type="button" class="btn btn-green btn-sm" onclick="comprarOfertaP2P(' + argEnc(o.id) + ')">' + Number(o.precio).toLocaleString('es-ES') + ' ' + M() + '</button>';
    return '<div class="item"><div>' + icono + ' <b>' + esc(o.titulo || o.codigo) + '</b><br><small style="color:var(--muted)">Vende: ' + linkPiloto(o.vendedor_apodo) + '</small></div><div>' + accion + '</div></div>';
  }).join('') || '<span style="color:var(--muted)">No hay ofertas activas ahora mismo</span>';
}

function buscarNodo() {
  const qRaw = document.getElementById('buscar-nodo').value.trim(), out = document.getElementById('res-nodo');
  if (qRaw.length < 2) { out.innerHTML = ''; return; }
  const qLow = qRaw.toLowerCase(), coincidencias = [];
  for (let i = 0; i < nodosCache.length; i++) {
    const a = nodosCache[i], nom = String(a.nombre || '').toLowerCase(), cod = String(a.codigo || '').toLowerCase(), pais = String(a.pais || '').toLowerCase();
    let prio = -1;
    if (nom === qLow || cod === qLow) prio = 0; else if (nom.startsWith(qLow)) prio = 1; else if (nom.includes(qLow) || cod.includes(qLow)) prio = 2; else if (pais.includes(qLow)) prio = 3;
    if (prio !== -1) coincidencias.push({ a: a, prio: prio });
  }
  coincidencias.sort(function(x, y) { return (x.prio - y.prio) || String(x.a.nombre).localeCompare(String(y.a.nombre)); });
  out.innerHTML = coincidencias.slice(0, 20).map(function(x) {
    const a = x.a;
    return '<div class="item"><div><b>' + esc(a.nombre) + '</b> <small style="color:var(--muted)">(' + esc(a.pais) + ')</small><br><small style="color:var(--muted)">' + esc(a.cat) + ' • ' + (a.dueno_apodo ? linkPiloto(a.dueno_apodo) : 'Libre') + '</small></div><button type="button" class="btn btn-dark btn-sm" onclick="abrirFichaNodo(' + argEnc(a.codigo) + ')">Ficha</button></div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">Sin coincidencias</span>';
}

function toggleProponerBox() { document.getElementById('box-proponer').classList.toggle('hidden'); }
function usarGpsEn(xId, yId) {
  if (!ultimaTelemetria || ultimaTelemetria.x == null) return toast('Conecta ETS2 con puente_rutavoy.py para leer el GPS', 'warn');
  document.getElementById(xId).value = Number(ultimaTelemetria.x).toFixed(2);
  document.getElementById(yId).value = Number(ultimaTelemetria.z != null ? ultimaTelemetria.z : ultimaTelemetria.y).toFixed(2);
  toast('🚛 Coordenadas de ETS2 copiadas', 'ok');
}

async function enviarPropuestaNodo() {
  const codigo = document.getElementById('prop-cod').value.trim().toUpperCase(), nombre = document.getElementById('prop-nombre').value.trim();
  const x = parseFloat(document.getElementById('prop-x').value), y = parseFloat(document.getElementById('prop-y').value);
  if (!codigo || !nombre || isNaN(x) || isNaN(y)) return toast('Completa código, nombre y coordenadas', 'warn');
  const { error } = await sb.rpc('rt_proponer_nodo', {
    p_data: { codigo: codigo, nombre: nombre, cat: document.getElementById('prop-cat').value, pais: document.getElementById('prop-pais').value.trim(), detalle: document.getElementById('prop-det').value.trim(), x: x, y: y }
  });
  if (error) return toast(error.message, 'err');
  toast('📬 Propuesta enviada a Admin', 'ok');
  document.getElementById('box-proponer').classList.add('hidden');
}

async function cargarMisNodos() {
  if (!perfil) return;
  let mios = nodosCache.filter(function(a) { return a.dueno_id === perfil.id; });
  if (!mios.length) {
    const { data: misDb } = await sb.from('rt_nodos').select('*').eq('dueno_id', perfil.id);
    if (misDb && misDb.length) {
      misDb.forEach(function(d) {
        const k = String(d.codigo || '').toUpperCase().trim();
        if (nodosMap[k]) Object.assign(nodosMap[k], d);
        else { nodosMap[k] = d; nodosCache.push(d); }
      });
      mios = misDb;
      if (typeof cargarNodosZona === 'function') cargarNodosZona();
    }
  }
  document.getElementById('count-nodos').textContent = mios.length;
  document.getElementById('lista-misnodos').innerHTML = mios.map(function(a) {
    return '<div class="item"><div><b>' + esc(a.nombre) + '</b><br><small style="color:var(--muted)">' + esc(a.cat) + ' • Visitas: ' + (a.visitas || 0) + '</small></div><button type="button" class="btn btn-gold btn-sm" onclick="abrirFichaNodo(' + argEnc(a.codigo) + ')">Gestionar</button></div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">Aún no tienes propiedades</span>';

  const pasEl = document.getElementById('lista-pasivos');
  if (pasEl && mios.length) {
    const cods = mios.map(function(a) { return a.codigo; });
    const { data: pas } = await sb.from('rt_viajes').select('piloto_apodo,destino_nombre,pago_dueno,creado_at').in('destino_codigo', cods).gt('pago_dueno', 0).neq('piloto_id', perfil.id).order('creado_at', { ascending: false }).limit(12);
    pasEl.innerHTML = (pas && pas.length) ? pas.map(function(r) {
      return '<div class="item"><div>' + linkPiloto(r.piloto_apodo) + ' entregó en <b>' + esc(r.destino_nombre) + '</b></div><b style="color:var(--green)">+' + Number(r.pago_dueno).toLocaleString('es-ES') + ' ' + M() + '</b></div>';
    }).join('') : 'Sin visitas de otros conductores todavía';
  }
}

function buscarPilotosAutocompletado(txt) {
  if (!perfil) return;
  const q = String(txt || '').trim(); if (q.length < 2) return;
  clearTimeout(pilotoAutocompTimer);
  pilotoAutocompTimer = setTimeout(async function() {
    const dl = document.getElementById('dl-pilotos'); if (!dl) return;
    const { data } = await sb.from('rt_pilotos').select('apodo').ilike('apodo', q + '%').limit(25);
    if (data) dl.innerHTML = data.filter(function(p) { return p.apodo !== perfil.apodo; }).map(function(p) { return '<option value="' + esc(p.apodo) + '">'; }).join('');
  }, 250);
}

function abrirConfirmEnvio() {
  const apodo = document.getElementById('env-apodo').value.trim(), cant = parseInt(document.getElementById('env-cant').value, 10);
  if (!apodo || !cant || cant <= 0) return toast('Completa apodo y cantidad válida', 'warn');
const tasa = Math.round(cant * 0.05), totalEmisor = cant + tasa; document.getElementById('transf-texto').innerHTML = 'El destinatario <b>' + esc(apodo) + '</b> recibirá <b>' + cant.toLocaleString('es-ES') + ' ' + M() + '</b> íntegros.<br><small style="color:var(--gold)">Tasa bancaria del 5% a tu cargo (<b>' + tasa.toLocaleString('es-ES') + ' ' + M() + '</b>): se descontarán <b>' + totalEmisor.toLocaleString('es-ES') + ' ' + M() + '</b> en total.</small> ¿Estás de acuerdo?';
  document.getElementById('modal-transf').classList.remove('hidden');
}

async function confirmarEnvio() {
  const apodo = document.getElementById('env-apodo').value.trim(), cant = parseInt(document.getElementById('env-cant').value, 10);
  const { error } = await sb.rpc('rt_transferir_saldo', { p_destino_apodo: apodo, p_cantidad: cant });
  cerrarModal('modal-transf');
  if (error) toast(error.message, 'err');
  else { document.getElementById('env-apodo').value = ''; document.getElementById('env-cant').value = ''; toast('✅ Envío realizado', 'ok'); cargarPerfil(); cargarTransf(); }
}

async function cargarTransf() {
  if (!perfil) return;
  const { data } = await sb.from('rt_transferencias').select('emisor_apodo,receptor_apodo,cantidad').or('emisor_apodo.eq.' + perfil.apodo + ',receptor_apodo.eq.' + perfil.apodo).order('creado_at', { ascending: false }).limit(10);
  document.getElementById('lista-transf').innerHTML = (data || []).map(function(t) {
    return '<div class="item"><small>' + esc(t.emisor_apodo) + ' ➔ ' + esc(t.receptor_apodo) + '</small><b>' + Number(t.cantidad).toLocaleString('es-ES') + ' ' + M() + '</b></div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">Sin transferencias</span>';
}

function renderMedallasHtml(viajesTotales, mejorDano, numNodos, mejorRacha, numPostales) {
  return [
    { n: '🚛 Primer Porte', ok: (viajesTotales || 0) >= 1 },
    { n: '✅ ', ok: mejorDano === 0 && (viajesTotales || 0) > 0 },
    { n: '🔥 Racha de Acero (5)', ok: Number(mejorRacha || 0) >= 5 },
    { n: '📸 Fotógrafo (3 miradores)', ok: Number(numPostales || 0) >= 3 },
    { n: '🏭 Magnate Logístico', ok: (numNodos || 0) >= 1 },
    { n: '🏅 Veterano de Ruta (10)', ok: (viajesTotales || 0) >= 10 }
  ].map(function(m) { return '<span class="medalla ' + (m.ok ? 'ok' : '') + '">' + m.n + '</span>'; }).join('');
}

function irAMonumento(x, y) {
  verTab('mapa', document.querySelector('.tabs button'));
  if (map) setTimeout(function() { map.setView(etsToLatLng(x, y), 6); }, 150);
}

async function cargarPasaporte() {
  if (!monumentosCache.length) await cargarMonumentosYPostales();
  const nNodos = nodosCache.filter(function(a) { return a.dueno_id === perfil.id; }).length;
  document.getElementById('lista-medallas').innerHTML = renderMedallasHtml(perfil.viajes_totales, perfil.mejor_entrega_dano, nNodos, perfil.mejor_racha, misPostalesSet.size);

  let boxPostales = document.getElementById('box-postales');
  if (!boxPostales) {
    const medBox = document.getElementById('lista-medallas').closest('.box');
    if (medBox) { medBox.insertAdjacentHTML('afterend', '<div id="box-postales" class="box"></div>'); boxPostales = document.getElementById('box-postales'); }
  }
  if (boxPostales) {
    const sellosHtml = monumentosCache.map(function(m) {
      const ok = misPostalesSet.has(m.id);
      return '<button type="button" class="medalla ' + (ok ? 'ok' : '') + '" style="cursor:pointer;border:1px solid var(--border);color:' + (ok ? '#86efac' : '#cbd5e1') + '" onclick="irAMonumento(' + m.x + ',' + m.y + ')">' + (ok ? '✅ ' : '📸 ') + esc(m.nombre) + (ok ? '' : ' <small style="color:var(--gold)">(+' + m.premio + ')</small>') + '</button>';
    }).join('');
    boxPostales.innerHTML = '<details style="cursor:pointer"><summary style="font-size:15px;font-weight:800;color:var(--gold);list-style:none">📸 Postales de Miradores (' + misPostalesSet.size + ' / ' + monumentosCache.length + ') <span style="font-size:12px;color:var(--cyan);font-weight:600;margin-left:6px">▸ Ver / ocultar listado completo</span></summary><p style="font-size:11px;color:var(--muted);margin:8px 0">Pasa cerca de cada mirador a menos de 95 km/h para sellar la postal. Pulsa uno para verlo en el mapa.</p><div>' + sellosHtml + '</div></details>';
  }

  const { data: misViajes } = await sb.from('rt_viajes').select('*').eq('piloto_id', perfil.id).order('creado_at', { ascending: false }).limit(20);
  document.getElementById('logbook-stats').innerHTML = 'Viajes: <b>' + Number(perfil.viajes_totales || 0).toLocaleString('es-ES') + '</b> • Kilómetros: <b>' + Number(perfil.km_totales || 0).toLocaleString('es-ES') + ' km</b> • Mejor racha: <b>🔥 ' + Number(perfil.mejor_racha || 0) + '</b>';
window.rvAbrirTarjetaDesdeLogbook = function(btn) {
  if (!btn || typeof window.rvMostrarTarjetaEntrega !== 'function') return;
  window.rvMostrarTarjetaEntrega({
    origen: btn.getAttribute('data-ori') || 'Origen',
    destino: btn.getAttribute('data-dst') || 'Destino',
    km: Number(btn.getAttribute('data-km') || 0),
    premio: Number(btn.getAttribute('data-pago') || 0),
    camion: btn.getAttribute('data-cam') || 'ETS2',
    dano: Number(btn.getAttribute('data-dano') || 0),
    autoDescargar: true
  });
};
  document.getElementById('lista-logbook').innerHTML = (misViajes || []).slice(0, 10).map(function(v) {
    return '<div class="item" style="font-size:12px;display:flex;flex-direction:column;align-items:stretch;width:100%"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%"><div><b>' + esc(v.origen_nombre) + ' ➔ ' + esc(v.destino_nombre) + '</b><br><small style="color:var(--muted)">🚛 ' + esc(v.camion) + ' • ' + Number(v.distancia_km || 0) + ' km</small></div><div style="text-align:right;white-space:nowrap"><b style="color:var(--green)">+' + Number(v.pago_piloto || 0).toLocaleString('es-ES') + ' ' + M() + '</b><br>' + ('<small style="color:' + (Number(v.dano_carga || 0) <= 0.1 ? '#4ade80' : '#facc15') + ';font-weight:700">' + (Number(v.dano_carga || 0) <= 0.1 ? 'Limpia' : Number(v.dano_carga || 0).toFixed(1) + '% daño') + '</small>') + ' <button type="button" class="btn btn-dark btn-sm" style="padding:2px 6px;font-size:10px;margin-left:4px" data-ori="' + esc(v.origen_nombre) + '" data-dst="' + esc(v.destino_nombre) + '" data-km="' + Number(v.distancia_km || 0) + '" data-pago="' + Number(v.pago_piloto || 0) + '" data-cam="' + esc(v.camion) + '" data-dano="' + Number(v.dano_carga || 0) + '" onclick="window.rvAbrirTarjetaDesdeLogbook(this)">PNG</button></div></div>' + (typeof window.rtDesgloseViajeHtml === 'function' ? (window.rtDesgloseViajeHtml(v) || '') : '') + '</div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">Aún no tienes entregas registradas</span>';

  const { data: top } = await sb.from('rt_pilotos').select('id,apodo,viajes_totales,km_totales,es_pro').order('viajes_totales', { ascending: false }).limit(15);
  const conteoNodos = {};
  nodosCache.forEach(function(a) { if (a.dueno_id) conteoNodos[a.dueno_id] = (conteoNodos[a.dueno_id] || 0) + 1; });
  const filas = (top || []).map(function(p, i) {
    const pos = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '#' + (i + 1), esYo = p.apodo === perfil.apodo;
    return '<tr class="' + (esYo ? 'rank-me' : '') + '"><td><span class="rank-pos">' + pos + '</span></td><td>' + linkPiloto(p.apodo) + (p.es_pro ? ' 👑' : '') + '</td><td class="num">' + Number(p.viajes_totales || 0) + '</td><td class="num" style="color:var(--gold);font-weight:700">' + (conteoNodos[p.id] || 0) + ' 🏭</td></tr>';
  }).join('');
  document.getElementById('lista-ranking').innerHTML = '<table class="rank-table"><thead><tr><th>Pos</th><th>Conductor</th><th class="num">Viajes</th><th class="num">Nodos</th></tr></thead><tbody>' + filas + '</tbody></table>';

  let boxRef = document.getElementById('box-referidos');
  if (!boxRef) {
    const rankBox = document.getElementById('lista-ranking').closest('.box');
    if (rankBox) { rankBox.insertAdjacentHTML('afterend', '<div id="box-referidos" class="box"></div>'); boxRef = document.getElementById('box-referidos'); }
  }
  if (boxRef) {
    const { data: ahijados } = await sb.from('rt_pilotos').select('apodo,viajes_totales').eq('padrino_id', perfil.id);
    const linkRef = window.location.origin + '/?ref=' + encodeURIComponent(perfil.apodo);
    boxRef.innerHTML = '<h3>🤝 Programa de Padrinos (5% de por vida)</h3><p style="font-size:11.5px;color:var(--muted);margin:0 0 8px">Comparte tu enlace. Cuando un invitado complete <b>5 viajes</b>, ganarás un <b>5% extra</b> de todo lo que él gane.</p><div style="display:flex;gap:6px;margin-bottom:8px"><input id="inp-mi-ref" type="text" readonly value="' + esc(linkRef) + '" style="margin-top:0;font-size:12px"><button type="button" class="btn btn-gold btn-sm" style="margin-top:0" onclick="navigator.clipboard.writeText(document.getElementById(\'inp-mi-ref\').value).then(function(){toast(\'📋 Enlace copiado\',\'ok\')})">📋 Copiar</button></div><div style="font-size:12.5px">Ganado por referidos: <b style="color:var(--green)">+' + Number(perfil.ingresos_referidos || 0).toLocaleString('es-ES') + ' ' + M() + '</b> • Invitados: <b>' + (ahijados || []).length + '</b></div>';
  }
}

window.rtAdminReactivarChatFicha = async function(apodo, pilotoId) {
  if (!perfil || !perfil.es_admin || !pilotoId) return;
  const { error } = await sb.rpc('rt_admin_reactivar_chat', { p_piloto_id: pilotoId });
  if (error) {
    toast(error.message || 'No se pudo reactivar el chat', 'err');
    return;
  }
  toast('Chat reactivado para ' + String(apodo || 'el piloto'), 'ok');
};
window.abrirFichaPiloto = abrirFichaPiloto; async function abrirFichaPiloto(apodo) {
  if (!apodo) return;
  const body = document.getElementById('ficha-piloto-body');
  body.innerHTML = '<p style="color:var(--muted);text-align:center">Cargando ficha...</p>';
  document.getElementById('modal-piloto').classList.remove('hidden');
  const { data: p } = await sb.from('rt_pilotos').select('*').ilike('apodo', apodo).maybeSingle();
  if (!p) { body.innerHTML = '<p>No encontrado</p><button type="button" class="btn btn-dark" onclick="cerrarModal(\'modal-piloto\')">Cerrar</button>'; return; }
  const puedoFoto = perfil && (perfil.id === p.id || perfil.es_admin);
  const fotoSrc = p.foto ? esc(p.foto) : 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%2364748b"%3E%3Cpath d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/%3E%3C/svg%3E';
  const nodos = nodosCache.filter(function(a) { return a.dueno_id === p.id; });
  const { data: viajes } = await sb.from('rt_viajes').select('*').eq('piloto_id', p.id).order('creado_at', { ascending: false }).limit(12);
  const btnFoto = puedoFoto ? '<input id="inp-foto-piloto" type="file" accept="image/*" class="hidden" onchange="subirFotoPiloto(this,\'' + p.id + '\',' + argEnc(p.apodo) + ')"><button type="button" class="btn btn-dark btn-sm" style="margin-top:6px" onclick="document.getElementById(\'inp-foto-piloto\').click()">📷 Cambiar Foto WebP</button>' : '';

  body.innerHTML = '<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px"><img src="' + fotoSrc + '" style="width:68px;height:68px;border-radius:50%;object-fit:cover;border:2px solid var(--gold)"><div><h3 style="margin:0;color:var(--gold)">🚛 ' + esc(p.apodo) + '</h3><small style="color:var(--muted)">Base: <b>' + esc(p.ubicacion) + '</b> • Camión: <b>' + esc(p.camion_actual) + '</b></small>' + btnFoto + '</div></div><div class="stat-grid" style="margin-bottom:10px"><div class="stat-card"><small>Viajes</small><b>' + Number(p.viajes_totales || 0) + '</b></div><div class="stat-card"><small>Kilómetros</small><b>' + Number(p.km_totales || 0).toLocaleString('es-ES') + ' km</b></div><div class="stat-card"><small>Propiedades</small><b>' + nodos.length + '</b></div><div class="stat-card"><small>Mejor Racha</small><b>🔥 ' + Number(p.mejor_racha || 0) + '</b></div></div><div class="box"><h3>Últimos viajes</h3>' + ((viajes || []).map(function(v) { return '<div class="item" style="font-size:12px;flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between;gap:8px"><div><b>' + esc(v.origen_nombre) + ' ➔ ' + esc(v.destino_nombre) + '</b> (' + v.distancia_km + ' km)</div><b style="color:var(--green)">+' + Number(v.pago_piloto).toLocaleString('es-ES') + ' ' + M() + '</b></div>' + window.rtDesgloseViajeHtml(v) + '</div>'; }).join('') || '<small style="color:var(--muted)">Sin viajes aún</small>') + '</div>' + ((perfil && perfil.es_admin && perfil.id !== p.id) ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><button type="button" class="btn btn-sm" style="background:#b45309;color:#fff;font-weight:800" onclick="window.rtAdminBanearFicha(\'' + esc(p.apodo) + '\',\'' + p.id + '\')">🚫 Banear</button><button type="button" class="btn btn-sm" style="background:#b91c1c;color:#fff;font-weight:800" onclick="window.rtAdminEliminarFicha(\'' + esc(p.apodo) + '\')">🗑️ Eliminar cuenta</button><button type="button" class="btn btn-sm" style="grid-column:1 / -1;background:#0f766e;color:#fff;font-weight:800" onclick="window.rtAdminReactivarChatFicha(\'' + esc(p.apodo) + '\',\'' + p.id + '\')">💬 Reactivar chat</button></div>' : '') + '<button type="button" class="btn btn-dark" style="margin-top:10px" onclick="cerrarModal(\'modal-piloto\')">Cerrar</button>';
}

function subirFotoPiloto(inp, pilotoId, apodo) {
  if (!inp.files || !inp.files[0]) return;
  comprimirImagen(inp.files[0], async function(urlWebp) {
    inp.value = '';
    const { error } = await sb.rpc('rt_guardar_foto_piloto', { p_foto: urlWebp, p_piloto_id: pilotoId });
    if (error) toast(error.message, 'err'); else { toast('✅ Foto guardada', 'ok'); abrirFichaPiloto(apodo); }
  });
}

/* ===== ADMIN ===== */
function verAdminTab(sub, btn) {
  ['resumen', 'flota', 'nodos', 'eco', 'notam', 'pilotos'].forEach(function(x) { document.getElementById('adm-panel-' + x).classList.toggle('hidden', x !== sub); });
  document.querySelectorAll('.adm-tabs button').forEach(function(b) { b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  if (sub === 'resumen') cargarAdminStats();
  if (sub === 'flota') poblarSelectFlotaAdmin();
  if (sub === 'nodos') cargarPropuestasAdmin();
  if (sub === 'eco' || sub === 'notam') llenarFormsAdminConfig();
}

async function cargarAdminStats() {
  if (!perfil || !perfil.es_admin) return;
  const { data } = await sb.rpc('rt_admin_stats'); if (!data) return;
  document.getElementById('adm-stats-grid').innerHTML = '<div class="stat-card"><small>Conductores</small><b>' + data.pilotos + '</b></div><div class="stat-card"><small>Viajes hoy / total</small><b>' + data.viajes_hoy + ' / ' + data.viajes_total + '</b></div><div class="stat-card"><small>En radar</small><b>' + data.radar_activos + '</b></div><div class="stat-card"><small>Nodos comprados</small><b>' + data.nodos_dueno + '</b></div><div class="stat-card"><small>' + M() + ' circulación</small><b>' + Number(data.vm_total).toLocaleString('es-ES') + '</b></div><div class="stat-card"><small>Propuestas</small><b>' + data.propuestas_pend + '</b></div>';
  document.getElementById('adm-audit-viajes').innerHTML = (data.ultimos_viajes || []).map(function(v) { return '<div class="item" style="font-size:12px"><div>' + linkPiloto(v.piloto_apodo) + ': <b>' + esc(v.origen_codigo) + ' ➔ ' + esc(v.destino_codigo) + '</b> (' + v.distancia_km + ' km)</div><b>+' + Number(v.pago_piloto).toLocaleString('es-ES') + ' ' + M() + '</b></div>'; }).join('') || 'Sin viajes';
}

function poblarSelectFlotaAdmin() {
  const sel = document.getElementById('adm-av-sel'); if (!sel) return;
  sel.innerHTML = '<option value="">+ Nuevo camión</option>' + FLOTA_ALL.map(function(f) { return '<option value="' + esc(f.id) + '">' + esc(f.id) + ' — ' + esc(f.n) + '</option>'; }).join('');
}

function admCargarCamionForm(id) {
  admAvFotoData = '';
  const idInp = document.getElementById('adm-av-id');
  if (!id) { idInp.readOnly = false; idInp.value = ''; return; }
  const f = FLOTA_ALL.find(function(x) { return x.id === id; }); if (!f) return;
  idInp.value = f.id; idInp.readOnly = true;
  document.getElementById('adm-av-cat').value = f.t; document.getElementById('adm-av-nombre').value = f.n;
  document.getElementById('adm-av-desc').value = f.desc || ''; document.getElementById('adm-av-mult').value = f.m;
  document.getElementById('adm-av-maxkm').value = f.maxKM; document.getElementById('adm-av-pot').value = f.potencia;
  document.getElementById('adm-av-chasis').value = f.chasis; document.getElementById('adm-av-peso').value = f.pesoMaxT;
  document.getElementById('adm-av-orden').value = f.orden || 100; document.getElementById('adm-av-pvm').value = f.p;
  document.getElementById('adm-av-peur').value = f.eur; document.getElementById('adm-av-alias').value = f.aliasStr || f.alias.join(', ');
  document.getElementById('adm-av-pesadas').checked = !!f.soloPesadas; document.getElementById('adm-av-activo').checked = f.activo !== false;
}

function admPrepFotoCamion(inp) {
  if (!inp.files || !inp.files[0]) return;
  comprimirImagen(inp.files[0], function(url) { admAvFotoData = url; inp.value = ''; document.getElementById('adm-av-foto-msg').textContent = '✅ Foto lista'; });
}

async function admGuardarCamion() {
  const id = document.getElementById('adm-av-id').value.trim().toUpperCase();
  const payload = {
    id: id, nombre: document.getElementById('adm-av-nombre').value.trim(), categoria: document.getElementById('adm-av-cat').value,
    descripcion: document.getElementById('adm-av-desc').value.trim(), multiplicador: parseFloat(document.getElementById('adm-av-mult').value),
    max_km: parseInt(document.getElementById('adm-av-maxkm').value, 10), potencia: document.getElementById('adm-av-pot').value.trim(),
    chasis: document.getElementById('adm-av-chasis').value.trim(), peso_max_t: parseInt(document.getElementById('adm-av-peso').value, 10),
    orden: parseInt(document.getElementById('adm-av-orden').value, 10), precio_vm: parseInt(document.getElementById('adm-av-pvm').value, 10),
    precio_eur: parseFloat(document.getElementById('adm-av-peur').value), alias: document.getElementById('adm-av-alias').value.trim(),
    solo_pesadas: document.getElementById('adm-av-pesadas').checked, activo: document.getElementById('adm-av-activo').checked,
    foto: admAvFotoData || fotosFlota[id] || ''
  };
  const { error } = await sb.rpc('rt_admin_guardar_camion', { p_data: payload });
  if (error) toast(error.message, 'err'); else { toast('✅ Camión guardado', 'ok'); await cargarFlotaDb(); }
}

async function admEliminarCamion(hard) {
  const id = document.getElementById('adm-av-id').value.trim().toUpperCase(); if (!id) return;
  const { error } = await sb.rpc('rt_admin_eliminar_camion', { p_id: id, p_hard: hard });
  if (error) toast(error.message, 'err'); else { toast('✅ Actualizado', 'ok'); await cargarFlotaDb(); }
}

async function admCargarNodo() {
  const code = document.getElementById('adm-ap-cod').value.trim().toUpperCase(); if (!code) return;
  const { data: a } = await sb.from('rt_nodos').select('*').eq('codigo', code).maybeSingle();
  if (!a) return toast('No encontrado (puedes crearlo)', 'info');
  document.getElementById('adm-ap-nombre').value = a.nombre; document.getElementById('adm-ap-pais').value = a.pais;
  document.getElementById('adm-ap-cat').value = a.cat; document.getElementById('adm-ap-det').value = a.detalle;
  document.getElementById('adm-ap-x').value = a.x; document.getElementById('adm-ap-y').value = a.y;
  document.getElementById('adm-ap-cal').checked = !!false; admApFotoActual = a.foto || '';
}

function admPrepFotoNodo(inp) {
  if (!inp.files || !inp.files[0]) return;
  comprimirImagen(inp.files[0], function(url) { admApFotoData = url; inp.value = ''; document.getElementById('adm-ap-foto-msg').textContent = '✅ Foto lista'; });
}

function activarPinMapa() { modoPinMapa = true; toast('📍 Toca un punto del mapa', 'info'); verTab('mapa', document.querySelector('.tabs button')); }

async function admGuardarNodo() {
  const payload = {
    codigo: document.getElementById('adm-ap-cod').value.trim().toUpperCase(),
    nombre: document.getElementById('adm-ap-nombre').value.trim(), pais: document.getElementById('adm-ap-pais').value.trim(),
    cat: document.getElementById('adm-ap-cat').value, detalle: document.getElementById('adm-ap-det').value.trim(),
    x: parseFloat(document.getElementById('adm-ap-x').value), y: parseFloat(document.getElementById('adm-ap-y').value),
    es_caliente: document.getElementById('adm-ap-cal').checked, liberar_dueno: document.getElementById('adm-ap-liberar').checked,
    foto: admApFotoData || admApFotoActual || ''
  };
  const { error } = await sb.rpc('rt_admin_guardar_nodo', { p_data: payload });
  if (error) toast(error.message, 'err'); else { toast('✅ Nodo guardado', 'ok'); await cargarCacheNodos(true); }
}

async function admEliminarNodo() {
  const code = document.getElementById('adm-ap-cod').value.trim().toUpperCase();
  if (!code || !confirm('¿Eliminar ' + code + '?')) return;
  const { error } = await sb.rpc('rt_admin_eliminar_nodo', { p_codigo: code });
  if (error) toast(error.message, 'err'); else { toast('🗑️ Eliminado', 'ok'); await cargarCacheNodos(true); }
}

async function admRotarCalientes() {
  const { error } = await sb.rpc('rt_rotar_calientes');
  if (error) toast(error.message, 'err'); else { toast('🔥 Calientes rotados', 'ok'); await sincronizarEstadosNodos(); }
}

async function cargarPropuestasAdmin() {
  const { data } = await sb.from('rt_propuestas_nodos').select('*').eq('estado', 'pendiente').limit(20);
  document.getElementById('adm-lista-propuestas').innerHTML = (data && data.length) ? data.map(function(p) {
    return '<div class="item" style="font-size:12px"><div><b>' + esc(p.nombre) + '</b> (' + esc(p.cat) + ')</div><div style="display:flex;gap:4px"><button type="button" class="btn btn-green btn-sm" onclick="admResolverPropuesta(\'' + p.id + '\',\'aprobar\')">✅</button><button type="button" class="btn btn-red btn-sm" onclick="admResolverPropuesta(\'' + p.id + '\',\'rechazar\')">❌</button></div></div>';
  }).join('') : '<span style="color:var(--muted);font-size:12px">Sin propuestas</span>';
}

async function admResolverPropuesta(id, acc) {
  const { error } = await sb.rpc('rt_admin_resolver_propuesta', { p_id: id, p_accion: acc });
  if (error) toast(error.message, 'err'); else { toast('✅ Procesada', 'ok'); cargarPropuestasAdmin(); if (acc === 'aprobar') cargarCacheNodos(true); }
}

function llenarFormsAdminConfig() {
  const m = {
    'cfg-moneda': CFG.moneda, 'cfg-mult-ev': CFG.mult_evento, 'cfg-saldo-ini': CFG.saldo_inicial, 'cfg-av-ini': CFG.camion_inicial,
    'cfg-tope-base': CFG.tope_base, 'cfg-cat-ver': CFG.catalogo_version, 'cfg-tar-fija': CFG.tarifa_fija, 'cfg-tar-km': CFG.tarifa_km,
    'cfg-real-vel': CFG.realista_vel_max, 'cfg-real-pct': CFG.realista_pct, 'cfg-vip-pct': CFG.vip_pct, 'cfg-convoy-pct': CFG.convoy_pct,
    'cfg-p-gas': CFG.precio_gasolinera, 'cfg-p-area': CFG.precio_area, 'cfg-p-base': CFG.precio_base, 'cfg-p-puerto': CFG.precio_puerto,
    'cfg-notam-tipo': CFG.notam_tipo, 'cfg-notam-txt': CFG.notam_texto, 'cfg-mant-msg': CFG.mantenimiento_msg,
    'cfg-p-badge': CFG.portada_badge, 'cfg-p-titulo': CFG.portada_titulo, 'cfg-p-sub': CFG.portada_sub, 'cfg-p-beta': CFG.portada_beta
  };
  Object.keys(m).forEach(function(k) { const el = document.getElementById(k); if (el && m[k] != null) el.value = m[k]; });
  document.getElementById('cfg-notam-on').checked = !!CFG.notam_activo;
  document.getElementById('cfg-mant-on').checked = !!CFG.mantenimiento;
}

async function admGuardarEco() {
  const { error } = await sb.rpc('rt_admin_guardar_config', { p_cfg: {
    moneda: document.getElementById('cfg-moneda').value.trim(), mult_evento: parseFloat(document.getElementById('cfg-mult-ev').value),
    saldo_inicial: parseInt(document.getElementById('cfg-saldo-ini').value, 10), camion_inicial: document.getElementById('cfg-av-ini').value.trim().toUpperCase(),
    tope_base: parseInt(document.getElementById('cfg-tope-base').value, 10), catalogo_version: parseInt(document.getElementById('cfg-cat-ver').value, 10),
    tarifa_fija: parseFloat(document.getElementById('cfg-tar-fija').value), tarifa_km: parseFloat(document.getElementById('cfg-tar-km').value),
    realista_vel_max: parseInt(document.getElementById('cfg-real-vel').value, 10), realista_pct: parseFloat(document.getElementById('cfg-real-pct').value),
    vip_pct: parseFloat(document.getElementById('cfg-vip-pct').value), convoy_pct: parseFloat(document.getElementById('cfg-convoy-pct').value),
    precio_gasolinera: parseInt(document.getElementById('cfg-p-gas').value, 10), precio_area: parseInt(document.getElementById('cfg-p-area').value, 10),
    precio_base: parseInt(document.getElementById('cfg-p-base').value, 10), precio_puerto: parseInt(document.getElementById('cfg-p-puerto').value, 10)
  }});
  if (error) toast(error.message, 'err'); else { toast('✅ Economía guardada', 'ok'); await cargarConfig(true); await cargarPerfil(); }
}

async function admGuardarPortada() {
  const { error } = await sb.rpc('rt_admin_guardar_config', { p_cfg: {
    notam_activo: document.getElementById('cfg-notam-on').checked, notam_tipo: document.getElementById('cfg-notam-tipo').value,
    notam_texto: document.getElementById('cfg-notam-txt').value.trim(), mantenimiento: document.getElementById('cfg-mant-on').checked,
    mantenimiento_msg: document.getElementById('cfg-mant-msg').value.trim(), portada_badge: document.getElementById('cfg-p-badge').value.trim(),
    portada_titulo: document.getElementById('cfg-p-titulo').value.trim(), portada_sub: document.getElementById('cfg-p-sub').value.trim(),
    portada_beta: document.getElementById('cfg-p-beta').value.trim()
  }});
  if (error) toast(error.message, 'err'); else { toast('✅ Portada guardada', 'ok'); await cargarConfig(true); }
}

async function admBuscarPiloto() {
  const apodo = document.getElementById('adm-pil-apodo').value.trim(); if (!apodo) return;
  const { data: p } = await sb.from('rt_pilotos').select('*').ilike('apodo', apodo).maybeSingle();
  const out = document.getElementById('adm-pil-info');
  if (!p) { out.innerHTML = '<span style="color:var(--red)">No encontrado</span>'; return; }
  out.innerHTML = '<b>' + esc(p.apodo) + '</b> • Saldo: <b>' + Number(p.saldo).toLocaleString('es-ES') + ' ' + M() + '</b> • Viajes: <b>' + p.viajes_totales + '</b><br><button type="button" class="btn btn-dark btn-sm" style="margin-top:6px" onclick="admResetearPiloto(' + argEnc(p.apodo) + ')">🔄 Resetear a Día 1</button>';
}

async function admResetearPiloto(apodo) {
  if (!confirm('¿Resetear a ' + apodo + '?')) return;
  const { error } = await sb.rpc('rt_admin_resetear_piloto', { p_apodo: apodo });
  if (error) toast(error.message, 'err'); else { toast('🔄 Reseteado', 'ok'); admBuscarPiloto(); }
}

async function admAplicarPiloto() {
  const apodo = document.getElementById('adm-pil-apodo').value.trim(); if (!apodo) return;
  const payload = { apodo: apodo };
  const delta = parseInt(document.getElementById('adm-pil-delta').value, 10); if (!isNaN(delta) && delta !== 0) payload.delta_saldo = delta;
  const add = document.getElementById('adm-pil-add').value.trim().toUpperCase(); if (add) payload.camion_add = add;
  const del = document.getElementById('adm-pil-del').value.trim().toUpperCase(); if (del) payload.camion_del = del;
  const vPro = document.getElementById('adm-pil-pro').value; if (vPro !== '') payload.es_pro = (vPro === 'true');
  const vAdm = document.getElementById('adm-pil-adm').value; if (vAdm !== '') payload.es_admin = (vAdm === 'true');
  const banH = document.getElementById('adm-pil-banh').value; if (banH !== '') { payload.ban_horas = parseInt(banH, 10); payload.ban_motivo = document.getElementById('adm-pil-banm').value.trim(); }
  const { error } = await sb.rpc('rt_admin_gestionar_piloto', { p_data: payload });
  if (error) toast(error.message, 'err'); else { toast('✅ Actualizado', 'ok'); admBuscarPiloto(); cargarPerfil(); }
}

/* ===== SOPORTE Y NAVEGACIÓN ===== */
function suscribirSoporteRealtime() {
  if (soporteChannel || !perfil) return;
  soporteChannel = sb.channel('rt-soporte-live').on('postgres_changes', { event: '*', schema: 'public', table: 'rt_soporte' }, function(payload) {
    const row = payload.new || {};
if (row && row.x != null) ultimoRadMovil = row;
    if (payload.eventType === 'INSERT' && perfil.es_admin && row.piloto_id !== perfil.id) { reproducirSonidoNotif(); toast('💬 Nuevo ticket de ' + row.piloto_apodo, 'warn'); }
    else if (payload.eventType === 'UPDATE' && !perfil.es_admin && row.piloto_id === perfil.id && row.respuesta && !row.leido_piloto) { reproducirSonidoNotif(); toast('💬 Soporte ha respondido', 'ok'); }
    contarSoportePendiente();
    if (!document.getElementById('modal-soporte').classList.contains('hidden')) abrirSoporte(true);
  }).subscribe();
}

async function contarSoportePendiente() {
  if (!perfil) return;
  let total = 0;
  if (perfil.es_admin) { const { count } = await sb.from('rt_soporte').select('*', { count: 'exact', head: true }).or('leido_admin.eq.false,respuesta.is.null'); total = count || 0; }
  else { const { count } = await sb.from('rt_soporte').select('*', { count: 'exact', head: true }).eq('piloto_id', perfil.id).not('respuesta', 'is', null).eq('leido_piloto', false); total = count || 0; }
  const b = document.getElementById('sop-badge'); if (!b) return;
  if (total > 0) { b.textContent = total; b.classList.remove('hidden'); } else b.classList.add('hidden');
}

async function abrirSoporte(sinMarcar) {
  document.getElementById('modal-soporte').classList.remove('hidden');
  document.getElementById('soporte-user-box').classList.remove('hidden');
  let q = sb.from('rt_soporte').select('*').order('creado_at', { ascending: false }).limit(20);
  if (perfil && !perfil.es_admin) q = q.eq('piloto_id', perfil.id);
  const { data } = await q;
  if (perfil && !perfil.es_admin && !sinMarcar) { await sb.from('rt_soporte').update({ leido_piloto: true }).eq('piloto_id', perfil.id).not('respuesta', 'is', null).eq('leido_piloto', false); contarSoportePendiente(); }
  document.getElementById('soporte-lista').innerHTML = (data || []).map(function(s) {
    const respBox = perfil && perfil.es_admin && !s.respuesta ? '<div style="margin-top:6px;display:flex;gap:6px"><input id="resp-inp-' + esc(s.id) + '" placeholder="Respuesta..." style="margin-top:0"><button type="button" class="btn btn-gold btn-sm" onclick="responderSopInline(\'' + s.id + '\')">Enviar</button></div>' : '';
    const admBtns = (perfil && perfil.es_admin) ? ' <button type="button" class="btn-link" style="color:#f59e0b;font-size:11px;margin-left:6px" onclick="abrirBanRapido(\'' + esc(s.piloto_apodo) + '\')">🔨 Ban</button><button type="button" class="btn-link" style="color:var(--red);font-size:11px;margin-left:6px" onclick="borrarTicketSoporte(\'' + s.id + '\')">🗑️ Eliminar</button>' : ''; return '<div class="box" style="margin-bottom:8px"><b>' + esc(s.piloto_apodo) + ':</b>' + admBtns + '<br>' + esc(s.mensaje) + (s.respuesta ? '<br><span style="color:var(--green)">↳ Admin: ' + esc(s.respuesta) + '</span>' : '') + respBox + '</div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">No hay mensajes</span>';
}

async function enviarSoporte() {
  const msg = document.getElementById('soporte-txt').value.trim(); if (!msg || !perfil) return;
  const { error } = await sb.from('rt_soporte').insert({ piloto_id: perfil.id, piloto_apodo: perfil.apodo, mensaje: msg, leido_admin: false, leido_piloto: true });
  if (error) toast(error.message, 'err'); else { document.getElementById('soporte-txt').value = ''; toast('📩 Enviado', 'ok'); abrirSoporte(true); }
}

window.borrarTicketSoporte = async function borrarTicketSoporte(id) {
  if (!perfil || !perfil.es_admin) { toast('Solo admin puede eliminar tickets', 'err'); return; }
  const { data: borradosRpc, error: errRpc } = await sb.rpc('rt_admin_borrar_soporte', { p_id: String(id) });
  if (!errRpc && Number(borradosRpc || 0) > 0) {
    toast('🗑️ Mensaje eliminado', 'ok');
    contarSoportePendiente();
    abrirSoporte(true);
    return;
  }
  const { data: delRows, error: errDel } = await sb.from('rt_soporte').delete().eq('id', id).select('id');
  if (errDel || !delRows || !delRows.length) {
    toast('No se borró en Supabase: ' + ((errDel && errDel.message) || (errRpc && errRpc.message) || '0 filas afectadas (revisa política DELETE)'), 'err');
    return;
  }
  toast('🗑️ Mensaje eliminado', 'ok');
  contarSoportePendiente();
  abrirSoporte(true);
};
async function responderSopInline(id) {
  const inp = document.getElementById('resp-inp-' + id), r = inp ? inp.value.trim() : ''; if (!r) return;
  const { error } = await sb.rpc('rt_admin_responder_soporte', { p_id: id, p_respuesta: r });
  if (error) toast(error.message, 'err'); else { toast('✅ Respondido', 'ok'); contarSoportePendiente(); abrirSoporte(true); }
}

async function adminMillon() {
  const { error } = await sb.rpc('rt_admin_millon');
  if (error) toast(error.message, 'err'); else { toast('🧪 +1.000.000 ' + M(), 'ok'); cargarPerfil(); }
}
function abrirModal(id) { document.getElementById(id).classList.remove('hidden'); }
function cerrarModal(id) { document.getElementById(id).classList.add('hidden'); }
async function cargarVtcsTab() {
  if (!perfil) return;
  const noUnidoEl = document.getElementById('vtcs-no-unido');
  const unidoEl = document.getElementById('vtcs-unido');

  if (perfil.vtc_id) {
    noUnidoEl.classList.add('hidden');
    unidoEl.classList.remove('hidden');

    const [{ data: vtc }, { data: miembros }] = await Promise.all([
      sb.from('rt_vtcs').select('*').eq('id', perfil.vtc_id).single(),
      sb.from('rt_pilotos').select('apodo, viajes_totales, km_totales, vtc_rol').eq('vtc_id', perfil.vtc_id).order('viajes_totales', { ascending: false })
    ]);

    if (vtc) {
      document.getElementById('mi-vtc-titulo.textContent' in window ? 'mi-vtc-titulo' : 'mi-vtc-titulo').innerHTML = '[' + esc(vtc.tag) + '] ' + esc(vtc.nombre);
      document.getElementById('mi-vtc-desc').textContent = vtc.descripcion || 'Sin descripción';
      document.getElementById('mi-vtc-caja').textContent = Number(vtc.caja || 0).toLocaleString('es-ES') + ' ' + M();
      document.getElementById('mi-vtc-rol').textContent = (perfil.vtc_rol || 'miembro').toUpperCase();
    }

    document.getElementById('mi-vtc-miembros').innerHTML = (miembros || []).map(function(m) {
      return '<div class="item"><div><b>' + esc(m.apodo) + '</b> <small style="color:var(--cyan)">(' + esc(m.vtc_rol) + ')</small><br><small style="color:var(--muted)">' + Number(m.viajes_totales || 0) + ' viajes • ' + Number(m.km_totales || 0).toLocaleString('es-ES') + ' km</small></div></div>';
    }).join('') || '<span style="color:var(--muted)">Sin miembros</span>';

  } else {
    unidoEl.classList.add('hidden');
    noUnidoEl.classList.remove('hidden');

    const { data: vtcsList } = await sb.from('rt_vtcs').select('*').order('caja', { ascending: false }).limit(20);
    document.getElementById('lista-todas-vtcs').innerHTML = (vtcsList || []).map(function(v) {
      return '<div class="item"><div><b>[' + esc(v.tag) + '] ' + esc(v.nombre) + '</b><br><small style="color:var(--muted)">Líder: ' + linkPiloto(v.lider_apodo) + ' • Caja: <b style="color:var(--green)">' + Number(v.caja || 0).toLocaleString('es-ES') + ' ' + M() + '</b></small></div><button type="button" class="btn btn-green btn-sm" onclick="unirseVtc(\'' + v.id + '\')">Unirse</button></div>';
    }).join('') || '<span style="color:var(--muted)">No hay VTCs creadas todavía. ¡Sé el primero en fundar una!</span>';
  }
}

function toggleFundarVtcBox() {
  document.getElementById('box-fundar-vtc').classList.toggle('hidden');
}

async function fundarVtc() {
  const nombre = document.getElementById('vtc-in-nombre').value.trim();
  const tag = document.getElementById('vtc-in-tag').value.trim().toUpperCase();
  const desc = document.getElementById('vtc-in-desc').value.trim();
  if (!nombre || !tag) return toast('Introduce el nombre y la etiqueta de la VTC', 'warn');

  const { data, error } = await sb.rpc('rt_fundar_vtc', { p_nombre: nombre, p_tag: tag, p_desc: desc });
  if (error) return toast(error.message, 'err');
  toast('🎉 ¡VTC [' + tag + '] ' + nombre + ' fundada con éxito!', 'ok');
  await cargarPerfil();
  cargarVtcsTab();
}

async function unirseVtc(vtcId) {
  const { error } = await sb.rpc('rt_unirse_vtc', { p_vtc_id: vtcId });
  if (error) return toast(error.message, 'err');
  toast('🤝 Te has unido a la VTC', 'ok');
  await cargarPerfil();
  cargarVtcsTab();
}

async function salirVtc() {
  if (!confirm('¿Seguro que deseas abandonar tu VTC?')) return;
  const { error } = await sb.rpc('rt_salir_vtc');
  if (error) return toast(error.message, 'err');
  toast('👋 Has salido de la VTC', 'info');
  await cargarPerfil();
  cargarVtcsTab();
}

async function donarAcajaVtc() {
  const cant = parseInt(document.getElementById('donar-vtc-cant').value, 10);
  if (!cant || cant <= 0 || !perfil || !perfil.vtc_id) return toast('Indica una cantidad válida', 'warn');
  if (perfil.saldo < cant) return toast('Saldo insuficiente', 'err');

  // Transfiere saldo personal a la caja de la vtc
  const { error: err1 } = await sb.from('rt_pilotos').update({ saldo: perfil.saldo - cant }).eq('id', perfil.id);
  const { data: vtcData } = await sb.from('rt_vtcs').select('caja').eq('id', perfil.vtc_id).single();
  const nuevaCaja = Number(vtcData.caja || 0) + cant;
  const { error: err2 } = await sb.from('rt_vtcs').update({ caja: nuevaCaja }).eq('id', perfil.vtc_id);

  if (err1 || err2) return toast('Error al procesar la donación', 'err');
  toast('❤️ ¡Donación de ' + cant.toLocaleString('es-ES') + ' ' + M() + ' a la caja común realizada!', 'ok');
  document.getElementById('donar-vtc-cant').value = '';
  await cargarPerfil();
  cargarVtcsTab();
}
function verTab(t, btn) {
  ['mapa', 'flota', 'nodos', 'misnodos', 'enviar', 'pasaporte', 'vtcs', 'admin', 'radio'].forEach(function(x) {
    const el = document.getElementById('tab-' + x); if (el) el.classList.toggle('hidden', x !== t);
  });
  document.querySelectorAll('.tabs button').forEach(function(b) { b.classList.remove('active'); });
  if (btn) btn.classList.add('active');
  const mainEl = document.getElementById('app-main');
  if (t === 'vtcs') cargarVtcsTab();
  if (mainEl) mainEl.classList.toggle('tab-no-mapa', t !== 'mapa' && t !== 'radio');
  if ((t === 'mapa' || t === 'radio') && map) setTimeout(function() { map.invalidateSize(); }, 120);
  if (t === 'flota') renderFlota();
  if (t === 'misnodos') cargarMisNodos();
  if (t === 'enviar') { cargarMercadoP2P(); cargarTransf(); }
  if (t === 'pasaporte') cargarPasaporte();
  if (t === 'radio') cargarMensajesChat();
  if (t === 'admin') { cargarAdminStats(); llenarFormsAdminConfig(); poblarSelectFlotaAdmin(); }
}

/* ===== RADIO CB CANAL 19 + CHAT ===== */
let canalTextoActual = 'general', canalVozActual = null, streamMicrofono = null, pttActivo = false, vozChannel = null, peersVoz = {};
let rtcConfig = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

function cambiarCanalTexto(canalId) {
  canalTextoActual = canalId;
  document.getElementById('chip-ch-general').classList.toggle('active', canalId === 'general');
  document.getElementById('chip-ch-despacho').classList.toggle('active', canalId === 'despacho');
  cargarMensajesChat();
}

async function cargarMensajesChat() {
  const cont = document.getElementById('chat-mensajes'); if (!cont || !sb) return;
  const { data, error } = await sb.from('rt_mensajes').select('*').eq('canal_id', canalTextoActual).or('oculto.is.null,oculto.eq.false').order('creado_at', { ascending: false }).limit(40);
  if (error) { cont.innerHTML = '<span style="color:var(--red)">Error chat</span>'; return; }
  cont.innerHTML = (data || []).reverse().map(function(m) {
    const btnMod = perfil && perfil.es_admin ? '<button type="button" class="btn-link" style="color:var(--red);font-size:10px;margin-left:6px" onclick="moderarChat(\'' + m.id + '\',\'eliminar\')">🗑️ Borrar</button><button type="button" class="btn-link" style="color:#f59e0b;font-size:10px;margin-left:6px" onclick="abrirBanRapido(\'' + esc(m.piloto_apodo) + '\')">🔨 Ban</button>' : '';
    return '<div style="font-size:12px;background:rgba(0,0,0,0.25);padding:5px 8px;border-radius:6px"><span style="color:var(--cyan);font-weight:800">' + esc(m.piloto_apodo) + ':</span> ' + esc(m.mensaje) + '<small style="color:var(--muted);float:right;font-size:10px">' + new Date(m.creado_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</small>' + btnMod + '</div>';
  }).join('') || '<span style="color:var(--muted);font-size:12px">Frecuencia libre. Deja un mensaje.</span>';
  cont.scrollTop = cont.scrollHeight;
}

async function enviarMensajeChat() {
  const inp = document.getElementById('chat-input'); if (!inp) return;
  const txt = inp.value.trim(); if (!txt || !perfil) return;
  inp.value = '';
  const { error } = await sb.from('rt_mensajes').insert({ canal_id: canalTextoActual, piloto_id: perfil.id, piloto_apodo: perfil.apodo, mensaje: txt });
  if (error) toast(error.message, 'err');
}

async function moderarChat(msgId, accion) {
  const { error } = await sb.rpc('rt_moderar_mensaje', { p_msg_id: msgId, p_accion: accion });
  if (!error) cargarMensajesChat();
}

function suscribirChatRealtime() {
  if (!sb) return;
  sb.channel('rt-chat-live').on('postgres_changes', { event: '*', schema: 'public', table: 'rt_mensajes' }, function() {
    if (!document.getElementById('tab-radio').classList.contains('hidden')) cargarMensajesChat();
  }).subscribe();
}

function reproducirMicClick(abrir) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!audioCtx) audioCtx = new AC(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime, osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.frequency.setValueAtTime(abrir ? 1800 : 900, now); osc.frequency.exponentialRampToValueAtTime(abrir ? 600 : 300, now + 0.035);
    g.gain.setValueAtTime(0.08, now); g.gain.linearRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g); g.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.045);
  } catch (_) {}
}

function aplicarFiltroRadio(remoteStream) {
  const chk = document.getElementById('chk-efecto-radio'), usarFiltro = chk ? chk.checked : true;
  const audioEl = new Audio(); audioEl.srcObject = remoteStream;
  if (!usarFiltro) { audioEl.play().then(function(){}, function(){}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!audioCtx) audioCtx = new AC();
    const source = audioCtx.createMediaStreamSource(remoteStream), bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass'; bandpass.frequency.value = 1650; bandpass.Q.value = 1.3;
    source.connect(bandpass); bandpass.connect(audioCtx.destination); reproducirMicClick(true);
  } catch (_) { audioEl.play().then(function(){}, function(){}); }
}

async function unirseCanalVoz(canalId, freq) {
  if (canalVozActual === canalId) return;
  if (canalVozActual) salirCanalVoz();
  try {
    streamMicrofono = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    streamMicrofono.getAudioTracks().forEach(function(t) { t.enabled = false; });
  } catch (_) { return toast('Se requiere permiso de micrófono para usar la CB', 'err'); }

  canalVozActual = canalId;
  document.getElementById('panel-voz-activa').classList.remove('hidden');
  document.getElementById('lbl-voz-canal').textContent = freq + ' MHz';
  reproducirMicClick(true);

  vozChannel = sb.channel('rt-voz-' + canalId, { config: { presence: { key: perfil.id } } });
  vozChannel.on('presence', { event: 'sync' }, function() {
    const state = vozChannel.presenceState(), nombres = [];
    Object.keys(state).forEach(function(k) { state[k].forEach(function(p) { nombres.push(p.apodo); }); });
    document.getElementById('usuarios-voz').textContent = 'En frecuencia: ' + nombres.join(', ');
  }).on('presence', { event: 'join' }, function({ newPresences }) {
    newPresences.forEach(function(p) { if (p.id !== perfil.id) crearConexionPeer(p.id, true); });
  }).on('broadcast', { event: 'signal' }, async function({ payload }) {
    if (payload.para !== perfil.id) return;
    const deQuien = payload.de;
    if (payload.sdp) {
      if (!peersVoz[deQuien]) crearConexionPeer(deQuien, false);
      await peersVoz[deQuien].setRemoteDescription(new RTCSessionDescription(payload.sdp));
      if (payload.sdp.type === 'offer') {
        const ans = await peersVoz[deQuien].createAnswer();
        await peersVoz[deQuien].setLocalDescription(ans);
        vozChannel.send({ type: 'broadcast', event: 'signal', payload: { para: deQuien, de: perfil.id, sdp: ans } });
      }
    } else if (payload.candidate && peersVoz[deQuien]) {
      try { await peersVoz[deQuien].addIceCandidate(new RTCIceCandidate(payload.candidate)); } catch (_) {}
    }
  }).subscribe(async function(status) { if (status === 'SUBSCRIBED') await vozChannel.track({ id: perfil.id, apodo: perfil.apodo }); });
  toast('📻 Conectado a CB ' + freq + ' MHz', 'ok');
}

function crearConexionPeer(targetId, initiator) {
  const pc = new RTCPeerConnection(rtcConfig); peersVoz[targetId] = pc;
  if (streamMicrofono) streamMicrofono.getTracks().forEach(function(t) { pc.addTrack(t, streamMicrofono); });
  pc.onicecandidate = function(ev) { if (ev.candidate && vozChannel) vozChannel.send({ type: 'broadcast', event: 'signal', payload: { para: targetId, de: perfil.id, candidate: ev.candidate } }); };
  pc.ontrack = function(ev) { aplicarFiltroRadio(ev.streams[0]); };
  if (initiator) pc.createOffer().then(function(off) { return pc.setLocalDescription(off); }).then(function() { vozChannel.send({ type: 'broadcast', event: 'signal', payload: { para: targetId, de: perfil.id, sdp: pc.localDescription } }); });
}

function salirCanalVoz() {
  if (!canalVozActual) return;
  reproducirMicClick(false);
  if (streamMicrofono) { streamMicrofono.getTracks().forEach(function(t) { t.stop(); }); streamMicrofono = null; }
  Object.keys(peersVoz).forEach(function(k) { peersVoz[k].close(); }); peersVoz = {};
  if (vozChannel) { vozChannel.unsubscribe(); vozChannel = null; }
  canalVozActual = null;
  document.getElementById('panel-voz-activa').classList.add('hidden');
}

function iniciarPTT() {
  if (!streamMicrofono || pttActivo) return;
  pttActivo = true; streamMicrofono.getAudioTracks().forEach(function(t) { t.enabled = true; });
  reproducirMicClick(true);
  const btn = document.getElementById('btn-ptt'); if (btn) { btn.style.background = '#ef4444'; btn.textContent = '🔴 TRANSMITIENDO...'; }
}

function soltarPTT() {
  if (!streamMicrofono || !pttActivo) return;
  pttActivo = false; streamMicrofono.getAudioTracks().forEach(function(t) { t.enabled = false; });
  reproducirMicClick(false);
  const btn = document.getElementById('btn-ptt'); if (btn) { btn.style.background = 'var(--gold)'; btn.textContent = '🎙️ PULSAR PARA HABLAR (Espacio)'; }
}

window.addEventListener('keydown', function(e) { if (e.code === 'Space' && canalVozActual && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); iniciarPTT(); } });
window.addEventListener('keyup', function(e) { if (e.code === 'Space' && canalVozActual && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); soltarPTT(); } });

function hablarAsistenteGps(texto) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(texto);
  utterance.lang = 'es-ES';
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
}

function abrirLegal(sec) {
  const b = document.getElementById('legal-body'); if (!b) return;
  if (sec === 'aviso') b.innerHTML = '<h3 style="margin-top:0;color:var(--gold)">⚖️ Aviso Legal</h3><p>RUTAVOY es una plataforma independiente para aficionados a Euro Truck Simulator 2 y no está afiliada ni patrocinada por SCS Software.</p>';
  else if (sec === 'privacidad') b.innerHTML = '<h3 style="margin-top:0;color:var(--gold)">🔒 Privacidad (RGPD)</h3><p>Tratamos tu correo electrónico para acceso, apodo público, historial virtual de entregas y posición en radar. La Radio CB por WebRTC no se graba ni almacena.</p>';
  else if (sec === 'cookies') b.innerHTML = '<h3 style="margin-top:0;color:var(--gold)">🍪 Cookies Técnicas</h3><p>No usamos cookies publicitarias ni rastreadores. Solo almacenamiento local técnico para sesión y caché del mapa.</p>';
  else b.innerHTML = '<h3 style="margin-top:0;color:var(--gold)">📜 Términos de Uso</h3><p>La moneda virtual R$ y las propiedades digitales son de entretenimiento sin valor monetario real. Prohibido el teletransporte o trampas de telemetría.</p>';
  document.getElementById('modal-legal').classList.remove('hidden');
}

(function() {
  const refParam = new URLSearchParams(window.location.search).get('ref');
  if (refParam && /^[A-Za-z0-9_]{3,20}$/.test(refParam.trim())) localStorage.setItem('rt_ref', refParam.trim());
  const ref = localStorage.getItem('rt_ref');
  if (ref) {
    document.getElementById('reg-padrino-fixed').value = ref;
    document.getElementById('reg-padrino').value = ref;
    document.getElementById('padrino-display-wrap').classList.remove('hidden');
  }
})();

cargarLibrerias();
function calcularPlazasUsuario() {
  if (!perfil) return { usadas: 0, totales: 1 };
  let extra = 0;
  nodosCache.forEach(function(a) {
    if (a.dueno_id === perfil.id && (a.cat === 'BASE' || a.cat === 'PUERTO')) {
      const nv = Number(a.nivel || 1);
      extra += (nv >= 3 ? 10 : nv === 2 ? 6 : 3);
    }
  });
  return { usadas: Array.isArray(perfil.camiones) ? perfil.camiones.length : 0, totales: 1 + extra };
}

async function ampliarBase(codigo) {
  const { data, error } = await sb.rpc('rt_ampliar_base', { p_codigo: codigo });
  if (error) return toast(error.message, 'err');
  toast('🏗️ Base ampliada a Nivel ' + data.nivel + ' (' + data.plazas + ' plazas)', 'ok');
  await cargarPerfil();
  await sincronizarEstadosNodos();
  abrirFichaNodo(codigo);
}

async function publicarAlquilerJugador(camionId) {
  const base = document.getElementById('alq-base-sel').value;
  const precio = parseInt(document.getElementById('alq-precio-inp').value, 10);
  const { error } = await sb.rpc('rt_publicar_alquiler_camion', { p_camion_id: camionId, p_base_codigo: base, p_precio_dia: precio });
  if (error) return toast(error.message, 'err');
  toast('🔑 Camión puesto en alquiler 24h en tu Base', 'ok');
  abrirFichaCamion(camionId);
}

async function retirarAlquilerJugador(alqId, camionId) {
  const { error } = await sb.rpc('rt_retirar_alquiler_camion', { p_id: alqId });
  if (error) return toast(error.message, 'err');
  toast('❌ Retirado de alquiler', 'info');
  abrirFichaCamion(camionId);
}

async function tomarAlquilerJugador(alqId) {
  const { data, error } = await sb.rpc('rt_tomar_alquiler_jugador', { p_id: alqId });
  if (error) return toast(error.message, 'err');
  toast('🚛 ¡Has alquilado ' + data.camion + ' por 24h!', 'ok');
  cerrarModal('modal-nodo');
  await cargarPerfil();
}











































// ===== DETECTOR ANTI-TELETRANSPORTE Y AVISO DE PUENTE DESCONECTADO =====
(function() {
  let prevGpsX = null, prevGpsY = null, avisoPuenteHecho = false, tsInicioCabina = Date.now();
  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil) return;
    const tel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : null;

    // 1. Aviso de voz si lleva > 18s en cabina sin abrir puente_rutavoy.exe
    if (!window.rtEsMovilTablet && (!tel || !tel.conectado) && !avisoPuenteHecho && (Date.now() - tsInicioCabina) > 18000) {
      avisoPuenteHecho = true;
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('Conductor, el puente de telemetría no está abierto. Ejecuta puente rutavoy en tu PC para registrar la ruta y las ganancias.', true);
      }
      if (typeof toast === 'function') toast('⚠️ Ejecuta puente_rutavoy.exe para conectar ETS2', 'warn');
    }
    if (tel && tel.conectado) avisoPuenteHecho = false;

    // 2. Anti-teletransporte en tiempo real
    if (tel && tel.conectado && tel.x != null) {
      const cx = Number(tel.x), cy = Number(tel.z ?? tel.y ?? 0);
      if (prevGpsX !== null && prevGpsY !== null && typeof distKmEts === 'function') {
        const saltoKm = distKmEts(prevGpsX, prevGpsY, cx, cy);
        const hayRuta = Boolean((typeof destinoManualCod !== 'undefined' && destinoManualCod) || tel.viaje_activo);
        const _dtTel = Date.now() - (window._rvPrevTelTs || 0); window._rvPrevTelTs = Date.now(); if (saltoKm > 25 && hayRuta && _dtTel > 0 && _dtTel < 6000 && !document.hidden) {
          const cercaPuerto = Array.isArray(nodosCache) && nodosCache.some(function(n) {
            return String(n.cat || '').toUpperCase() === 'PUERTO' && n.x != null &&
              (distKmEts(prevGpsX, prevGpsY, n.x, n.y) <= 14 || distKmEts(cx, cy, n.x, n.y) <= 14);
          });
          const rutaConFerry = Array.isArray(rutasCalculadas) && rutasCalculadas[0] && Number(rutasCalculadas[0].ferries || 0) > 0;
          if (cercaPuerto || rutaConFerry) {
            if (typeof toast === 'function') toast('⛴️ Travesía en ferry registrada (' + Math.round(saltoKm) + ' km).', 'info');
          } else {
            if (typeof window.desfijarRutaYRecomendar === 'function') window.desfijarRutaYRecomendar();
            if (typeof toast === 'function') toast('⛔ RUTA SUSPENDIDA: Teletransporte detectado (' + Math.round(saltoKm) + ' km de salto).', 'err');
            if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora('Atención. Ruta suspendida por teletransporte detectado.', true);
          }
        }
      }
      prevGpsX = cx;
      prevGpsY = cy;
    }
  }, 2000);
})();








































window._rvSyncNodosTimer = setInterval(function() {
  if (!document.hidden && typeof perfil !== 'undefined' && perfil && typeof sincronizarEstadosNodos === 'function') {
    sincronizarEstadosNodos();
  }
}, 90000);


window.rvConectarPuenteAhora = async function() {
  const probar = async function() {
    const r = await fetch(HL + '/telemetry', { signal: AbortSignal.timeout(1500), cache: 'no-store' });
    if (!r.ok) return false;
    window._rvPuenteOffTs = 0;
    window._rvCombFalloTs = 0;
    const b = document.getElementById('rv-aviso-puente-pc');
    if (b) b.remove();
    if (typeof toast === 'function') toast('✅ Puente conectado con ETS2', 'ok');
    if (typeof leerSimulador === 'function') leerSimulador();
    return true;
  };
  window._rvForzarPuente = true;
  try { if (await probar()) return; } catch (_) {}
  window._rvPuenteOffTs = Date.now();
  try { window.location.href = 'rutavoy://iniciar'; } catch (_) {}
  if (typeof toast === 'function') toast('Abriendo puente_rutavoy.exe...', 'info');
  setTimeout(async function() {
    window._rvForzarPuente = true;
    try { await probar(); } catch (_) { window._rvPuenteOffTs = Date.now(); }
  }, 1800);
};

setInterval(function() {
  const esMovil = !!window.rtEsMovilTablet;
  const existente = document.getElementById('rv-aviso-puente-pc');
  if (esMovil || typeof perfil === 'undefined' || !perfil) {
    if (existente) existente.remove();
    return;
  }
  if (typeof window._rvPuenteOffTs === "undefined") window._rvPuenteOffTs = Date.now();
  const stTxt = (document.getElementById('sim-status')?.textContent || ''); const desconectado = window._rvPuenteOffTs > 0 || /Puente cerrado|Sin conexi/i.test(stTxt);
  if (!desconectado) {
    if (existente) existente.remove();
    return;
  }
  if (!existente) {
    const st = document.getElementById('sim-status');
    if (st && st.parentElement) {
      const box = document.createElement('div');
      box.id = 'rv-aviso-puente-pc';
      box.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(245,158,11,0.14);border:1px solid #f59e0b;border-radius:8px;padding:7px 9px;margin:6px 0;font-size:12px;color:#fde68a';
      box.innerHTML = '<span>⚠️ Puente desconectado en PC</span><button type="button" class="btn btn-gold btn-sm" style="white-space:nowrap" onclick="window.rvConectarPuenteAhora()">🔌 Conectar puente</button>';
      const boxEts = st.closest('.box') || st;
      boxEts.insertAdjacentElement('beforebegin', box);
    }
  }
}, 2000);



window.rtDesgloseViajeHtml = function(v) {
  if (!v) return '';
  const partes = [];
  const base = Number(v.pago_base || 0);
  const bDueno = Number(v.bonus_dueno || 0);
  const pDueno = Number(v.pago_dueno || 0);
  const bRacha = Number(v.bonus_racha || 0);
  const bConvoy = Number(v.bonus_convoy || 0);
  if (base > 0) partes.push('Base: +' + base.toLocaleString('es-ES') + ' ' + M());
  if (bDueno > 0) partes.push('Bonus propiedad destino (+20%): +' + bDueno.toLocaleString('es-ES') + ' ' + M());
  if (bRacha > 0) partes.push('Racha limpia: +' + bRacha.toLocaleString('es-ES') + ' ' + M());
  if (bConvoy > 0) partes.push('Convoy: +' + bConvoy.toLocaleString('es-ES') + ' ' + M());
  if (pDueno > 0) partes.push('Tasa dueño nodo: +' + pDueno.toLocaleString('es-ES') + ' ' + M());
  if (!partes.length) {
    const dano = Number(v.dano_carga || 0);
    partes.push('Entrega de ' + (v.distancia_km || 0) + ' km (' + dano + '% daño)');
  }
  return '<div style="font-size:11px;color:#94a3b8;margin-top:3px">' + partes.join(' • ') + '</div>';
};








try { Object.defineProperty(window, 'sb', { get: () => (typeof sb !== 'undefined' ? sb : null), configurable: true }); Object.defineProperty(window, 'perfil', { get: () => (typeof perfil !== 'undefined' ? perfil : null), configurable: true }); } catch (_) {}

try { if (typeof etsToLatLng === 'function') window.ets2ToLatLng = etsToLatLng; } catch (_) {}
