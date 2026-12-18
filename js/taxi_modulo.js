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
  let modo = localStorage.getItem("rt_modo_activo") || "camion";
  let npc = null, carrera = null, ultVeh = null, capaC = null, soloT = false;
  const elegir = (l) => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y));
  const getSb = () => window.sb || window.supabaseClient || null;
  const getPid = () => (window.perfil && window.perfil.id) || null;
  const getMapa = () => (typeof window.map !== "undefined" && window.map && window.map.addLayer ? window.map : null);
  const aLL = (x, y) => (typeof window.etsToLatLng === "function" ? window.etsToLatLng(+x, +y) : window.ets2ToLatLng(+x, +y));
  const icoTaxi = (dst) => window.L.divIcon({ className: "", html: '<div class="ap-badge rt-cat-taxi' + (dst ? " rt-cat-taxi-dst" : "") + '" style="width:22px;height:22px;font-size:13px;">T</div>', iconSize: window.L.point(22, 22), iconAnchor: window.L.point(11, 11) });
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
    else { carrera = null; const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; }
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
    carrera = { o: o, d: d, t: Date.now() };
    if (mp && window.L) {
      if (capaC) mp.removeLayer(capaC);
      capaC = window.L.layerGroup([
        window.L.marker(aLL(o.x, o.y), { icon: icoTaxi(false), zIndexOffset: 2600 }).bindTooltip("ORIGEN: " + o.nombre, { permanent: true }),
        window.L.marker(aLL(d.x, d.y), { icon: icoTaxi(true), zIndexOffset: 2600 }).bindTooltip("DESTINO: " + d.nombre, { permanent: true })
      ]).addTo(mp);
    }
    await sb.from("rt_taxi_carreras").insert({ piloto_id: pid, parada_origen_codigo: o.codigo, parada_destino_codigo: d.codigo, pasajero_nombre: npc.n, pasajero_humor: npc.h, usa_gemini: Boolean(claveGemini()), km_gps: km, pago_base: pago, estado: "activa" });
    show(o.nombre + " -> " + d.nombre + " (" + km + " km · +" + pago + " R$)");
  }
  setInterval(async () => {
    const sb = getSb();
    if (sb && sb.rpc && !sb.__bt) { const r = sb.rpc.bind(sb); sb.rpc = (f, a) => (modo === "taxi" && /entrega|viaje|liquidar|cobrar/i.test(String(f)) && !/taxi/i.test(String(f)) ? Promise.resolve({ data: null, error: null }) : r(f, a)); sb.__bt = 1; }
    try { const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json()); if (tel && tel.conectado) { const det = /skoda superb|scout/i.test(String(tel.camion || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? "taxi" : "camion"; if (det !== ultVeh) { ultVeh = det; if (det !== modo) setModo(det); } if (carrera && modo === "taxi" && dist({ x: tel.x, y: tel.z }, carrera.d) <= RADIO_M && Number(tel.vel_kmh || 0) < 3 && Date.now() - carrera.t > 15000) { carrera = null; const mp = getMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; if (sb && getPid()) await sb.from("rt_taxi_carreras").update({ estado: "completada", completada_en: new Date().toISOString() }).eq("piloto_id", getPid()).eq("estado", "activa"); show(await fraseNpc("llegada")); } } } catch (_) {}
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

  async function abrirFichaParada(el) {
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
    const precio = Number(p.precio || 15000);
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
    const t = e.target && e.target.closest && e.target.closest(".rt-cat-taxi");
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
    if (!hit) return;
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
    const precio = Number(p.precio || 15000);
    const estado = p.dueno_id ? (String(p.dueno_id) === String(pid) ? "Tuya" : "Ocupada") : "Libre";
    box.innerHTML = '<div style="font-weight:800;color:#facc15;margin-bottom:4px;">Parada de Taxi (T)</div><div><b>' + p.nombre + "</b><br>País: " + (p.pais || "-") + "<br>Estado: <b>" + estado + "</b><br>Precio: <b>" + precio.toLocaleString("es-ES") + " R$</b></div>";

    if (!p.dueno_id && pid) {
      const btn = document.createElement("button");
      btn.textContent = "Comprar parada";
      btn.style.cssText = "margin-top:8px;margin-right:6px;padding:5px 10px;border:0;border-radius:6px;background:#facc15;color:#0f172a;font-weight:800;cursor:pointer;font-size:11px;";
      btn.onclick = async () => {
        btn.disabled = true;
        const { data, error } = await sb.rpc("rt_comprar_parada_taxi", { p_codigo: p.codigo });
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
        el.textContent = "Vehículo: Škoda Superb (TAXI)";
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
        el.innerHTML = 'Vehículo: <b style="color:#facc15">Škoda Superb (TAXI)</b>';
      } else if (!enTaxi && el.dataset && el.dataset.rtOrigCab) {
        el.innerHTML = el.dataset.rtOrigCab;
        delete el.dataset.rtOrigCab;
      }
    });
  }, 900);
})();
