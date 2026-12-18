(function () {
  let capaTodas = null;
  let soloT = false;

  if (!document.getElementById("rt-estilo-solo-t")) {
    const st = document.createElement("style");
    st.id = "rt-estilo-solo-t";
    st.textContent = ".rt-parada-taxi-cuadrada,.rt-marca-t div{border-radius:4px!important;background:#0f172a!important;color:#facc15!important;border:2px solid #facc15!important;font-weight:900!important;text-align:center!important;} body.rt-solo-paradas-t .leaflet-marker-pane>*:not(.rt-marca-t){display:none!important;}";
    document.head.appendChild(st);
  }

  function encontrarMapa() {
    if (window.__rvMapa && typeof window.__rvMapa.addLayer === "function") return window.__rvMapa;
    for (const k of Object.keys(window)) {
      try {
        const v = window[k];
        if (v && typeof v.addLayer === "function" && typeof v.getPane === "function") {
          window.__rvMapa = v;
          return v;
        }
      } catch (_) {}
    }
    return null;
  }

  function aLatLng(m, x, y) {
    if (typeof window.ets2ToLatLng === "function") return window.ets2ToLatLng(Number(x), Number(y));
    return m.unproject([Number(x), Number(y)], m.getMaxZoom ? m.getMaxZoom() : 6);
  }

  function iconoCuadradoT() {
    return window.L.divIcon({
      className: "rt-marca-t",
      html: '<div style="width:22px;height:22px;line-height:18px;font-size:13px;">T</div>',
      iconSize: window.L.point(22, 22),
      iconAnchor: window.L.point(11, 11)
    });
  }

  function refrescarMapa(m) {
    try { m.fire("moveend"); m.fire("zoomend"); } catch (_) {}
  }

  function restaurar() {
    const m = encontrarMapa();
    soloT = false;
    window.__rvSoloParadaTaxi = false;
    document.body.classList.remove("rt-solo-paradas-t");
    if (m && capaTodas) {
      try { m.removeLayer(capaTodas); } catch (_) {}
    }
    capaTodas = null;
    if (m) refrescarMapa(m);
    const btn = document.getElementById("rt-opt-parada-taxi");
    if (btn) btn.textContent = "T  PARADA TAXI";
  }

  async function activarSoloParadasT() {
    const btn = document.getElementById("rt-opt-parada-taxi");
    if (soloT) {
      restaurar();
      return;
    }
    const m = encontrarMapa();
    const sb = window.sb || window.supabaseClient;
    if (!m || !sb || !window.L) return;

    try { localStorage.removeItem("rt_nodos_v1"); } catch (_) {}
    soloT = true;
    window.__rvSoloParadaTaxi = true;
    document.body.classList.add("rt-solo-paradas-t");
    refrescarMapa(m);

    const { data, error } = await sb
      .from("rt_nodos")
      .select("codigo,nombre,pais,x,y")
      .eq("cat", "PARADA_TAXI");

    if (error || !soloT) return;

    const lista = data || [];
    const g = window.L.layerGroup();
    lista.forEach((p) => {
      const ll = aLatLng(m, p.x, p.y);
      window.L.marker(ll, { icon: iconoCuadradoT(), zIndexOffset: 2500 })
        .bindTooltip(p.nombre + " (" + p.pais + ")", { direction: "top" })
        .addTo(g);
    });
    g.addTo(m);
    capaTodas = g;
    if (btn) btn.textContent = "T  PARADA TAXI (" + lista.length + ")";
  }

  function inyectar() {
    if (document.getElementById("rt-opt-parada-taxi")) return;
    const btnIndice = Array.from(document.querySelectorAll("button"))
      .find((el) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test((el.textContent || "").trim()));
    if (!btnIndice || !btnIndice.parentElement) return;

    const opt = document.createElement("button");
    opt.id = "rt-opt-parada-taxi";
    opt.type = "button";
    opt.textContent = "T  PARADA TAXI";
    opt.style.cssText = "position:relative;z-index:2147483647;pointer-events:auto;display:inline-block;padding:7px 11px;margin-left:6px;border:2px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
    opt.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      activarSoloParadasT();
    }, true);
    btnIndice.parentElement.appendChild(opt);
  }

  setInterval(inyectar, 500);
})();