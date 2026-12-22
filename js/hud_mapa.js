/* ===== HUD MAPA (PARTE 1: MENÚS DESPLEGABLES) ===== */
window._rtBarraFiltros = function() {
  const b = Array.from(document.querySelectorAll('button')).find(x => (x.textContent || '').includes('Seguir mi'));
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
    '<button type="button" id="btn-abrir-cargas" class="btn btn-dark btn-sm" style="font-weight:700;border:1px solid var(--gold)">📋 ' + (/taxi\.html$/i.test(location.pathname) ? 'Carreras / Destino' : 'Cargas / Destino') + '</button>';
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
  function actualizarHud() {
    if (window._rtCrearMenusMapa) window._rtCrearMenusMapa();
    if (typeof perfil === "undefined" || !perfil) return;

    if (!document.getElementById('rv-hud-viaje')) {
      const hud = document.createElement('div');
      hud.id = 'rv-hud-viaje';
      hud.innerHTML = '<div id="hud-progreso-track"><div id="hud-progreso-fill"></div></div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>🚩 <b id="hud-orig" style="color:#fff">—</b> ➔ 🎯 <b id="hud-dest" style="color:var(--gold)">Sin destino</b></span>' +
          '<span>| 📏 <b id="hud-km-tot" style="display:none">0 km</b>Faltan: <b id="hud-km-rest" style="color:#fbbf24">0 km</b></span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>⛽ <b id="hud-comb">—</b></span>' +
          '' +
        '</div>';
      document.body.appendChild(hud);
    }

    if (typeof perfil === 'undefined' || !perfil) return;
    let c = null;
    const origNom = (c && c.origenNom) || (typeof origenViaje !== 'undefined' && origenViaje && (origenViaje.nombre || origenViaje.codigo)) || (perfil.ubicacion || '—');
    const destCod = (c && c.destinoCod) || (typeof destinoManualCod !== 'undefined' ? destinoManualCod : '');
    const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
    const gpsEtsKm = 0; const destNom = (c && c.destinoNom) || (destObj && (destObj.nombre || destCod)) || 'Sin destino';

    const gpsRealEts = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.conectado && Number(ultimaTelemetria.ruta_gps_km || 0) > 0) ? Math.round(Number(ultimaTelemetria.ruta_gps_km)) : 0; let kmTot = (c && c.km ? Number(c.km) : 0) || gpsRealEts;
    let pagoNeto = c && c.pago ? Number(c.pago) : 0;
    const panelDer = document.querySelector('aside.sidebar');
    const txtDer = panelDer ? (panelDer.innerText || '') : '';
    if (!kmTot && txtDer) {
      const mKm = txtDer.match(/Ruta(?:\s*1)?\s*:?\s*~?(\d+)\s*km/i);
      if (mKm) kmTot = Number(mKm[1]);
    }
    if (!pagoNeto && txtDer) {
      const mTar = txtDer.match(/Máximo Pro[\s\S]{0,40}?([\d.]+)\s*R\$/i) || txtDer.match(/Tarifa base[\s\S]{0,40}?([\d.]+)\s*R\$/i);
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
    } else if (gpsEtsKm > 0) {
      kmRest = gpsEtsKm;
    }
    if (!pagoNeto && kmTot > 0 && typeof CFG !== 'undefined') {
      const t1 = Number(CFG.tramo1_km || 300), t2 = Number(CFG.tramo2_km || 900), t3 = Number(CFG.tramo3_km || 2000);
      const p2 = Number(CFG.tramo2_pct || 0.55), p3 = Number(CFG.tramo3_pct || 0.30), p4 = Number(CFG.tramo4_pct || 0.15);
      const kmEf = kmTot <= t1 ? kmTot : kmTot <= t2 ? t1 + (kmTot - t1) * p2 : kmTot <= t3 ? t1 + (t2 - t1) * p2 + (kmTot - t2) * p3 : t1 + (t2 - t1) * p2 + (t3 - t2) * p3 + (kmTot - t3) * p4;
      pagoNeto = Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + kmEf * Number(CFG.tarifa_km || 6.8)) * Number(CFG.mult_evento || 1)));
    }
    
    if (!window._rvCombPoll && typeof fetch === 'function') {
      window._rvCombPoll = setInterval(async function() { if (window._rvPuenteOffTs || (window._rvCombFalloTs && (Date.now() - window._rvCombFalloTs) < 60000)) return;
        try {
          const r = await fetch("http://127.0.0.1:8765/telemetry", { cache: 'no-store' });
          if (!r.ok) return;
          const j = await r.json();
          window._rvCombFalloTs = 0; if (j && j.comb_l != null) {
            window._rvCombVivo = Math.round(Number(j.comb_l));
            if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ultimaTelemetria.comb_l = j.comb_l;
          }
        } catch (_) { window._rvCombFalloTs = Date.now(); }
      }, 2000);
    }
    const combVal = (window._rvCombVivo != null)
      ? window._rvCombVivo
      : ((typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.comb_l != null) ? Math.round(Number(ultimaTelemetria.comb_l)) : null);
    const comb = combVal != null ? combVal + ' L' : '—';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hud-orig', origNom); set('hud-dest', destNom);
    const kmFaltanFinal = gpsRealEts > 0 ? gpsRealEts : kmRest; set('hud-km-tot', (kmTot || kmFaltanFinal) + ' km'); set('hud-km-rest', kmFaltanFinal + ' km');
    
        set('hud-comb', comb); const _pf = document.getElementById('hud-progreso-fill'); if (_pf) { const _pct = (kmTot > 0 && kmFaltanFinal >= 0) ? Math.max(0, Math.min(100, Math.round(((kmTot - kmFaltanFinal) / kmTot) * 100))) : 0; _pf.style.width = _pct + '%'; }
              }

  setInterval(actualizarHud, 1200);
})();



















(function() {
  function actualizarBarraDesgasteHud() {
    const hud = document.getElementById('rv-hud-viaje');
    if (!hud) return;
    let wrap = document.getElementById('hud-desg-wrap');
    if (!wrap) {
      wrap = document.createElement('span');
      wrap.id = 'hud-desg-wrap';
      wrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px';
      wrap.innerHTML = '| 🔧 Desgaste: <span style="display:inline-block;width:64px;height:8px;border-radius:99px;background:rgba(148,163,184,0.22);overflow:hidden;vertical-align:middle"><span id="hud-desg-bar" style="display:block;height:100%;width:0%;background:#22c55e;transition:width 0.3s ease,background 0.3s ease"></span></span> <b id="hud-desg-pct">0.0%</b>';
      hud.appendChild(wrap);
    }
    const pDesg = (typeof perfil !== 'undefined' && perfil) ? Number(perfil.desgaste_acum || 0) : 0;
    const lDesg = Number(localStorage.getItem('rt_desgaste_local') || 0);
    const desg = Math.max(0, Math.min(100, Math.max(isNaN(pDesg) ? 0 : pDesg, isNaN(lDesg) ? 0 : lDesg)));
    const critico = desg >= 80;
    const bar = document.getElementById('hud-desg-bar');
    const pct = document.getElementById('hud-desg-pct');
    const _desgVal = Math.max(pDesg, lDesg);
    wrap.classList.toggle('rv-sin-pulso', _desgVal < 1);
    if (_desgVal < 1) {
      document.querySelectorAll('.rv-ico-emergencia').forEach(function(el) {
        el.classList.remove('rv-ico-emergencia');
      });
    }
    if (bar) {
      bar.style.width = desg.toFixed(1) + '%';
      bar.style.background = critico ? '#ef4444' : '#22c55e';
    }
    if (pct) {
      pct.textContent = desg.toFixed(1) + '%';
      pct.style.color = critico ? '#ef4444' : '#22c55e';
    }
  }
  setInterval(actualizarBarraDesgasteHud, 1200);
})();

