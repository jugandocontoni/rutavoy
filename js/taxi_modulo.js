(function () {
  const PUENTE = "http://localhost:8765";
  const ESCALA = 19;
  const RADIO = 45;
  const G_HOST = "https://googleapis.com";
  const NOMBRES = ["Carmen", "Antonio", "Lucía", "Manuel", "Sofía", "João", "Lucas", "Giulia"];
  const HUMORES = ["alegre", "rimador", "con_prisa", "tranquilo"];
  const BANCO = {
    saludo: ["¡Buenas! Si llegamos sin botar, te dejo reseña de altar.", "Qué lujo de taxi: ni en el AVE se va tan fino."],
    frenazo: ["¡Uy, que casi saludo al parabrisas sin pagar peaje!", "Tranquilo, jefe, que el cinturón también hace ejercicio."],
    lluvia: ["Con esta lluvia en la luna, tu volante vale una fortuna.", "Día gris en carretera, buena charla y marcha entera."],
    frontera: ["Cambiamos de país y de acento, pero el taxímetro sigue contento."],
    llegada: ["Clavado en la parada, ni un rasguño en la fachada. ¡Gracias!", "¡Llegamos! Cinco estrellas y un café bien cargado."]
  };
  let modo = localStorage.getItem("rt_modo_activo") || "camion";
  let npc = null, carrera = null, ultVeh = null, capaC = null, capaF = null, soloT = false, voz = null;
  const elegir = (l) => l.at(Math.floor(Math.random() * l.length));
  const dist = (a, b) => Math.hypot(Number(a.x) - Number(b.x), Number(a.y) - Number(b.y));
  const getSb = () => window.sb || window.supabaseClient || null;
  const getPid = () => (window.perfil && window.perfil.id) || null;
  const st = document.createElement("style");
  st.textContent = ".rt-parada-taxi-cuadrada,.rt-t{border-radius:4px!important;background:#0f172a!important;color:#facc15!important;border:2px solid #facc15!important;font:900 13px/18px Segoe UI,sans-serif!important;text-align:center!important;}.rt-td{background:#facc15!important;color:#0f172a!important;}";
  document.head.appendChild(st);
  const buscarMapa = () => window.__rvMapa || Object.values(window).find((v) => v && v.addLayer && v.getPane) || null;
  const aLL = (m, x, y) => window.ets2ToLatLng ? window.ets2ToLatLng(+x, +y) : m.unproject(window.L.point(+x, +y), 6);
  const icoT = (d) => window.L.divIcon({ className: "", html: '<div class="rt-t' + (d ? " rt-td" : "") + '" style="width:24px;height:24px;line-height:20px;">T</div>', iconSize: window.L.point(24, 24), iconAnchor: window.L.point(12, 12) });
  const keyGem = () => localStorage.getItem("rv_gemini_pausada") === "1" ? "" : (window.GEMINI_API_KEY || Object.keys(localStorage).map((k) => String(localStorage.getItem(k) || "").trim()).find((v) => /^(AQ\.|AIza)/.test(v)) || "");
  const spk = window.speechSynthesis ? window.speechSynthesis.speak.bind(window.speechSynthesis) : null;
  if (spk) window.speechSynthesis.speak = (u) => (modo === "taxi" && (!u || !u.__t)) ? undefined : spk(u);
  const hablar = (t) => { if (!t || !spk || modo !== "taxi") return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/->/g, " a ").replace(/R\$/g, " R dólares ")); u.__t = true; u.lang = "es-ES"; spk(u); };
  let show = () => {}, draw = () => {};
  async function frase(ev) {
    if (!npc) npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    const k = keyGem();
    if (k) { try { const r = await fetch(G_HOST + "/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(k), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: "Pasajero NPC " + npc.n + " (" + npc.h + ") en taxi ETS2, evento " + ev + ". Una frase corta en español con chiste o rima." }] }] }) }); const j = await r.json(); const s = j.candidates.at(0).content.parts.at(0).text; if (s) return npc.n + ": " + s.trim().slice(0, 145); } catch (_) {} }
    return npc.n + ": " + elegir(BANCO[ev] || BANCO.saludo);
  }
  async function setModo(m) {
    modo = m; localStorage.setItem("rt_modo_activo", m);
    if (m === "taxi") try { localStorage.removeItem("rt_contrato_activo"); } catch (_) {}
    else { carrera = null; const mp = buscarMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; }
    draw();
    const sb = getSb(), pid = getPid();
    if (sb && pid) try { await sb.from("rt_pilotos").update({ modo_activo: m }).eq("id", pid); } catch (_) {}
    if (m === "taxi") { npc = { n: elegir(NOMBRES), h: elegir(HUMORES) }; show(await frase("saludo")); }
  }
  async function pedir() {
    const sb = getSb(), pid = getPid(), mp = buscarMapa();
    if (!sb || !pid) return show("Inicia sesión primero.");
    const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json());
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y").eq("cat", "PARADA_TAXI");
    if (!data || data.length < 2) return show("Sin paradas PARADA_TAXI.");
    const pos = { x: tel.x, y: tel.z };
    const ord = data.slice().sort((a, b) => dist(pos, a) - dist(pos, b));
    const o = ord.at(0);
    const ck = ord.slice(1).map((p) => ({ p, km: dist(o, p) * ESCALA / 1000 }));
    const rg = ck.filter((x) => x.km >= 50 && x.km <= 100).map((x) => x.p);
    const d = elegir(rg.length ? rg : ck.sort((a, b) => Math.abs(a.km - 75) - Math.abs(b.km - 75)).slice(0, 3).map((x) => x.p));
    const km = Math.round(dist(o, d) * ESCALA / 100) / 10;
    const { data: cfg } = await sb.from("rt_config").select("*").eq("id", 1).maybeSingle();
    const pago = Math.round(Number((cfg && cfg.tarifa_fija) || 250) + km * Number((cfg && (cfg.tarifa_km || cfg.tarifa_por_km)) || 12));
    npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    carrera = { o, d, t: Date.now() };
    if (mp && window.L) { if (capaC) mp.removeLayer(capaC); capaC = window.L.layerGroup([window.L.marker(aLL(mp, o.x, o.y), { icon: icoT(0), zIndexOffset: 2600 }).bindTooltip("ORIGEN: " + o.nombre, { permanent: true }), window.L.marker(aLL(mp, d.x, d.y), { icon: icoT(1), zIndexOffset: 2600 }).bindTooltip("DESTINO: " + d.nombre, { permanent: true })]).addTo(mp); }
    await sb.from("rt_taxi_carreras").insert({ piloto_id: pid, parada_origen_codigo: o.codigo, parada_destino_codigo: d.codigo, pasajero_nombre: npc.n, pasajero_humor: npc.h, usa_gemini: Boolean(keyGem()), km_gps: km, pago_base: pago, estado: "activa" });
    show(o.nombre + " -> " + d.nombre + " (" + km + " km · +" + pago + " R$)");
  }
  setInterval(async () => {
    const sb = getSb();
    if (sb && sb.rpc && !sb.__bt) { const r = sb.rpc.bind(sb); sb.rpc = (f, a) => (modo === "taxi" && /entrega|viaje|liquidar|cobrar/i.test(String(f)) && !/taxi/i.test(String(f))) ? Promise.resolve({ data: null, error: null }) : r(f, a); sb.__bt = 1; }
    try { const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json()); if (tel && tel.conectado) { const det = /skoda superb|scout/i.test(String(tel.camion || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? "taxi" : "camion"; if (det !== ultVeh) { ultVeh = det; if (det !== modo) setModo(det); } if (carrera && modo === "taxi" && dist({ x: tel.x, y: tel.z }, carrera.d) <= RADIO && Number(tel.vel_kmh || 0) < 3 && Date.now() - carrera.t > 15000) { const fin = carrera; carrera = null; const mp = buscarMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; if (sb && getPid()) await sb.from("rt_taxi_carreras").update({ estado: "completada", completada_en: new Date().toISOString() }).eq("piloto_id", getPid()).eq("estado", "activa"); show(await frase("llegada")); } } } catch (_) {}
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
      bm.onclick = () => setModo(modo === "taxi" ? "camion" : "taxi"); bc.onclick = pedir; bn.onclick = async () => show(await frase(elegir(["saludo", "frenazo", "lluvia", "frontera", "llegada"])));
      draw(); f.append(bm, bc, bn); w.append(g, f); document.body.appendChild(w);
    }
    if (!document.getElementById("rt-opt-parada-taxi")) {
      const bi = Array.from(document.querySelectorAll("button")).find((b) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test(b.textContent || ""));
      if (bi && bi.parentElement) {
        const bt = document.createElement("button"); bt.id = "rt-opt-parada-taxi"; bt.textContent = "T PARADA TAXI";
        bt.style.cssText = "padding:7px 11px;margin-left:6px;border:2px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
        bt.onclick = async (e) => { e.stopPropagation(); const mp = buscarMapa(), sb = getSb(); if (!mp || !sb) return; soloT = !soloT; window.__rvSoloParadaTaxi = soloT; if (capaF) { mp.removeLayer(capaF); capaF = null; } if (soloT) { const { data } = await sb.from("rt_nodos").select("nombre,pais,x,y").eq("cat", "PARADA_TAXI"); capaF = window.L.layerGroup((data || []).map((p) => window.L.marker(aLL(mp, p.x, p.y), { icon: icoT(0), zIndexOffset: 2400 }).bindTooltip(p.nombre))).addTo(mp); bt.textContent = "T PARADA TAXI (" + (data || []).length + ")"; } else bt.textContent = "T PARADA TAXI"; try { mp.fire("moveend"); } catch (_) {} };
        bi.parentElement.appendChild(bt);
      }
    }
  }, 600);
})();
  const buscarMapa = () => window.__rvMapa || Object.values(window).find((v) => v && v.addLayer && v.getPane) || null;
  const aLL = (m, x, y) => window.ets2ToLatLng ? window.ets2ToLatLng(+x, +y) : m.unproject(window.L.point(+x, +y), 6);
  const icoT = (d) => window.L.divIcon({ className: "", html: '<div class="rt-t' + (d ? " rt-td" : "") + '" style="width:24px;height:24px;line-height:20px;">T</div>', iconSize: window.L.point(24, 24), iconAnchor: window.L.point(12, 12) });
  const keyGem = () => localStorage.getItem("rv_gemini_pausada") === "1" ? "" : (window.GEMINI_API_KEY || Object.keys(localStorage).map((k) => String(localStorage.getItem(k) || "").trim()).find((v) => /^(AQ\.|AIza)/.test(v)) || "");
  const spk = window.speechSynthesis ? window.speechSynthesis.speak.bind(window.speechSynthesis) : null;
  if (spk) window.speechSynthesis.speak = (u) => (modo === "taxi" && (!u || !u.__t)) ? undefined : spk(u);
  const hablar = (t) => { if (!t || !spk || modo !== "taxi") return; window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/->/g, " a ").replace(/R\$/g, " R dólares ")); u.__t = true; u.lang = "es-ES"; spk(u); };
  let show = () => {}, draw = () => {};
  async function frase(ev) {
    if (!npc) npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    const k = keyGem();
    if (k) { try { const r = await fetch(G_HOST + "/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(k), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: "Pasajero NPC " + npc.n + " (" + npc.h + ") en taxi ETS2, evento " + ev + ". Una frase corta en español con chiste o rima." }] }] }) }); const j = await r.json(); const s = j.candidates.at(0).content.parts.at(0).text; if (s) return npc.n + ": " + s.trim().slice(0, 145); } catch (_) {} }
    return npc.n + ": " + elegir(BANCO[ev] || BANCO.saludo);
  }
  async function setModo(m) {
    modo = m; localStorage.setItem("rt_modo_activo", m);
    if (m === "taxi") try { localStorage.removeItem("rt_contrato_activo"); } catch (_) {}
    else { carrera = null; const mp = buscarMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; }
    draw();
    const sb = getSb(), pid = getPid();
    if (sb && pid) try { await sb.from("rt_pilotos").update({ modo_activo: m }).eq("id", pid); } catch (_) {}
    if (m === "taxi") { npc = { n: elegir(NOMBRES), h: elegir(HUMORES) }; show(await frase("saludo")); }
  }
  async function pedir() {
    const sb = getSb(), pid = getPid(), mp = buscarMapa();
    if (!sb || !pid) return show("Inicia sesión primero.");
    const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json());
    const { data } = await sb.from("rt_nodos").select("codigo,nombre,pais,x,y").eq("cat", "PARADA_TAXI");
    if (!data || data.length < 2) return show("Sin paradas PARADA_TAXI.");
    const pos = { x: tel.x, y: tel.z };
    const ord = data.slice().sort((a, b) => dist(pos, a) - dist(pos, b));
    const o = ord.at(0);
    const ck = ord.slice(1).map((p) => ({ p, km: dist(o, p) * ESCALA / 1000 }));
    const rg = ck.filter((x) => x.km >= 50 && x.km <= 100).map((x) => x.p);
    const d = elegir(rg.length ? rg : ck.sort((a, b) => Math.abs(a.km - 75) - Math.abs(b.km - 75)).slice(0, 3).map((x) => x.p));
    const km = Math.round(dist(o, d) * ESCALA / 100) / 10;
    const { data: cfg } = await sb.from("rt_config").select("*").eq("id", 1).maybeSingle();
    const pago = Math.round(Number((cfg && cfg.tarifa_fija) || 250) + km * Number((cfg && (cfg.tarifa_km || cfg.tarifa_por_km)) || 12));
    npc = { n: elegir(NOMBRES), h: elegir(HUMORES) };
    carrera = { o, d, t: Date.now() };
    if (mp && window.L) { if (capaC) mp.removeLayer(capaC); capaC = window.L.layerGroup([window.L.marker(aLL(mp, o.x, o.y), { icon: icoT(0), zIndexOffset: 2600 }).bindTooltip("ORIGEN: " + o.nombre, { permanent: true }), window.L.marker(aLL(mp, d.x, d.y), { icon: icoT(1), zIndexOffset: 2600 }).bindTooltip("DESTINO: " + d.nombre, { permanent: true })]).addTo(mp); }
    await sb.from("rt_taxi_carreras").insert({ piloto_id: pid, parada_origen_codigo: o.codigo, parada_destino_codigo: d.codigo, pasajero_nombre: npc.n, pasajero_humor: npc.h, usa_gemini: Boolean(keyGem()), km_gps: km, pago_base: pago, estado: "activa" });
    show(o.nombre + " -> " + d.nombre + " (" + km + " km · +" + pago + " R$)");
  }
  setInterval(async () => {
    const sb = getSb();
    if (sb && sb.rpc && !sb.__bt) { const r = sb.rpc.bind(sb); sb.rpc = (f, a) => (modo === "taxi" && /entrega|viaje|liquidar|cobrar/i.test(String(f)) && !/taxi/i.test(String(f))) ? Promise.resolve({ data: null, error: null }) : r(f, a); sb.__bt = 1; }
    try { const tel = await fetch(PUENTE + "/telemetry").then((r) => r.json()); if (tel && tel.conectado) { const det = /skoda superb|scout/i.test(String(tel.camion || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? "taxi" : "camion"; if (det !== ultVeh) { ultVeh = det; if (det !== modo) setModo(det); } if (carrera && modo === "taxi" && dist({ x: tel.x, y: tel.z }, carrera.d) <= RADIO && Number(tel.vel_kmh || 0) < 3 && Date.now() - carrera.t > 15000) { const fin = carrera; carrera = null; const mp = buscarMapa(); if (mp && capaC) mp.removeLayer(capaC); capaC = null; if (sb && getPid()) await sb.from("rt_taxi_carreras").update({ estado: "completada", completada_en: new Date().toISOString() }).eq("piloto_id", getPid()).eq("estado", "activa"); show(await frase("llegada")); } } } catch (_) {}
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
      bm.onclick = () => setModo(modo === "taxi" ? "camion" : "taxi"); bc.onclick = pedir; bn.onclick = async () => show(await frase(elegir(["saludo", "frenazo", "lluvia", "frontera", "llegada"])));
      draw(); f.append(bm, bc, bn); w.append(g, f); document.body.appendChild(w);
    }
    if (!document.getElementById("rt-opt-parada-taxi")) {
      const bi = Array.from(document.querySelectorAll("button")).find((b) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test(b.textContent || ""));
      if (bi && bi.parentElement) {
        const bt = document.createElement("button"); bt.id = "rt-opt-parada-taxi"; bt.textContent = "T PARADA TAXI";
        bt.style.cssText = "padding:7px 11px;margin-left:6px;border:2px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
        bt.onclick = async (e) => { e.stopPropagation(); const mp = buscarMapa(), sb = getSb(); if (!mp || !sb) return; soloT = !soloT; window.__rvSoloParadaTaxi = soloT; if (capaF) { mp.removeLayer(capaF); capaF = null; } if (soloT) { const { data } = await sb.from("rt_nodos").select("nombre,pais,x,y").eq("cat", "PARADA_TAXI"); capaF = window.L.layerGroup((data || []).map((p) => window.L.marker(aLL(mp, p.x, p.y), { icon: icoT(0), zIndexOffset: 2400 }).bindTooltip(p.nombre))).addTo(mp); bt.textContent = "T PARADA TAXI (" + (data || []).length + ")"; } else bt.textContent = "T PARADA TAXI"; try { mp.fire("moveend"); } catch (_) {} };
        bi.parentElement.appendChild(bt);
      }
    }
  }, 600);
}
})();
