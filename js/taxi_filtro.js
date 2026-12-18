(function () {
  let capaTodas = null;
  let soloT = false;
  let ocultos = [];

  function aLatLng(m, x, y) {
    if (typeof window.ets2ToLatLng === "function") return window.ets2ToLatLng(Number(x), Number(y));
    return m.unproject([Number(x), Number(y)], m.getMaxZoom ? m.getMaxZoom() : 6);
  }

  function iconoCuadradoT() {
    return window.L.divIcon({
      className: "",
      html: '<div style="width:22px;height:22px;border-radius:4px;background:#0f172a;color:#facc15;border:2px solid #facc15;font:900 13px/18px Segoe UI,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.7);">T</div>',
      iconSize: window.L.point(22, 22),
      iconAnchor: window.L.point(11, 11)
    });
  }

  function restaurar() {
    const m = window.__rvMapa;
    if (m && capaTodas) {
      try { m.removeLayer(capaTodas); } catch (_) {}
    }
    capaTodas = null;
    ocultos.forEach((el) => { el.style.display = el.dataset.rtPrevDisp || ""; });
    ocultos = [];
    soloT = false;
  }

  async function activarSoloParadasT() {
    if (soloT) {
      restaurar();
      return;
    }
    const m = window.__rvMapa;
    const sb = window.sb || window.supabaseClient;
    if (!m || !sb || !window.L) return;

    restaurar();
    soloT = true;

    const pane = m.getPane && m.getPane("markerPane");
    if (pane) {
      Array.from(pane.children).forEach((el) => {
        el.dataset.rtPrevDisp = el.style.display || "";
        el.style.display = "none";
        ocultos.push(el);
      });
    }

    const { data } = await sb
      .from("rt_nodos")
      .select("codigo,nombre,pais,x,y")
      .eq("cat", "PARADA_TAXI");

    const g = window.L.layerGroup();
    (data || []).forEach((p) => {
      const ll = aLatLng(m, p.x, p.y);
      window.L.marker(ll, { icon: iconoCuadradoT(), zIndexOffset: 1500 })
        .bindTooltip(p.nombre + " (" + p.pais + ")", { direction: "top" })
        .addTo(g);
    });
    g.addTo(m);
    capaTodas = g;
  }

  function inyectarOpcionIndice() {
    if (document.getElementById("rt-opt-parada-taxi")) return;
    const candidatos = Array.from(document.querySelectorAll("button, div, span, a"));
    const btnIndice = candidatos.find((el) => /ÍNDICE DEL MAPA|INDICE DEL MAPA/i.test((el.textContent || "").trim()) && el.children.length <= 2);
    if (!btnIndice) return;

    const menu = btnIndice.nextElementSibling || btnIndice.parentElement;
    if (!menu) return;

    menu.addEventListener("click", (ev) => {
      if (soloT && ev.target && ev.target.id !== "rt-opt-parada-taxi") {
        restaurar();
      }
    }, true);

    const opt = document.createElement("button");
    opt.id = "rt-opt-parada-taxi";
    opt.type = "button";
    opt.textContent = "T  PARADA TAXI";
    opt.style.cssText = "display:block;width:100%;text-align:left;padding:7px 10px;margin-top:4px;border:1px solid #facc15;border-radius:6px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;";
    opt.onclick = (e) => {
      e.stopPropagation();
      activarSoloParadasT();
    };
    menu.appendChild(opt);
  }

  setInterval(inyectarOpcionIndice, 700);
})();