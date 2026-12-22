/* RUTAVOY camión: barra inferior "Buscar trabajo" con 3 tarjetas.
   Reutiliza las propuestas existentes (rtProponerRutaPorVoz) y el
   fijado de destino + contrato ya existentes. Solo en index.html. */
(function () {
  if (/taxi\.html$/i.test(location.pathname)) return;

  var css = document.createElement("style");
  css.textContent = [
    "#rt-cm-bar{position:fixed !important;bottom:0 !important;left:0 !important;right:0 !important;z-index:2147483000 !important;display:flex;align-items:center;justify-content:center;gap:6px;padding:5px 8px;border-radius:0;background:rgba(15,23,42,.96);border:1.5px solid #38bdf8;box-shadow:0 8px 26px rgba(0,0,0,.78);font:700 11.5px Segoe UI,sans-serif;color:#f8fafc;white-space:nowrap;overflow-x:auto;} #rv-hud-viaje{display:none !important;}",
    "#rt-cm-bar button{padding:4px 10px;border-radius:999px;border:1px solid #334155;background:#111c32;color:#f8fafc;font:800 11.5px Segoe UI,sans-serif;cursor:pointer;}",
    "#rt-cm-bar .go{background:#38bdf8;color:#0f172a;border-color:#38bdf8;}",
    "#rt-cm-bar .taxi{border-color:#facc15;color:#fde047;}",
    "#rt-cm-cards{position:fixed !important;bottom:46px !important;left:50% !important;transform:translateX(-50%) !important;z-index:2147483000 !important;display:flex;gap:10px;font:700 12px Segoe UI,sans-serif;}",
    ".rt-cm-card{width:210px;padding:12px;border-radius:14px;background:rgba(15,23,42,.97);border:1.5px solid #334155;color:#f8fafc;box-shadow:0 8px 26px rgba(0,0,0,.78);text-align:center;}",
    ".rt-cm-card.oro{border-color:#facc15;}",
    ".rt-cm-card .tipo{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#94a3b8;}",
    ".rt-cm-card .dest{font-size:14px;font-weight:900;margin:4px 0;}",
    ".rt-cm-card .det{font-size:11.5px;color:#cbd5e1;margin:2px 0;}",
    ".rt-cm-card .pago{font-size:16px;font-weight:900;color:#4ade80;margin:6px 0;}",
    ".rt-cm-card button{width:100%;padding:7px 10px;border-radius:999px;border:1px solid #38bdf8;background:#38bdf8;color:#0f172a;font:800 12px Segoe UI,sans-serif;cursor:pointer;}"
  ].join("\n");
  document.head.appendChild(css);

  function logueado() {
    var authOv = document.getElementById("auth-overlay");
    var authOculto = !!(authOv && (authOv.classList.contains("hidden") || authOv.style.display === "none"));
    return document.body.classList.contains("en-app") && authOculto;
  }

  function cerrarTarjetas() {
    var c = document.getElementById("rt-cm-cards");
    if (c) c.remove();
  }

  function pintarTarjetas(pack) {
    cerrarTarjetas();
    if (!pack || !pack.opciones || !pack.opciones.length) return;
    var cont = document.createElement("div");
    cont.id = "rt-cm-cards";
    pack.opciones.forEach(function (op) {
      var card = document.createElement("div");
      card.className = "rt-cm-card" + (op.esOtroJugador ? " oro" : "");
      var tipo = op.tipo === "corta" ? "Ruta corta" : op.tipo === "media" ? "Ruta media" : "Ruta larga";
      card.innerHTML =
        '<div class="tipo">' + tipo + "</div>" +
        '<div class="dest">' + op.nodo.nombre + "</div>" +
        '<div class="det">Desde ' + pack.origen.nombre + "</div>" +
        '<div class="det">' + op.km + " km" + (op.esOtroJugador ? " · empresa de otro piloto (+bonus)" : "") + "</div>" +
        '<div class="pago">+' + Number(op.premio).toLocaleString("es-ES") + " R$</div>";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Fijar esta ruta";
      btn.onclick = function () {
        window._rvPermitirCambioDestino = true;
        if (typeof fijarDestinoManual === "function") fijarDestinoManual(op.nodo.codigo);
        cerrarTarjetas();
        var info = document.getElementById("rt-cm-info");
        if (info) info.textContent = "🚛 Ruta a " + op.nodo.nombre + " · " + op.km + " km · +" + Number(op.premio).toLocaleString("es-ES") + " R$";
      };
      card.appendChild(btn);
      cont.appendChild(card);
    });
    document.body.appendChild(cont);
    setTimeout(cerrarTarjetas, 60000);
  }

  function buscarTrabajo() {
    if (typeof window.rtProponerRutaPorVoz !== "function") return;
    window.rtProponerRutaPorVoz(0);
    setTimeout(function () { pintarTarjetas(window._rvPropuestasRuta); }, 700);
  }

  setInterval(function () {
    if (!logueado()) {
      var bar0 = document.getElementById("rt-cm-bar");
      if (bar0) bar0.remove();
      cerrarTarjetas();
      return;
    }
    var existente = document.getElementById("rt-cm-bar");
    if (existente) {
      var info = document.getElementById("rt-cm-info");
      var c = null; try { c = JSON.parse(localStorage.getItem("rt_contrato_activo") || "null"); } catch (_) {}
      if (info) {
        var desg = (typeof perfil !== "undefined" && perfil) ? Math.round(Number(perfil.desgaste_acum || 0) * 10) / 10 : 0;
        var comb = (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria && ultimaTelemetria.comb_l != null) ? Math.round(Number(ultimaTelemetria.comb_l)) : null;
        var saldo = (typeof perfil !== "undefined" && perfil && perfil.saldo != null) ? Number(perfil.saldo).toLocaleString("es-ES") : "-";
        var kmEts = (typeof ultimaTelemetria !== "undefined" && ultimaTelemetria && Number(ultimaTelemetria.ruta_gps_km || 0) > 0) ? Math.round(Number(ultimaTelemetria.ruta_gps_km)) : null;
        if (kmEts !== null && kmEts <= 10 && c && c.destinoNom && localStorage.getItem("rt_aviso_10km") !== c.destinoCod) {
          localStorage.setItem("rt_aviso_10km", c.destinoCod);
          if (window.rtHablarAhora) window.rtHablarAhora("Quedan 10 kilómetros para llegar a " + c.destinoNom + ". Prepárate para entregar.", true);
        }
        info.innerHTML = (kmEts !== null ? '<span style="color:' + (kmEts <= 10 ? "#4ade80" : "#facc15") + ';font-weight:900">🧭 ' + kmEts + ' km a destino</span> · ' : "") + "🔧 Desgaste " + desg + "% · ⛽ " + (comb == null ? "-" : comb + " L") + " · 💰 " + saldo + " R$" + ((c && c.destinoNom) ? " · Pago ruta +" + Number(c.pago || 0).toLocaleString("es-ES") + " R$" : " · Sin ruta");
      }
      return;
    }
    var bar = document.createElement("div");
    bar.id = "rt-cm-bar";
    bar.innerHTML =
      '<span id="rt-cm-info">🚛 Sin ruta: busca trabajo o coge carga en ETS2</span>' +
      '<button type="button" class="go" id="rt-cm-buscar">🚛 Buscar trabajo</button>' +
      '<button type="button" class="taxi" id="rt-cm-taxi">🚕 Modo TAXI</button>' +
       '<button type="button" id="rt-cm-hud">🖥️ HUD</button>' +
      '<button type="button" id="rt-cm-cancelar" style="border-color:#ef4444;color:#fca5a5">✕ Cancelar ruta</button>';
    document.body.appendChild(bar);
    bar.querySelector("#rt-cm-buscar").onclick = buscarTrabajo;
    bar.querySelector("#rt-cm-cancelar").onclick = function () {
      localStorage.removeItem("rt_contrato_activo");
      localStorage.removeItem("rt_destino_fijo");
      localStorage.removeItem("rt_origen_fijo");
      if (typeof quitarDestinoManual === "function") quitarDestinoManual();
      cerrarTarjetas();
      var info = document.getElementById("rt-cm-info");
      if (info) info.textContent = "🚛 Sin ruta: busca trabajo o coge carga en ETS2";
      if (typeof toast === "function") toast("Ruta cancelada", "ok");
    };
    bar.querySelector("#rt-cm-hud").onclick = function () {
      try { window.location.href = "rutavoy-hud://abrir"; } catch (_) {}
    };
    bar.querySelector("#rt-cm-taxi").onclick = function () {
      localStorage.setItem("rt_modo_activo", "taxi");
      window.location.href = "taxi.html";
    };
  }, 500);
})();
