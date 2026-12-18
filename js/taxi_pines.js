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

  function iconoT(esDestino) {
    const bg = esDestino ? "#facc15" : "#0f172a";
    const fg = esDestino ? "#0f172a" : "#facc15";
    const sz = window.L.point(26, 26);
    const anc = window.L.point(13, 13);
    return window.L.divIcon({
      className: "",
      html: '<div style="width:26px;height:26px;border-radius:4px;background:' + bg + ';color:' + fg + ';border:2px solid #facc15;font:900 15px/22px Segoe UI,sans-serif;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.75);">T</div>',
      iconSize: sz,
      iconAnchor: anc
    });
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
    const pad = window.L.point(40, 40);
    [
      { p: origen, txt: "ORIGEN: " + origen.nombre, dst: false },
      { p: destino, txt: "DESTINO: " + destino.nombre, dst: true }
    ].forEach((it) => {
      const ll = aLatLng(m, it.p.x, it.p.y);
      pts.push(ll);
      window.L.marker(ll, { icon: iconoT(it.dst), zIndexOffset: 2000 })
        .bindTooltip(it.txt, { permanent: true, direction: "top", offset: [0, -14] })
        .addTo(g);
    });
    g.addTo(m);
    capa = g;
    try { m.fitBounds(pts, { padding: pad, maxZoom: 5 }); } catch (_) {}
    return true;
  }

  window.RUTAVOY_TAXI_PINES = { pintar, limpiar };
})();