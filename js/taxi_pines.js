if (window.L && typeof window.L.map === 'function' && !window.L.map.__rvHook) { const _om = window.L.map; const _wm = function() { const m = _om.apply(this, arguments); window.__rvMapa = m; return m; }; _wm.__rvHook = true; window.L.map = _wm; }
(function () {
  let capa = null;

  function buscarMapa() { if (window.__rvMapa) return window.__rvMapa; if (window.__rvMapa) return window.__rvMapa;
    for (const k of Object.keys(window)) {
      const v = window[k];
      if (v && typeof v.addLayer === "function" && typeof v.eachLayer === "function" && typeof v.getCenter === "function") {
        return v;
      }
    }
    return null;
  }

  function aLatLng(m, x, y) {
    if (typeof window.ets2ToLatLng === "function") return window.ets2ToLatLng(x, y);
    if (typeof window.coordsToLatLng === "function") return window.coordsToLatLng(x, y);
    if (m && m.options && m.options.crs && typeof m.options.crs.pointToLatLng === "function") {
      return m.unproject([Number(x), Number(y)], m.getMaxZoom ? m.getMaxZoom() : 6);
    }
    return [Number(y), Number(x)];
  }

  function limpiar() {
    const m = buscarMapa();
    if (m && capa) {
      try { m.removeLayer(capa); } catch (_) {}
    }
    capa = null;
  }

  function pintar(origen, destino) {
    limpiar();
    const m = buscarMapa();
    if (!m || !window.L || !origen || !destino) return false;
    const g = window.L.layerGroup();
    const pts = [];
    [
      { p: origen, txt: "TAXI ORIGEN: " + origen.nombre, r: 9 },
      { p: destino, txt: "TAXI DESTINO: " + destino.nombre, r: 11 }
    ].forEach((item) => {
      const ll = aLatLng(m, item.p.x, item.p.y);
      pts.push(ll);
      window.L.circleMarker(ll, {
        radius: item.r,
        color: "#0f172a",
        weight: 3,
        fillColor: "#facc15",
        fillOpacity: 1
      }).bindTooltip(item.txt, { permanent: true, direction: "top" }).addTo(g);
    });
    g.addTo(m);
    capa = g;
    try { m.fitBounds(pts, { padding: [40, 40], maxZoom: 6 }); } catch (_) {}
    return true;
  }

  window.RUTAVOY_TAXI_PINES = { pintar, limpiar };
})();