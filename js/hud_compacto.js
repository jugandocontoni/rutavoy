/* RUTAVOY HUD: compacto en ventana pequeña (un monitor, sobre el juego)
   y panel completo en ventana grande (segundo monitor). Solo con ?hud=1. */
(function () {
  if (new URLSearchParams(location.search).get("hud") !== "1") return;
  var css = document.createElement("style");
  css.textContent = [
    "body.rt-hud-compacto header, body.rt-hud-compacto aside.sidebar, body.rt-hud-compacto #btn-soporte-float{display:none !important;}",
    "body.rt-hud-compacto #map{position:fixed !important;inset:0 !important;width:100% !important;height:100% !important;}",
    "body.rt-hud-compacto #rt-cm-bar, body.rt-hud-compacto #rt-tx-bar{bottom:18px !important;font-size:13px !important;padding:10px 18px !important;}",
    "body.rt-hud-compacto #rt-cm-cards{bottom:78px !important;}"
  ].join("\n");
  document.head.appendChild(css);
  function aplicar() {
    document.body.classList.toggle("rt-hud-compacto", (window.innerWidth < 1400 || window.innerHeight < 420));
    if (typeof map !== "undefined" && map && map.invalidateSize) setTimeout(function () { map.invalidateSize(); }, 300);
  }
  window.addEventListener("resize", aplicar);
  setInterval(aplicar, 2000);
  aplicar();
})();
