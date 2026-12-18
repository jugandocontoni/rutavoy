(function () {
  let capa = null;
  if (window.L && window.L.Map && !window.L.Map.prototype.__rvCap) {
    const _al = window.L.Map.prototype.addLayer;
    window.L.Map.prototype.addLayer = function () {
      window.__rvMapa = this;
      return _al.apply(this, arguments);
    };
    window.L.Map.prototype.__rvCap = true;
  }

  function aLatLng(m, x, y) {
    if (typeof window.ets2ToLatLng === "function") return window.ets2ToLatLng(Number(x), Number(y));
    return m.unproject([Number(x), Number(y)], m.getMaxZoom ? m.getMaxZoom() : 6);
  }

  function limpiar() {
    if (window.__rvMapa && capa) {
      try { window.__rvMapa.removeLayer(capa); } catch (_) {}
    }
    capa = null;
  }

  function pintar(origen, destino) {
    limpiar();
    const m = window.__rvMapa;
    if (!m || !window.L || !origen || !destino) return false;
    const g = window.L.layerGroup();
    const pts = [];
    [
      { p: origen, txt: "ORIGEN: " + origen.nombre, r: 9 },
      { p: destino, txt: "DESTINO: " + destino.nombre, r: 11 }
    ].forEach((it) => {
      const ll = aLatLng(m, it.p.x, it.p.y);
      pts.push(ll);
      window.L.circleMarker(ll, {
        radius: it.r,
        color: "#0f172a",
        weight: 3,
        fillColor: "#facc15",
        fillOpacity: 1
      }).bindTooltip(it.txt, { permanent: true, direction: "top" }).addTo(g);
    });
    g.addTo(m);
    capa = g;
    try { m.fitBounds(pts, { padding: [40, 40], maxZoom: 5 }); } catch (_) {}
    return true;
  }

  window.RUTAVOY_TAXI_PINES = { pintar, limpiar };
})();