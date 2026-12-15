/* ===== HUD MAPA (PARTE 1: MENÚS DESPLEGABLES) ===== */
window._rtBarraFiltros = function() {
  const b = Array.from(document.querySelectorAll('button')).find(x => (x.textContent || '').includes('Seguir mi camión'));
  return b ? b.parentElement : null;
};

window._rtCrearMenusMapa = function() {
  if (typeof perfil === "undefined" || !perfil) return;

  const bf = window._rtBarraFiltros();
  if (bf && !bf.classList.contains('rv-filtros-abiertos') && !bf.classList.contains('rv-filtros-ocultos')) {
    bf.classList.add('rv-filtros-ocultos');
  }

  if (document.getElementById('rv-top-indices')) return;

  const topDiv = document.createElement('div');
  topDiv.id = 'rv-top-indices';
  topDiv.innerHTML =
    '<button type="button" id="btn-menu-indice" class="btn btn-cyan btn-sm" style="font-weight:800">📑 ÍNDICE ▾</button>' +
    '<button type="button" id="btn-menu-filtros" class="btn btn-gold btn-sm" style="font-weight:800">🗺️ ÍNDICE DEL MAPA ▾</button>' +
    '<button type="button" id="btn-abrir-cargas" class="btn btn-dark btn-sm" style="font-weight:700;border:1px solid var(--gold)">📋 Cargas / Destino</button>';
  document.body.appendChild(topDiv);

  const drop = document.createElement('div');
  drop.id = 'rv-dropdown-indice';
  drop.className = 'hidden';
  document.body.appendChild(drop);

  document.querySelectorAll('.tabs button').forEach(function(origBtn) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-dark btn-sm'; b.style.textAlign = 'left';
    b.innerHTML = origBtn.innerHTML;
    b.onclick = function() {
      origBtn.click();
      drop.classList.add('hidden');
      const esMapa = (origBtn.textContent || '').includes('Mapa');
      document.body.classList.toggle('en-tab-no-mapa', !esMapa);
      if (esMapa && typeof map !== 'undefined' && map) setTimeout(() => map.invalidateSize(), 150);
    };
    drop.appendChild(b);
  });

  document.getElementById('btn-menu-indice').onclick = function(e) {
    e.stopPropagation(); drop.classList.toggle('hidden');
    const f = window._rtBarraFiltros(); if (f) { f.classList.remove('rv-filtros-abiertos'); f.classList.add('rv-filtros-ocultos'); }
  };
  document.getElementById('btn-menu-filtros').onclick = function(e) {
    e.stopPropagation(); drop.classList.add('hidden');
    const f = window._rtBarraFiltros(); if (f) { const ab = f.classList.toggle('rv-filtros-abiertos'); f.classList.toggle('rv-filtros-ocultos', !ab); }
  };
  document.getElementById('btn-abrir-cargas').onclick = function(e) {
    e.stopPropagation();
    const s = document.querySelector('aside.sidebar'); if (s) s.classList.toggle('rv-drawer-open');
  };
};

/* ===== HUD MAPA (PARTE 2: BARRA INFERIOR EN VIVO) ===== */
(function() {
  let _hudClaveRuta = '', _hudKmFijo = 0, _hudPagoFijo = 0;
  function actualizarHud() {
    if (window._rtCrearMenusMapa) window._rtCrearMenusMapa();
    if (typeof perfil === "undefined" || !perfil) return;

    if (!document.getElementById('rv-hud-viaje')) {
      const hud = document.createElement('div');
      hud.id = 'rv-hud-viaje';
      hud.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>🚩 <b id="hud-orig" style="color:#fff">—</b> ➔ 🎯 <b id="hud-dest" style="color:var(--gold)">Sin destino</b></span>' +
          '<span>| 📏 Total: <b id="hud-km-tot" style="color:#38bdf8">0 km</b> • Faltan: <b id="hud-km-rest" style="color:#fbbf24">0 km</b></span>' +
          '<span>| 💰 Neto: <b id="hud-pago" style="color:var(--green)">0 R$</b></span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>⛽ <b id="hud-comb">—</b></span>' +
          '' +
        '</div>';
      document.body.appendChild(hud);
    }

    if (typeof perfil === 'undefined' || !perfil) return;
    let c = null; try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    const origNom = (c && c.origenNom) || (typeof origenViaje !== 'undefined' && origenViaje && (origenViaje.nombre || origenViaje.codigo)) || (perfil.ubicacion || '—');
    const destCod = (c && c.destinoCod) || (typeof destinoManualCod !== 'undefined' ? destinoManualCod : '');
    const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
    const destNom = (c && c.destinoNom) || (destObj && (destObj.nombre || destCod)) || 'Sin destino';

    const kmDbHud = (typeof perfil !== 'undefined' && perfil && perfil.destino_activo === destCod && Number(perfil.km_fijados || 0) > 0) ? Number(perfil.km_fijados) : 0;
    const kmMemHud = (window._rvRutaTarifaFija && window._rvRutaTarifaFija.cod === destCod && window._rvRutaTarifaFija.km > 0) ? Number(window._rvRutaTarifaFija.km) : 0;
    let kmTot = kmDbHud || kmMemHud || (c && c.km ? Number(c.km) : 0);
    let pagoNeto = 0;
    const panelDer = document.querySelector('aside.sidebar');
    const txtDer = panelDer ? (panelDer.innerText || '') : '';
    if (!kmTot && txtDer) {
      const mKm = txtDer.match(/Ruta(?:s*1)?s*:?s*~?(d+)s*km/i);
      if (mKm) kmTot = Number(mKm[1]);
    }?([\d.]+)\s*R\$/i);
      if (mTar) { const valTar = Number(mTar[1].replace(/\./g, '')); if (valTar > 0) pagoNeto = valTar; }
    }
    let kmRest = 0;
    if (destObj && destObj.x != null && typeof distKmEts === 'function') {
      const px = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) ? ultimaTelemetria.x : (origenViaje ? origenViaje.x : null);
      const pz = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null) ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : (origenViaje ? origenViaje.y : null);
      if (px != null && pz != null && typeof origenViaje !== 'undefined' && origenViaje) {
        const dRectaTot = Math.max(1, distKmEts(origenViaje.x, origenViaje.y, destObj.x, destObj.y));
        const dRectaRest = Math.max(0, distKmEts(px, pz, destObj.x, destObj.y));
        if (!kmTot) kmTot = Math.round(dRectaTot);
        kmRest = Math.min(kmTot, Math.max(0, Math.round(kmTot * (dRectaRest / dRectaTot))));
      } else if (px != null && pz != null) {
        kmRest = Math.max(0, Math.round(distKmEts(px, pz, destObj.x, destObj.y)));
        if (!kmTot) kmTot = kmRest;
      }
    }
    if (!pagoNeto && kmTot > 0 && typeof CFG !== 'undefined') {
      const t1 = Number(CFG.tramo1_km || 300), t2 = Number(CFG.tramo2_km || 900), t3 = Number(CFG.tramo3_km || 2000);
      const p2 = Number(CFG.tramo2_pct || 0.55), p3 = Number(CFG.tramo3_pct || 0.30), p4 = Number(CFG.tramo4_pct || 0.15);
      const kmEf = kmTot <= t1 ? kmTot : kmTot <= t2 ? t1 + (kmTot - t1) * p2 : kmTot <= t3 ? t1 + (t2 - t1) * p2 + (kmTot - t2) * p3 : t1 + (t2 - t1) * p2 + (t3 - t2) * p3 + (kmTot - t3) * p4;
      pagoNeto = Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + kmEf * Number(CFG.tarifa_km || 6.8)) * Number(CFG.mult_evento || 1)));
    }
    const comb = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.comb_l != null) ? Math.round(Number(ultimaTelemetria.comb_l)) + ' L' : '—';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hud-orig', origNom); set('hud-dest', destNom);
    set('hud-km-tot', kmTot + ' km'); set('hud-km-rest', kmRest + ' km');
    let pagoFinalHud = (typeof window.rtEsCamionPropio === 'function' && !window.rtEsCamionPropio()) ? Math.round(pagoNeto * 0.80) : pagoNeto;
    let kmTotMostrar = kmTot;
    const kmDb = (typeof perfil !== 'undefined' && perfil && Number(perfil.km_fijados || 0) > 0 && perfil.destino_activo === destCod) ? Number(perfil.km_fijados) : 0;
    if ((window._rvRutaTarifaFija && window._rvRutaTarifaFija.km > 0) || kmDb > 0) {
      if (!window._rvRutaTarifaFija && kmDb > 0) window._rvRutaTarifaFija = { cod: destCod, km: kmDb };
      kmTotMostrar = window._rvRutaTarifaFija.km;
      const t1 = Number(CFG.tramo1_km || 300), t2 = Number(CFG.tramo2_km || 900), t3 = Number(CFG.tramo3_km || 2000);
      const p2 = Number(CFG.tramo2_pct || 0.55), p3 = Number(CFG.tramo3_pct || 0.30), p4 = Number(CFG.tramo4_pct || 0.15);
      const kmEfFijo = kmTotMostrar <= t1 ? kmTotMostrar : kmTotMostrar <= t2 ? t1 + (kmTotMostrar - t1) * p2 : kmTotMostrar <= t3 ? t1 + (t2 - t1) * p2 + (kmTotMostrar - t2) * p3 : t1 + (t2 - t1) * p2 + (t3 - t2) * p3 + (kmTotMostrar - t3) * p4;
      const baseFijo = Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + kmEfFijo * Number(CFG.tarifa_km || 6.8)) * Number(CFG.mult_evento || 1)));
      pagoFinalHud = (typeof window.rtEsCamionPropio === 'function' && !window.rtEsCamionPropio()) ? Math.round(baseFijo * 0.80) : baseFijo;
    }
    set('hud-km-tot', kmTotMostrar + ' km');
    set('hud-pago', '+' + pagoFinalHud + ' ' + M());
        set('hud-comb', comb);
              }

  setInterval(actualizarHud, 1200);
})();







