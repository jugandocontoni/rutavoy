(function () {
  const PUENTE = "http://localhost:8765", ESCALA = 19, RADIO_M = 45;
  const NOMBRES = ["Carmen", "Antonio", "Lucía", "Manuel", "Sofía", "João", "Lucas", "Giulia"];
  const HUMORES = ["alegre", "rimador", "con_prisa", "tranquilo"];
  const BANCO = {
    saludo: ["¡Buenas! Si llegamos sin botar, te dejo reseña de altar.", "Qué lujo de taxi: ni en el AVE se va tan fino."],
    frenazo: ["¡Uy, que casi saludo al parabrisas sin pagar peaje!", "Tranquilo, jefe, que el cinturón también hace ejercicio."],
    lluvia: ["Con esta lluvia en la luna, tu volante vale una fortuna."],
    frontera: ["Cambiamos de país y de acento, pero el taxímetro sigue contento."],
    llegada: ["Clavado en la parada, ni un rasguño en la fachada. ¡Gracias!"]
  };
  const st = document.createElement("style");
  st.textContent = "body.rv-solo-taxi .ap-badge:not(.rt-cat-taxi){display:none!important;}.rt-cat-taxi{display:flex!important;align-items:center!important;justify-content:center!important;border-radius:4px!important;font-weight:900!important;line-height:1!important;background:rgba(250,204,21,.36)!important;border:3px solid #facc15!important;color:#fef9c3!important;box-shadow:0 0 14px rgba(250,204,21,.9)!important;}.rt-cat-taxi-dst{background:rgba(250,204,21,.68)!important;border-color:#fde047!important;color:#0f172a!important;}#rt-card-parada{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647;width:min(380px,92vw);background:#0f172a;color:#f8fafc;border:2px solid #facc15;border-radius:12px;padding:16px;font-family:Segoe UI,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.75);}#rt-hud-win{position:fixed;inset:0;background:#090d16;color:#fde047;font-family:Segoe UI,sans-serif;display:flex;flex-direction:column;justify-content:space-between;padding:12px 16px;box-sizing:border-box;border:2px solid #facc15;}";
  document.head.appendChild(st);
  const esHud = new URLSearchParams(location.search).get("hud") === "1";
  if (esHud) {
    let min = false;
    const w = document.createElement("div"); w.id = "rt-hud-win";
    w.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;"><b>RUTAVOY HUD TAXI</b><button id="rt-hud-min" style="background:#facc15;color:#0f172a;border:0;border-radius:6px;padding:4px 10px;font-weight:800;cursor:pointer;">Minimizar ▼</button></div><div id="rt-hud-body" style="display:flex;gap:18px;font-size:15px;">Esperando telemetría en puerto 8765...</div>';
    const ms = document.createElement("style"); ms.textContent = "body>*{visibility:hidden!important;}#map,#map *,#rt-hud-win,#rt-hud-win *{visibility:visible!important;}#map{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:1!important;}#rt-hud-win{inset:auto 0 0 0!important;height:78px!important;z-index:2147483647!important;}"; document.head.appendChild(ms); document.body.appendChild(w); setTimeout(() => { const m = window.map; if (m && m.invalidateSize) m.invalidateSize(); }, 400);
    const bMin = document.getElementById("rt-hud-min"), body = document.getElementById("rt-hud-body");
    bMin.onclick = () => { min = !min; body.style.display = min ? "none" : "flex"; bMin.textContent = min ? "Maximizar ▲" : "Minimizar ▼"; try { window.resizeTo(920, min ? 68 : 230); } catch (_) {} };
    setInterval(async () => {
      try {
        const t = await fetch(PUENTE + "/telemetry").then((r) => r.json());
        body.textContent = (t.conectado ? "ONLINE" : "SIN ETS2") + " | " + (t.camion || "-") + " | " + Math.round(Number(t.vel_kmh || 0)) + " km/h | Comb: " + Math.round(Number(t.comb_l || 0)) + " L";
      } catch (_) { body.textContent = "Puente local 8765 no detectado"; }
    }, 1000);
    return;
  }
  let modo = localStorage.getItem("rt_modo_activo") || "camion";
  let npc = null, carrera = null, ultVeh = null, capaC = null, soloT = false, paradasCache = [], telCache = null;
  const elegir = (l) => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y));
  const getSb = () => window.sb || window.supabaseClient || null;
  const getPid = () => (window.perfil && window.perfil.id) || null;
  const getMapa = () => (typeof window.map !== "undefined" && window.map && window.map.addLayer ? window.map : null);
  const aLL = (x, y) => (typeof window.etsToLatLng === "function" ? window.etsToLatLng(+x, +y) : window.ets2ToLatLng(+x, +y));
  const icoTaxi = (dst) => window.L.divIcon({ className: "", html: '<div class="rt-cat-taxi' + (dst ? " rt-cat-taxi-dst" : "") + '" style="width:38px;height:38px;font-size:20px;">T</div>', iconSize: window.L.point(38, 38), iconAnchor: window.L.point(19, 19) });
  const claveGemini = () => {
    if (localStorage.getItem("rv_gemini_pausada") === "1") return "";
    if (window.GEMINI_API_KEY) return String(window.GEMINI_API_KEY).trim();
    for (let i = 0; i < localStorage.length; i++) {
      const v = String(localStorage.getItem(localStorage.key(i)) || "").trim();
      if (/^(AQ\.|AIza)/.test(v)) return v;
    }
    return "";
  };
  async function fraseNpc(ev) {
    if (!npc) npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    const k = claveGemini();
    if (k) {
      try {
        const u = "https://googleapis.com" + encodeURIComponent(k);
        const r = await fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: "Pasajero NPC " + npc.n + " (" + npc.h + ") en taxi ETS2, evento " + ev + ". Una frase corta en español." }] }] }) });
        const j = await r.json();
        const s = j.candidates && j.candidates[0] && j.candidates[0].content.parts[0].text;
        if (s) return npc.n + ": " + s.trim().slice(0, 145);
      } catch (_) {}
    }
    return npc.n + ": " + elegir(BANCO[ev] || BANCO.saludo);
  }
  let show = () => {}, draw = () => {};
  async function cargarParadas() {
    const sb = getSb();
    if (!sb) return paradasCache;
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y,dueno_id").eq("cat", "PARADA_TAXI");
    if (Array.isArray(data)) paradasCache = data;
    return paradasCache;
  }
  async function setModo(m) {
    modo = m; localStorage.setItem("rt_modo_activo", m);
    if (m === "taxi") { try { localStorage.removeItem("rt_contrato_activo"); } catch (_) {} }
    else { carrera = null; const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; }
    draw();
    const sb = getSb(), pid = getPid();
    if (sb && pid) { try { await sb.from("rt_pilotos").update({ modo_activo: m }).eq("id", pid); } catch (_) {} }
    if (m === "taxi") { npc = { n: elegir(NOMBRES), h: elegir(HUMORES) }; show(await fraseNpc("saludo")); }
  }
  async function pedirCarrera() {
    const sb = getSb(), pid = getPid(), mp = getMapa();
    if (!sb || !pid) return show("Inicia sesión primero.");
    const tel = telCache || await fetch(PUENTE + "/telemetry").then((r) => r.json());
    const data = await cargarParadas();
    if (!data || data.length < 2) return show("Sin paradas PARADA_TAXI.");
    const ord = data.slice().sort((a, b) => dist({ x: tel.x, y: tel.z }, a) - dist({ x: tel.x, y: tel.z }, b));
    const o = ord[0], ck = ord.slice(1).map((p) => ({ p, km: dist(o, p) * ESCALA / 1000 }));
    const rg = ck.filter((x) => x.km >= 50 && x.km <= 100).map((x) => x.p);
    const d = elegir(rg.length ? rg : ck.sort((a, b) => Math.abs(a.km - 75) - Math.abs(b.km - 75)).slice(0, 3).map((x) => x.p));
    if (typeof window.cargarGrafoRutas === "function") { try { await window.cargarGrafoRutas(); } catch (_) {} }
    const rutas = typeof window.calcularRutasAlternativas === "function" ? window.calcularRutasAlternativas(+o.x, +o.y, +d.x, +d.y) : [];
    const r0 = rutas && rutas[0], km = r0 && r0.km ? r0.km : Math.round(dist(o, d) * ESCALA / 100) / 10;
    const pts = r0 && r0.latLngs && r0.latLngs.length >= 2 ? r0.latLngs : [aLL(o.x, o.y), aLL(d.x, d.y)];
    const { data: cfg } = await sb.from("rt_config").select("*").eq("id", 1).maybeSingle();
    const pago = Math.round(Number((cfg && cfg.tarifa_fija) || 250) + km * Number((cfg && (cfg.tarifa_km || cfg.tarifa_por_km)) || 12));
    npc = { n: elegir(NOMBRES), h: elegir(HUMORES) }; carrera = { o, d, t: Date.now() };
    if (mp && window.L) { if (capaC) mp.removeLayer(capaC); capaC = window.L.layerGroup([window.L.polyline(pts, { color: "#facc15", weight: 5, opacity: 0.94 }), window.L.marker(aLL(o.x, o.y), { icon: icoTaxi(false), zIndexOffset: 2600 }), window.L.marker(aLL(d.x, d.y), { icon: icoTaxi(true), zIndexOffset: 2600 })]).addTo(mp); }
    await sb.from("rt_taxi_carreras").insert({ piloto_id: pid, parada_origen_codigo: o.codigo, parada_destino_codigo: d.codigo, pasajero_nombre: npc.n, pasajero_humor: npc.h, usa_gemini: Boolean(claveGemini()), km_gps: km, pago_base: pago, estado: "activa" });
    show(o.nombre + " -> " + d.nombre + " (" + km + " km · +" + pago + " R$)");
  }
  function actualizarSaldoUI(v) {
    if (v == null || Number.isNaN(Number(v))) return;
    if (window.perfil) window.perfil.saldo = Number(v);
    const txt = "Saldo: " + Number(v).toLocaleString("es-ES") + " R$";
    document.querySelectorAll("*").forEach((el) => {
      if (!el.children.length && /Saldo:\s*[\d.,]+\s*R\$/i.test(el.textContent || "")) el.textContent = txt;
    });
  }
  async function abrirFichaParada(p) {
    const prev = document.getElementById("rt-card-parada"); if (prev) prev.remove();
    const sb = getSb(); let dueno = "Libre (sin dueño)";
    if (sb && p.dueno_id) {
      const { data: u } = await sb.from("rt_pilotos").select("*").eq("id", p.dueno_id).maybeSingle();
      dueno = (u && (u.nombre || u.usuario || u.apodo)) || "Piloto #" + p.dueno_id;
    }
    const c = document.createElement("div"); c.id = "rt-card-parada";
    c.innerHTML = '<div style="display:flex;justify-content:space-between;margin-bottom:8px;"><b>T · ' + p.nombre + '</b><button id="rt-cp-x" style="background:none;color:#94a3b8;border:0;font-size:18px;cursor:pointer;">✕</button></div><div style="font-size:13px;line-height:1.5;margin-bottom:10px;">Código: <b>' + p.codigo + '</b> · País: <b>' + (p.pais || "-") + '</b><br>Propietario: <b>' + dueno + '</b><br>Coords: ' + Math.round(p.x) + ', ' + Math.round(p.y) + '</div><div id="rt-cp-msg" style="font-size:12px;color:#fde047;margin-bottom:8px;"></div><div style="display:flex;gap:8px;"><button id="rt-cp-buy" style="flex:1;padding:8px;border:0;border-radius:8px;background:#facc15;color:#0f172a;font-weight:800;cursor:pointer;">Comprar parada</button><button id="rt-cp-me" style="padding:8px 10px;border:1px solid #facc15;border-radius:8px;background:#1e293b;color:#fde047;font-weight:700;cursor:pointer;">Ver mi ficha</button></div>';
    document.body.appendChild(c);
    document.getElementById("rt-cp-x").onclick = () => c.remove();
    document.getElementById("rt-cp-me").onclick = () => { const b = Array.from(document.querySelectorAll("button,a")).find((x) => /Pasaporte|Mis Nodos/i.test(x.textContent || "")); if (b) b.click(); c.remove(); };
    document.getElementById("rt-cp-buy").onclick = async () => {
      const msg = document.getElementById("rt-cp-msg");
      if (!sb) { msg.textContent = "Inicia sesión primero."; return; }
      const { data, error } = await sb.rpc("rt_comprar_parada_taxi", { p_codigo: p.codigo });
      if (error) { msg.textContent = error.message || "No se pudo comprar."; return; }
      await cargarParadas();
      if (data && data.saldo != null) actualizarSaldoUI(data.saldo);
      else if (getPid()) { const { data: me } = await sb.from("rt_pilotos").select("saldo").eq("id", getPid()).maybeSingle(); if (me) actualizarSaldoUI(me.saldo); }
      msg.textContent = "Parada comprada correctamente.";
    };
  }
  document.addEventListener("click", async (ev) => {
    const mp = getMapa();
    if (!mp || !ev.target || !ev.target.closest || !ev.target.closest(".rt-cat-taxi")) return;
    ev.preventDefault(); ev.stopPropagation();
    const lista = paradasCache.length ? paradasCache : await cargarParadas();
    let mejor = null, dMin = 38;
    for (const p of lista) { const pt = mp.latLngToContainerPoint(aLL(p.x, p.y)); const d = Math.hypot(pt.x - ev.clientX, pt.y - ev.clientY); if (d < dMin) { dMin = d; mejor = p; } }
    if (mejor) abrirFichaParada(mejor);
  }, true);
  setInterval(async () => {
    try {
      const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json()); telCache = tel;
      if (tel && tel.conectado) {
        const det = /skoda superb|scout/i.test(String(tel.camion || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? "taxi" : "camion";
        if (det !== ultVeh) { ultVeh = det; if (det !== modo) setModo(det); }
        if (carrera && modo === "taxi" && dist({ x: tel.x, y: tel.z }, carrera.d) <= RADIO_M && Number(tel.vel_kmh || 0) < 3 && Date.now() - carrera.t > 15000) {
          carrera = null; const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null;
          const sb = getSb(); if (sb && getPid()) await sb.from("rt_taxi_carreras").update({ estado: "completada", completada_en: new Date().toISOString() }).eq("piloto_id", getPid()).eq("estado", "activa");
          show(await fraseNpc("llegada"));
        }
      }
    } catch (_) {}
  }, 2500);
  setInterval(() => {
    if (!document.getElementById("rt-barra-taxi")) {
      const w = document.createElement("div"), g = document.createElement("div"), f = document.createElement("div");
      w.id = "rt-barra-taxi"; w.style.cssText = "position:fixed;bottom:58px;right:14px;z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:Segoe UI,sans-serif;";
      g.style.cssText = "display:none;max-width:310px;padding:8px 10px;border-radius:8px;background:#0f172a;color:#fde047;border:1px solid #facc15;font-size:12px;";
      f.style.cssText = "display:flex;gap:6px;";
      const bm = document.createElement("button"), bc = document.createElement("button"), bh = document.createElement("button");
      bm.style.cssText = "padding:8px 12px;border:0;border-radius:8px;background:#facc15;color:#0f172a;font-weight:700;cursor:pointer;";
      bc.textContent = "Pedir carrera"; bc.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#22c55e;color:#052e16;font-weight:700;cursor:pointer;";
      bh.textContent = "Abrir HUD"; bh.style.cssText = "padding:8px 10px;border:1px solid #facc15;border-radius:8px;background:#0f172a;color:#fde047;font-weight:700;cursor:pointer;";
      show = (t) => { g.textContent = t; g.style.display = t ? "block" : "none"; };
      draw = () => { bm.textContent = modo === "taxi" ? "Modo: TAXI" : "Modo: CAMION"; bc.style.display = modo === "taxi" ? "inline-block" : "none"; if (modo !== "taxi") g.style.display = "none"; };
      bm.onclick = () => setModo(modo === "taxi" ? "camion" : "taxi"); bc.onclick = pedirCarrera;
      bh.onclick = () => { const left = Math.max(0, Math.round((screen.availWidth - 920) / 2)), top = Math.max(0, screen.availHeight - 245); window.open(location.origin + location.pathname + "?hud=1", "rv_hud", "width=920,height=230,left=" + left + ",top=" + top + ",resizable=yes"); };
      draw(); f.append(bm, bc, bh); w.append(g, f); document.body.appendChild(w);
    }
  }, 500);
})();
(function () {
  let capaT = null, solo = false;
  const aLL = (x, y) => (typeof window.etsToLatLng === "function" ? window.etsToLatLng(+x, +y) : window.ets2ToLatLng(+x, +y));
  const ico = () => window.L.divIcon({ className: "", html: '<div class="rt-cat-taxi" style="width:38px;height:38px;font-size:20px;">T</div>', iconSize: window.L.point(38, 38), iconAnchor: window.L.point(19, 19) });
  async function pintarT() {
    const sb = window.sb || window.supabaseClient, mp = window.map;
    if (!sb || !mp || typeof mp.addLayer !== "function" || !window.L) return;
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y,dueno_id").eq("cat", "PARADA_TAXI");
    if (!Array.isArray(data)) return;
    const m2 = window.map; if (!m2 || typeof m2.addLayer !== "function") return; if (capaT) m2.removeLayer(capaT);
    capaT = window.L.layerGroup(data.map((p) => window.L.marker(aLL(p.x, p.y), { icon: ico(), zIndexOffset: 2400 }))).addTo(m2);
  }
  setInterval(() => {
    if (!capaT && window.map && typeof window.map.addLayer === "function" && (window.sb || window.supabaseClient)) pintarT();
    if (!document.getElementById("rt-opt-parada-taxi")) {
      const host = document.getElementById("rt-barra-taxi");
      if (host) {
        const bt = document.createElement("button"); bt.id = "rt-opt-parada-taxi"; bt.textContent = "T PARADA TAXI";
        bt.style.cssText = "padding:8px 12px;border:2px solid #fde047;border-radius:8px;background:#facc15;color:#0f172a;font-weight:900;cursor:pointer;";
        bt.onclick = () => { solo = !solo; window.__rvSoloParadaTaxi = solo; document.body.classList.toggle("rv-solo-taxi", solo); bt.textContent = solo ? "T PARADA TAXI (ON)" : "T PARADA TAXI"; if (typeof window.cargarNodosZona === "function") window.cargarNodosZona(); pintarT(); };
        host.prepend(bt);
      }
    }
  }, 700);
})();
