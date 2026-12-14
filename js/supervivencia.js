/* ===== MÓDULO RUTAVOY v3 (PARTE 1: CONTROLES, VOZ Y VIP) ===== */
(function() {
  window.rtVozActiva = localStorage.getItem('rt_voz_gps') !== '0';
  let ultimoAvisoVoz = 0, escalonEnergia = 100, escalonSed = 100, escalonHambre = 100, prevSupX = null, prevSupZ = null, kmAcumSupervivencia = 0;

  window.rtHablarAhora = function(texto, forzar) {
    if (!window.rtVozActiva && !forzar) return;
    if (!forzar && Date.now() - ultimoAvisoVoz < 40000) return;
    ultimoAvisoVoz = Date.now();
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        u.rate = 1.03;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  };

  function initControlesMapa() {
    const btnSeguir = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Seguir mi camión'));
    const barra = btnSeguir ? btnSeguir.parentElement : document.querySelector('.map-filters');
    if (!barra) return;

    if (!document.getElementById('btn-toggle-voz')) {
      const bVoz = document.createElement('button');
      bVoz.id = 'btn-toggle-voz';
      bVoz.type = 'button';
      bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
      bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
      bVoz.onclick = function() {
        window.rtVozActiva = !window.rtVozActiva;
        localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
        bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
        bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
        if (window.rtVozActiva) {
          window.rtHablarAhora('Asistente de voz GPS activado. Buena ruta conductor.', true);
          toast('🔊 Voz GPS activada', 'ok');
        } else {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          toast('🔇 Voz GPS silenciada', 'info');
        }
      };
      barra.appendChild(bVoz);
    }

    if (!document.getElementById('btn-pc-fullscreen')) {
      const bFull = document.createElement('button');
      bFull.id = 'btn-pc-fullscreen';
      bFull.type = 'button';
      bFull.className = 'btn btn-dark btn-sm';
      bFull.innerHTML = '⛶ Ampliar mapa';
      bFull.onclick = function() {
        const activo = document.body.classList.toggle('pc-mapa-full');
        bFull.innerHTML = activo ? '🗗 Salir pantalla completa' : '⛶ Ampliar mapa';
        setTimeout(function() { if (typeof map !== 'undefined' && map) map.invalidateSize(); }, 150);
      };
      barra.appendChild(bFull);
    }
  }

  function initCabeceraExtra() {
    const header = document.querySelector('header');
    if (!header) return;

    if (!document.getElementById('pill-supervivencia')) {
      const pill = document.createElement('div');
      pill.id = 'pill-supervivencia';
      pill.className = 'pill';
      pill.innerHTML = '⚡ <b id="ui-energia">100%</b> | 🍔 <b id="ui-hambre">100%</b> | 💧 <b id="ui-sed">100%</b>';
      const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
      if (btnInst) header.insertBefore(pill, btnInst);
      else header.appendChild(pill);
    }

    if (!document.getElementById('btn-abrir-vip')) {
      const btn = document.createElement('button');
      btn.id = 'btn-abrir-vip';
      btn.type = 'button';
      btn.className = 'btn btn-gold btn-sm';
      btn.style.margin = '0';
      btn.innerHTML = '👑 VIP';
      btn.onclick = window.abrirModalVip;
      const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
      if (btnInst) header.insertBefore(btn, btnInst);
      else header.appendChild(btn);
    }
  }

  setInterval(function() { initControlesMapa(); initCabeceraExtra(); }, 2000);
})();

/* ===== MÓDULO RUTAVOY v3 (PARTE 2: VIP, REPOSTAJE Y DESGASTE) ===== */
(function() {
  let litrosYaCobrados = 0;
  let kmRealesUltimoDesgaste = 0, prevSupX = null, prevSupZ = null, kmAcumSupervivencia = 0;
  let ultimoHitoKmVoz = 999999;

  window.abrirModalVip = function() {
    let modal = document.getElementById('modal-vip-proximamente');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-vip-proximamente';
      modal.innerHTML =
        '<div class="modal-card" style="border:2px solid var(--gold,#f59e0b)">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
            '<h3 style="margin:0;color:var(--gold,#f59e0b)">👑 RUTAVOY Club VIP</h3>' +
            '<button type="button" class="btn btn-dark btn-sm" onclick="document.getElementById(\'modal-vip-proximamente\').classList.add(\'hidden\')">✖</button>' +
          '</div>' +
          '<div style="background:rgba(245,158,11,0.12);border:1px solid var(--gold,#f59e0b);border-radius:10px;padding:10px;text-align:center;margin-bottom:14px">' +
            '<strong style="color:var(--gold,#f59e0b);font-size:14px">🚧 PRÓXIMAMENTE — ACTIVACIÓN EN ENERO</strong>' +
            '<div style="font-size:12px;color:var(--muted,#94a3b8);margin-top:4px">Durante esta fase Beta todo el juego es 100% gratuito.</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' +
            '<div class="box" style="margin:0;text-align:center"><div style="font-size:12px;color:var(--muted)">MENSUAL</div><div style="font-size:20px;font-weight:800;color:#fff">4,99 €</div></div>' +
            '<div class="box" style="margin:0;text-align:center;border-color:var(--gold)"><div style="font-size:12px;color:var(--gold)">ANUAL</div><div style="font-size:20px;font-weight:800;color:#fff">40,00 €</div></div>' +
          '</div>' +
          '<ul style="font-size:13px;line-height:1.6;padding-left:18px;margin:0 0 14px 0;color:#e2e8f0">' +
            '<li><b>+15% de ingresos extra</b> en todas tus entregas oficiales.</li>' +
            '<li><b>Fundación de VTC gratuita</b> (ahorra 150.000 R$).</li>' +
            '<li><b>Pack Imperio VIP en concesión:</b> 1 Base + 2 Empresas + 2 Gasolineras (puertos excluidos).</li>' +
            '<li><b>Corona PRO dorada</b> en radar, ranking y Radio CB.</li>' +
          '</ul>' +
          '<button type="button" class="btn btn-gold" style="width:100%" onclick="document.getElementById(\'modal-vip-proximamente\').classList.add(\'hidden\')">Entendido</button>' +
        '</div>';
      document.body.appendChild(modal);
    }
    modal.classList.remove('hidden');
  };

  async function procesarTodo() {
    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const e = Math.round(perfil.energia ?? 100), h = Math.round(perfil.hambre ?? 100), s = Math.round(perfil.sed ?? 100);
    if (document.getElementById('ui-energia')) document.getElementById('ui-energia').textContent = e + '%';
    if (document.getElementById('ui-hambre')) document.getElementById('ui-hambre').textContent = h + '%';
    if (document.getElementById('ui-sed')) document.getElementById('ui-sed').textContent = s + '%';

    const guardado = localStorage.getItem('rt_origen_fijo');
    if (guardado && typeof nodosMap !== 'undefined' && nodosMap[guardado] && typeof origenViaje !== 'undefined') origenViaje = nodosMap[guardado];
    if (ultimaTelemetria.viaje_activo && typeof origenViaje !== 'undefined' && origenViaje && !guardado) localStorage.setItem('rt_origen_fijo', origenViaje.codigo);
    else if (!ultimaTelemetria.viaje_activo && !ultimaTelemetria.viaje_listo && guardado) localStorage.removeItem('rt_origen_fijo');

    const litros = Number(ultimaTelemetria.litros_repostados || 0), vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (litros === 0) litrosYaCobrados = 0;
    else if (litros > 1 && litros > litrosYaCobrados && vel > 5) {
      const aCobrar = Number((litros - litrosYaCobrados).toFixed(2));
      litrosYaCobrados = litros;
      const { data, error } = await sb.rpc('rt_repostar', { p_litros: aCobrar, p_nodo_codigo: null });
      if (!error && data && data.ok) {
        toast('⛽ Repostaje: ' + aCobrar + ' L (-' + data.coste + ' ' + M() + ')', 'warn');
        window.rtHablarAhora('Repostaje completado.', true);
        if (typeof cargarPerfil === 'function') await cargarPerfil();
      }
    }

    const velActual = Number(ultimaTelemetria.vel_kmh ?? ultimaTelemetria.vel ?? 0);
    const curX = Number(ultimaTelemetria.x ?? 0);
    const curZ = Number(ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0);
    if (prevSupX !== null && prevSupZ !== null && velActual > 5) {
      const pasoKm = distKmEts(prevSupX, prevSupZ, curX, curZ);
      if (pasoKm > 0 && pasoKm < 8) kmAcumSupervivencia += pasoKm;
    }
    if (curX !== 0 || curZ !== 0) { prevSupX = curX; prevSupZ = curZ; }

    if ((kmAcumSupervivencia - kmRealesUltimoDesgaste) >= 1.0) {
      const delta = Math.min(3, kmAcumSupervivencia - kmRealesUltimoDesgaste);
      kmRealesUltimoDesgaste = kmAcumSupervivencia;
      perfil.energia = Math.max(0, Number(perfil.energia ?? 100) - (delta * 0.9));
      perfil.hambre = Math.max(0, Number(perfil.hambre ?? 100) - (delta * 1.2));
      perfil.sed = Math.max(0, Number(perfil.sed ?? 100) - (delta * 1.5));
      perfil.desgaste = Math.min(100, Number(perfil.desgaste ?? 0) + (delta * 0.45));
      if (document.getElementById('ui-desgaste')) document.getElementById('ui-desgaste').textContent = Math.round(perfil.desgaste) + '%';
      await sb.rpc('rt_actualizar_estado_piloto', {
        p_energia: perfil.energia,
        p_hambre: perfil.hambre,
        p_sed: perfil.sed,
        p_desgaste: perfil.desgaste
      });
      const trE = Math.floor(perfil.energia / 10) * 10;
      const trS = Math.floor(perfil.sed / 10) * 10;
      const trH = Math.floor(perfil.hambre / 10) * 10;
      if (trE > escalonEnergia) escalonEnergia = trE;
      if (trS > escalonSed) escalonSed = trS;
      if (trH > escalonHambre) escalonHambre = trH;

      if (perfil.energia <= 30 && trE < escalonEnergia) {
        escalonEnergia = trE;
        window.rtHablarAhora('Atención conductor, energía al ' + Math.round(perfil.energia) + ' por ciento. Busca un área de servicio.', true);
      } else if (perfil.sed <= 30 && trS < escalonSed) {
        escalonSed = trS;
        window.rtHablarAhora('Hidratación al ' + Math.round(perfil.sed) + ' por ciento. Para a beber algo cuando puedas.', true);
      } else if (perfil.hambre <= 30 && trH < escalonHambre) {
        escalonHambre = trH;
        window.rtHablarAhora('Tienes hambre, nivel al ' + Math.round(perfil.hambre) + ' por ciento. Para en un área de descanso.', true);
      }
    }

    if (ultimaTelemetria.viaje_activo && typeof destinoManualCod !== 'undefined' && destinoManualCod && typeof nodosMap !== 'undefined' && nodosMap[destinoManualCod]) {
      const dest = nodosMap[destinoManualCod];
      if (ultimaTelemetria.x != null && dest.x != null) {
        const distRestante = Math.round(distKmEts(ultimaTelemetria.x, ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0, dest.x, dest.y));
        if (distRestante <= 50 && ultimoHitoKmVoz > 50) { ultimoHitoKmVoz = 50; window.rtHablarAhora('Quedan cincuenta kilómetros para ' + (dest.nombre || destinoManualCod), true); }
        else if (distRestante <= 15 && ultimoHitoKmVoz > 15) { ultimoHitoKmVoz = 15; window.rtHablarAhora('Llegando a ' + (dest.nombre || destinoManualCod) + '. Prepara la descarga.', true); }
      }
    }
  }

  window.consumirEnArea = async function(codNodo, tipo) {
    const { data, error } = await sb.rpc('rt_consumir_area', { p_nodo_codigo: codNodo, p_tipo: tipo });
    if (error) return toast(error.message, 'err');
    toast('✅ Consumido (-' + data.coste + ' ' + M() + ')', 'ok');
    if (typeof cargarPerfil === 'function') await cargarPerfil();
  };

  setInterval(function() {
    const sidebar = document.querySelector('aside.sidebar');
    if (sidebar && !document.getElementById('gps-drawer-bar')) {
      const bar = document.createElement('div');
      bar.id = 'gps-drawer-bar';
      bar.innerHTML = '<span style="font-weight:700;font-size:13px;color:var(--gold)">☰ 📋 Cargas y ETS2</span><span id="gps-drawer-flecha" style="color:#94a3b8">▲</span>';
      sidebar.insertBefore(bar, sidebar.firstChild);
      bar.onclick = function() {
        const ab = sidebar.classList.toggle('gps-abierto');
        document.getElementById('gps-drawer-flecha').textContent = ab ? '▼' : '▲';
      };
    }
    procesarTodo();
  }, 2000);
})();

/* ===== TIENDA DE COMIDA Y DESCANSO EN FICHAS DE NODOS ===== */
(function() {
  setInterval(function() {
    const body = document.getElementById('ficha-nodo-body');
    if (!body || body.querySelector('#box-servicios-area')) return;
    const txt = body.textContent || '';
    if (txt.includes('AREA') || txt.includes('GASOLINERA') || txt.includes('BASE')) {
      const m = body.innerHTML.match(/['"]([A-Z]{2}_[A-Z0-9_]+)['"]/);
      if (m && m[1]) {
        const cod = m[1];
        const div = document.createElement('div');
        div.id = 'box-servicios-area';
        div.className = 'box';
        div.style.marginTop = '10px';
        div.style.borderColor = 'var(--cyan)';
        div.innerHTML = '<h4 style="margin:0 0 6px;color:var(--cyan)">☕ Área de Servicio y Cafetería</h4>' +
          '<div class="buy-row">' +
          '<button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'cafe\')">☕ Café (25 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'comida\')">🍔 Comida (80 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-cyan btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'descanso\')">🛏️ Dormir (150 ' + M() + ')</button>' +
          '</div>';
        body.appendChild(div);
      }
    }
  }, 800);
})();




