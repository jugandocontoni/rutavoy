/* ===== CONTROLADOR CABINA GPS PANTALLA COMPLETA Y HUD EN VIVO ===== */
(function() {
  function initHudMapa() {
    const app = document.getElementById('app-screen');
    if (!app || app.classList.contains('hidden')) return;

    // 1. Crear botones ÍNDICE e ÍNDICE DEL MAPA arriba a la izquierda
    if (!document.getElementById('rv-top-indices')) {
      const topDiv = document.createElement('div');
      topDiv.id = 'rv-top-indices';
      topDiv.innerHTML =
        '<button type="button" id="btn-menu-indice" class="btn btn-cyan btn-sm" style="font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.5)">📑 ÍNDICE ▾</button>' +
        '<button type="button" id="btn-menu-filtros" class="btn btn-gold btn-sm" style="font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.5)">🗺️ ÍNDICE DEL MAPA ▾</button>' +
        '<button type="button" id="btn-abrir-cargas" class="btn btn-dark btn-sm" style="font-weight:700;border:1px solid var(--gold)">📋 Cargas / Destino</button>';
      document.body.appendChild(topDiv);

      const drop = document.createElement('div');
      drop.id = 'rv-dropdown-indice';
      drop.className = 'hidden';
      document.body.appendChild(drop);

      // Clonar botones de .tabs dentro de ÍNDICE
      document.querySelectorAll('.tabs button').forEach(function(origBtn) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn btn-dark btn-sm';
        b.style.textAlign = 'left';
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
        e.stopPropagation();
        drop.classList.toggle('hidden');
        const barraF = encontrarBarraFiltros();
        if (barraF) { barraF.classList.remove('rv-filtros-abiertos'); barraF.classList.add('rv-filtros-ocultos'); }
      };

      document.getElementById('btn-menu-filtros').onclick = function(e) {
        e.stopPropagation();
        drop.classList.add('hidden');
        const barraF = encontrarBarraFiltros();
        if (barraF) {
          const abierto = barraF.classList.toggle('rv-filtros-abiertos');
          barraF.classList.toggle('rv-filtros-ocultos', !abierto);
        }
      };

      document.getElementById('btn-abrir-cargas').onclick = function(e) {
        e.stopPropagation();
        const sbPanel = document.querySelector('aside.sidebar');
        if (sbPanel) sbPanel.classList.toggle('rv-drawer-open');
      };

      // Cerrar desplegables al tocar el mapa
      document.addEventListener('click', function(e) {
        if (!e.target.closest('#rv-dropdown-indice') && !e.target.closest('#btn-menu-indice')) drop.classList.add('hidden');
        const barraF = encontrarBarraFiltros();
        if (barraF && !barraF.contains(e.target) && !e.target.closest('#btn-menu-filtros')) {
          barraF.classList.remove('rv-filtros-abiertos');
          barraF.classList.add('rv-filtros-ocultos');
        }
      });
    }

    // Ocultar por defecto la barra larga de filtros del mapa hasta pulsar "ÍNDICE DEL MAPA"
    const barraF = encontrarBarraFiltros();
    if (barraF && !barraF.classList.contains('rv-filtros-abiertos') && !barraF.classList.contains('rv-filtros-ocultos')) {
      barraF.classList.add('rv-filtros-ocultos');
    }

    // 2. Crear Barra HUD inferior siempre visible
    if (!document.getElementById('rv-hud-viaje')) {
      const hud = document.createElement('div');
      hud.id = 'rv-hud-viaje';
      hud.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>🚩 <b id="hud-orig" style="color:#fff">—</b> ➔ 🎯 <b id="hud-dest" style="color:var(--gold)">Sin destino</b></span>' +
          '<span style="color:#64748b">|</span>' +
          '<span>📏 Total: <b id="hud-km-tot" style="color:#38bdf8">0 km</b> • Faltan: <b id="hud-km-rest" style="color:#fbbf24">0 km</b></span>' +
          '<span style="color:#64748b">|</span>' +
          '<span>💰 Neto: <b id="hud-pago" style="color:var(--green)">0 R$</b></span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span>🔧 Desgaste: <b id="hud-desg" style="color:#f87171">0%</b></span>' +
          '<span>⛽ <b id="hud-comb">0 L</b></span>' +
          '<span>⚡<b id="hud-en">100%</b> 🍔<b id="hud-ha">100%</b> 💧<b id="hud-se">100%</b></span>' +
        '</div>';
      document.body.appendChild(hud);
    }

    actualizarDatosHud();
  }

  function encontrarBarraFiltros() {
    const btnSeguir = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Seguir'));
    return btnSeguir ? btnSeguir.parentElement : document.querySelector('.map-filters');
  }

  function actualizarDatosHud() {
    if (typeof perfil === 'undefined' || !perfil) return;
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}

    const origNom = (c && c.origenNom) || (typeof origenViaje !== 'undefined' && origenViaje && (origenViaje.nombre || origenViaje.codigo)) || (perfil.ubicacion || '—');
    const destCod = (c && c.destinoCod) || (typeof destinoManualCod !== 'undefined' ? destinoManualCod : '');
    const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
    const destNom = (c && c.destinoNom) || (destObj && (destObj.nombre || destCod)) || 'Sin destino';

    let kmTot = c && c.km ? Number(c.km) : 0;
    let kmRest = 0;
    if (destObj && destObj.x != null && typeof distKmEts === 'function') {
      const px = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) ? ultimaTelemetria.x : (origenViaje ? origenViaje.x : null);
      const pz = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null) ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : (origenViaje ? origenViaje.y : null);
      if (px != null && pz != null) kmRest = Math.max(0, Math.round(distKmEts(px, pz, destObj.x, destObj.y)));
      if (!kmTot && typeof origenViaje !== 'undefined' && origenViaje) kmTot = Math.max(kmRest, Math.round(distKmEts(origenViaje.x, origenViaje.y, destObj.x, destObj.y)));
    }

    const pagoNeto = (c && c.pago) ? Number(c.pago) : (kmTot > 0 ? Math.round((Number(CFG.tarifa_fija || 120) + kmTot * Number(CFG.tarifa_km || 2.4)) * Number(CFG.mult_evento || 1)) : 0);
    const comb = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.comb_l != null) ? Math.round(Number(ultimaTelemetria.comb_l)) + ' L' : '—';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hud-orig', origNom);
    set('hud-dest', destNom);
    set('hud-km-tot', kmTot + ' km');
    set('hud-km-rest', kmRest + ' km');
    set('hud-pago', '+' + pagoNeto + ' ' + M());
    set('hud-desg', Number(perfil.desgaste || 0).toFixed(1) + '%');
    set('hud-comb', comb);
    set('hud-en', Math.round(perfil.energia ?? 100) + '%');
    set('hud-ha', Math.round(perfil.hambre ?? 100) + '%');
    set('hud-se', Math.round(perfil.sed ?? 100) + '%');
  }

  setInterval(initHudMapa, 1200);
  window.addEventListener('resize', () => { if (typeof map !== 'undefined' && map) map.invalidateSize(); });
})();
