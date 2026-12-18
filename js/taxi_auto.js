(function () {
  const PUENTE = "http://localhost:8765/telemetry";
  let ultimoDetectado = null;

  function esCocheTaxi(nombre) {
    const limpio = String(nombre || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return limpio.includes("skoda superb") || limpio.includes("scout");
  }

  async function revisarVehiculo() {
    if (!window.RUTAVOY_TAXI) return;
    try {
      const tel = await fetch(PUENTE).then((r) => r.json());
      if (!tel || !tel.conectado) return;

      const detectado = esCocheTaxi(tel.camion) ? "taxi" : "camion";
      if (detectado === ultimoDetectado) return;
      ultimoDetectado = detectado;

      const actual = localStorage.getItem("rt_modo_activo") || "camion";
      if (actual !== detectado) {
        const btn = document.getElementById("rt-btn-modo-taxi");
        if (btn) {
          btn.click();
        } else {
          localStorage.setItem("rt_modo_activo", detectado);
        }
      }
    } catch (_) {}
  }

  setInterval(revisarVehiculo, 3000);
})();