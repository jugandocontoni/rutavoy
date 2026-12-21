(function () {
  localStorage.setItem("rt_modo_activo", "taxi");
  const ES_HUD = new URLSearchParams(window.location.search).get("hud") === "1";
  const _fetch = window.fetch.bind(window);

  if (ES_HUD) {
    document.title = "RUTAVOY HUD";
    setInterval(() => {
      if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD";
      localStorage.setItem("rt_hud_abierto_ts", String(Date.now()));
    }, 1500);
    window.addEventListener("beforeunload", () => localStorage.removeItem("rt_hud_abierto_ts"));
  } else {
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
  }

  const st = document.createElement("style");
  st.textContent = [
    "#rt-tx-bar{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;background:rgba(15,23,42,.96);border:1.5px solid #facc15;box-shadow:0 8px 26px rgba(0,0,0,.78);font:700 12px Segoe UI,sans-serif;color:#f8fafc;white-space:nowrap;}",
    "#rt-tx-bar button{padding:5px 11px;border-radius:999px;border:1px solid #334155;background:#111c32;color:#f8fafc;font:800 11.5px Segoe UI,sans-serif;cursor:pointer;}",
    "#rt-tx-bar .go{background:#facc15;color:#0f172a;border-color:#facc15;}",
    "#rt-tx-bar .hud{border-color:#38bdf8;color:#38bdf8;}"
  ].join("");
  document.head.appendChild(st);

  let carrera = null;
  try { carrera = JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch (_) {}
  function fmtKm(km) { return Math.max(0, Number(km || 0)).toFixed(1).replace(".", ","); }

  function getPosActual() {
    const d = (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria) ? ultimaTelemetria : null;
    if (d && d.x != null) return { x: Number(d.x), y: Number(d.z != null ? d.z : d.y), vel: Number(d.vel_kmh || d.vel || 0) };
    if (typeof miMarker !== "undefined" && miMarker && typeof latLngToEts === "function") {
      const ll = miMarker.getLatLng();
      const e = latLngToEts(ll.lat, ll.lng);
      return { x: Number(e.x), y: Number(e.y), vel: 0 };
    }
    return null;
  }

  function kmEntre(x1, y1, x2, y2) {
    if (typeof distKmEts === "function") return distKmEts(x1, y1, x2, y2);
    return Math.hypot(Number(x2) - Number(x1), Number(y2) - Number(y1)) / 1000;
  }

  function pedirCarrera() {
    const pos = getPosActual();
    if (!pos) { if (typeof toast === "function") toast("Conecta el puente para detectar tu posición en carretera.", "err"); return; }
    const lista = (typeof nodosCache !== "undefined" && Array.isArray(nodosCache)) ? nodosCache.filter((n) => n && n.x != null && n.y != null && String(n.cat || "").toUpperCase() !== "BASE") : new Array();
    if (lista.length < 2) { if (typeof toast === "function") toast("Cargando paradas del mapa..."); return; }

    let recogidas = lista.filter((n) => {
      const k = kmEntre(pos.x, pos.y, n.x, n.y);
      return k >= 1.5 && k <= 28;
    });
    if (!recogidas.length) {
      recogidas = lista.filter((n) => kmEntre(pos.x, pos.y, n.x, n.y) <= 45);
    }
    if (!recogidas.length) { if (typeof toast === "function") toast("No hay puntos de recogida cercanos en este tramo.", "err"); return; }
    const recogida = recogidas.at(Math.floor(Math.random() * recogidas.length));

    let destinos = lista.filter((n) => {
      if (n.codigo === recogida.codigo) return false;
      const k = kmEntre(recogida.x, recogida.y, n.x, n.y);
      return k >= 25 && k <= 125;
    });
    if (!destinos.length) {
      destinos = lista.filter((n) => n.codigo !== recogida.codigo && kmEntre(recogida.x, recogida.y, n.x, n.y) >= 8 && kmEntre(recogida.x, recogida.y, n.x, n.y) <= 200);
    }
    const destino = destinos.at(Math.floor(Math.random() * destinos.length));
    const distRec = kmEntre(pos.x, pos.y, recogida.x, recogida.y);
    const distViaje = kmEntre(recogida.x, recogida.y, destino.x, destino.y);
    const pago = Math.max(180, Math.round((distRec + distViaje) * 11));

    carrera = { fase: "recoger", r: recogida, o: recogida, d: destino, pago, t: Date.now() };
    localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));

    if (typeof destinoManualCod !== "undefined") {
      destinoManualCod = recogida.codigo;
      if (typeof leerSimulador === "function") leerSimulador();
    }
    if (typeof map !== "undefined" && map && typeof etsToLatLng === "function") {
      map.fitBounds(new Array(etsToLatLng(pos.x, pos.y), etsToLatLng(recogida.x, recogida.y)), { padding: new Array(70, 70) });
    }
    if (typeof toast === "function") toast("🧍 Ve a recoger al pasajero a " + recogida.nombre + " (" + fmtKm(distRec) + " km)", "ok");
    if (window.voiceCopilot && typeof window.voiceCopilot.speak === "function") {
      window.voiceCopilot.speak("Pasajero esperando en " + recogida.nombre + ", a " + fmtKm(distRec) + " kilómetros.", true);
    }
  }

  let minHud = false;
  setInterval(async () => {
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
          const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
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
        if (typeof leerSimulador === "function") leerSimulador();
      }
      const restKm = pos ? kmEntre(pos.x, pos.y, objetivo.x, objetivo.y) : kmEntre(carrera.o.x, carrera.o.y, objetivo.x, objetivo.y);

            if (infoEl && pos && restKm <= 1.5 && !document.getElementById("rt-tx-manual-step")) {
        const bm = document.createElement("button");
        bm.id = "rt-tx-manual-step";
        bm.type = "button";
        bm.className = "go";
        bm.textContent = esRecogida ? "🧍 Subir pasajero" : "💰 Entregar pasajero";
        bm.onclick = () => { carrera.t = 0; bm.remove(); };
        infoEl.insertAdjacentElement("afterend", bm);
      } else if ((!pos || restKm > 1.5) && document.getElementById("rt-tx-manual-step")) {
        document.getElementById("rt-tx-manual-step").remove();
      }
      if (esRecogida) {
        if (infoEl) infoEl.innerHTML = '🧍 Recoger en: <b style="color:#fde047">' + objetivo.nombre + '</b> · 🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(restKm) + ' km</b> · Luego → <b>' + carrera.d.nombre + '</b>';
        if (pos && restKm <= 0.65 && pos.vel < 15 && (Date.now() - carrera.t) > 6000) {
          carrera.fase = "llevar";
          carrera.t = Date.now();
          localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));
          if (typeof destinoManualCod !== "undefined") { destinoManualCod = carrera.d.codigo; if (typeof leerSimulador === "function") leerSimulador(); }
          const kmDest = Math.round(kmEntre(carrera.r.x, carrera.r.y, carrera.d.x, carrera.d.y));
          const msgVoz = "Pasajero recogido. Hay que llevarlo a " + carrera.d.nombre + ", a " + kmDest + " kilómetros, y cobrarás " + carrera.pago + " R$.";
          if (typeof toast === "function") toast("🚕 ¡Pasajero recogido! Destino: " + carrera.d.nombre + " (" + kmDest + " km · +" + carrera.pago + " R$)", "ok");
          if (window.voiceCopilot && typeof window.voiceCopilot.speak === "function") {
            window.voiceCopilot.speak(msgVoz, true);
          } else if ("speechSynthesis" in window) {
            const u = new SpeechSynthesisUtterance(msgVoz);
            u.lang = "es-ES";
            window.speechSynthesis.speak(u);
          }
        }
      } else {
        if (infoEl) infoEl.innerHTML = '🏁 Llevar a: <b>' + carrera.d.nombre + '</b> · 🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(restKm) + ' km</b> · 💰 <b style="color:#4ade80">+' + carrera.pago + ' R$</b>';
        if (pos && restKm <= 0.65 && pos.vel < 15 && (Date.now() - carrera.t) > 10000 && typeof sb !== "undefined" && typeof perfil !== "undefined" && perfil) {
          const pago = Number(carrera.pago || 200);
          const destNom = carrera.d.nombre;
          carrera = null;
          localStorage.removeItem("rt_carrera_taxi_ui");
          if (typeof destinoManualCod !== "undefined") { destinoManualCod = ""; if (typeof leerSimulador === "function") leerSimulador(); }
          const ns = Number(perfil.saldo || 0) + pago;
          await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
          perfil.saldo = ns;
          const sEl = document.getElementById("ui-saldo");
          if (sEl) sEl.textContent = ns.toLocaleString("es-ES") + " R$";
          if (typeof toast === "function") toast("💰 ¡Pasajero entregado en " + destNom + "! +" + pago + " R$", "ok");
          if (window.voiceCopilot && typeof window.voiceCopilot.speak === "function") {
            window.voiceCopilot.speak("Pasajero entregado en " + destNom + ". Has cobrado " + pago + " R$.", true);
          }
        }
      }
    } else {
      if (bCan) bCan.style.display = "none";
      if (infoEl) infoEl.textContent = "🚕 Škoda Superb · Pulsa Pedir carrera";
    }
  }, 1000);

  // 2. Adaptar TODAS las órdenes de voz y texto de "taxi" en voice_copilot.js
  function normalizarOrdenTaxi(txt) {
    let t = String(txt || "").trim();
    if (!t) return t;
    if (/pedir\s+carrera|nuevo\s+pasajero|buscar\s+pasajero|siguiente\s+carrera/i.test(t)) {
      pedirCarrera();
    }
    if (/cancelar\s+carrera|anular\s+carrera|quitar\s+carrera/i.test(t)) {
      const bc = document.getElementById("rt-tx-cancel");
      if (bc) bc.click();
    }
    if (/sigue|seguir|centra|enfoca|d[oó]nde\s+est[aá]/i.test(t) && /taxi|coche|skoda|veh[ií]culo|cami[oó]n/i.test(t)) {
      if (typeof seguirCamion !== "undefined") seguirCamion = true;
      if (typeof map !== "undefined" && map && typeof miMarker !== "undefined" && miMarker) {
        map.setView(miMarker.getLatLng(), Math.max(map.getZoom(), 7), { animate: true });
      }
    }
    return t
      .replace(/\b(al|del|el|mi|este|un)\s+(taxi|coche|skoda|škoda|veh[ií]culo)\b/gi, (_, art) => art + " camión")
      .replace(/\b(taxi|skoda|škoda)\b/gi, "camión");
  }

  setInterval(() => {
    const vc = window.voiceCopilot;
    if (vc) {
      ["handleTranscript", "processCommand", "_onCommand", "execute"].forEach((m) => {
        if (typeof vc[m] === "function" && !vc[m].__txWrapped) {
          const orig = vc[m].bind(vc);
          vc[m] = function (txt, ...args) {
            return orig(normalizarOrdenTaxi(txt), ...args);
          };
          vc[m].__txWrapped = true;
        }
      });
      if (typeof vc.speak === "function" && !vc.speak.__txWrapped) {
        const origSpk = vc.speak.bind(vc);
        vc.speak = function (txt, ...args) {
          const adaptado = String(txt || "").replace(/\bcami[oó]n\b/gi, "taxi");
          return origSpk(adaptado, ...args);
        };
        vc.speak.__txWrapped = true;
      }
    }
    const inp = document.querySelector("header input");
    if (inp && !inp.__txKeyWrapped) {
      inp.__txKeyWrapped = true;
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          inp.value = normalizarOrdenTaxi(inp.value);
        }
      }, true);
    }
  }, 800);

  // 3. Todos los iconos en cuadradito semitransparente con su letra + Paradas de Taxi (T amarillo)
  const stClean = document.createElement("style");
  stClean.textContent = [
    ".ap-cat-area, .ap-cat-taxi, .ap-cat-gas, .ap-cat-empresa, .ap-cat-taller, .ap-cat-puerto, .ap-cat-base, .ap-cat-monumento { font-size:0 !important; line-height:0 !important; border-radius:5px !important; border:1.5px solid #0f172a !important; display:flex !important; align-items:center !important; justify-content:center !important; width:19px !important; height:19px !important; box-shadow:0 2px 5px rgba(0,0,0,.6) !important; }",
    ".ap-cat-area *, .ap-cat-taxi *, .ap-cat-gas *, .ap-cat-empresa *, .ap-cat-taller *, .ap-cat-puerto *, .ap-cat-base *, .ap-cat-monumento * { display:none !important; }",
    ".ap-cat-area, .ap-cat-taxi { background:rgba(250,204,21,0.88) !important; }",
    ".ap-cat-area::before, .ap-cat-taxi::before { content:'T'; font:900 12px Segoe UI,sans-serif !important; color:#0f172a !important; }",
    ".ap-cat-gas { background:rgba(34,197,94,0.82) !important; }",
    ".ap-cat-gas::before { content:'G'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-empresa { background:rgba(59,130,246,0.82) !important; }",
    ".ap-cat-empresa::before { content:'E'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-taller { background:rgba(249,115,22,0.85) !important; }",
    ".ap-cat-taller::before { content:'R'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }",
    ".ap-cat-puerto { background:rgba(168,85,247,0.82) !important; }",
    ".ap-cat-puerto::before { content:'P'; font:900 11px Segoe UI,sans-serif !important; color:#ffffff !important; }"
  ].join("");
  document.head.appendChild(stClean);

  let capaParadasT = null, paradasTPintadas = false;
  setInterval(() => {
    // Limpiar cualquier circulito gráfico residual de gasolinera/área
    document.querySelectorAll(".leaflet-marker-icon").forEach((el) => {
      if (el.dataset.txOk) return;
      const html = el.innerHTML || "";
      if (/camion|miMarker|paneCamiones/i.test((el.className || "") + html)) return;
      if (el.querySelector("svg, img") && !el.querySelector(".ap-cat-empresa, .ap-cat-taller, .ap-cat-puerto")) {
        el.dataset.txOk = "1";
        const esGas = /gas|surtidor|fuel|verde|#22c55e|#16a34a/i.test(html);
        el.querySelectorAll("svg, img").forEach((x) => x.remove());
        el.style.cssText += ";width:19px!important;height:19px!important;border-radius:5px!important;border:1.5px solid #0f172a!important;display:flex!important;align-items:center!important;justify-content:center!important;font:900 11px Segoe UI,sans-serif!important;background:" + (esGas ? "rgba(34,197,94,0.82)" : "rgba(250,204,21,0.88)") + "!important;color:" + (esGas ? "#fff" : "#0f172a") + "!important;";
        el.textContent = esGas ? "G" : "T";
      }
    });

    // Pintar las Paradas de Taxi (T amarillo semitransparente) sobre todas las áreas/estaciones del mapa
    if (!paradasTPintadas && typeof map !== "undefined" && map && typeof L !== "undefined" && typeof nodosCache !== "undefined" && Array.isArray(nodosCache) && nodosCache.length > 50 && typeof etsToLatLng === "function") {
      paradasTPintadas = true;
      capaParadasT = L.layerGroup();
      const puestasT = new Array();
      for (const n of nodosCache) {
        const cat = String(n.cat || "").toUpperCase();
        if (cat !== "AREA" && cat !== "PARADA_TAXI") continue;
        if (n.x == null || n.y == null) continue;
        if (puestasT.some((p) => kmEntre(p.x, p.y, n.x, n.y) < 2.5)) continue;
        puestasT.push(n);
        const ll = etsToLatLng(n.x, n.y);
        const ic = L.divIcon({
          className: "",
          html: '<div title="Parada Taxi: ' + String(n.nombre || "").replace(/"/g, "") + '" style="width:19px;height:19px;border-radius:5px;background:rgba(250,204,21,0.88);color:#0f172a;font:900 12px Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;border:1.5px solid #0f172a;box-shadow:0 2px 5px rgba(0,0,0,.65);">T</div>',
          iconSize: new Array(19, 19),
          iconAnchor: new Array(9, 9)
        });
        L.marker(ll, { icon: ic, zIndexOffset: 700 }).addTo(capaParadasT).on("click", () => {
          if (typeof abrirModalNodo === "function") abrirModalNodo(n.codigo);
        });
      }
    }
  }, 1000);

  // 4. Elevar límite realista de Taxi a 130 km/h y evitar falsos avisos de teletransporte
  setInterval(() => {
    if (typeof CFG !== "undefined" && CFG) {
      CFG.realista_vel_max = 130;
    }
    if (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria) {
      ultimaTelemetria.teletransporte = false;
    }
  }, 500);

  // 5. Modo HUD limpio centrado encima del capó con Minimizar / Maximizar
  if (ES_HUD) {
    const stHud = document.createElement("style");
    stHud.textContent = [
      "#rv-chat-dock, #rv-telemetria-bar, .rv-solo-portada, #btn-soporte, #rt-btn-volver-camion { display:none !important; } header { height:34px !important; font-size:11px !important; padding:0 8px !important; }",
      "#map, .leaflet-container { position:fixed !important; top:34px !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:calc(100vh - 34px) !important; }",
      "#rt-tx-bar { bottom:8px !important; padding:5px 12px !important; font-size:11.5px !important; background:rgba(9,13,22,0.86) !important; }"
    ].join("");
    document.head.appendChild(stHud);
  }

  // 6. Evitar conflicto de micrófono entre HUD y ventana principal
  if (ES_HUD) {
    setTimeout(() => {
      const btnHf = document.getElementById("btn-handsfree");
      if (btnHf && /ON/i.test(btnHf.textContent || "")) {
        btnHf.click();
      }
    }, 1500);
  }

  // 7. Diccionario fonético e intérprete natural para voz en modo Taxi
  function corregirFoneticaTaxi(txt) {
    let t = String(txt || "").trim();
    if (!t) return t;
    // Corregir confusiones fonéticas frecuentes de Chrome en español
    if (/(sigue|seguir|centra|enfoca|mira|busca|d[oó]nde).*(taxi|tasi|taksi|coche|skoda|auto|m[ií]|veh[ií]culo)/i.test(t)) {
      if (typeof seguirCamion !== "undefined") seguirCamion = true;
      if (typeof map !== "undefined" && map && typeof miMarker !== "undefined" && miMarker) {
        map.setView(miMarker.getLatLng(), Math.max(map.getZoom(), 7), { animate: true });
      }
      return "sigue al camión";
    }
    if (/(suelta|deja\s+de\s+seguir|no\s+sigas|mapa\s+libre).*(taxi|tasi|coche|skoda|cami[oó]n)?/i.test(t)) {
      if (typeof seguirCamion !== "undefined") seguirCamion = false;
      return "suelta el camión";
    }
    if (/(pedir|pide|dame|nueva|nuevo|siguiente|buscar|busca).*(carrera|pasajero|cliente|viaje)/i.test(t)) {
      const b = document.getElementById("rt-tx-pedir");
      if (b) b.click();
      return "";
    }
    if (/(cancelar|cancela|anular|anula|quitar|quita).*(carrera|pasajero|cliente|viaje)/i.test(t)) {
      const bc = document.getElementById("rt-tx-cancel");
      if (bc) bc.click();
      return "";
    }
    return t.replace(/\b(taxi|tasi|taksi|coche|skoda|škoda)\b/gi, "camión");
  }

  setInterval(() => {
    const vc = window.voiceCopilot;
    if (vc && typeof vc.execute === "function" && !vc.execute.__smartTaxi) {
      const origExec = vc.execute.bind(vc);
      vc.execute = async function (raw, opts) {
        const fijo = corregirFoneticaTaxi(raw);
        if (!fijo) return;
        return origExec(fijo, opts);
      };
      vc.execute.__smartTaxi = true;
    }
  }, 600);

  setInterval(() => {
    const tNodes = Array.from(document.querySelectorAll(".ap-cat-area, .ap-cat-taxi"));
    const visibles = new Array();
    for (const el of tNodes) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if (visibles.some((v) => Math.hypot(v.left - r.left, v.top - r.top) < 34)) {
        el.style.setProperty("display", "none", "important");
      } else {
        el.style.setProperty("display", "flex", "important");
        visibles.push(r);
      }
    }
  }, 700);
})();
