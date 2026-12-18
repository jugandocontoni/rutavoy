(function () {
  let capaTodas = null;
  let soloT = false;
  let ocultos = [];

  function encontrarMapa() {
    if (window.__rvMapa) return window.__rvMapa;
    for (const k of Object.keys(window)) {
      const v = window[k];
      if (v && typeof v.addLayer === "function" && typeof v.getPane === "function") {
        window.__rvMapa = v;
        return v;
      }
    }
    const cont = document.querySelector(".leaflet-container");
    if (cont) {
      for (const k of Object.keys(cont)) {
        const v = cont[k];
        if (v && typeof v.addLayer === "function" && typeof v.getPane === "function") {
          window.__rvMapa = v;
          return v;
        }
      }
    }
    return null;
  }

  function aLatLng(m, x, y) {
    if (typeof window.ets2ToLatLng === "function") return window.ets2ToLatLng(Number(x), Number(y));
    return m.unproject([Number(x), Number(y)], m.getMaxZoom ? m.getMaxZoom() : 6);
  }

  function iconoCuadradoT() {
    return window.L.divIcon({
      className: "",
      html: '<div style="width:22px;height:22px;border-radius:4px;background:#0f172a;color:#facc15;border:2px solid #facc15;font:900 13px/18px Segoe UI,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.75);">T</div>',
      iconSize: window.L.point(22, 22),
      iconAnchor: window.L.point(11, 11)
    });
  }

  function restaurar() {
    const m = encontrarMapa();
    if (m && capaTodas) {
      try { m.removeLayer(capaTodas); } catch (_) {}
    }
    capaTodas = null;
    ocultos.forEach((el) => { el.style.display = el.dataset.rtPrevDisp || ""; });
    ocultos = [];
    soloT = false;
    const btn = document.getElementById("rt-opt-parada-taxi");
    if (btn) btn.textContent = "T  PARADA TAXI";
  }

  async function activarSoloParadasT() {
    if (soloT) {
      restaurar();
      return;
    }
    const btn = document.getElementById("rt-opt-parada-taxi");
    const m = encontrarMapa();
    const sb = window.sb || window.supabaseClient;
    if (!m || !sb || !window.L) {
      if (btn) btn.textContent = "T  Mueve el mapa 1 vez";
      return;
    }

    restaurar();
    soloT = true;

    ["markerPane", "overlayPane"].forEach((nombrePane) => {
      const pane = m.getPane && m.getPane(nombrePane);
      if (!pane) return;
      Array.from(pane.children).forEach((el) => {
        el.dataset.rtPrevDisp = el.style.display || "";
        el.style.display = "none";
        ocultos.push(el);
      });
    });

    const { data } = await sb
      .from("rt_nodos")
      .select("codigo,nombre,pais,x,y")
      .eq("cat", "PARADA_TAXI");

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

  function inyectarOpcionIndice() {
    if (document.getElementById("rt-opt-parada-taxi")) return;
    const btnIndice = Array.from(document.querySelectorAll("button, div, span, a"))
      .find((el) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test((el.textContent || "").trim()) && el.children.length <= 2);
    if (!btnIndice) return;

    const contenedor = btnIndice.parentElement;
    if (!contenedor) return;

    const opt = document.createElement("button");
    opt.id = "rt-opt-parada-taxi";
    opt.type = "button";
    opt.textContent = "T  PARADA TAXI";
    opt.style.cssText = "display:inline-block;padding:7px 11px;margin-left:6px;border:1px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
    opt.onclick = (e) => {
      e.stopPropagation();
      activarSoloParadasT();
    };
    contenedor.appendChild(opt);
  }

  setInterval(inyectarOpcionIndice, 600);
})();