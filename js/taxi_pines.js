(function () {
  let capa = null;
  let pines = [];
  let mapaRef = null;

  function buscarMapa() {
    if (mapaRef) return mapaRef;
    for (const k of Object.keys(window)) {
      const v = window[k];
      if (v && typeof v.addLayer === "function" && typeof v.removeLayer === "function" && typeof v.getCenter === "function") {
        mapaRef = v;
        return mapaRef;
      }
    }
    return null;
  }

  function limpiar() {
    const m = buscarMapa();
    if (m && capa) {
      try { m.removeLayer(capa); } catch (_) {}
    }
    capa = null;
    pines = [];
  }

  function pintar(origen, destino) {
    limpiar();
    const m = buscarMapa();
    if (!m || !window.L || !origen || !destino) return false;
    const g = window.L.layerGroup();
    [
      { p: origen, txt: "TAXI ORIGEN: " + origen.nombre, r: 8 },
      { p: destino, txt: "TAXI DESTINO: " + destino.nombre, r: 10 }
    ].forEach((item) => {
      const mk = window.L.circleMarker([Number(item.p.y), Number(item.p.x)], {
        radius: item.r,
        color: "#0f172a",
        weight: 2,
        fillColor: "#facc15",
        fillOpacity: 0.95
      }).bindTooltip(item.txt, { direction: "top" });
      g.addLayer(mk);
      pines.push(mk);
    });
    g.addTo(m);
    capa = g;
    return true;
  }

  window.RUTAVOY_TAXI_PINES = { pintar, limpiar };
})();