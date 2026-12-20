(function () {
  const SB_URL = "https://" + "dbpfmdxmssiwlcacctec" + ".supabase.co";
  const SB_KEY = "sb_publishable_EvCwe5H5O0okTMO-eiyXxw_-E1vWdx5";
  const PUENTE = "http://127.0.0.1:8765";
  const ES_HUD = new URLSearchParams(window.location.search).get("hud") === "1";

  if (ES_HUD) {
    document.body.classList.add("es-hud");
    document.title = "RUTAVOY HUD";
    setInterval(() => {
      if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD";
      localStorage.setItem("rt_hud_abierto_ts", String(Date.now()));
    }, 1500);
    window.addEventListener("beforeunload", () => localStorage.removeItem("rt_hud_abierto_ts"));
  }

  const sb = window.supabase.createClient(SB_URL, SB_KEY);
  let perfil = null, paradas = new Array(), carrera = null, tel = null, seguirGps = true, manosLibres = false, recVoz = null;

  const TILE = { x1: -94621.8047, x2: 68698.48, y1: -75039.13, y2: 88281.15 };
  function etsToLatLng(x, y) { const nx = Number(x), ny = Number(y); if (!Number.isFinite(nx) || !Number.isFinite(ny)) return null;
    const lng = ((Number(x) - TILE.x1) / (TILE.x2 - TILE.x1)) * 256;
    const lat = -((Number(y) - TILE.y1) / (TILE.y2 - TILE.y1)) * 256;
    return new Array(lat, lng);
  }
  function fmtKm(m) { return (Math.max(0, Number(m || 0)) / 1000).toFixed(1).replace(".", ","); }
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.display = "none"; }, 5000);
  }
  function hablar(txt) {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = "es-ES";
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  const map = L.map("map", { crs: L.CRS.Simple, minZoom: 1, maxZoom: 8, maxBounds: new Array(new Array(-256, 0), new Array(0, 256)), maxBoundsViscosity: 1.0, zoomControl: true }).setView(new Array(-165, 115), 4);
  L.tileLayer("Tiles/{z}/{x}/{y}.png", {
    minZoom: 0, maxZoom: 8, maxNativeZoom: 6, noWrap: true, bounds: new Array(new Array(-256, 0), new Array(0, 256)),
    errorTileUrl: "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
  }).addTo(map);
  map.on("dragstart", () => { seguirGps = false; });

  const capaParadas = L.layerGroup().addTo(map);
  const capaRuta = L.layerGroup().addTo(map);
  let markerTaxi = null;
  function dibujarCarrera() {
    capaRuta.clearLayers();
    const badge = document.getElementById("viaje-badge");
    const info = document.getElementById("tx-carrera-info");
    if (!carrera || !carrera.o || !carrera.d) {
      badge.textContent = "🚕 Sin carrera activa";
      info.innerHTML = 'Sin carrera activa. Pulsa <b>Pedir carrera</b> para recoger un pasajero.';
      return;
    }
    const llO = etsToLatLng(carrera.o.x, carrera.o.y); if (!llO) { carrera = null; localStorage.removeItem("rt_carrera_taxi_ui"); return; }
    const llD = etsToLatLng(carrera.d.x, carrera.d.y); if (!llD) { carrera = null; localStorage.removeItem("rt_carrera_taxi_ui"); return; }
    L.polyline(new Array(llO, llD), { color: "#facc15", weight: 5, dashArray: "10,8" }).addTo(capaRuta);
    L.circleMarker(llD, { radius: 8, color: "#4ade80", fillColor: "#22c55e", fillOpacity: 0.9 }).addTo(capaRuta);

    const curX = (tel && tel.x != null) ? Number(tel.x) : Number(carrera.o.x);
    const curY = (tel && (tel.z != null || tel.y != null)) ? Number(tel.z != null ? tel.z : tel.y) : Number(carrera.o.y);
    const distTot = Math.hypot(Number(carrera.d.x) - Number(carrera.o.x), Number(carrera.d.y) - Number(carrera.o.y));
    const distRest = Math.hypot(Number(carrera.d.x) - curX, Number(carrera.d.y) - curY);
    const pago = Number(carrera.pago || Math.max(150, Math.round((distTot / 1000) * 10.5)));
    const eta = Math.max(1, Math.round((distRest / 1000) / 70 * 60));

    badge.innerHTML = '📏 Faltan: <b>' + fmtKm(distRest) + ' km</b> · 💰 <b style="color:#4ade80">+' + pago.toLocaleString("es-ES") + ' R$</b>';
    info.innerHTML =
      '<div style="margin-bottom:4px"><b>📍 Origen:</b> ' + carrera.o.nombre + '</div>' +
      '<div style="margin-bottom:8px"><b>🏁 Destino:</b> ' + carrera.d.nombre + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">' +
      '<div>📏 Total: <b>' + fmtKm(distTot) + ' km</b></div>' +
      '<div>🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(distRest) + ' km</b></div>' +
      '<div>⏱️ Llegada: <b>~' + eta + ' min</b></div>' +
      '<div>💰 Pago: <b style="color:#4ade80">+' + pago.toLocaleString("es-ES") + ' R$</b></div>' +
      '</div>' +
      '<button type="button" class="btn" id="btn-cancelar-carrera" style="border-color:#ef4444;color:#fca5a5">❌ Cancelar carrera</button>';

    const bCan = document.getElementById("btn-cancelar-carrera");
    if (bCan) bCan.onclick = () => { carrera = null; localStorage.removeItem("rt_carrera_taxi_ui"); dibujarCarrera(); toast("Carrera cancelada."); };
  }
  function pedirCarrera() {
    if (paradas.length < 2) { toast("Cargando paradas de taxi..."); return; }
    let origen = paradas.at(0);
    if (tel && tel.x != null) {
      const cx = Number(tel.x), cy = Number(tel.z != null ? tel.z : tel.y);
      let minD = Infinity;
      for (const p of paradas) {
        const d = Math.hypot(Number(p.x) - cx, Number(p.y) - cy);
        if (d < minD) { minD = d; origen = p; }
      }
    }
    const candidatas = paradas.filter((p) => {
      if (p.codigo === origen.codigo) return false;
      const d = Math.hypot(Number(p.x) - Number(origen.x), Number(p.y) - Number(origen.y));
      return d >= 12000 && d <= 260000;
    });
    const lista = candidatas.length ? candidatas : paradas.filter((p) => p.codigo !== origen.codigo);
    const destino = lista.at(Math.floor(Math.random() * lista.length));
    const distTot = Math.hypot(Number(destino.x) - Number(origen.x), Number(destino.y) - Number(origen.y));
    const pago = Math.max(150, Math.round((distTot / 1000) * 10.5));

    carrera = { o: origen, d: destino, pago, t: Date.now() };
    localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));
    dibujarCarrera();
    map.fitBounds(new Array(etsToLatLng(origen.x, origen.y), etsToLatLng(destino.x, destino.y)), { padding: new Array(40, 40) });
    const msg = "Pasajero recogido en " + origen.nombre + ". Destino: " + destino.nombre + " (" + fmtKm(distTot) + " km · +" + pago + " R$).";
    toast("🚕 " + msg);
    hablar(msg);
  }

  async function completarCarreraSiLlego() {
    if (!carrera || !tel || tel.x == null) return;
    const cx = Number(tel.x), cy = Number(tel.z != null ? tel.z : tel.y);
    const distRest = Math.hypot(Number(carrera.d.x) - cx, Number(carrera.d.y) - cy);
    const vel = Number(tel.vel_kmh || tel.vel || 0);
    if (distRest <= 180 && vel < 5 && (Date.now() - carrera.t) > 10000) {
      const pago = Number(carrera.pago || 200);
      const destNom = carrera.d.nombre;
      carrera = null;
      localStorage.removeItem("rt_carrera_taxi_ui");
      dibujarCarrera();
      const nuevoSaldo = Number(perfil.saldo || 0) + pago;
      await sb.from("rt_pilotos").update({ saldo: nuevoSaldo }).eq("id", perfil.id);
      perfil.saldo = nuevoSaldo;
      pintarPerfil();
      const msg = "¡Pasajero entregado en " + destNom + "! Has cobrado +" + pago.toLocaleString("es-ES") + " R$.";
      toast("💰 " + msg);
      hablar(msg);
    }
  }
  async function leerPuente() {
    try {
      const r = await fetch(PUENTE + "/telemetry", { signal: AbortSignal.timeout(1200) });
      const d = await r.json();
      tel = d;
      const st = document.getElementById("tx-sim-status");
      const avOn = document.getElementById("aviso-puente-taxi"); if (avOn) avOn.style.display = "none"; if (d && d.conectado) {
        const vel = Math.round(Number(d.vel_kmh || d.vel || 0));
        const comb = Math.round(Number(d.comb_l || 0));
        st.innerHTML = '🟢 <b>Škoda Superb conectado</b><br>Velocidad: <b>' + vel + ' km/h</b> · Combustible: <b>' + comb + ' L</b>';
        if (d.x != null) {
          const ll = etsToLatLng(d.x, d.z != null ? d.z : d.y);
          if (!markerTaxi) {
            const ic = L.divIcon({ className: "", html: '<div class="tx-car">🚕</div>', iconSize: new Array(28, 28), iconAnchor: new Array(14, 14) });
            markerTaxi = L.marker(ll, { icon: ic }).addTo(map);
          } else {
            markerTaxi.setLatLng(ll);
          }
          if (seguirGps) map.setView(ll, Math.max(map.getZoom(), 7), { animate: false });
        }
        dibujarCarrera();
        await completarCarreraSiLlego();
      } else {
        st.textContent = "🟡 Puente abierto, esperando partida en ETS2...";
      }
    } catch (_) {
      document.getElementById("tx-sim-status").textContent = "🔴 Puente cerrado"; const av = document.getElementById("aviso-puente-taxi"); if (av) av.style.display = "flex";
    }
  }

  function procesarOrden(raw) {
    const t = String(raw || "").trim();
    if (!t) return;
    if (/pedir\s+carrera|nuevo\s+pasajero|siguiente\s+carrera/i.test(t)) { pedirCarrera(); return; }
    if (/cancelar\s+carrera|anular\s+carrera/i.test(t)) { carrera = null; localStorage.removeItem("rt_carrera_taxi_ui"); dibujarCarrera(); toast("Carrera cancelada."); return; }
    if (/sigue|seguir|centra|d[oó]nde\s+est[aá]/i.test(t)) {
      seguirGps = true;
      if (markerTaxi) map.setView(markerTaxi.getLatLng(), 8, { animate: true });
      hablar("Siguiendo al taxi en el mapa.");
      return;
    }
    if (/saldo|dinero/i.test(t)) {
      const m = "Tu saldo actual es de " + Number(perfil?.saldo || 0).toLocaleString("es-ES") + " R$.";
      toast(m); hablar(m); return;
    }
    if (/cu[aá]nto\s+falta|destino|carrera/i.test(t)) {
      if (!carrera) { hablar("No tienes ninguna carrera activa ahora mismo."); return; }
      const m = "Vas hacia " + carrera.d.nombre + " por " + carrera.pago + " R$.";
      toast(m); hablar(m); return;
    }
    toast("Orden recibida: " + t);
  }
  function toggleManosLibres() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("Tu navegador no soporta reconocimiento de voz."); return; }
    const b = document.getElementById("btn-voz");
    manosLibres = !manosLibres;
    if (!manosLibres) {
      b.textContent = "⚪ Manos libres";
      b.classList.remove("btn-on");
      try { if (recVoz) recVoz.stop(); } catch (_) {}
      return;
    }
    b.textContent = "🟢 Manos libres: ON";
    b.classList.add("btn-on");
    hablar("Manos libres de taxi activo.");
    recVoz = new SR();
    recVoz.lang = "es-ES";
    recVoz.continuous = true;
    recVoz.interimResults = false;
    recVoz.onresult = (ev) => {
      const last = ev.results.item(ev.results.length - 1);
      const txt = (last && last.item(0) && last.item(0).transcript) || "";
      if (/oye|taxi|carrera|sigue|saldo|destino|cancelar/i.test(txt)) procesarOrden(txt);
    };
    recVoz.onend = () => { if (manosLibres) { try { recVoz.start(); } catch (_) {} } };
    try { recVoz.start(); } catch (_) {}
  }

  document.getElementById("btn-conectar-puente").onclick = () => { try { window.location.href = "rutavoy://iniciar"; } catch (_) {} toast("Abriendo puente_rutavoy.exe..."); setTimeout(leerPuente, 1800); }; document.getElementById("btn-iconos").onclick = () => { const p = document.getElementById("panel-indice"); p.style.display = p.style.display === "block" ? "none" : "block"; }; document.getElementById("btn-indice").onclick = (e) => { e.stopPropagation(); const m = document.getElementById("menu-indice-taxi"); m.style.display = m.style.display === "block" ? "none" : "block"; }; document.getElementById("chk-t").onchange = (e) => { if (e.target.checked) map.addLayer(capaParadas); else map.removeLayer(capaParadas); }; document.getElementById("chk-g").onchange = (e) => { if (e.target.checked) map.addLayer(capaGas); else map.removeLayer(capaGas); }; document.getElementById("chk-r").onchange = (e) => { if (e.target.checked) map.addLayer(capaTal); else map.removeLayer(capaTal); }; document.getElementById("chk-p").onchange = (e) => { if (e.target.checked) map.addLayer(capaPue); else map.removeLayer(capaPue); }; if (false) {
    if (paradas.length) {
      map.fitBounds(L.latLngBounds(paradas.map((p) => etsToLatLng(p.x, p.y))), { padding: new Array(30, 30) });
      toast(paradas.length + " paradas T mostradas.");
    }
  };
  document.getElementById("btn-ruta").onclick = () => document.getElementById("drawer-ruta").classList.toggle("open");
  document.getElementById("btn-cerrar-drawer").onclick = () => document.getElementById("drawer-ruta").classList.remove("open");
  document.getElementById("btn-pedir").onclick = pedirCarrera;
  document.getElementById("btn-voz").onclick = toggleManosLibres;
  document.getElementById("btn-clave-ia").onclick = () => {
    const k = prompt("Pega tu clave API de Gemini (AIza...):", localStorage.getItem("rv_gemini_api_key") || "");
    if (k !== null) {
      if (k.trim()) localStorage.setItem("rv_gemini_api_key", k.trim());
      else localStorage.removeItem("rv_gemini_api_key");
      toast("Clave API de Gemini guardada.");
    }
  };
  document.getElementById("btn-ia-send").onclick = () => { const inp = document.getElementById("ia-inp"); procesarOrden(inp.value); inp.value = ""; };
  document.getElementById("ia-inp").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); document.getElementById("btn-ia-send").click(); } };
  document.getElementById("btn-abrir-hud").onclick = () => {
    const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
    window.open("taxi.html?hud=1&t=" + Date.now(), "rutavoy_hud", "popup=yes,width=980,height=520,left=" + Math.round((sw - 980) / 2) + ",top=" + Math.round(sh - 526));
  };
  document.getElementById("btn-camion").onclick = () => { localStorage.setItem("rt_modo_activo", "camion"); window.location.href = "index.html?modo=camion"; };

  let minHud = false;
  document.getElementById("btn-minmax").onclick = () => {
    minHud = !minHud;
    document.getElementById("btn-minmax").textContent = minHud ? "🔼 Maximizar" : "🔽 Minimizar";
    try {
      const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
      const h = minHud ? 235 : 520;
      window.resizeTo(980, h);
      window.moveTo(Math.round((sw - 980) / 2), Math.round(sh - h - 6));
      setTimeout(() => map.invalidateSize(), 120);
    } catch (_) {}
  };

  document.getElementById("btn-soporte").onclick = () => document.getElementById("modal-soporte").classList.add("open");
  document.getElementById("btn-sop-cerrar").onclick = () => document.getElementById("modal-soporte").classList.remove("open");
  document.getElementById("btn-sop-enviar").onclick = async () => {
    const txt = (document.getElementById("sop-txt").value || "").trim();
    if (!txt || !perfil) return;
    await sb.from("rt_soporte").insert({ piloto_id: perfil.id, piloto_apodo: perfil.apodo, mensaje: txt });
    document.getElementById("sop-txt").value = "";
    document.getElementById("modal-soporte").classList.remove("open");
    toast("✅ Mensaje enviado a Soporte.");
  };

async function cargarParadas() {
    let todos = new Array();
    for (let desde = 0; desde < 6000; desde += 1000) {
      const res = await sb.from("rt_nodos").select("codigo,nombre,pais,cat,detalle,x,y").order("codigo", { ascending: true }).range(desde, desde + 999);
      if (res.error) { toast("Error nodos: " + res.error.message); break; }
      const rows = res.data || new Array();
      if (!rows.length) break;
      todos = todos.concat(rows);
      if (rows.length < 1000) break;
    }

    const duenosMap = {};
    try {
      const est = await sb.from("rt_nodos").select("codigo,dueno_id,dueno_apodo").not("dueno_id", "is", null).limit(2000);
      (est.data || new Array()).forEach((d) => { duenosMap[String(d.codigo).toUpperCase().trim()] = d; });
    } catch (_) {}

    capaParadas.clearLayers(); capaGas.clearLayers(); capaTal.clearLayers(); capaPue.clearLayers();
    paradas = new Array();

    for (const n of todos) {
      const cat = String(n.cat || "").toUpperCase();
      if (cat === "BASE") continue;
      const ll = etsToLatLng(n.x, n.y);
      if (!ll) continue;
      const dInfo = duenosMap[String(n.codigo || "").toUpperCase().trim()];
      if (dInfo) { n.dueno_id = dInfo.dueno_id; n.dueno_apodo = dInfo.dueno_apodo; }

      if (cat === "GASOLINERA") {
        const ic = L.divIcon({ className: "", html: '<div style="width:17px;height:17px;border-radius:50%;background:#0284c7;color:#fff;font:900 10px Segoe UI;display:flex;align-items:center;justify-content:center;border:1.5px solid #0f172a">G</div>', iconSize: new Array(17, 17), iconAnchor: new Array(8, 8) });
        L.marker(ll, { icon: ic }).addTo(capaGas).on("click", () => abrirFichaParada(n));
      } else if (cat === "TALLER") {
        const ic = L.divIcon({ className: "", html: '<div style="width:17px;height:17px;border-radius:5px;background:#f97316;color:#fff;font:900 10px Segoe UI;display:flex;align-items:center;justify-content:center;border:1.5px solid #0f172a">R</div>', iconSize: new Array(17, 17), iconAnchor: new Array(8, 8) });
        L.marker(ll, { icon: ic }).addTo(capaTal).on("click", () => abrirFichaParada(n));
      } else if (cat === "PUERTO") {
        paradas.push(n);
        const ic = L.divIcon({ className: "", html: '<div style="width:21px;height:21px;border-radius:6px;background:#8b5cf6;color:#fff;font:900 11px Segoe UI;display:flex;align-items:center;justify-content:center;border:1.5px solid #0f172a">P</div>', iconSize: new Array(21, 21), iconAnchor: new Array(10, 10) });
        L.marker(ll, { icon: ic }).addTo(capaPue).on("click", () => abrirFichaParada(n));
      } else {
        paradas.push(n);
        const ic = L.divIcon({
          className: "",
          html: '<div class="tx-pin ' + (n.dueno_id ? "tx-dueno" : "tx-libre") + '">T</div>',
          iconSize: new Array(21, 21),
          iconAnchor: new Array(10, 10)
        });
        L.marker(ll, { icon: ic }).addTo(capaParadas).on("click", () => abrirFichaParada(n));
      }
    }
    toast("🗺️ " + todos.length + " ubicaciones cargadas.");
  }

  async function abrirSeccion(sec) {
    document.getElementById("menu-indice-taxi").style.display = "none";
    const mod = document.getElementById("modal-seccion");
    const body = document.getElementById("modal-seccion-body");
    body.innerHTML = '<div style="color:#fde047;font-weight:800">Cargando...</div>';
    mod.classList.add("open");

    if (sec === "propiedades") {
      const mias = paradas.filter((p) => perfil && String(p.dueno_id) === String(perfil.id));
      body.innerHTML = '<h3 style="margin:0 0 10px;color:#fde047">🏢 Mis Paradas en propiedad (' + mias.length + ')</h3>' +
        (mias.length ? mias.map((p) => '<div class="box"><b>' + p.nombre + '</b> <small style="color:#94a3b8">(' + (p.pais || "-") + ')</small></div>').join("") : '<p style="color:#94a3b8">Aún no tienes paradas en propiedad. Haz clic en cualquier <b>T verde</b> del mapa para comprarla por 35.000 R$.</p>') +
        '<button type="button" class="btn" id="sec-close">Cerrar</button>';
    } else if (sec === "ranking") {
      const { data: top } = await sb.from("rt_pilotos").select("apodo,saldo,viajes_totales,km_totales").order("saldo", { ascending: false }).limit(15);
      body.innerHTML = '<h3 style="margin:0 0 10px;color:#fde047">🏆 Ranking de Jugadores (Saldo R$)</h3>' +
        (top || new Array()).map((r, i) => '<div class="box" style="display:flex;justify-content:space-between;padding:6px 10px"><span><b>#' + (i + 1) + '</b> ' + (r.apodo || "Piloto") + '</span><b style="color:#4ade80">' + Number(r.saldo || 0).toLocaleString("es-ES") + ' R$</b></div>').join("") +
        '<button type="button" class="btn" id="sec-close">Cerrar</button>';
    } else if (sec === "taller") {
      body.innerHTML = '<h3 style="margin:0 0 10px;color:#38bdf8">🔧 Taller y Gasolinera Škoda Superb</h3>' +
        '<p style="color:#cbd5e1">Repara daños del vehículo o reposta combustible en estación de servicio.</p>' +
        '<div style="display:flex;gap:8px;margin-bottom:10px">' +
        '<button type="button" class="btn btn-gold" id="tx-reparar">🔧 Reparar Taxi (450 R$)</button>' +
        '<button type="button" class="btn btn-cyan" id="tx-repostar">⛽ Llenar depósito (120 R$)</button>' +
        '</div><button type="button" class="btn" id="sec-close">Cerrar</button>';
      body.querySelector("#tx-reparar").onclick = async () => {
        if (!perfil || Number(perfil.saldo) < 450) { toast("Saldo insuficiente."); return; }
        const ns = Number(perfil.saldo) - 450;
        await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
        perfil.saldo = ns; pintarPerfil(); toast("🔧 Škoda Superb reparado (-450 R$).");
      };
      body.querySelector("#tx-repostar").onclick = async () => {
        if (!perfil || Number(perfil.saldo) < 120) { toast("Saldo insuficiente."); return; }
        const ns = Number(perfil.saldo) - 120;
        await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
        perfil.saldo = ns; pintarPerfil(); toast("⛽ Depósito lleno (-120 R$).");
      };
    } else if (sec === "comunidad") {
      const { data: msgs } = await sb.from("rt_chat").select("*").order("created_at", { ascending: false }).limit(12);
      body.innerHTML = '<h3 style="margin:0 0 10px;color:#fde047">💬 Comunidad y Chat</h3>' +
        '<div style="max-height:220px;overflow-y:auto;margin-bottom:8px">' + (msgs || new Array()).reverse().map((m) => '<div class="box" style="padding:6px 8px"><b style="color:#38bdf8">' + (m.apodo || "Piloto") + ':</b> ' + (m.mensaje || m.texto || "") + '</div>').join("") + '</div>' +
        '<div style="display:flex;gap:6px"><input type="text" id="tx-chat-in" style="flex:1;padding:6px;border-radius:7px;border:1px solid #334155;background:#111c32;color:#fff" placeholder="Escribe en el chat..."><button type="button" class="btn btn-gold" id="tx-chat-go">Enviar</button><button type="button" class="btn" id="sec-close">Cerrar</button></div>';
      body.querySelector("#tx-chat-go").onclick = async () => {
        const v = (body.querySelector("#tx-chat-in").value || "").trim();
        if (!v || !perfil) return;
        await sb.from("rt_chat").insert({ piloto_id: perfil.id, apodo: perfil.apodo, mensaje: v });
        abrirSeccion("comunidad");
      };
    } else {
      body.innerHTML = '<h3 style="margin:0 0 10px;color:#fde047">🪪 Mi Ficha de Piloto</h3>' +
        '<div class="box"><b>Conductor:</b> ' + (perfil?.apodo || "-") + '<br><b>Saldo:</b> <span style="color:#4ade80">' + Number(perfil?.saldo || 0).toLocaleString("es-ES") + ' R$</span><br><b>Vehículo activo:</b> Škoda Superb (Servicio Taxi)<br><b>Viajes totales:</b> ' + (perfil?.viajes_totales || 0) + ' · <b>Km:</b> ' + Math.round(perfil?.km_totales || 0).toLocaleString("es-ES") + ' km</div>' +
        '<button type="button" class="btn" id="sec-close">Cerrar</button>';
    }
    const bc = body.querySelector("#sec-close");
    if (bc) bc.onclick = () => mod.classList.remove("open");
  }

  document.querySelectorAll("#menu-indice-taxi button[data-sec]").forEach((b) => {
    b.onclick = () => abrirSeccion(b.getAttribute("data-sec"));
  });

  (async function init() {
    try { carrera = JSON.parse(localStorage.getItem("rt_carrera_taxi_ui") || "null"); } catch (_) {}
    dibujarCarrera();
    leerPuente();
    setInterval(leerPuente, 1500);

    try {
      const { data: uData } = await sb.auth.getUser();
      const uid = (uData && uData.user && uData.user.id) || localStorage.getItem("rt_uid_taxi") || null;
      if (uid) {
        localStorage.setItem("rt_uid_taxi", uid);
        const { data: p } = await sb.from("rt_pilotos").select("*").eq("id", uid).maybeSingle();
        if (p) { perfil = p; pintarPerfil(); }
      }
    } catch (_) {}

    await cargarParadas();
  })();

  // 1. Menú desplegable de Índice
  const bInd = document.getElementById("btn-indice");
  if (bInd) {
    bInd.onclick = (e) => {
      e.stopPropagation();
      const m = document.getElementById("menu-indice-taxi");
      if (m) m.style.display = m.style.display === "block" ? "none" : "block";
    };
  }
  document.addEventListener("click", () => {
    const m = document.getElementById("menu-indice-taxi");
    if (m) m.style.display = "none";
  });
  document.querySelectorAll("#menu-indice-taxi button[data-sec]").forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const sec = b.getAttribute("data-sec");
      document.getElementById("menu-indice-taxi").style.display = "none";
      const mod = document.getElementById("modal-seccion");
      const body = document.getElementById("modal-seccion-body");
      body.innerHTML = '<div style="color:#fde047;font-weight:800">Cargando...</div>';
      mod.classList.add("open");
      if (sec === "ranking") {
        const { data: top } = await sb.from("rt_pilotos").select("apodo,saldo").order("saldo", { ascending: false }).limit(15);
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🏆 Ranking de Jugadores</h3>' +
          (top || new Array()).map((r, i) => '<div class="box" style="display:flex;justify-content:space-between;padding:6px 10px"><span><b>#' + (i + 1) + '</b> ' + (r.apodo || "Piloto") + '</span><b style="color:#4ade80">' + Number(r.saldo || 0).toLocaleString("es-ES") + ' R$</b></div>').join("") +
          '<button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      } else if (sec === "propiedades") {
        const mias = paradas.filter((p) => perfil && String(p.dueno_id) === String(perfil.id));
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🏢 Mis Paradas en propiedad (' + mias.length + ')</h3>' +
          (mias.length ? mias.map((p) => '<div class="box"><b>' + p.nombre + '</b> <small style="color:#94a3b8">(' + (p.pais || "-") + ')</small></div>').join("") : '<p style="color:#cbd5e1">Aún no tienes paradas en propiedad. Haz clic en una <b>T verde</b> del mapa para comprarla por 35.000 R$.</p>') +
          '<button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      } else if (sec === "taller") {
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#38bdf8">🔧 Taller y Gasolinera Škoda Superb</h3>' +
          '<div style="display:flex;gap:8px;margin-bottom:10px">' +
          '<button type="button" class="btn btn-gold" id="tx-rep">🔧 Reparar (450 R$)</button>' +
          '<button type="button" class="btn btn-cyan" id="tx-gas">⛽ Repostar (120 R$)</button>' +
          '</div><button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
        body.querySelector("#tx-rep").onclick = async () => {
          if (!perfil || Number(perfil.saldo) < 450) { toast("Saldo insuficiente."); return; }
          const ns = Number(perfil.saldo) - 450;
          await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
          perfil.saldo = ns; pintarPerfil(); toast("🔧 Taxi reparado (-450 R$).");
        };
        body.querySelector("#tx-gas").onclick = async () => {
          if (!perfil || Number(perfil.saldo) < 120) { toast("Saldo insuficiente."); return; }
          const ns = Number(perfil.saldo) - 120;
          await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
          perfil.saldo = ns; pintarPerfil(); toast("⛽ Depósito lleno (-120 R$).");
        };
      } else {
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🪪 Mi Ficha de Piloto</h3>' +
          '<div class="box"><b>Conductor:</b> ' + (perfil?.apodo || "-") + '<br><b>Saldo:</b> <b style="color:#4ade80">' + Number(perfil?.saldo || 0).toLocaleString("es-ES") + ' R$</b><br><b>Vehículo:</b> Škoda Superb (Taxi)</div>' +
          '<button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      }
    };
  });

  // 2. Cargar sesión y saldo real
  (async function cargarTodoAhora() {
    try {
      const { data: uData } = await sb.auth.getUser();
      const uid = (uData && uData.user && uData.user.id) || localStorage.getItem("rt_uid_taxi") || null;
      if (uid) {
        localStorage.setItem("rt_uid_taxi", uid);
        const { data: p } = await sb.from("rt_pilotos").select("*").eq("id", uid).maybeSingle();
        if (p) { perfil = p; pintarPerfil(); }
      }
    } catch (_) {}

    // 3. Cargar nodos e iconos en el mapa
    if (typeof cargarParadas === "function") {
      await cargarParadas();
    }
  })();

  const bInd = document.getElementById("btn-indice");
  if (bInd) {
    bInd.onclick = (e) => {
      e.stopPropagation();
      const m = document.getElementById("menu-indice-taxi");
      if (m) m.style.display = m.style.display === "block" ? "none" : "block";
    };
  }
  document.addEventListener("click", () => {
    const m = document.getElementById("menu-indice-taxi");
    if (m) m.style.display = "none";
  });

  document.querySelectorAll("#menu-indice-taxi button[data-sec]").forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const sec = b.getAttribute("data-sec");
      document.getElementById("menu-indice-taxi").style.display = "none";
      const mod = document.getElementById("modal-seccion");
      const body = document.getElementById("modal-seccion-body");
      body.innerHTML = '<div style="color:#fde047;font-weight:800">Cargando...</div>';
      mod.classList.add("open");
      if (sec === "ranking") {
        const { data: top } = await sb.from("rt_pilotos").select("apodo,saldo").order("saldo", { ascending: false }).limit(15);
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🏆 Ranking</h3>' + (top || new Array()).map((r, i) => '<div class="box" style="display:flex;justify-content:space-between;padding:6px"><span>#' + (i + 1) + ' ' + r.apodo + '</span><b style="color:#4ade80">' + Number(r.saldo || 0).toLocaleString("es-ES") + ' R$</b></div>').join("") + '<button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      } else if (sec === "propiedades") {
        const mias = paradas.filter((p) => perfil && String(p.dueno_id) === String(perfil.id));
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🏢 Mis Paradas (' + mias.length + ')</h3>' + (mias.length ? mias.map((p) => '<div class="box">' + p.nombre + '</div>').join("") : '<p>No tienes paradas aún. Haz clic en una <b>T verde</b> para comprarla.</p>') + '<button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      } else {
        body.innerHTML = '<h3 style="margin:0 0 8px;color:#fde047">🪪 ' + (perfil?.apodo || "Piloto") + '</h3><div class="box">Saldo: <b style="color:#4ade80">' + Number(perfil?.saldo || 0).toLocaleString("es-ES") + ' R$</b> · Vehículo: <b>Škoda Superb</b></div><button type="button" class="btn" onclick="document.getElementById(\'modal-seccion\').classList.remove(\'open\')">Cerrar</button>';
      }
    };
  });

  (async function cargarTodoAhora() {
    try {
      const { data: uData } = await sb.auth.getUser();
      const uid = (uData && uData.user && uData.user.id) || localStorage.getItem("rt_uid_taxi") || null;
      if (uid) {
        const { data: p } = await sb.from("rt_pilotos").select("*").eq("id", uid).maybeSingle();
        if (p) { perfil = p; pintarPerfil(); }
      }
    } catch (_) {}
    if (typeof cargarParadas === "function") await cargarParadas();
  })();
})();
