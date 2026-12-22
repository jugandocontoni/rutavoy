/* RUTAVOY HUD: compacto en ventana pequeña (un monitor, sobre el juego)
   y panel completo en ventana grande (segundo monitor). Solo con ?hud=1. */
(function () {
  if (new URLSearchParams(location.search).get("hud") !== "1") return;
  var css = document.createElement("style");
  css.textContent = [
    "body.rt-hud-compacto aside.sidebar, body.rt-hud-compacto #btn-soporte-float{display:none !important;}",
    "body.rt-hud-compacto header{position:fixed !important;top:0;left:0;right:0;z-index:2147483000;display:flex !important;flex-wrap:nowrap !important;align-items:center;gap:6px;overflow-x:auto;overflow-y:hidden;padding:5px 8px !important;background:rgba(15,23,42,.96) !important;scrollbar-width:none;}",
    "body.rt-hud-compacto header::-webkit-scrollbar{display:none}",
    "body.rt-hud-compacto header h2{font-size:15px !important;margin:0 !important;white-space:nowrap}",
    "body.rt-hud-compacto header .pill, body.rt-hud-compacto header button{white-space:nowrap;font-size:11.5px !important;padding:4px 8px !important}",
    "body.rt-hud-compacto aside.sidebar.rv-drawer-open{display:block !important;position:fixed !important;top:0;right:0;bottom:0;width:min(380px,92vw);z-index:2147483001;overflow:auto;background:#0f172a;box-shadow:-12px 0 40px rgba(0,0,0,.8)}",
    "body.rt-hud-compacto #map{position:fixed !important;inset:0 !important;width:100% !important;height:100% !important;}",
    "body.rt-hud-compacto #rt-cm-bar, body.rt-hud-compacto #rt-tx-bar{bottom:18px !important;font-size:13px !important;padding:10px 18px !important;}",
    "body.rt-hud-compacto #rt-cm-cards{bottom:78px !important;}"
  ].join("\n");
  document.head.appendChild(css);
  function aplicar() {
    document.body.classList.toggle("rt-hud-compacto", (window.innerWidth < 1400 || window.innerHeight < 420));
    if (typeof map !== "undefined" && map && map.invalidateSize) setTimeout(function () { map.invalidateSize(); }, 300);
  }
  var guardarT = null;
  function guardarTamano() {
    clearTimeout(guardarT);
    guardarT = setTimeout(function () {
      try { localStorage.setItem("rt_hud_tamano", JSON.stringify({ w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY })); } catch (_) {}
    }, 600);
  }
  window.addEventListener("resize", function () { aplicar(); guardarTamano(); });
  setTimeout(function () {
    try {
      var t = JSON.parse(localStorage.getItem("rt_hud_tamano") || "null");
      if (t && t.w > 300 && t.h > 120) { window.resizeTo(t.w, t.h); if (typeof t.x === "number") window.moveTo(t.x, t.y); }
    } catch (_) {}
  }, 900);
  setInterval(aplicar, 2000);
  aplicar();
})();
