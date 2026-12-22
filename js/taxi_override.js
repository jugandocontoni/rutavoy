(function () {
  localStorage.setItem("rt_modo_activo", "taxi");
  const ES_HUD = new URLSearchParams(window.location.search).get("hud") === "1";
  const _fetch = window.fetch.bind(window);
  // Interceptar 8765/telemetry en fetch para aplicar desgaste neto compensado antes de que app.js lo pinte
  const _fetchBase = window.fetch;
  window.fetch = async function (input, init) {
    const res = await _fetchBase.apply(this, arguments);
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (/8765\/telemetry/i.test(url) && res && res.ok) {
      try {
        const j = await res.clone().json();
        const comp = Number(localStorage.getItem("rt_dano_comp_taxi") || 0);
        const dFis = Number(j.dano_camion || j.dano || 0);
        if (dFis > 0 && dFis < comp) {
          localStorage.setItem("rt_dano_comp_taxi", String(dFis));
        }
        const neto = Math.max(0, Number((dFis - Number(localStorage.getItem("rt_dano_comp_taxi") || 0)).toFixed(1)));
        j.dano_camion = neto;
        if (j.dano != null) j.dano = neto;
        return new Response(JSON.stringify(j), { status: 200, headers: { "Content-Type": "application/json" } });
      } catch (_) {}
    }
    return res;
  };

  function aTaxi(str) {
    return String(str || "")
      .replace(/🚛/g, "🚕")
      .replace(/\bCamiones\b/g, "Taxis")
      .replace(/\bcamiones\b/g, "taxis")
      .replace(/\bCamión\b/g, "Taxi")
      .replace(/\bcamión\b/g, "taxi")
      .replace(/\bcamion\b/gi, "taxi")
      .replace(/\bremolque\b/gi, "pasajero")
      .replace(/\bmercanc[ií]a\b/gi, "pasajero")
      .replace(/\bcabina\b/gi, "habitáculo");
  }

  if ("speechSynthesis" in window && typeof window.speechSynthesis.speak === "function" && !window.speechSynthesis.speak.__rtTaxiProto) {
    const _origSpeak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = function (utt) { if (ES_HUD || !window.__rvPermitirVozTaxi) return; window.speechSynthesis.cancel(); if (utt && typeof utt.text === "string") utt.text = aTaxi(utt.text);
      
      return _origSpeak(utt);
    };
    window.speechSynthesis.speak.__rtTaxiProto = true;
  }

  if (ES_HUD) {
    document.title = "RUTAVOY HUD";
    setInterval(() => {
      if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD";
      localStorage.setItem("rt_hud_abierto_ts", String(Date.now()));
    }, 1500);
    window.addEventListener("beforeunload", () => localStorage.removeItem("rt_hud_abierto_ts"));
  } else {
    const _fetchConDano = window.fetch;
    window.fetch = function (input, init) {
      const url = typeof input === "string" ? input : (input && input.url) || "";
      if (/supabase\.co/i.test(url)) {
        const ts = Number(localStorage.getItem("rt_hud_abierto_ts") || 0);
        if (ts > 0 && (Date.now() - ts) < 6000) {
          return Promise.resolve(new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } }));
        }
      }
      return _fetchConDano(input, init);
    };
  }

  const st = document.createElement("style");
  st.textContent = [
    "#rt-tx-bar{position:fixed !important;bottom:54px !important;left:50% !important;transform:translateX(-50%) !important;z-index:2147483000 !important;display:flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(15,23,42,.96);border:1.5px solid #facc15;box-shadow:0 8px 26px rgba(0,0,0,.78);font:700 12px Segoe UI,sans-serif;color:#f8fafc;white-space:nowrap;}",
    "#rt-tx-bar button{padding:4px 10px;border-radius:999px;border:1px solid #334155;background:#111c32;color:#f8fafc;font:800 11.5px Segoe UI,sans-serif;cursor:pointer;}",
    "#rt-tx-bar .go{background:#facc15;color:#0f172a;border-color:#facc15;}",
    "#rt-tx-bar .hud{border-color:#38bdf8;color:#38bdf8;}",
    ".rt-cat-taxi, .ap-cat-area, .ap-cat-gas, .ap-cat-empresa, .ap-cat-taller, .ap-cat-puerto { font-size:0 !important; line-height:0 !important; border-radius:5px !important; border:1.5px solid #0f172a !important; display:flex !important; align-items:center !important; justify-content:center !important; width:19px !important; height:19px !important; box-shadow:0 2px 5px rgba(0,0,0,.6) !important; }",
    ".rt-cat-taxi *, .ap-cat-area *, .ap-cat-gas *, .ap-cat-empresa *, .ap-cat-taller *, .ap-cat-puerto * { display:none !important; }",
    ".rt-cat-taxi, .ap-cat-area { background:rgba(250,204,21,0.88) !important; }",
    ".rt-cat-taxi::before, .ap-cat-area::before { content:'T'; font:900 12px Segoe UI,sans-serif !important; color:#0f172a !important; }",
    ".ap-cat-gas { background:rgba(34,197,94,0.82) !important; }",
    ".ap-cat-gas::before { content:'G'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-empresa { background:rgba(59,130,246,0.82) !important; }",
    ".ap-cat-empresa::before { content:'E'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-taller { background:rgba(249,115,22,0.85) !important; }",
    ".ap-cat-taller::before { content:'R'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-puerto { background:rgba(168,85,247,0.82) !important; }",
    ".ap-cat-puerto::before { content:'P'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    (ES_HUD ? "#rv-chat-dock, .rv-solo-portada, #btn-soporte, #rt-btn-volver-camion { display:none !important; } header { height:34px !important; font-size:11px !important; padding:0 8px !important; } #map, .leaflet-container { position:fixed !important; top:34px !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:calc(100vh - 34px) !important; }" : "")
  ].join("");
  document.head.appendChild(st);
  let carrera = null;
  try { carrera = JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch (_) {}
  function fmtKm(km) { return Math.max(0, Number(km || 0)).toFixed(1).replace(".", ","); }
  function kmEntre(x1, y1, x2, y2) { return Math.hypot(Number(x2) - Number(x1), Number(y2) - Number(y1)) * 19 / 1000; }

  let litrosTaxiYa = 0, litrosTaxiInit = false, repostandoTaxi = false;
  async function cobrarRepostajeTaxi(j) {
    const litros = Number(j.litros_repostados || 0), vel = Number(j.vel_kmh || 0);
    if (!litrosTaxiInit) { litrosTaxiYa = litros; litrosTaxiInit = true; return; }
    if (litros === 0) { litrosTaxiYa = 0; return; }
    if (repostandoTaxi || litros <= litrosTaxiYa || vel <= 5) return;
    if (typeof sb === "undefined" || !sb || typeof perfil === "undefined" || !perfil) return;
    const aCobrar = Number(Math.min(80, litros - litrosTaxiYa).toFixed(2));
    let codGas = null, minD = 1.2;
    if (typeof nodosCache !== "undefined" && Array.isArray(nodosCache)) {
      nodosCache.forEach(function(n) {
        if (n && String(n.cat || "").toUpperCase() === "GASOLINERA") {
          const d = kmEntre(Number(j.x), Number(j.z != null ? j.z : j.y), Number(n.x), Number(n.y));
          if (d < minD) { minD = d; codGas = n.codigo; }
        }
      });
    }
    repostandoTaxi = true;
    try {
      const { data, error } = await sb.rpc("rt_repostar", { p_litros: aCobrar, p_nodo_codigo: codGas });
      if (!error && data && data.ok) {
        litrosTaxiYa = litros;
        if (typeof toast === "function") toast("⛽ Repostaje taxi: " + aCobrar + " L (-" + data.coste + " R$)", "warn");
        if (typeof cargarPerfil === "function") await cargarPerfil();
      } else if (typeof toast === "function") {
        toast("⚠️ Repostaje no cobrado: " + ((error && error.message) || "sin respuesta"), "err");
      }
    } finally { setTimeout(function() { repostandoTaxi = false; }, 15000); }
  }
  let telTaxiLive = null;
  setInterval(async () => {
    try {
      const r = await _fetch("http://127.0.0.1:" + "8765/telemetry", { signal: AbortSignal.timeout(800), cache: "no-store" });
      if (r && r.ok) {
        const j = await r.json();
        if (j && j.conectado && j.x != null) {
          telTaxiLive = { x: Number(j.x), y: Number(j.z != null ? j.z : j.y), vel: Number(j.vel_kmh || j.vel || 0) }; cobrarRepostajeTaxi(j);
        }
      }
    } catch (_) {}
  }, 900);

  function getPosActual() {
    if (telTaxiLive && Number.isFinite(telTaxiLive.x)) return telTaxiLive;
    const d = (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria) ? ultimaTelemetria : null;
    if (d && d.x != null) return { x: Number(d.x), y: Number(d.z != null ? d.z : d.y), vel: Number(d.vel_kmh || d.vel || 0) };
    return null;
  }

    window.rvIniciarRecogidaCercana = function () {};
  window.rtProponerRutaPorVoz = function () {};
  let _ultimoAvisoTaxiStr = "", _ultimoAvisoTaxiTs = 0;
  function hablarTaxi(msg) { if (ES_HUD) return; window.__rvPermitirVozTaxi = true; setTimeout(() => { window.__rvPermitirVozTaxi = false; }, 1200); if (window.voiceCopilot) window.voiceCopilot.muteListenUntil = Date.now() + 8000; const now = Date.now(); if (msg === _ultimoAvisoTaxiStr && (now - _ultimoAvisoTaxiTs) < 25000) return; _ultimoAvisoTaxiStr = msg; _ultimoAvisoTaxiTs = now;
    const limpio = aTaxi(msg);
    if (window.voiceCopilot && typeof window.voiceCopilot.speak === "function") {
      window.voiceCopilot.speak(limpio, true);
    } else if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(limpio);
      u.lang = "es-ES";
      window.speechSynthesis.speak(u);
    }
  }

  async function avanzarPasoTaxi() {
    if (!carrera || !carrera.d) return;
    if (carrera.fase === "recoger") {
      carrera.fase = "llevar";
      carrera.t = Date.now();
      localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));
      if (typeof destinoManualCod !== "undefined") {
        destinoManualCod = carrera.d.codigo;
        if (typeof seleccionarRutaGps === "function") seleccionarRutaGps(0);
        else if (typeof leerSimulador === "function") leerSimulador();
      }
      const pos = getPosActual();
      if (pos && typeof map !== "undefined" && map && typeof etsToLatLng === "function") {
        map.fitBounds(new Array(etsToLatLng(pos.x, pos.y), etsToLatLng(carrera.d.x, carrera.d.y)), { padding: new Array(70, 70) });
      }
      const kmDest = Math.round(kmEntre(carrera.r ? carrera.r.x : carrera.o.x, carrera.r ? carrera.r.y : carrera.o.y, carrera.d.x, carrera.d.y));
      if (typeof toast === "function") toast("🚕 ¡Pasajero recogido! Destino: " + carrera.d.nombre + " (" + kmDest + " km · +" + carrera.pago + " R$)", "ok");
      hablarTaxi("Pasajero a bordo. Sigue la ruta hacia " + carrera.d.nombre + ", a " + kmDest + " kilómetros. Cobrarás " + carrera.pago + " R$.");
    } else if (!carrera.cobrando) {
      if (carrera.proximoIntentoCobro && Date.now() < carrera.proximoIntentoCobro) return;
      carrera.cobrando = true;
      const pago = Number(carrera.pago || 200);
      const destObj = carrera.d;
      if (typeof sb === "undefined" || !sb || typeof perfil === "undefined" || !perfil) {
        carrera.cobrando = false;
        if (typeof toast === "function") toast("No se pudo cobrar: sesión no lista. Inténtalo otra vez.", "err");
        return;
      }
      const { data: cobro, error: errorPago } = await sb.rpc("rt_cobrar_carrera_taxi", { p_pago: pago, p_dest_x: Number(destObj.x), p_dest_y: Number(destObj.y), p_destino_txt: destObj.nombre || "" });

      if (errorPago || !cobro || !cobro.ok) {
        carrera.cobrando = false;
        carrera.proximoIntentoCobro = Date.now() + 15000; if (typeof toast === "function") toast("No se pudo cobrar la carrera: " + ((errorPago && errorPago.message) || "error desconocido") + ". Reintento en 15 segundos.", "err");
        return;
      }
      carrera = null;
      localStorage.removeItem("rt_carrera_taxi_ui");
      if (typeof destinoManualCod !== "undefined") {
        destinoManualCod = "";
        if (typeof leerSimulador === "function") leerSimulador();
      }
      perfil.saldo = Number(cobro.saldo);
      const sEl = document.getElementById("ui-saldo");
      if (sEl) sEl.textContent = ns.toLocaleString("es-ES") + " R$";

      const txtComision = Number(cobro.comision || 0) > 0 ? " · 🏢 Comisión parada (" + (cobro.dueno_apodo || "Dueño") + "): +" + cobro.comision + " R$" : "";
      if (typeof toast === "function") toast("💰 ¡Carrera completada en " + destObj.nombre + "! +" + pago + " R$" + txtComision, "ok");
      hablarTaxi("Pasajero entregado en " + destObj.nombre + ". Has cobrado " + pago + " R$." + (txtComision ? " Comisión abonada al dueño de la parada." : ""));
    }
  }
  function pedirCarrera() {
    const pos = getPosActual();
    if (!pos) { if (typeof toast === "function") toast("Conecta el puente para detectar tu posición en carretera.", "err"); return; }
    const lista = (typeof nodosCache !== "undefined" && Array.isArray(nodosCache)) ? nodosCache.filter((n) => n && n.x != null && n.y != null && String(n.cat || "").toUpperCase() !== "BASE") : new Array();
    if (lista.length < 2) { if (typeof toast === "function") toast("Cargando paradas del mapa..."); return; }

    let recogidas = lista.filter((n) => String(n.cat || "").toUpperCase() === "PARADA_TAXI" && kmEntre(pos.x, pos.y, n.x, n.y) <= 15).sort((a, b) => kmEntre(pos.x, pos.y, a.x, a.y) - kmEntre(pos.x, pos.y, b.x, b.y)).slice(0, 4); if (!recogidas.length) recogidas = lista.filter((n) => { const k = kmEntre(pos.x, pos.y, n.x, n.y); return k >= 0.3 && k <= 10; }).sort((a, b) => kmEntre(pos.x, pos.y, a.x, a.y) - kmEntre(pos.x, pos.y, b.x, b.y)).slice(0, 4);
    if (!recogidas.length) recogidas = lista.filter((n) => kmEntre(pos.x, pos.y, n.x, n.y) <= 25).sort((a, b) => kmEntre(pos.x, pos.y, a.x, a.y) - kmEntre(pos.x, pos.y, b.x, b.y)).slice(0, 2);
    if (!recogidas.length) { if (typeof toast === "function") toast("No hay puntos de recogida cercanos en este tramo.", "err"); return; }
    const recogida = recogidas.at(Math.floor(Math.random() * recogidas.length));

    let destinos = lista.filter((n) => n.codigo !== recogida.codigo && kmEntre(recogida.x, recogida.y, n.x, n.y) >= 70 && kmEntre(recogida.x, recogida.y, n.x, n.y) <= 150);
    if (!destinos.length) destinos = lista.filter((n) => n.codigo !== recogida.codigo && kmEntre(recogida.x, recogida.y, n.x, n.y) >= 40 && kmEntre(recogida.x, recogida.y, n.x, n.y) <= 220);
    if (!destinos.length) { if (typeof toast === "function") toast("No hay destinos de carrera en esta zona. Avanza un poco y vuelve a pedir.", "err"); return; } const destino = destinos.at(Math.floor(Math.random() * destinos.length));
    const distRec = kmEntre(pos.x, pos.y, recogida.x, recogida.y);
    const distViaje = kmEntre(recogida.x, recogida.y, destino.x, destino.y);
    const pago = Math.max(180, Math.round((distRec + distViaje) * 11));

    carrera = { fase: "recoger", r: recogida, o: recogida, d: destino, pago, t: Date.now() };
    localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));

    if (typeof destinoManualCod !== "undefined") {
      destinoManualCod = recogida.codigo;
      if (typeof seleccionarRutaGps === "function") seleccionarRutaGps(0);
      else if (typeof leerSimulador === "function") leerSimulador();
    }
    if (typeof map !== "undefined" && map && typeof etsToLatLng === "function") {
      map.fitBounds(new Array(etsToLatLng(pos.x, pos.y), etsToLatLng(recogida.x, recogida.y)), { padding: new Array(70, 70) });
    }
    if (typeof toast === "function") toast("🧍 Ve a recoger al pasajero a " + recogida.nombre + " (" + fmtKm(distRec) + " km)", "ok");
    hablarTaxi("Pasajero esperando en " + recogida.nombre + ", a " + fmtKm(distRec) + " kilómetros.");
  }

  let minHud = false, danoCompensadoTaxi = Number(localStorage.getItem("rt_dano_comp_taxi") || 0), saldoPrevioTaxi = null; if (danoCompensadoTaxi === 0) { _fetch("http://127.0.0.1:" + "8765/telemetry").then(r => r.json()).then(j => { if (j && Number(j.dano_camion || 0) > 0) { danoCompensadoTaxi = Number(j.dano_camion); localStorage.setItem("rt_dano_comp_taxi", String(danoCompensadoTaxi)); } }).catch(() => {}); }

  setInterval(async () => {
    if (typeof CFG !== "undefined" && CFG) CFG.realista_vel_max = 130; window.rvIniciarRecogidaCercana = function () {}; window.rtProponerRutaPorVoz = function () {};

    if (typeof perfil !== "undefined" && perfil && perfil.saldo != null) {
      const sAct = Number(perfil.saldo);
      if (saldoPrevioTaxi !== null && sAct < saldoPrevioTaxi) {
        const dFisico = Number((typeof ultimaTelemetria !== "undefined" && ultimaTelemetria && (ultimaTelemetria.dano_camion || ultimaTelemetria.dano)) || 0);
        if (dFisico > 0) { danoCompensadoTaxi = dFisico; localStorage.setItem("rt_dano_comp_taxi", String(dFisico)); }
      }
      saldoPrevioTaxi = sAct;
    }
    if (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria) {
      ultimaTelemetria.teletransporte = false;
      const dFisico = Number(ultimaTelemetria.dano_camion || ultimaTelemetria.dano || 0);
      if (dFisico < danoCompensadoTaxi) { danoCompensadoTaxi = dFisico; localStorage.setItem("rt_dano_comp_taxi", String(dFisico)); }
      const dNeto = Math.max(0, Number((dFisico - danoCompensadoTaxi).toFixed(1)));
      if (ultimaTelemetria.dano_camion != null) ultimaTelemetria.dano_camion = dNeto;
      if (ultimaTelemetria.dano != null) ultimaTelemetria.dano = dNeto;
    }
    if (typeof window.toast === "function" && !window.toast.__txT) {
      const ot = window.toast;
      window.toast = function (m, tp) { return ot(aTaxi(m), tp); };
      window.toast.__txT = true;
    }
    if (window.voiceCopilot && typeof window.voiceCopilot.speak === "function" && !window.voiceCopilot.speak.__txV) {
      const ovs = window.voiceCopilot.speak.bind(window.voiceCopilot);
      window.voiceCopilot.speak = function (m, f) { return ovs(aTaxi(m), f); };
      window.voiceCopilot.speak.__txV = true;
    }

    document.querySelectorAll(".leaflet-paneCamiones-pane .leaflet-marker-icon").forEach((el) => {
      if (!el.dataset.txCarIcon) {
        el.dataset.txCarIcon = "1";
        el.innerHTML = '<div style="width:28px;height:28px;border-radius:50%;background:#facc15;border:2px solid #0f172a;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 0 12px #facc15;">🚕</div>';
      }
    });

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const p = node.parentElement;
      if (!p || p.id === "rt-btn-volver-camion" || p.closest("#rt-btn-volver-camion")) continue;
      if (/cami[oó]n|🚛/i.test(node.nodeValue)) {
        node.nodeValue = aTaxi(node.nodeValue);
      }
    }

    const camEl = document.getElementById("ui-camion");
    if (camEl && camEl.textContent !== "Škoda Superb (Taxi)") camEl.textContent = "Škoda Superb (Taxi)";

    if (!document.getElementById("rt-btn-volver-camion")) {
      const hd = document.querySelector("header");
      if (hd) {
        const bc = document.createElement("button");
        bc.id = "rt-btn-volver-camion";
        bc.type = "button";
        bc.textContent = "🚛 Camión";
        bc.style.cssText = "padding:3px 9px;border-radius:7px;border:1px solid #38bdf8;background:#111c32;color:#38bdf8;font:800 11px Segoe UI,sans-serif;cursor:pointer;";
        bc.onclick = () => { localStorage.setItem("rt_modo_activo", "camion"); window.location.href = "index.html?modo=camion"; };
        hd.appendChild(bc);
      }
    }

    let bar = document.getElementById("rt-tx-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "rt-tx-bar";
      bar.innerHTML =
        '<span id="rt-tx-info">🚕 Škoda Superb · Listo</span>' +
        '<button type="button" class="go" id="rt-tx-pedir">🚕 Pedir carrera</button>' +
        '<button type="button" id="rt-tx-cancel" style="display:none;border-color:#ef4444;color:#fca5a5">✖ Cancelar</button>' +
        '<button type="button" class="hud" id="rt-tx-hud">' + (ES_HUD ? '🔽 Minimizar' : '🪟 Abrir HUD') + '</button>';
      document.body.appendChild(bar);
      bar.querySelector("#rt-tx-pedir").onclick = pedirCarrera;
      bar.querySelector("#rt-tx-cancel").onclick = () => {
        carrera = null;
        localStorage.removeItem("rt_carrera_taxi_ui");
        if (typeof destinoManualCod !== "undefined") { destinoManualCod = ""; if (typeof leerSimulador === "function") leerSimulador(); }
      };
      bar.querySelector("#rt-tx-hud").onclick = () => {
        if (!ES_HUD) {
          try { window.location.href = "rutavoy-hud://abrir"; } catch (_) {}
        } else {
          minHud = !minHud;
          bar.querySelector("#rt-tx-hud").textContent = minHud ? "🔼 Maximizar" : "🔽 Minimizar";
          try {
            const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
            const h = minHud ? 155 : 310;
            window.resizeTo(760, h);
            window.moveTo(Math.round((sw - 760) / 2), Math.round(sh - h - 8));
            setTimeout(() => { if (typeof map !== "undefined" && map) map.invalidateSize(); }, 120);
          } catch (_) {}
        }
      };
    }

    const infoEl = document.getElementById("rt-tx-info");
    const bCan = document.getElementById("rt-tx-cancel");
    if (carrera && carrera.d) {
      if (bCan) bCan.style.display = "inline-block";
      const pos = getPosActual();
      const esRecogida = carrera.fase === "recoger" && carrera.r;
      const objetivo = esRecogida ? carrera.r : carrera.d;

      if (typeof destinoManualCod !== "undefined" && destinoManualCod !== objetivo.codigo) {
        destinoManualCod = objetivo.codigo;
        if (typeof seleccionarRutaGps === "function") seleccionarRutaGps(0);
        else if (typeof leerSimulador === "function") leerSimulador();
      }
      const restKm = pos ? kmEntre(pos.x, pos.y, objetivo.x, objetivo.y) : kmEntre(carrera.o.x, carrera.o.y, objetivo.x, objetivo.y);

      let bm = document.getElementById("rt-tx-manual-step");
      if (!bm && infoEl) {
        bm = document.createElement("button");
        bm.id = "rt-tx-manual-step";
        bm.type = "button";
        bm.className = "go";
        bm.onclick = avanzarPasoTaxi;
        infoEl.insertAdjacentElement("afterend", bm);
      }
      if (bm) bm.textContent = esRecogida ? "🧍 Subir pasajero" : "💰 Entregar pasajero";

      if (esRecogida) {
        if (infoEl) infoEl.innerHTML = '🧍 Recoger en: <b style="color:#fde047">' + objetivo.nombre + '</b> · 🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(restKm) + ' km en línea recta</b> · Destino: <b>' + carrera.d.nombre + '</b>';
        if (pos && restKm <= 0.85 && pos.vel < 30 && (Date.now() - carrera.t) > 3000) await avanzarPasoTaxi();
      } else {
        if (infoEl) infoEl.innerHTML = '🏁 Llevar a: <b>' + carrera.d.nombre + '</b> · 🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(restKm) + ' km en línea recta</b> · 💰 <b style="color:#4ade80">+' + carrera.pago + ' R$</b>';
        if (pos && restKm <= 0.85 && pos.vel < 30 && (Date.now() - carrera.t) > 5000) await avanzarPasoTaxi();
      }
    } else {
      if (bCan) bCan.style.display = "none";
      const bmOld = document.getElementById("rt-tx-manual-step");
      if (bmOld) bmOld.remove();
      if (infoEl) infoEl.textContent = "🚕 Škoda Superb · Pulsa Pedir carrera";
    }
  }, 500);

  document.addEventListener("click", async (e) => {
    const btn = e.target && e.target.closest("button");
    if (!btn || !/reparar/i.test(btn.textContent || "")) return;
    try {
      const r = await _fetch("http://127.0.0.1:" + "8765/telemetry", { cache: "no-store" });
      if (r && r.ok) {
        const j = await r.json();
        const dFis = Number(j.dano_camion || j.dano || 0);
        if (dFis > 0) {
          danoCompensadoTaxi = dFis;
          localStorage.setItem("rt_dano_comp_taxi", String(dFis));
        }
      }
      if (typeof sb !== "undefined" && typeof perfil !== "undefined" && perfil) {
        await sb.from("rt_pilotos").update({ desgaste: 0 }).eq("id", perfil.id);
        perfil.desgaste = 0;
      }
    } catch (_) {}
  }, true);
})();
