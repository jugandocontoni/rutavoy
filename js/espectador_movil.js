/* RUTAVOY espectador móvil/tablet: sin puente, solo login.
   Muestra jugadores en el mapa, seguir mi camión/taxi y voz manos libres. */
(function () {
  if (new URLSearchParams(location.search).get("hud") === "1") return;
  var ua = navigator.userAgent || "";
  var esMovilTablet = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua) ||
    ((navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width || 9999, screen.height || 9999) <= 1180);
  window.rtEsMovilTablet = esMovilTablet;
  if (!esMovilTablet) return;
  document.body.classList.add("rt-espectador-movil");

  var css = document.createElement("style");
  css.textContent = [
    "#rt-espectador-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:54px;z-index:2147483001;display:flex;align-items:center;gap:6px;max-width:96vw;padding:6px 8px;border-radius:999px;background:rgba(15,23,42,.96);border:1.5px solid #22c55e;box-shadow:0 8px 26px rgba(0,0,0,.8);font:800 12px Segoe UI,sans-serif;color:#f8fafc;white-space:nowrap;overflow-x:auto;}",
    "#rt-espectador-bar button{padding:5px 10px;border-radius:999px;border:1px solid #334155;background:#111c32;color:#f8fafc;font:800 12px Segoe UI,sans-serif;cursor:pointer;}",
    "#rt-espectador-bar .go{background:#22c55e;color:#052e16;border-color:#22c55e;}",
    "body.rt-espectador-movil #rv-aviso-puente-pc,body.rt-espectador-movil #aviso-puente-taxi,body.rt-espectador-movil #btn-conectar-puente{display:none !important;}"
  ].join("\n");
  document.head.appendChild(css);

  function logueado() {
    var ov = document.getElementById("auth-overlay");
    var oculto = !!(ov && (ov.classList.contains("hidden") || ov.style.display === "none"));
    return document.body.classList.contains("en-app") && oculto;
  }

  function ocultarPuente() {
    ["rv-aviso-puente-pc", "aviso-puente-taxi", "btn-conectar-puente"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
    var st = document.getElementById("sim-status");
    if (st && /puente/i.test(st.textContent || "")) {
      st.textContent = "👁️ Modo espectador: jugadores en vivo, sin puente";
    }
    /* Controles que exigen puente en este dispositivo: fuera en espectador.
       Se conservan cambiar de modo camión/taxi y cancelar ruta. */
    ["rt-cm-buscar", "rt-tx-pedir"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.style.display = "none";
    });
    var infoTx = document.getElementById("rt-tx-info");
    if (infoTx && /Listo/.test(infoTx.textContent || "")) infoTx.textContent = "👁️ Modo espectador taxi";
  }

  function pintarBarra() {
    if (!logueado()) {
      var vieja = document.getElementById("rt-espectador-bar");
      if (vieja) vieja.remove();
      return;
    }
    ocultarPuente();
    var bar = document.getElementById("rt-espectador-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "rt-espectador-bar";
      bar.innerHTML =
        '<span id="rt-esp-info">👁️ Modo espectador</span>' +
        '<button type="button" class="go" id="rt-esp-seguir">🎯 Seguir mi camión</button>' +
        '<button type="button" id="rt-esp-voz">🎙️ Voz</button>';
      document.body.appendChild(bar);
      bar.querySelector("#rt-esp-seguir").onclick = function () {
        if (typeof window.rtSeguirMiCamion === "function") window.rtSeguirMiCamion();
      };
      bar.querySelector("#rt-esp-voz").onclick = function () {
        var vc = window.rvVoiceCopilot;
        if (!vc) { if (typeof toast === "function") toast("La voz se está cargando, toca otra vez en un momento", "info"); return; }
        if (!vc.handsFree) vc.toggleHandsFree();
        else if (!vc.listening && vc.recognition) { try { vc.recognition.start(); } catch (_) {} if (typeof toast === "function") toast("🎙️ Te escucho: di «Oye, sigue mi camión» o «Oye, saldo»", "ok"); }
        else if (typeof toast === "function") toast("🎙️ Manos libres activo: di «Oye…» y tu orden", "ok");
      };
    }
    var jugadores = window._rvRadarJugadores ? Object.keys(window._rvRadarJugadores).length : 0;
    var yo = window._rvYoEnRadar ? 1 : 0;
    var info = document.getElementById("rt-esp-info");
    if (info) info.textContent = "👁️ Espectador · " + (jugadores + yo) + " en ruta";
    var btn = document.getElementById("rt-esp-seguir");
    if (btn) btn.textContent = window._rvSiguiendoJugador ? "🎯 Siguiendo (toca para soltar)" : "🎯 Seguir mi camión";
  }

  /* Primer toque tras login: arranca manos libres si el navegador lo bloqueó. */
  document.addEventListener("pointerdown", function () {
    if (!logueado()) return;
    var vc = window.rvVoiceCopilot;
    if (vc && vc.handsFree && !vc.listening && vc.recognition) {
      try { vc.recognition.start(); } catch (_) {}
    }
  }, { once: true });

  setInterval(pintarBarra, 1500);
  pintarBarra();
})();
