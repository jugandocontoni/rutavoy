(function () {
  const s = document.createElement("style");
  s.id = "rt-css-portada-vs-app";
  s.textContent = [
    "body:not(.en-app) #rt-barra-taxi,body:not(.en-app) #rt-abrir-hud-popup,body:not(.en-app) #rt-switch-modo,body:not(.en-app) #rt-modal-modo-juego{display:none!important;}",
    "body.rt-juego-camion #rt-barra-taxi{display:none!important;}",
    "body:not(.en-app) #btn-soporte-float{display:inline-flex!important;align-items:center;gap:6px;position:fixed!important;right:16px!important;bottom:14px!important;z-index:2147483647!important;}"
  ].join("");
  document.head.appendChild(s);
})();
(function () {
  const PUENTE = "http://localhost:8765", ESCALA = 19, RADIO_M = 45;
  const G_URL = "https://googleapis.com";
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
  st.textContent = ".ap-badge{display:flex!important;align-items:center!important;justify-content:center!important;border-radius:4px!important;font-weight:900!important;line-height:1!important;box-shadow:none!important;text-shadow:0 1px 2px #000!important;}.ap-cat-gas{background:rgba(249,115,22,.34)!important;border:1.5px solid #f97316!important;color:#ffedd5!important;}.ap-cat-empresa{background:rgba(59,130,246,.34)!important;border:1.5px solid #60a5fa!important;color:#dbeafe!important;}.ap-cat-taller{background:rgba(239,68,68,.38)!important;border:1.5px solid #ef4444!important;color:#fee2e2!important;}.ap-cat-puerto{background:rgba(6,182,212,.34)!important;border:1.5px solid #22d3ee!important;color:#cffafe!important;}.ap-cat-area{background:rgba(34,197,94,.34)!important;border:1.5px solid #4ade80!important;color:#dcfce7!important;}.rt-cat-taxi{background:rgba(250,204,21,.36)!important;border:1.5px solid #facc15!important;color:#fef9c3!important;}.rt-cat-taxi-dst{background:rgba(250,204,21,.62)!important;border:2px solid #fde047!important;color:#0f172a!important;text-shadow:none!important;}";
  document.head.appendChild(st);
  let modo = localStorage.getItem("rt_modo_activo") || "camion"; setInterval(() => { const mLs = localStorage.getItem("rt_modo_activo"); if (mLs && mLs !== modo) modo = mLs; }, 500);
  let npc = null, carrera = null, ultVeh = null, capaC = null, soloT = false;
  const elegir = (l) => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y));
  const getSb = () => window.sb || window.supabaseClient || null;
  const getPid = () => (window.perfil && window.perfil.id) || null;
  const getMapa = () => (typeof window.map !== "undefined" && window.map && window.map.addLayer ? window.map : null);
  const aLL = (x, y) => (typeof window.etsToLatLng === "function" ? window.etsToLatLng(+x, +y) : window.ets2ToLatLng(+x, +y));
  const icoTaxi = (dst) => window.L.divIcon({ className: "", html: '<div class="ap-badge rt-cat-taxi' + (dst ? " rt-cat-taxi-dst" : "") + '" style="width:38px;height:38px;font-size:20px;border-width:3px;box-shadow:0 0 14px rgba(250,204,21,.9);">T</div>', iconSize: window.L.point(38, 38), iconAnchor: window.L.point(19, 19) });
  const spk = window.speechSynthesis ? window.speechSynthesis.speak.bind(window.speechSynthesis) : null;
  if (spk && !window.speechSynthesis.__rtTaxi) {
    window.speechSynthesis.speak = (u) => (modo === "taxi" && (!u || !u.__t) ? undefined : spk(u));
    window.speechSynthesis.__rtTaxi = true;
  }
  const hablar = (t) => {
    if (!t || !spk || modo !== "taxi") return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(t).replace(/->/g, " hacia ").replace(/R\$/g, " R dólares "));
    u.__t = true; u.lang = "es-ES"; spk(u);
  };
  const G_HOST = "https://googleapis.com";
  function claveGemini() {
    if (localStorage.getItem("rv_gemini_pausada") === "1") return "";
    if (window.GEMINI_API_KEY) return String(window.GEMINI_API_KEY).trim();
    for (let i = 0; i < localStorage.length; i++) {
      const v = String(localStorage.getItem(localStorage.key(i)) || "").trim();
      if (/^(AQ\.|AIza)/.test(v)) return v;
    }
    return "";
  }
  async function fraseNpc(ev) {
    if (!npc) npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    const k = claveGemini();
    if (k) {
      try {
        const u = "https://" + G_HOST + "/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(k);
        const r = await fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: "Pasajero NPC " + npc.n + " (" + npc.h + ") en taxi ETS2, evento " + ev + ". Una frase corta en español con chiste o rima." }] }] }) });
        const j = await r.json();
        const s = j.candidates && j.candidates[0] && j.candidates[0].content.parts[0].text;
        if (s) return npc.n + ": " + s.trim().slice(0, 145);
      } catch (_) {}
    }
    return npc.n + ": " + elegir(BANCO[ev] || BANCO.saludo);
  }
  let show = () => {}, draw = () => {};
  async function setModo(m) {
    modo = m; localStorage.setItem("rt_modo_activo", m);
    if (m === "taxi") { try { localStorage.removeItem("rt_contrato_activo"); } catch (_) {} }
    else { carrera = null; window.__rtCarreraActiva = null; localStorage.removeItem("rt_carrera_taxi_ui"); const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; }
    draw();
    const sb = getSb(), pid = getPid();
    if (sb && pid) { try { await sb.from("rt_pilotos").update({ modo_activo: m }).eq("id", pid); } catch (_) {} }
    if (m === "taxi") { npc = { n: elegir(NOMBRES), h: elegir(HUMORES) }; show(await fraseNpc("saludo")); }
  }
  async function pedirCarrera() {
    const sb = getSb(), pid = getPid(), mp = getMapa();
    if (!sb || !pid) return show("Inicia sesión primero.");
    const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json());
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y").eq("cat", "PARADA_TAXI");
    if (!data || data.length < 2) return show("Sin paradas PARADA_TAXI.");
    const pos = { x: tel.x, y: tel.z };
    const ord = data.slice().sort((a, b) => dist(pos, a) - dist(pos, b));
    const o = ord[0];
    const ck = ord.slice(1).map((p) => ({ p: p, km: dist(o, p) * ESCALA / 1000 }));
    const rg = ck.filter((x) => x.km >= 50 && x.km <= 100).map((x) => x.p);
    const d = elegir(rg.length ? rg : ck.sort((a, b) => Math.abs(a.km - 75) - Math.abs(b.km - 75)).slice(0, 3).map((x) => x.p));
    const km = Math.round(dist(o, d) * ESCALA / 100) / 10;
    const { data: cfg } = await sb.from("rt_config").select("*").eq("id", 1).maybeSingle();
    const pago = Math.round(Number((cfg && cfg.tarifa_fija) || 250) + km * Number((cfg && (cfg.tarifa_km || cfg.tarifa_por_km)) || 12));
    npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    carrera = { o: o, d: d, t: Date.now() }; window.__rtCarreraActiva = carrera; try { localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify({ o: { nombre: o.nombre }, d: { nombre: d.nombre } })); } catch(_) {} if (typeof window.cargarGrafoRutas === "function") await window.cargarGrafoRutas(); const _rsTaxi = typeof window.calcularRutasAlternativas === "function" ? window.calcularRutasAlternativas(Number(o.x), Number(o.y), Number(d.x), Number(d.y)) : []; console.log("[TAXI_RUTA]", _rsTaxi && _rsTaxi.length, _rsTaxi && _rsTaxi[0] && _rsTaxi[0].latLngs && _rsTaxi[0].latLngs.length); const _ptsTaxi = (_rsTaxi && _rsTaxi[0] && Array.isArray(_rsTaxi[0].latLngs) && _rsTaxi[0].latLngs.length > 2) ? _rsTaxi[0].latLngs : [aLL(o.x, o.y), aLL(d.x, d.y)];
    if (mp && window.L) {
      if (capaC) mp.removeLayer(capaC);
      capaC = window.L.layerGroup([
        window.L.marker(aLL(o.x, o.y), { icon: icoTaxi(false), zIndexOffset: 2600 }).bindTooltip("ORIGEN: " + o.nombre, { permanent: false, direction: "top" }),
        window.L.polyline(_ptsTaxi, { color: "#facc15", weight: 5, opacity: 0.92, dashArray: "10, 8" }), window.L.marker(aLL(d.x, d.y), { icon: icoTaxi(true), zIndexOffset: 2600 }).bindTooltip("DESTINO: " + d.nombre, { permanent: false, direction: "top" })
      ]).addTo(mp);
    }
    await sb.from("rt_taxi_carreras").insert({ piloto_id: pid, parada_origen_codigo: o.codigo, parada_destino_codigo: d.codigo, pasajero_nombre: npc.n, pasajero_humor: npc.h, usa_gemini: Boolean(claveGemini()), km_gps: km, pago_base: pago, estado: "activa" });
    show(o.nombre + " -> " + d.nombre + " (" + km + " km · +" + pago + " R$)");
  }
  setInterval(async () => {
    const sb = getSb();
    if (sb && sb.rpc && !sb.__bt) { const r = sb.rpc.bind(sb); sb.rpc = (f, a) => (modo === "taxi" && /entrega|viaje|liquidar|cobrar/i.test(String(f)) && !/taxi/i.test(String(f)) ? Promise.resolve({ data: null, error: null }) : r(f, a)); sb.__bt = 1; }
    try { const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json()); if (tel && tel.conectado) { const det = localStorage.getItem("rt_modo_activo") || modo; ultVeh = det; if (carrera && modo === "taxi" && dist({ x: tel.x, y: tel.z }, carrera.d) <= RADIO_M && Number(tel.vel_kmh || 0) < 3 && Date.now() - carrera.t > 15000) { carrera = null; window.__rtCarreraActiva = null; localStorage.removeItem("rt_carrera_taxi_ui"); const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; if (sb && getPid()) await sb.from("rt_taxi_carreras").update({ estado: "completada", completada_en: new Date().toISOString() }).eq("piloto_id", getPid()).eq("estado", "activa"); show(await fraseNpc("llegada")); } } } catch (_) {}
  }, 2500);
  setInterval(() => {
    if (!document.getElementById("rt-barra-taxi")) {
      const w = document.createElement("div"), g = document.createElement("div"), f = document.createElement("div");
      w.id = "rt-barra-taxi"; w.style.cssText = "position:fixed;bottom:58px;right:14px;z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:Segoe UI,sans-serif;";
      g.style.cssText = "display:none;max-width:310px;padding:8px 10px;border-radius:8px;background:#0f172a;color:#fde047;border:1px solid #facc15;font-size:12px;";
      f.style.cssText = "display:flex;gap:6px;";
      const bm = document.createElement("button"), bc = document.createElement("button"), bn = document.createElement("button");
      bm.style.cssText = "padding:8px 12px;border:0;border-radius:8px;background:#facc15;color:#0f172a;font-weight:700;cursor:pointer;";
      bc.textContent = "Pedir carrera"; bc.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#22c55e;color:#052e16;font-weight:700;cursor:pointer;";
      bn.textContent = "Pasajero NPC"; bn.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#0f172a;color:#fde047;border:1px solid #facc15;cursor:pointer;";
      show = (t) => { g.textContent = t; g.style.display = t ? "block" : "none"; hablar(t); };
      draw = () => { bm.textContent = modo === "taxi" ? "Modo: TAXI" : "Modo: CAMION"; bc.style.display = bn.style.display = modo === "taxi" ? "inline-block" : "none"; if (modo !== "taxi") g.style.display = "none"; };
      bm.onclick = () => setModo(modo === "taxi" ? "camion" : "taxi"); bc.onclick = pedirCarrera; bn.onclick = async () => show(await fraseNpc(elegir(["saludo", "frenazo", "lluvia", "frontera", "llegada"])));
      draw(); f.append(bm, bc, bn); w.append(g, f); document.body.appendChild(w);
    }
    if (!document.getElementById("rt-opt-parada-taxi")) {
      const bi = Array.from(document.querySelectorAll("button")).find((b) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test(b.textContent || ""));
      if (bi && bi.parentElement) {
        const bt = document.createElement("button"); bt.id = "rt-opt-parada-taxi"; bt.textContent = "T PARADA TAXI";
        bt.style.cssText = "padding:7px 11px;margin-left:6px;border:2px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
        bt.onclick = (e) => { e.stopPropagation(); soloT = !soloT; window.__rvSoloParadaTaxi = soloT; bt.textContent = soloT ? "T PARADA TAXI (ON)" : "T PARADA TAXI"; if (typeof window.cargarNodosZona === "function") window.cargarNodosZona(); };
        bi.parentElement.appendChild(bt);
      }
    }
  }, 500);
})();

(function () {
  let capaT = null;
  async function pintarParadasTaxi() {
    const sb = window.sb || window.supabaseClient;
    const mp = typeof window.map !== "undefined" && window.map && window.map.addLayer ? window.map : null;
    if (!sb || !mp || !window.L || capaT) return;
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y").eq("cat", "PARADA_TAXI");
    if (!data || !data.length) return;
    const g = window.L.layerGroup();
    data.forEach((p) => {
      const ll = typeof window.etsToLatLng === "function" ? window.etsToLatLng(+p.x, +p.y) : window.ets2ToLatLng(+p.x, +p.y);
      const ico = window.L.divIcon({
        className: "",
        html: '<div class="ap-badge rt-cat-taxi" style="width:19px;height:19px;font-size:12px;">T</div>',
        iconSize: window.L.point(19, 19),
        iconAnchor: window.L.point(9, 9)
      });
      window.L.marker(ll, { icon: ico, zIndexOffset: 1800 }).bindTooltip(p.nombre + " (" + p.pais + ")", { direction: "top" }).addTo(g);
    });
    g.addTo(mp);
    capaT = g;
  }
  setInterval(pintarParadasTaxi, 1500);
})();

(function () {
  function convertirIconoLlaveATaxi(el) {
    if (!el || el.dataset.rtTaxiOk === "1") return;
    const html = el.innerHTML || "";
    const txt = (el.textContent || "").trim();
    const esHerramienta = /wrench|herramienta|llave|taller/i.test(html) || (txt === "" && el.querySelector("svg,img") && /#2563eb|#3b82f6|#1d4ed8|rgb\(37,\s*99,\s*235\)|rgb\(59,\s*130,\s*246\)/i.test(html + (el.getAttribute("style") || "")));
    if (!esHerramienta) return;
    el.dataset.rtTaxiOk = "1";
    el.innerHTML = '<div class="ap-badge rt-cat-taxi" style="width:20px;height:20px;font-size:12px;background:rgba(250,204,21,0.88)!important;color:#0f172a!important;border:1.5px solid #fef08a!important;border-radius:4px!important;display:flex!important;align-items:center!important;justify-content:center!important;font-weight:900!important;">T</div>';
  }
  function barrer() {
    document.querySelectorAll(".leaflet-marker-pane .leaflet-marker-icon").forEach(convertirIconoLlaveATaxi);
  }
  setInterval(barrer, 400);
})();

(function () {
  const st = document.createElement("style");
  st.textContent = "#rt-barra-taxi{bottom:14px!important;right:112px!important;flex-direction:row!important;align-items:center!important;gap:4px!important;}#rt-barra-taxi button{padding:5px 8px!important;font-size:11px!important;border-radius:6px!important;}#rt-globo-npc{position:fixed!important;bottom:48px!important;right:14px!important;}";
  document.head.appendChild(st);

  let ficha = null;
  function cerrarFicha() { if (ficha) { ficha.remove(); ficha = null; } }

  async function abrirFichaParada(el) { return;
    cerrarFicha();
    const sb = window.sb || window.supabaseClient;
    const pid = window.perfil && window.perfil.id;
    const tip = (el.getAttribute("title") || el.getAttribute("aria-label") || "").trim();
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;bottom:54px;left:16px;z-index:2147483647;width:275px;padding:12px;border-radius:10px;background:#0f172a;color:#f8fafc;border:1.5px solid #facc15;font:12px/1.4 Segoe UI,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.6);";
    box.innerHTML = '<div style="font-weight:800;color:#facc15;margin-bottom:6px;">Parada de Taxi (T)</div><div id="rt-ft-body">Cargando ficha...</div>';
    const cerrar = document.createElement("button");
    cerrar.textContent = "Cerrar";
    cerrar.style.cssText = "margin-top:8px;padding:5px 9px;border:0;border-radius:6px;background:#334155;color:#fff;cursor:pointer;font-size:11px;";
    cerrar.onclick = cerrarFicha;
    box.appendChild(cerrar);
    document.body.appendChild(box);
    ficha = box;

    const body = box.querySelector("#rt-ft-body");
    if (!sb) { body.textContent = "Conecta sesión para gestionar paradas."; return; }
    const { data: paradas } = await sb.from("rt_nodos").select("*").eq("cat", "PARADA_TAXI").limit(300);
    const p = (paradas || []).find((n) => tip && tip.toLowerCase().includes(String(n.nombre || "").toLowerCase())) || (paradas && paradas[0]);
    if (!p) { body.textContent = "No se encontró la parada en rt_nodos."; return; }
    const precio = 35000;
    const dueno = p.dueno_id ? (String(p.dueno_id) === String(pid) ? "Tuya" : "Ocupada") : "Libre";
    body.innerHTML = "<b>" + p.nombre + "</b><br>País: " + (p.pais || "-") + "<br>Estado: <b>" + dueno + "</b><br>Precio: <b>" + precio.toLocaleString("es-ES") + " R$</b>";

    if (!p.dueno_id && pid) {
      const btn = document.createElement("button");
      btn.textContent = "Comprar parada";
      btn.style.cssText = "margin-top:8px;margin-right:6px;padding:5px 10px;border:0;border-radius:6px;background:#facc15;color:#0f172a;font-weight:800;cursor:pointer;font-size:11px;";
      btn.onclick = async () => {
        btn.disabled = true;
        const { data: pil } = await sb.from("rt_pilotos").select("*").eq("id", pid).maybeSingle();
        const col = pil && ("saldo" in pil ? "saldo" : "saldo_vm");
        const actual = Number((pil && col && pil[col]) || 0);
        if (!col || actual < precio) { body.innerHTML += "<br><span style='color:#f87171'>Saldo insuficiente.</span>"; btn.disabled = false; return; }
        await sb.from("rt_pilotos").update({ [col]: actual - precio }).eq("id", pid);
        await sb.from("rt_nodos").update({ dueno_id: pid }).eq("codigo", p.codigo);
        body.innerHTML += "<br><span style='color:#4ade80'>¡Parada comprada!</span>";
        btn.remove();
      };
      box.insertBefore(btn, cerrar);
    }
  }

  document.addEventListener("click", (e) => {
    const t = null;
    if (t) { e.stopPropagation(); abrirFichaParada(t.closest(".leaflet-marker-icon") || t); }
  }, true);
})();

(function () {
  const st = document.createElement("style");
  st.textContent = ".leaflet-top.leaflet-left{top:52px!important;}#rt-resumen-taxi{position:fixed;bottom:10px;left:12px;z-index:2147483646;display:none;padding:6px 10px;border-radius:7px;background:rgba(15,23,42,.95);color:#fde047;border:1.5px solid #facc15;font:700 11px/1.3 Segoe UI,sans-serif;}";
  document.head.appendChild(st);

  const resumen = document.createElement("div");
  resumen.id = "rt-resumen-taxi";
  document.body.appendChild(resumen);

  let paradasCache = null;
  let fichaEl = null;

  async function cargarParadas(sb) {
    if (paradasCache && paradasCache.length) return paradasCache;
    const { data } = await sb.from("rt_nodos").select("*").eq("cat", "PARADA_TAXI");
    paradasCache = data || [];
    return paradasCache;
  }

  function paradaMasCercanaAlClic(lista, clientX, clientY) {
    const mp = typeof window.map !== "undefined" && window.map && window.map.latLngToContainerPoint ? window.map : null;
    const cont = document.querySelector(".leaflet-container");
    if (!mp || !cont || typeof window.etsToLatLng !== "function") return null;
    const rc = cont.getBoundingClientRect();
    const px = clientX - rc.left;
    const py = clientY - rc.top;
    let mejor = null, minD = Infinity;
    for (const p of lista) {
      const pt = mp.latLngToContainerPoint(window.etsToLatLng(Number(p.x), Number(p.y)));
      const d = Math.hypot(pt.x - px, pt.y - py);
      if (d < minD) { minD = d; mejor = p; }
    }
    return minD <= 42 ? mejor : null;
  }

  document.addEventListener("click", async (ev) => {
    const hit = ev.target && ev.target.closest && ev.target.closest(".rt-cat-taxi");
    if (true || !hit) return;
    ev.stopImmediatePropagation();
    const sb = window.sb || window.supabaseClient;
    const pid = window.perfil && window.perfil.id;
    if (!sb) return;
    const lista = await cargarParadas(sb);
    const p = paradaMasCercanaAlClic(lista, ev.clientX, ev.clientY);
    if (!p) return;

    if (fichaEl) fichaEl.remove();
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;bottom:52px;left:14px;z-index:2147483647;width:275px;padding:12px;border-radius:10px;background:#0f172a;color:#f8fafc;border:1.5px solid #facc15;font:12px/1.4 Segoe UI,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.6);";
    const precio = 35000;
    const estado = p.dueno_id ? (String(p.dueno_id) === String(pid) ? "Tuya" : "Ocupada") : "Libre";
    box.innerHTML = '<div style="font-weight:800;color:#facc15;margin-bottom:4px;">Parada de Taxi (T)</div><div><b>' + p.nombre + "</b><br>País: " + (p.pais || "-") + "<br>Estado: <b>" + estado + "</b><br>Precio: <b>" + precio.toLocaleString("es-ES") + " R$</b></div>";

    if (!p.dueno_id && pid) {
      const btn = document.createElement("button");
      btn.textContent = "Comprar parada";
      btn.style.cssText = "margin-top:8px;margin-right:6px;padding:5px 10px;border:0;border-radius:6px;background:#facc15;color:#0f172a;font-weight:800;cursor:pointer;font-size:11px;";
      btn.onclick = async () => {
        btn.disabled = true;
        const { data, error } = await sb.rpc("rt_comprar", { p_tipo: "nodo", p_codigo: p.codigo });
        if (error || !data || !data.ok) {
          btn.disabled = false;
          box.insertAdjacentHTML("beforeend", '<div style="color:#f87171;margin-top:6px;">' + ((data && data.msg) || (error && error.message) || "Error al comprar") + "</div>");
          return;
        }
        p.dueno_id = pid;
        box.insertAdjacentHTML("beforeend", '<div style="color:#4ade80;margin-top:6px;">Comprada. Nuevo saldo: ' + Number(data.nuevo_saldo).toLocaleString("es-ES") + " R$</div>");
        btn.remove();
      };
      box.appendChild(btn);
    }

    const cerrar = document.createElement("button");
    cerrar.textContent = "Cerrar";
    cerrar.style.cssText = "margin-top:8px;padding:5px 9px;border:0;border-radius:6px;background:#334155;color:#fff;cursor:pointer;font-size:11px;";
    cerrar.onclick = () => { box.remove(); fichaEl = null; };
    box.appendChild(cerrar);
    document.body.appendChild(box);
    fichaEl = box;
  }, true);

  setInterval(async () => {
    const enTaxi = (localStorage.getItem("rt_modo_activo") || "camion") === "taxi";
    document.querySelectorAll("div,span").forEach((el) => {
      if (el.children.length === 0 && /^Camión:\s*/i.test((el.textContent || "").trim()) && enTaxi) {
        el.dataset.rtCamionOrig = el.dataset.rtCamionOrig || el.textContent;
        /* sin pisar */
      } else if (el.dataset && el.dataset.rtCamionOrig && !enTaxi) {
        el.textContent = el.dataset.rtCamionOrig;
      }
      if (el.children.length === 0 && /Faltan:\s*\d+/.test(el.textContent || "")) {
        const fila = el.closest("div");
        if (fila) fila.style.visibility = enTaxi ? "hidden" : "visible";
      }
    });
    if (!enTaxi) { resumen.style.display = "none"; return; }
    const globo = document.getElementById("rt-globo-npc");
    const txt = globo ? (globo.textContent || "").trim() : "";
    if (txt.includes("->")) {
      resumen.textContent = "TAXI · " + txt;
      resumen.style.display = "block";
    }
  }, 1000);
})();

(function () {
  const st = document.createElement("style");
  st.textContent = [
    ".rt-ficha-centro{position:fixed!important;top:50%!important;left:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%)!important;z-index:2147483647!important;width:300px!important;padding:16px!important;border-radius:12px!important;background:rgba(15,23,42,.97)!important;color:#f8fafc!important;border:2px solid #facc15!important;font:13px/1.45 Segoe UI,sans-serif!important;box-shadow:0 16px 42px rgba(0,0,0,.78)!important;}",
    "#rt-globo-npc{bottom:54px!important;right:14px!important;max-width:360px!important;}"
  ].join("");
  document.head.appendChild(st);

  // Mantener siempre centrada cualquier ficha que se abra al pinchar una T
  new MutationObserver(() => {
    document.querySelectorAll("div").forEach((el) => {
      if (el.children.length > 0 && /Parada de Taxi \(T\)/.test(el.textContent || "") && el.offsetWidth > 200 && el.offsetWidth < 340) {
        if (el.classList.contains("rt-ficha-centro")) return;
        const prev = document.querySelector(".rt-ficha-centro");
        if (prev && prev !== el) prev.remove();
        el.classList.add("rt-ficha-centro");
      }
    });
  }).observe(document.body, { childList: true, subtree: true });

  // Actualizar también "Camión: RENAULT_T" cuando está partido en varios nodos
  setInterval(() => {
    const enTaxi = (localStorage.getItem("rt_modo_activo") || "camion") === "taxi";
    document.querySelectorAll("header *, nav *, div, span").forEach((el) => {
      const t = (el.textContent || "").trim();
      if (enTaxi && /^Camión:\s*RENAULT|^Camión:\s*DAF|^Camión:\s*SCANIA|^Camión:\s*VOLVO/i.test(t) && el.children.length <= 2) {
        el.dataset.rtOrigCab = el.dataset.rtOrigCab || el.innerHTML;
        /* cabecera intacta para login */
      } else if (!enTaxi && el.dataset && el.dataset.rtOrigCab) {
        el.innerHTML = el.dataset.rtOrigCab;
        delete el.dataset.rtOrigCab;
      }
    });
  }, 900);
})();

(function () {
  const st = document.createElement("style");
  st.textContent = [
    ".rt-card-taxi{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2147483647;width:340px;max-width:92vw;border-radius:14px;background:#0b1220;color:#f8fafc;border:1.5px solid #facc15;box-shadow:0 22px 54px rgba(0,0,0,.85);overflow:hidden;font:12.5px/1.45 Segoe UI,sans-serif;}",
    ".rt-card-hd{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:linear-gradient(90deg,rgba(250,204,21,.22),rgba(15,23,42,.96));border-bottom:1px solid rgba(250,204,21,.35);}",
    ".rt-card-badge{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:5px;background:#facc15;color:#0f172a;font-weight:900;margin-right:8px;}",
    ".rt-card-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0;}",
    ".rt-card-stat{padding:8px 10px;border-radius:8px;background:#111c32;border:1px solid #1e293b;}",
    ".rt-card-stat small{display:block;color:#94a3b8;font-size:10px;text-transform:uppercase;letter-spacing:.4px;}",
    ".rt-card-stat b{color:#f8fafc;font-size:13px;}",
    ".rt-card-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;}"
  ].join("");
  document.head.appendChild(st);

  let modal = null;
  function cerrar() { if (modal) { modal.remove(); modal = null; } }

  function nombrePiloto(p) {
    return (p && (p.nombre || p.apodo || p.alias || p.usuario || p.email)) || "Piloto";
  }

  function saldoPiloto(p) {
    if (!p) return 0;
    for (const k of ["saldo", "saldo_vm", "dinero", "balance", "fondos", "cash"]) {
      if (p[k] != null) return Number(p[k]);
    }
    return 0;
  }

  function pintarSaldoCabecera(nuevo) {
    const txt = Number(nuevo).toLocaleString("es-ES") + " R$";
    document.querySelectorAll("header *, nav *, div, span").forEach((el) => {
      if (el.children.length === 0 && /Saldo:\s*[\d.\-]+\s*R\$/i.test(el.textContent || "")) {
        el.textContent = "Saldo: " + txt;
      }
    });
  }

  async function abrirFichaPiloto(sb, duenoId, nom) { if (typeof window.abrirFichaPiloto === 'function') { cerrar(); return window.abrirFichaPiloto(nom || duenoId); }
    cerrar();
    const { data: pil } = await sb.from("rt_pilotos").select("*").eq("id", duenoId).maybeSingle();
    const { data: misParadas } = await sb.from("rt_nodos").select("codigo,nombre,pais").eq("cat", "PARADA_TAXI").eq("dueno_id", duenoId);
    const { count: nCarreras } = await sb.from("rt_taxi_carreras").select("id", { count: "exact", head: true }).eq("piloto_id", duenoId).eq("estado", "completada");

    const box = document.createElement("div");
    box.className = "rt-card-taxi";
    const listaHtml = (misParadas || []).length
      ? (misParadas || []).map((x) => '<div style="padding:3px 0;border-bottom:1px solid #1e293b;">T · ' + x.nombre + "</div>").join("")
      : '<div style="color:#94a3b8;">Sin paradas registradas.</div>';

    box.innerHTML =
      '<div class="rt-card-hd"><div style="display:flex;align-items:center;"><span class="rt-card-badge">P</span><div><b style="color:#fde047;">' + nombrePiloto(pil) + '</b><div style="font-size:10px;color:#94a3b8;">Ficha de propietario</div></div></div></div>' +
      '<div style="padding:14px;">' +
      '<div class="rt-card-grid">' +
      '<div class="rt-card-stat"><small>Saldo actual</small><b>' + saldoPiloto(pil).toLocaleString("es-ES") + ' R$</b></div>' +
      '<div class="rt-card-stat"><small>Paradas T</small><b>' + ((misParadas || []).length) + '</b></div>' +
      '<div class="rt-card-stat"><small>Carreras taxi</small><b>' + (nCarreras || 0) + '</b></div>' +
      '<div class="rt-card-stat"><small>Estado</small><b style="color:#4ade80;">Activo</b></div>' +
      '</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Paradas en propiedad</div>' +
      '<div style="max-height:110px;overflow:auto;padding:6px 8px;border-radius:8px;background:#111c32;border:1px solid #1e293b;">' + listaHtml + '</div>' +
      '<div class="rt-card-btns"><button id="rt-cerrar-fp" style="padding:6px 11px;border:0;border-radius:7px;background:#334155;color:#fff;cursor:pointer;font-weight:700;">Cerrar</button></div>' +
      '</div>';
    box.querySelector("#rt-cerrar-fp").onclick = cerrar;
    document.body.appendChild(box);
    modal = box;
  }

  document.addEventListener("click", async (ev) => {
    const hit = ev.target && ev.target.closest && ev.target.closest(".rt-cat-taxi");
    if (!hit) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();

    const sb = window.sb || window.supabaseClient;
    const pid = window.perfil && window.perfil.id;
    const mp = typeof window.map !== "undefined" && window.map && window.map.latLngToContainerPoint ? window.map : null;
    const cont = document.querySelector(".leaflet-container");
    if (!sb || !mp || !cont || typeof window.etsToLatLng !== "function") return;

    const { data: lista } = await sb.from("rt_nodos").select("*").eq("cat", "PARADA_TAXI");
    const rc = cont.getBoundingClientRect();
    let p = null, minD = Infinity;
    for (const n of (lista || [])) {
      const pt = mp.latLngToContainerPoint(window.etsToLatLng(Number(n.x), Number(n.y)));
      const d = Math.hypot(pt.x - (ev.clientX - rc.left), pt.y - (ev.clientY - rc.top));
      if (d < minD) { minD = d; p = n; }
    }
    if (!p) return;

    cerrar();
    let duenoNombre = "Libre";
    if (p.dueno_id) {
      const { data: dp } = await sb.from("rt_pilotos").select("*").eq("id", p.dueno_id).maybeSingle();
      duenoNombre = nombrePiloto(dp);
    }
    const { data: carrerasP } = await sb.from("rt_taxi_carreras").select("pago_base,estado").eq("parada_origen_codigo", p.codigo);
    const totalCarreras = (carrerasP || []).length;
    const volumen = (carrerasP || []).reduce((s, r) => s + Number(r.pago_base || 0), 0);
    const precio = 35000;

    const box = document.createElement("div");
    box.className = "rt-card-taxi";
    box.innerHTML =
      '<div class="rt-card-hd"><div style="display:flex;align-items:center;"><span class="rt-card-badge">T</span><div><b style="color:#fde047;">' + p.nombre + '</b><div style="font-size:10px;color:#94a3b8;">' + (p.pais || "-") + ' · ' + p.codigo + '</div></div></div></div>' +
      '<div style="padding:14px;">' +
      '<div style="font-size:11px;color:#cbd5e1;margin-bottom:6px;">' + (p.detalle || "Parada oficial de taxi en explanada.") + '</div>' +
      '<div class="rt-card-grid">' +
      '<div class="rt-card-stat"><small>Propietario</small><b id="rt-card-owner">' + (p.dueno_id ? '<a href="#" class="rt-lk-owner" style="color:#fde047;text-decoration:underline;cursor:pointer;">' + duenoNombre + ' ↗</a>' : '<span style="color:#4ade80;">Libre</span>') + '</b></div>' +
      '<div class="rt-card-stat"><small>Valor parada</small><b>' + precio.toLocaleString("es-ES") + ' R$</b></div>' +
      '<div class="rt-card-stat"><small>Salidas registradas</small><b>' + totalCarreras + '</b></div>' +
      '<div class="rt-card-stat"><small>Volumen generado</small><b>' + volumen.toLocaleString("es-ES") + ' R$</b></div>' +
      '</div>' +
      '<div id="rt-card-msg" style="font-size:11.5px;min-height:14px;"></div>' +
      '<div class="rt-card-btns" id="rt-card-btns"></div>' +
      '</div>';

    const btns = box.querySelector("#rt-card-btns"); var _lk = box.querySelector(".rt-lk-owner"); if (_lk) _lk.onclick = (e) => { e.preventDefault(); abrirFichaPiloto(sb, p.dueno_id, duenoNombre); };
    const msg = box.querySelector("#rt-card-msg");

    if (p.dueno_id) {
      const btnFicha = document.createElement("button");
      btnFicha.textContent = String(p.dueno_id) === String(pid) ? "Ver mi ficha" : ("Ver ficha de " + duenoNombre);
      btnFicha.style.cssText = "padding:6px 11px;border:0;border-radius:7px;background:#38bdf8;color:#082f49;font-weight:800;cursor:pointer;";
      btnFicha.onclick = () => abrirFichaPiloto(sb, p.dueno_id, duenoNombre);
      btns.appendChild(btnFicha);
    } else if (pid) {
      const btnComprar = document.createElement("button");
      btnComprar.textContent = "Comprar parada";
      btnComprar.style.cssText = "padding:6px 11px;border:0;border-radius:7px;background:#facc15;color:#0f172a;font-weight:800;cursor:pointer;";
      btnComprar.onclick = async () => {
        btnComprar.disabled = true;
        const { data, error } = await sb.rpc("rt_comprar", { p_tipo: "nodo", p_codigo: p.codigo });
        if (error || !data || !data.ok) {
          btnComprar.disabled = false;
          msg.style.color = "#f87171";
          msg.textContent = (data && data.msg) || (error && error.message) || "Error al descontar saldo.";
          return;
        }
        if (typeof window.setSaldoReal === "function") window.setSaldoReal(data.nuevo_saldo); const uis = document.getElementById("ui-saldo"); if (uis) uis.textContent = Number(data.nuevo_saldo).toLocaleString("es-ES") + " R$"; if (typeof window.cargarPerfil === "function") window.cargarPerfil();
        msg.style.color = "#4ade80";
        msg.textContent = "Comprada. Saldo actualizado: " + Number(data.nuevo_saldo).toLocaleString("es-ES") + " R$"; if (window.perfil) window.perfil.saldo = Number(data.nuevo_saldo);
        var _ow = box.querySelector("#rt-card-owner"); var _mn = (window.perfil && (window.perfil.apodo || window.perfil.nombre)) || "Conductor"; if (_ow) { _ow.innerHTML = '<a href="#" class="rt-lk-owner" style="color:#fde047;text-decoration:underline;cursor:pointer;">' + _mn + ' ↗</a>'; _ow.querySelector(".rt-lk-owner").onclick = (e) => { e.preventDefault(); abrirFichaPiloto(sb, pid, _mn); }; } btnComprar.remove();
      };
      btns.appendChild(btnComprar);
    }

    const btnCerrar = document.createElement("button");
    btnCerrar.textContent = "Cerrar";
    btnCerrar.style.cssText = "padding:6px 11px;border:0;border-radius:7px;background:#334155;color:#fff;font-weight:700;cursor:pointer;";
    btnCerrar.onclick = cerrar;
    btns.appendChild(btnCerrar);

    document.body.appendChild(box);
    modal = box;
  }, true);
})();

(function () {
  const esHud = new URLSearchParams(window.location.search).get("hud") === "1";
  const W = 980, H = 520;

  function colocar(ancho, alto) {
    try {
      const sw = screen.availWidth || screen.width;
      const sh = screen.availHeight || screen.height;
      const al = screen.availLeft || 0;
      const at = screen.availTop || 0;
      window.resizeTo(ancho, alto);
      window.moveTo(Math.round(al + (sw - ancho) / 2), Math.round(at + sh - alto - 6));
    } catch (_) {}
  }

  if (!esHud) {
    const btn = document.createElement("button");
    btn.id = "rt-abrir-hud-popup";
    btn.type = "button";
    btn.textContent = "Abrir HUD";
    btn.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:5px 12px;border-radius:999px;border:1.5px solid #facc15;background:#0f172a;color:#fde047;font:800 11px Segoe UI,sans-serif;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.6);";
    btn.onclick = () => {
      const sw = screen.availWidth || screen.width;
      const sh = screen.availHeight || screen.height;
      const al = screen.availLeft || 0;
      const at = screen.availTop || 0;
      const left = Math.round(al + (sw - W) / 2);
      const top = Math.round(at + sh - H - 6);
      const url = window.location.origin + window.location.pathname + "?hud=1&t=" + Date.now();
      window.open(url, "rutavoy_hud", "popup=yes,width=" + W + ",height=" + H + ",left=" + left + ",top=" + top + ",menubar=no,toolbar=no,location=no,status=no");
    };
    document.body.appendChild(btn);
    return;
  }

  const st = document.createElement("style");
  st.textContent = "header,nav,aside{display:none!important;}body{margin:0!important;padding:0!important;overflow:hidden!important;background:#0f172a!important;}.leaflet-container{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;}body.rt-min .leaflet-container{display:none!important;}";
  document.head.appendChild(st);
  colocar(W, H);

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.textContent = "Minimizar ▼";
  toggle.style.cssText = "position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:4px 12px;border-radius:999px;border:1.5px solid #facc15;background:rgba(15,23,42,.95);color:#fde047;font:800 11px Segoe UI,sans-serif;cursor:pointer;";
  let min = false;
  toggle.onclick = () => {
    min = !min;
    document.body.classList.toggle("rt-min", min);
    toggle.textContent = min ? "Maximizar ▲" : "Minimizar ▼";
    if (min) colocar(220, 64);
    else {
      colocar(W, H);
      setTimeout(() => { if (window.map && window.map.invalidateSize) window.map.invalidateSize(); }, 100);
    }
  };
  document.body.appendChild(toggle);
})();

(function () {
  const _pl = window.L && window.L.polyline;
  if (_pl && !window.L.__rtAStarTaxi) {
    window.L.polyline = function (latlngs, opts) {
      const pl = _pl.call(this, latlngs, opts);
      if (opts && opts.color === "#facc15" && Array.isArray(latlngs) && latlngs.length === 2 && window.__rtCarreraActiva) {
        const { o, d } = window.__rtCarreraActiva;
        (async () => {
          try {
            if (typeof window.cargarGrafoRutas === "function") await window.cargarGrafoRutas();
            if (typeof window.calcularRutasAlternativas === "function") {
              const rs = window.calcularRutasAlternativas(Number(o.x), Number(o.y), Number(d.x), Number(d.y));
              if (rs && rs[0] && Array.isArray(rs[0].latLngs) && rs[0].latLngs.length > 2) pl.setLatLngs(rs[0].latLngs);
            }
          } catch (_) {}
        })();
      }
      return pl;
    };
    window.L.__rtAStarTaxi = true;
  }
  setInterval(async () => {
    const st = document.querySelector("[id*='estado'], [id*='puente'], .status-puente");
    try {
      await fetch("http://127.0.0", { signal: AbortSignal.timeout(900) });
    } catch (_) {
      document.querySelectorAll("div,span").forEach((el) => {
        if (el.children.length === 0 && /Puente activo|Espectador|Radar remoto/i.test(el.textContent || "")) {
          el.textContent = "🔴 Puente cerrado — Sin conexión local";
        }
      });
    }
  }, 3000);
})();

(function () {
  window.__rvInicioPaginaTs = Date.now();
  window.__rvSeHaMovido = false;

  setInterval(async () => {
    try {
      const r = await fetch("http://127.0.0", { signal: AbortSignal.timeout(900) });
      const d = await r.json();
      if (d && d.conectado && Number(d.vel_kmh || d.vel || 0) > 12) window.__rvSeHaMovido = true;
    } catch (_) {}
  }, 1500);

  const sb = window.sb || window.supabaseClient;
  if (sb && typeof sb.rpc === "function" && !sb.__rvGuardiaF5) {
    const _rpc = sb.rpc.bind(sb);
    sb.rpc = function (fn, args) {
      const n = String(fn || "").toLowerCase();
      const esCobroViaje = /entreg|liquid|viaje|complet|finaliz/.test(n) && !/comprar|transfer/.test(n);
      if (esCobroViaje && ((Date.now() - window.__rvInicioPaginaTs) < 15000 || !window.__rvSeHaMovido)) {
        return Promise.resolve({ data: null, error: null });
      }
      return _rpc(fn, args);
    };
    sb.__rvGuardiaF5 = true;
  }
})();

(function () {
  const st = document.createElement("style");
  st.id = "rt-css-unico-estable";
  st.textContent = [
    "body:not(.en-app) #rt-barra-taxi,body:not(.en-app) #rt-abrir-hud-popup,body:not(.en-app) #rt-switch-modo,body:not(.en-app) #rt-modal-modo-juego{display:none!important;}",
    "body.rt-juego-camion #rt-barra-taxi,body.rt-juego-camion #rt-panel-carrera-side{display:none!important;}",
    "body.rt-juego-taxi #hud-km-rest,body.rt-juego-taxi #hud-km-tot,body.rt-juego-taxi #ruta-est{display:none!important;}",
    "body.rt-juego-taxi #rt-barra-taxi{display:flex!important;}",
    "body.rt-juego-taxi #rt-panel-carrera-side{display:block!important;}",
    "body.rt-juego-taxi #rt-npc-toast,body.rt-juego-taxi .rt-npc-toast{bottom:54px!important;}"
  ].join("");
  document.head.appendChild(st);

  function estaEnApp() {
    const mv = document.querySelector(".leaflet-container");
    return document.body.classList.contains("en-app") && !!(mv && mv.offsetParent !== null && mv.offsetHeight > 200);
  }

  function aplicarModoJuego(modo) {
    localStorage.setItem("rt_modo_activo", modo);
    const esTaxi = modo === "taxi";
    document.body.classList.toggle("rt-juego-taxi", esTaxi);
    document.body.classList.toggle("rt-juego-camion", !esTaxi);

    const sw = document.getElementById("rt-switch-modo");
    if (sw) sw.textContent = esTaxi ? "🚕 Modo TAXI (cambiar)" : "🚛 Modo CAMIÓN (cambiar)";

    const uiCam = document.getElementById("ui-camion");
    if (uiCam) {
      if (esTaxi) {
        if (uiCam.textContent !== "Škoda Superb (TAXI)") uiCam.dataset.camOrig = uiCam.textContent;
        uiCam.textContent = "Škoda Superb (TAXI)";
      } else if (uiCam.dataset.camOrig) {
        uiCam.textContent = uiCam.dataset.camOrig;
      }
    }

    const side = document.querySelector("aside.sidebar");
    if (side) {
      side.querySelectorAll("span").forEach((sp) => {
        if (/coger carga en ETS2/i.test(sp.textContent || "")) sp.style.display = esTaxi ? "none" : "";
      });
    }

    const simSt = document.getElementById("sim-status");
    if (simSt && simSt.parentElement) {
      let boxTaxi = document.getElementById("rt-panel-carrera-side");
      if (!boxTaxi) {
        boxTaxi = document.createElement("div");
        boxTaxi.id = "rt-panel-carrera-side";
        boxTaxi.style.cssText = "margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(250,204,21,.10);border:1px solid rgba(250,204,21,.45);font-size:12px;color:#fde68a;";
        simSt.parentElement.appendChild(boxTaxi);
      }
      const c = window.__rtCarreraActiva || (function(){ try { return JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch(_) { return null; } })();
      const htmlNuevo = (c && c.o && c.d)
        ? ('<b>🚕 Carrera en curso:</b><br>' + c.o.nombre + ' → ' + c.d.nombre)
        : '<b>🚕 Modo Taxi activo:</b><br><span style="color:#cbd5e1;">Pulsa <b>Pedir carrera</b> abajo para recibir un pasajero.</span>';
      if (boxTaxi.innerHTML !== htmlNuevo) boxTaxi.innerHTML = htmlNuevo;
    }
  }
  window.aplicarModoJuego = aplicarModoJuego;

  function mostrarPopupModo() {
    if (!estaEnApp() || document.getElementById("rt-modal-modo-juego")) return;
    const ov = document.createElement("div");
    ov.id = "rt-modal-modo-juego";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.84);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;font:14px/1.4 Segoe UI,sans-serif;";
    ov.innerHTML =
      '<div style="width:430px;max-width:92vw;padding:22px;border-radius:16px;background:#0f172a;border:2px solid #facc15;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,.85);text-align:center;">' +
      '<div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;margin-bottom:4px;">RUTAVOY · Selección de servicio</div>' +
      '<h2 style="margin:0 0 8px;font-size:21px;color:#fde047;">¿Con qué juegas hoy?</h2>' +
      '<p style="margin:0 0 18px;font-size:12.5px;color:#cbd5e1;">Elige tu vehículo para adaptar el mapa, las rutas y los controles.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
      '<button id="rt-pick-camion" type="button" style="padding:16px 12px;border-radius:12px;border:1.5px solid #38bdf8;background:#111c32;color:#f8fafc;cursor:pointer;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">🚛</div>' +
      '<div style="font-weight:900;font-size:15px;color:#38bdf8;">CAMIÓN</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:4px;">Cargas, mercancías, gasolineras y rutas largas</div>' +
      '</button>' +
      '<button id="rt-pick-taxi" type="button" style="padding:16px 12px;border-radius:12px;border:1.5px solid #facc15;background:#111c32;color:#f8fafc;cursor:pointer;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">🚕</div>' +
      '<div style="font-weight:900;font-size:15px;color:#fde047;">TAXI</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:4px;">Škoda Superb, paradas T, pasajeros y carreras</div>' +
      '</button>' +
      '</div></div>';
    ov.querySelector("#rt-pick-camion").onclick = () => { aplicarModoJuego("camion"); ov.remove(); };
    ov.querySelector("#rt-pick-taxi").onclick = () => { aplicarModoJuego("taxi"); ov.remove(); };
    document.body.appendChild(ov);
  }

  let iniciado = false;
  setInterval(() => {
    if (!estaEnApp()) return;
    if (!document.getElementById("rt-switch-modo")) {
      const sw = document.createElement("button");
      sw.id = "rt-switch-modo";
      sw.type = "button";
      sw.style.cssText = "position:fixed;top:46px;right:14px;z-index:2147483645;padding:5px 10px;border-radius:8px;border:1.5px solid #facc15;background:#0f172a;color:#fde047;font:800 11px Segoe UI,sans-serif;cursor:pointer;";
      sw.onclick = mostrarPopupModo;
      document.body.appendChild(sw);
    }
    aplicarModoJuego(localStorage.getItem("rt_modo_activo") || "camion");
    if (!iniciado) {
      iniciado = true;
      mostrarPopupModo();
    }
  }, 1500);
})();



(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.id = "rt-hud-popup-limpio";
  st.textContent = [
    "header,nav,aside,#rt-switch-modo,#rt-abrir-hud-popup,#btn-abrir-cargas,#btn-menu-filtros,.map-toolbar,[id*='indice']{display:none!important;}",
    "body > div:not(.leaflet-container):not(#rt-hud-min-wrap),body > button:not(#rt-hud-min-btn){display:none!important;}",
    "html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#0f172a!important;}",
    ".leaflet-container{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:1!important;}",
    "body.rt-min .leaflet-container{display:none!important;}"
  ].join("");
  document.head.appendChild(st);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.textContent = [
    "header,nav,aside,#rt-switch-modo,#rt-abrir-hud-popup,#btn-abrir-cargas,#btn-menu-filtros,.map-toolbar,#rt-modal-modo-juego{display:none!important;}",
    "#rt-barra-taxi{bottom:10px!important;right:10px!important;transform:scale(.9);transform-origin:bottom right;}",
    "#hud-km-rest,#hud-km-tot{display:inline!important;}",
    ".leaflet-container{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:1!important;}"
  ].join("");
  document.head.appendChild(st);

  setInterval(() => {
    document.querySelectorAll("button").forEach((b) => {
      const t = (b.textContent || "").trim();
      if (/^(ÍNDICE|T PARADA TAXI|Cargas|Soporte)/i.test(t) || /cambiar\)/i.test(t)) {
        if (b.parentElement && b.parentElement.children.length <= 4) b.parentElement.style.display = "none";
        b.style.display = "none";
      }
      if (/Minimizar|Maximizar/i.test(t)) {
        b.style.bottom = "44px";
        b.style.zIndex = "2147483647";
      }
    });
    if (window.map && window.ultimaTelemetria && window.ultimaTelemetria.x != null && typeof window.etsToLatLng === "function") {
      const ll = window.etsToLatLng(Number(window.ultimaTelemetria.x), Number(window.ultimaTelemetria.z || window.ultimaTelemetria.y));
      if (ll) window.map.setView(ll, Math.max(window.map.getZoom(), 8), { animate: false });
    }
  }, 1000);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.id = "rt-hud-pro-v2";
  st.textContent = [
    "header,nav,aside,#rt-switch-modo,#rt-abrir-hud-popup,#btn-abrir-cargas,#btn-menu-filtros,.map-toolbar,#rt-modal-modo-juego,.leaflet-control-attribution{display:none!important;}",
    "#rt-hud-top{position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:12px;padding:5px 14px;border-radius:999px;background:rgba(15,23,42,.92);border:1.5px solid #facc15;color:#f8fafc;font:700 11.5px Segoe UI,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.6);white-space:nowrap;}",
    "#rt-barra-taxi{bottom:8px!important;right:8px!important;transform:scale(.88);transform-origin:bottom right;}",
    "body.rt-min #rt-hud-top{top:50%;transform:translate(-50%,-50%);}"
  ].join("");
  document.head.appendChild(st);

  const top = document.createElement("div");
  top.id = "rt-hud-top";
  top.innerHTML = '<span id="rt-ht-veh" style="color:#fde047;">🚕 GPS</span><span>·</span><span id="rt-ht-vel">0 km/h</span><span>·</span><span id="rt-ht-comb">-- L</span><span>·</span><span id="rt-ht-dest" style="color:#38bdf8;">Sin ruta activa</span>';
  document.body.appendChild(top);

  setInterval(() => {
    document.querySelectorAll("button").forEach((b) => {
      const t = (b.textContent || "").trim();
      if (/^(ÍNDICE|T PARADA TAXI|Cargas|Soporte)/i.test(t) || /cambiar\)/i.test(t)) {
        if (b.parentElement && b.parentElement.children.length <= 4) b.parentElement.style.display = "none";
        b.style.display = "none";
      }
      if (/Minimizar|Maximizar/i.test(t)) {
        b.style.bottom = "42px";
        b.style.left = "50%";
        b.style.transform = "translateX(-50%)";
      }
    });

    const d = window.ultimaTelemetria;
    if (d) {
      const esTaxi = localStorage.getItem("rt_modo_activo") === "taxi";
      document.getElementById("rt-ht-veh").textContent = esTaxi ? "🚕 TAXI" : ("🚛 " + (d.camion || "CAMIÓN"));
      document.getElementById("rt-ht-vel").textContent = Math.round(Number(d.vel_kmh || d.vel || 0)) + " km/h";
      document.getElementById("rt-ht-comb").textContent = Math.round(Number(d.comb_l || localStorage.getItem("rv_ultimo_comb_l") || 0)) + " L";
      const cTaxi = window.__rtCarreraActiva || (function(){ try { return JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch(_) { return null; } })();
      const kmRest = document.getElementById("hud-km-rest")?.textContent || "";
      document.getElementById("rt-ht-dest").textContent = esTaxi
        ? ((cTaxi && cTaxi.d) ? ("→ " + cTaxi.d.nombre) : "Esperando pasajero")
        : (kmRest && kmRest !== "—" ? ("Faltan " + kmRest) : "Sin destino");

      if (window.map && d.x != null && typeof window.etsToLatLng === "function") {
        const ll = window.etsToLatLng(Number(d.x), Number(d.z != null ? d.z : d.y));
        if (ll) window.map.setView(ll, Math.max(window.map.getZoom(), 9), { animate: false });
      }
    }
  }, 900);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.id = "rt-hud-barra-negra";
  st.textContent = [
    "nav,aside,#rt-switch-modo,#rt-abrir-hud-popup,#btn-abrir-cargas,#btn-menu-filtros,.map-toolbar,#rt-modal-modo-juego,.leaflet-control-attribution{display:none!important;}",
    "header{display:flex!important;position:fixed!important;top:0!important;left:0!important;right:0!important;z-index:2147483647!important;background:#090d16!important;border-bottom:1px solid #1e293b!important;padding:4px 10px!important;}",
    "header > button:not(:last-child),header > input,header > div:not(#rt-hud-btns) button{display:none!important;}",
    ".leaflet-container{position:fixed!important;top:34px!important;left:0!important;right:0!important;bottom:0!important;width:100vw!important;height:calc(100vh - 34px)!important;z-index:1!important;}",
    "#rt-barra-taxi{bottom:8px!important;right:8px!important;transform:scale(.88);transform-origin:bottom right;}",
    "body.rt-min .leaflet-container{display:none!important;}"
  ].join("");
  document.head.appendChild(st);

  setInterval(() => {
    document.querySelectorAll("body > button, .leaflet-top button").forEach((b) => {
      const t = (b.textContent || "").trim();
      if (/^(ÍNDICE|T PARADA TAXI|Cargas|Soporte)/i.test(t) || /cambiar\)/i.test(t)) {
        if (b.parentElement && b.parentElement.children.length <= 4) b.parentElement.style.display = "none";
        b.style.display = "none";
      }
      if (/Minimizar|Maximizar/i.test(t)) {
        b.style.bottom = "42px";
        b.style.left = "50%";
        b.style.transform = "translateX(-50%)";
      }
    });
    const d = window.ultimaTelemetria;
    if (d && window.map && d.x != null && typeof window.etsToLatLng === "function") {
      const ll = window.etsToLatLng(Number(d.x), Number(d.z != null ? d.z : d.y));
      if (ll) window.map.setView(ll, Math.max(window.map.getZoom(), 9), { animate: false });
    }
  }, 900);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.id = "rt-hud-controles-top";
  st.textContent = [
    "aside.sidebar.rv-drawer-open{display:block!important;position:fixed!important;top:34px!important;right:0!important;bottom:0!important;width:300px!important;max-width:85vw!important;z-index:2147483646!important;background:rgba(15,23,42,.96)!important;overflow-y:auto!important;}",
    "#rt-hud-btns{display:inline-flex;align-items:center;gap:5px;margin-left:10px;}",
    "#rt-hud-btns button{display:inline-flex!important;align-items:center;padding:2px 7px;border-radius:6px;border:1px solid #334155;background:#111c32;color:#f8fafc;font:700 10.5px Segoe UI,sans-serif;cursor:pointer;white-space:nowrap;}",
    "#rt-hud-btns button:hover{border-color:#facc15;color:#fde047;}"
  ].join("");
  document.head.appendChild(st);

  let seguirAuto = true;
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      if (window.map && window.map.on) {
        window.map.on("dragstart", () => { seguirAuto = false; });
      }
    }, 1500);
  });

  setInterval(() => {
    const hd = document.querySelector("header");
    if (hd && !document.getElementById("rt-hud-btns")) {
      const wrap = document.createElement("div");
      wrap.id = "rt-hud-btns";
      wrap.innerHTML =
        '<button type="button" id="rt-hb-ind">🗺️ Índice</button>' +
        '<button type="button" id="rt-hb-ruta">📋 Ruta</button>' +
        '<button type="button" id="rt-hb-gps">🎯 GPS</button>' +
        '<button type="button" id="rt-hb-modo">🚕 Modo</button><button type="button" id="rt-hb-pedir" style="background:#facc15;color:#0f172a;border-color:#facc15;font-weight:900;">🚕 Pedir carrera</button><button type="button" id="rt-hb-ml">🎙️ Manos libres</button><button type="button" id="rt-hb-ia">✨ IA</button>';

      wrap.querySelector("#rt-hb-ind").onclick = () => {
        const drop = document.getElementById("rv-dropdown-indice");
        if (drop) { drop.classList.toggle("hidden"); drop.style.display = drop.classList.contains("hidden") ? "none" : "block"; }
        else { const s = document.querySelector("aside.sidebar"); if (s) s.classList.toggle("rv-drawer-open"); }
      };
      wrap.querySelector("#rt-hb-ruta").onclick = () => {
        const s = document.querySelector("aside.sidebar");
        if (s) s.classList.toggle("rv-drawer-open");
      };
      wrap.querySelector("#rt-hb-gps").onclick = () => {
        seguirAuto = true;
        const d = window.ultimaTelemetria;
        if (window.map && d && d.x != null && typeof window.etsToLatLng === "function") {
          const ll = window.etsToLatLng(Number(d.x), Number(d.z != null ? d.z : d.y));
          if (ll) window.map.setView(ll, 9, { animate: true });
        }
      };
      wrap.querySelector("#rt-hb-modo").onclick = () => {
        const sig = (localStorage.getItem("rt_modo_activo") || "camion") === "taxi" ? "camion" : "taxi";
        if (typeof window.aplicarModoJuego === "function") window.aplicarModoJuego(sig);
      };

      const pill = document.getElementById("rt-hud-live-pill");
      if (pill) hd.insertBefore(wrap, pill);
      else hd.appendChild(wrap);
    }

    const bp = document.getElementById("rt-hb-pedir"); if (bp) { const enTx = (localStorage.getItem("rt_modo_activo") === "taxi"); bp.style.setProperty("display", enTx ? "inline-flex" : "none", "important"); if (!bp._ok) { bp._ok = 1; bp.onclick = () => { const bOrig = Array.from(document.querySelectorAll("#rt-barra-taxi button")).find((x) => /Pedir carrera/i.test(x.textContent || "")); if (bOrig) bOrig.click(); }; } } const bml = document.getElementById("rt-hb-ml"); if (bml && !bml._ok) { bml._ok = 1; bml.onclick = () => { const o = Array.from(document.querySelectorAll("header button")).find((x) => /Manos libres/i.test(x.textContent || "") && x.id !== "rt-hb-ml"); if (o) o.click(); }; } const bia = document.getElementById("rt-hb-ia"); if (bia && !bia._ok) { bia._ok = 1; bia.onclick = () => { const o = Array.from(document.querySelectorAll("button")).find((x) => x.id !== "rt-hb-ia" && (/Configurar IA/i.test(x.textContent || "") || /^🧠\s*IA/i.test((x.textContent || "").trim()))); if (o) { o.click(); return; } if (typeof window.abrirConfigIA === "function") { window.abrirConfigIA(); return; } const k = prompt("Pega tu clave API de Gemini (AIza...):", localStorage.getItem("rv_gemini_api_key") || ""); if (k !== null) { if (k.trim()) localStorage.setItem("rv_gemini_api_key", k.trim()); else localStorage.removeItem("rv_gemini_api_key"); alert("Clave Gemini guardada."); } }; } if (!document.getElementById("rt-hb-minmax")) { const nb = document.createElement("button"); nb.id = "rt-hb-minmax"; nb.type = "button"; nb.textContent = "🔽 Minimizar"; nb.style.cssText = "position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:5px 14px;border-radius:999px;border:1.5px solid #38bdf8;background:rgba(15,23,42,.95);color:#38bdf8;font:800 11.5px Segoe UI,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.7);"; document.body.appendChild(nb); } if (!document.getElementById("rt-hb-minmax")) { const nb = document.createElement("button"); nb.id = "rt-hb-minmax"; nb.type = "button"; nb.textContent = "🔽 Minimizar"; nb.style.cssText = "position:fixed;bottom:8px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:5px 14px;border-radius:999px;border:1.5px solid #38bdf8;background:rgba(15,23,42,.95);color:#38bdf8;font:800 11.5px Segoe UI,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.7);"; document.body.appendChild(nb); } const bmm = document.getElementById("rt-hb-minmax"); if (bmm && !bmm._ok) { bmm._ok = 1; let minEst = false; bmm.onclick = () => { minEst = !minEst; bmm.textContent = minEst ? "🔼 Maximizar" : "🔽 Minimizar"; try { const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height, al = screen.availLeft || 0, at = screen.availTop || 0; const w = 980, h = minEst ? 235 : 520; window.resizeTo(w, h); window.moveTo(Math.round(al + (sw - w) / 2), Math.round(at + sh - h - 6)); setTimeout(() => { if (window.map && window.map.invalidateSize) window.map.invalidateSize(); }, 120); } catch (_) {} }; } const bm = document.getElementById("rt-hb-modo");
    if (bm) bm.textContent = (localStorage.getItem("rt_modo_activo") === "taxi") ? "🚕 Taxi" : "🚛 Camión";
  }, 800);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return; document.title = "RUTAVOY HUD"; setInterval(() => { if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD"; }, 1000);
  const st = document.createElement("style");
  st.id = "rt-hud-dock-css";
  st.textContent = [
    "#rt-hud-dock{position:fixed!important;bottom:8px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important;display:flex!important;align-items:center!important;gap:6px!important;padding:5px 10px!important;border-radius:999px!important;background:rgba(15,23,42,.95)!important;border:1.5px solid #facc15!important;box-shadow:0 6px 20px rgba(0,0,0,.75)!important;white-space:nowrap!important;}",
    "#rt-hud-dock button{display:inline-flex!important;align-items:center!important;padding:4px 9px!important;border-radius:999px!important;border:1px solid #334155!important;background:#111c32!important;color:#f8fafc!important;font:800 11px Segoe UI,sans-serif!important;cursor:pointer!important;}",
    "#rt-hud-dock button:hover{border-color:#facc15!important;color:#fde047!important;}",
    "#rt-hud-dock .rt-hd-go{background:#facc15!important;color:#0f172a!important;border-color:#facc15!important;}",
    "body.rt-min .leaflet-container{display:none!important;}"
  ].join("");
  document.head.appendChild(st);

  setInterval(() => {
    if (document.getElementById("rt-hud-dock")) return;
    const dock = document.createElement("div");
    dock.id = "rt-hud-dock";
    dock.innerHTML =
      '<button type="button" id="rt-dk-ind">🗺️ Índice</button>' +
      '<button type="button" id="rt-dk-ruta">📋 Ruta</button>' +
      '<button type="button" id="rt-dk-gps">🎯 GPS</button>' +
      '<button type="button" id="rt-dk-modo">🚕 Taxi</button>' +
      '<button type="button" id="rt-dk-carrera" class="rt-hd-go">🚕 Pedir carrera</button>' +
      '<button type="button" id="rt-dk-min">Minimizar ▼</button>';

    dock.querySelector("#rt-dk-ind").onclick = () => {
      const d = document.getElementById("rv-dropdown-indice");
      if (d) { d.classList.toggle("hidden"); d.style.display = d.classList.contains("hidden") ? "none" : "block"; }
      else { const s = document.querySelector("aside.sidebar"); if (s) s.classList.toggle("rv-drawer-open"); }
    };
    dock.querySelector("#rt-dk-ruta").onclick = () => {
      const s = document.querySelector("aside.sidebar");
      if (s) s.classList.toggle("rv-drawer-open");
    };
    dock.querySelector("#rt-dk-gps").onclick = () => {
      const d = window.ultimaTelemetria;
      if (window.map && d && d.x != null && typeof window.etsToLatLng === "function") {
        const ll = window.etsToLatLng(Number(d.x), Number(d.z != null ? d.z : d.y));
        if (ll) window.map.setView(ll, 9, { animate: true });
      }
    };
    dock.querySelector("#rt-dk-modo").onclick = () => {
      const sig = (localStorage.getItem("rt_modo_activo") || "camion") === "taxi" ? "camion" : "taxi";
      if (typeof window.aplicarModoJuego === "function") window.aplicarModoJuego(sig);
      dock.querySelector("#rt-dk-modo").textContent = sig === "taxi" ? "🚕 Taxi" : "🚛 Camión";
    };
    dock.querySelector("#rt-dk-carrera").onclick = () => {
      const bOrig = Array.from(document.querySelectorAll("#rt-barra-taxi button")).find((x) => /Pedir carrera/i.test(x.textContent || ""));
      if (bOrig) bOrig.click();
    };
    let min = false;
    dock.querySelector("#rt-dk-min").onclick = () => {
      min = !min;
      document.body.classList.toggle("rt-min", min);
      dock.querySelector("#rt-dk-min").textContent = min ? "Maximizar ▲" : "Minimizar ▼";
      try {
        const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
        const w = min ? 320 : 980, h = min ? 84 : 520;
        window.resizeTo(w, h);
        window.moveTo(Math.round((sw - w) / 2), Math.round(sh - h - 6));
      } catch (_) {}
    };
    document.body.appendChild(dock);
  }, 600);
})();

(function () {
  const esHud = new URLSearchParams(window.location.search).get("hud") === "1";

  if (esHud) {
    localStorage.setItem("rt_hud_abierto_ts", String(Date.now()));
    setInterval(() => localStorage.setItem("rt_hud_abierto_ts", String(Date.now())), 2000);
    window.addEventListener("beforeunload", () => localStorage.removeItem("rt_hud_abierto_ts"));
    return;
  }

  // En la ventana principal: pausar peticiones a Supabase mientras el HUD esté activo
  const _fetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (/supabase\.co/i.test(url)) {
      const ts = Number(localStorage.getItem("rt_hud_abierto_ts") || 0);
      if (ts > 0 && (Date.now() - ts) < 6000) {
        return Promise.resolve(new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } }));
      }
    }
    return _fetch(input, init);
  };
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return;
  const st = document.createElement("style");
  st.id = "rt-hud-botones-fijos";
  st.textContent = [
    "body > button#rt-hb-minmax{display:inline-flex!important;align-items:center!important;position:fixed!important;bottom:8px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important;padding:5px 14px!important;border-radius:999px!important;border:1.5px solid #38bdf8!important;background:rgba(15,23,42,.96)!important;color:#38bdf8!important;font:800 11.5px Segoe UI,sans-serif!important;cursor:pointer!important;box-shadow:0 4px 14px rgba(0,0,0,.75)!important;}",
    "body > button#btn-soporte-float,#btn-soporte-float{display:inline-flex!important;align-items:center!important;gap:6px!important;position:fixed!important;bottom:8px!important;right:10px!important;z-index:2147483647!important;visibility:visible!important;opacity:1!important;}",
    "#rv-dropdown-indice.rt-hud-open{display:block!important;position:fixed!important;top:36px!important;left:8px!important;z-index:2147483647!important;background:rgba(15,23,42,.97)!important;border:1.5px solid #facc15!important;border-radius:10px!important;padding:8px!important;max-height:70vh!important;overflow-y:auto!important;}",
    ".map-toolbar.rt-hud-open{display:flex!important;flex-wrap:wrap!important;gap:4px!important;position:fixed!important;top:36px!important;left:8px!important;z-index:2147483647!important;background:rgba(15,23,42,.97)!important;border:1.5px solid #facc15!important;border-radius:10px!important;padding:6px!important;}"
  ].join("");
  document.head.appendChild(st);

  let minEst = false;
  setInterval(() => {
    let b = document.getElementById("rt-hb-minmax");
    if (!b) {
      b = document.createElement("button");
      b.id = "rt-hb-minmax";
      b.type = "button";
      b.textContent = "🔽 Minimizar";
      document.body.appendChild(b);
    }
    if (!b._listo) {
      b._listo = 1;
      b.onclick = () => {
        minEst = !minEst;
        b.textContent = minEst ? "🔼 Maximizar" : "🔽 Minimizar";
        try {
          const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
          const al = screen.availLeft || 0, at = screen.availTop || 0;
          const w = 980, h = minEst ? 235 : 520;
          window.resizeTo(w, h);
          window.moveTo(Math.round(al + (sw - w) / 2), Math.round(at + sh - h - 6));
          setTimeout(() => { if (window.map && window.map.invalidateSize) window.map.invalidateSize(); }, 120);
        } catch (_) {}
      };
    }

    const bInd = document.getElementById("rt-hb-ind");
    if (bInd && !bInd._hudFix) {
      bInd._hudFix = 1;
      bInd.onclick = (e) => {
        e.stopPropagation();
        const drop = document.getElementById("rv-dropdown-indice");
        const tb = document.querySelector(".map-toolbar");
        if (drop) { drop.classList.remove("hidden"); drop.classList.toggle("rt-hud-open"); }
        else if (tb) { tb.classList.toggle("rt-hud-open"); }
        else { const s = document.querySelector("aside.sidebar"); if (s) s.classList.toggle("rv-drawer-open"); }
      };
    }

    const bMl = document.getElementById("rt-hb-ml"); if (bMl) { const origHf = Array.from(document.querySelectorAll("button")).find((x) => x.id !== "rt-hb-ml" && /Manos libres/i.test(x.textContent || "")); if (origHf) { const on = /ON/i.test(origHf.textContent || ""); bMl.textContent = on ? "🟢 Manos libres: ON" : "⚪ Manos libres"; bMl.style.borderColor = on ? "#22c55e" : "#334155"; bMl.style.color = on ? "#86efac" : "#f8fafc"; } }
    if (bMl && !bMl._hudFix) {
      bMl._hudFix = 1;
      bMl.onclick = () => {
        if (typeof window.toggleManosLibres === "function") { window.toggleManosLibres(); return; }
        const orig = Array.from(document.querySelectorAll("button")).find((x) => x.id !== "rt-hb-ml" && /Manos libres/i.test(x.textContent || ""));
        if (orig) orig.click();
      };
    }
  }, 500);
})();

(function () {
  function adaptarTextoTaxi(txt) {
    let t = String(txt || "").trim();
    if (!t) return t;
    // Órdenes directas de taxi por voz
    if (/pedir\s+carrera|nuevo\s+pasajero|buscar\s+pasajero|siguiente\s+carrera/i.test(t)) {
      const b = Array.from(document.querySelectorAll("#rt-barra-taxi button")).find((x) => /Pedir carrera/i.test(x.textContent || ""));
      if (b) b.click();
    }
    if (/paradas?\s+de\s+taxi|mostrar\s+paradas/i.test(t)) {
      const b = Array.from(document.querySelectorAll("button")).find((x) => /PARADA TAXI/i.test(x.textContent || ""));
      if (b) b.click();
    }
    if (/modo\s+taxi|jugar\s+con\s+taxi|cambiar\s+a\s+taxi/i.test(t) && typeof window.aplicarModoJuego === "function") {
      window.aplicarModoJuego("taxi");
    }
    if (/modo\s+cami[oó]n|jugar\s+con\s+cami[oó]n|cambiar\s+a\s+cami[oó]n/i.test(t) && typeof window.aplicarModoJuego === "function") {
      window.aplicarModoJuego("camion");
    }
    // Equivalencias naturales: "sigue al taxi", "mi taxi", "el taxi", "coche", "skoda" -> "camión"
    return t
      .replace(/\b(al|del|el|mi|este)\s+(taxi|coche|skoda|škoda|veh[ií]culo)\b/gi, (_, art) => {
        const mapArt = { al: "al", del: "del", el: "el", mi: "mi", este: "este" };
        return (mapArt[art.toLowerCase()] || "el") + " camión";
      })
      .replace(/\b(taxi|skoda|škoda)\b/gi, "camión");
  }

  function envolverFuncionesVoz() {
    ["procesarOrdenVoz", "ejecutarOrdenVoz", "manejarComandoVoz", "procesarTextoCopiloto", "enviarOrdenCopiloto"].forEach((fn) => {
      if (typeof window[fn] === "function" && !window[fn].__rtTaxiVoz) {
        const orig = window[fn];
        window[fn] = function (texto, ...rest) {
          return orig.call(this, adaptarTextoTaxi(texto), ...rest);
        };
        window[fn].__rtTaxiVoz = true;
      }
    });

    if (window.voiceCopilot && typeof window.voiceCopilot.handleTranscript === "function" && !window.voiceCopilot.handleTranscript.__rtTaxiVoz) {
      const origH = window.voiceCopilot.handleTranscript.bind(window.voiceCopilot);
      window.voiceCopilot.handleTranscript = function (texto, ...rest) {
        return origH(adaptarTextoTaxi(texto), ...rest);
      };
      window.voiceCopilot.handleTranscript.__rtTaxiVoz = true;
    }
  }

  envolverFuncionesVoz();
  setInterval(envolverFuncionesVoz, 1500);
})();

(function () {
  function fmtKm(m) { return (Math.max(0, Number(m || 0)) / 1000).toFixed(1).replace(".", ","); }
  setInterval(() => {
    const esTaxi = (localStorage.getItem("rt_modo_activo") || "camion") === "taxi";
    const c = window.__rtCarreraActiva || (function(){ try { return JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch(_) { return null; } })();
    const d = window.ultimaTelemetria;

    let distTotM = 0, distRestM = 0, pagoEst = 0, etaMin = 0;
    if (c && c.o && c.d && c.o.x != null && c.d.x != null) {
      distTotM = Math.hypot(Number(c.d.x) - Number(c.o.x), Number(c.d.y) - Number(c.o.y));
      const curX = (d && d.x != null) ? Number(d.x) : Number(c.o.x);
      const curY = (d && (d.z != null || d.y != null)) ? Number(d.z != null ? d.z : d.y) : Number(c.o.y);
      distRestM = Math.hypot(Number(c.d.x) - curX, Number(c.d.y) - curY);
      pagoEst = Number(c.pago || Math.max(120, Math.round((distTotM / 1000) * 10.4)));
      etaMin = Math.max(1, Math.round((distRestM / 1000) / 70 * 60));
    }

    const badge = document.getElementById("rt-hb-viaje-info");
    if (badge) {
      if (esTaxi && c && c.d) {
        badge.innerHTML = '📏 Faltan: <b>' + fmtKm(distRestM) + ' km</b> · 💰 Ganancia: <b style="color:#4ade80;">+' + pagoEst.toLocaleString("es-ES") + ' R$</b>';
      } else if (!esTaxi) {
        const kmCam = document.getElementById("hud-km-rest")?.textContent || "—";
        badge.innerHTML = kmCam !== "—" ? ('📏 Faltan: <b>' + kmCam + '</b>') : '🚛 Sin carga activa';
      } else {
        badge.innerHTML = '🚕 Sin carrera activa';
      }
    }

    const boxSide = document.getElementById("rt-panel-carrera-side");
    if (boxSide && esTaxi) {
      if (c && c.o && c.d) {
        boxSide.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><b style="color:#fde047;">🚕 Carrera en curso</b><span style="font-size:10.5px;padding:1px 6px;border-radius:6px;background:rgba(74,222,128,.16);color:#4ade80;font-weight:800;">+' + pagoEst.toLocaleString("es-ES") + ' R$</span></div>' +
          '<div style="font-size:11.5px;line-height:1.5;color:#f8fafc;">' +
          '<div><span style="color:#94a3b8;">📍 Origen:</span> <b>' + c.o.nombre + '</b></div>' +
          '<div><span style="color:#94a3b8;">🏁 Destino:</span> <b>' + c.d.nombre + '</b></div>' +
          '<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(250,204,21,.25);display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11px;">' +
          '<div>📏 Total: <b>' + fmtKm(distTotM) + ' km</b></div>' +
          '<div>🧭 Faltan: <b style="color:#38bdf8;">' + fmtKm(distRestM) + ' km</b></div>' +
          '<div>⏱️ Llegada: <b>~' + etaMin + ' min</b></div>' +
          '<div>💰 Pago neto: <b style="color:#4ade80;">' + pagoEst.toLocaleString("es-ES") + ' R$</b></div>' +
          '</div></div>';
      }
    }
  }, 900);
})();

(function () {
  if (new URLSearchParams(window.location.search).get("hud") !== "1") return;
  setInterval(() => {
    const inp = document.getElementById("rt-hb-ia-txt");
    const snd = document.getElementById("rt-hb-ia-send");
    if (inp && snd && !snd._ok) {
      snd._ok = 1;
      const enviar = () => {
        const q = (inp.value || "").trim();
        if (!q) return;
        inp.value = "";
        const origInp = document.querySelector("header input:not(#rt-hb-ia-txt)");
        if (origInp) {
          origInp.value = q;
          origInp.dispatchEvent(new Event("input", { bubbles: true }));
          origInp.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
        } else if (typeof window.enviarOrdenCopiloto === "function") {
          window.enviarOrdenCopiloto(q);
        }
      };
      snd.onclick = enviar;
      inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); enviar(); } };
    }
  }, 600);
})();
