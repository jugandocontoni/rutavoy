(function () {
  localStorage.setItem("rt_modo_activo", "taxi");
  const ES_HUD = new URLSearchParams(window.location.search).get("hud") === "1";

  if (ES_HUD) {
    document.title = "RUTAVOY HUD";
    setInterval(() => {
      if (document.title !== "RUTAVOY HUD") document.title = "RUTAVOY HUD";
      localStorage.setItem("rt_hud_abierto_ts", String(Date.now()));
    }, 1500);
    window.addEventListener("beforeunload", () => localStorage.removeItem("rt_hud_abierto_ts"));
  } else {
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
  function fmtKm(m) { return (Math.max(0, Number(m || 0)) / 1000).toFixed(1).replace(".", ","); }

  function pedirCarrera() {
    const lista = (typeof nodosCache !== "undefined" && Array.isArray(nodosCache)) ? nodosCache.filter((n) => n && n.x != null && n.y != null && String(n.cat || "").toUpperCase() !== "BASE") : new Array();
    if (lista.length < 2) { if (typeof toast === "function") toast("Cargando paradas del mapa..."); return; }
    let origen = lista.at(0);
    const d = window.ultimaTelemetria;
    if (d && d.x != null) {
      const cx = Number(d.x), cy = Number(d.z != null ? d.z : d.y);
      let minD = Infinity;
      for (const n of lista) {
        const dist = Math.hypot(Number(n.x) - cx, Number(n.y) - cy);
        if (dist < minD) { minD = dist; origen = n; }
      }
    }
    const cand = lista.filter((n) => n.codigo !== origen.codigo && Math.hypot(Number(n.x) - Number(origen.x), Number(n.y) - Number(origen.y)) >= 12000 && Math.hypot(Number(n.x) - Number(origen.x), Number(n.y) - Number(origen.y)) <= 240000);
    const pool = cand.length ? cand : lista.filter((n) => n.codigo !== origen.codigo);
    const destino = pool.at(Math.floor(Math.random() * pool.length));
    const distTot = Math.hypot(Number(destino.x) - Number(origen.x), Number(destino.y) - Number(origen.y));
    const pago = Math.max(150, Math.round((distTot / 1000) * 10.5));
    carrera = { o: origen, d: destino, pago, t: Date.now() };
    localStorage.setItem("rt_carrera_taxi_ui", JSON.stringify(carrera));
    if (typeof map !== "undefined" && map && typeof etsToLatLng === "function") {
      map.fitBounds(new Array(etsToLatLng(origen.x, origen.y), etsToLatLng(destino.x, destino.y)), { padding: new Array(50, 50) });
    }
    if (typeof toast === "function") toast("🚕 Pasajero hacia " + destino.nombre + " (" + fmtKm(distTot) + " km · +" + pago + " R$)", "ok");
  }

  let lineaTx = null, mkDestTx = null, minHud = false;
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
      bar.querySelector("#rt-tx-cancel").onclick = () => { carrera = null; localStorage.removeItem("rt_carrera_taxi_ui"); if (lineaTx) { lineaTx.remove(); lineaTx = null; } if (mkDestTx) { mkDestTx.remove(); mkDestTx = null; } };
      bar.querySelector("#rt-tx-hud").onclick = () => {
        if (!ES_HUD) {
          const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
          window.open("taxi.html?hud=1&t=" + Date.now(), "rutavoy_hud", "popup=yes,width=980,height=520,left=" + Math.round((sw - 980) / 2) + ",top=" + Math.round(sh - 526));
        } else {
          minHud = !minHud;
          bar.querySelector("#rt-tx-hud").textContent = minHud ? "🔼 Maximizar" : "🔽 Minimizar";
          try {
            const sw = screen.availWidth || screen.width, sh = screen.availHeight || screen.height;
            const h = minHud ? 235 : 520;
            window.resizeTo(980, h);
            window.moveTo(Math.round((sw - 980) / 2), Math.round(sh - h - 6));
            setTimeout(() => { if (typeof map !== "undefined" && map) map.invalidateSize(); }, 120);
          } catch (_) {}
        }
      };
    }

    const infoEl = document.getElementById("rt-tx-info");
    const bCan = document.getElementById("rt-tx-cancel");
    if (carrera && carrera.o && carrera.d) {
      if (bCan) bCan.style.display = "inline-block";
      const d = window.ultimaTelemetria;
      const cx = (d && d.x != null) ? Number(d.x) : Number(carrera.o.x);
      const cy = (d && (d.z != null || d.y != null)) ? Number(d.z != null ? d.z : d.y) : Number(carrera.o.y);
      const rest = Math.hypot(Number(carrera.d.x) - cx, Number(carrera.d.y) - cy);
      if (infoEl) infoEl.innerHTML = '🏁 <b>' + carrera.d.nombre + '</b> · 🧭 Faltan: <b style="color:#38bdf8">' + fmtKm(rest) + ' km</b> · 💰 <b style="color:#4ade80">+' + carrera.pago + ' R$</b>';

      if (typeof map !== "undefined" && map && typeof L !== "undefined" && typeof etsToLatLng === "function") {
        const pts = new Array(etsToLatLng(cx, cy), etsToLatLng(carrera.d.x, carrera.d.y));
        if (!lineaTx) lineaTx = L.polyline(pts, { color: "#facc15", weight: 5, dashArray: "10,8" }).addTo(map);
        else lineaTx.setLatLngs(pts);
        if (!mkDestTx) mkDestTx = L.circleMarker(pts.at(1), { radius: 8, color: "#4ade80", fillColor: "#22c55e", fillOpacity: 0.9 }).addTo(map);
      }

      const vel = Number((d && (d.vel_kmh || d.vel)) || 0);
      if (rest <= 180 && vel < 5 && (Date.now() - carrera.t) > 10000 && typeof sb !== "undefined" && typeof perfil !== "undefined" && perfil) {
        const pago = Number(carrera.pago || 200);
        const destNom = carrera.d.nombre;
        carrera = null;
        localStorage.removeItem("rt_carrera_taxi_ui");
        if (lineaTx) { lineaTx.remove(); lineaTx = null; }
        if (mkDestTx) { mkDestTx.remove(); mkDestTx = null; }
        const ns = Number(perfil.saldo || 0) + pago;
        await sb.from("rt_pilotos").update({ saldo: ns }).eq("id", perfil.id);
        perfil.saldo = ns;
        const sEl = document.getElementById("ui-saldo");
        if (sEl) sEl.textContent = ns.toLocaleString("es-ES") + " R$";
        if (typeof toast === "function") toast("💰 ¡Pasajero entregado en " + destNom + "! +" + pago + " R$", "ok");
      }
    } else {
      if (bCan) bCan.style.display = "none";
      if (infoEl) infoEl.textContent = "🚕 Škoda Superb · Pulsa Pedir carrera";
    }
  }, 1000);
})();
