/* ===== RUTAVOY EXTRAS (BLOQUE 1) ===== */
window.rtVozActiva = localStorage.getItem('rt_voz_gps') !== '0';
window._rtUltimoAvisoVoz = 0;

window.rtHablarAhora = function(texto, forzar) {
  if (!window.rtVozActiva && !forzar) return;
  if (!forzar && Date.now() - window._rtUltimoAvisoVoz < 45000) return;
  window._rtUltimoAvisoVoz = Date.now();
  const nom = (typeof perfil !== 'undefined' && perfil && perfil.apodo) ? perfil.apodo.split('_')[0] : 'Conductor';
  let msg = String(texto || '').trim();
  if (msg && !msg.toLowerCase().startsWith(nom.toLowerCase()) && !msg.toLowerCase().startsWith('hola')) {
    msg = nom + ', ' + msg.charAt(0).toLowerCase() + msg.slice(1);
  }
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(msg);
      u.lang = 'es-ES'; u.rate = 1.03;
      window.speechSynthesis.speak(u);
    }
  } catch (_) {}
};

window.rtBuscarNodoCercano = function(categorias, maxKm) {
  try {
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || typeof nodosMap === 'undefined') return null;
    const gx = Number(ultimaTelemetria.x), gz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(gx) || isNaN(gz)) return null;
    let mejor = null, minD = maxKm || 1.2;
    Object.values(nodosMap).forEach(function(n) {
      const cat = String(n.cat || '').toUpperCase();
      if (categorias.includes(cat)) {
        const d = distKmEts(gx, gz, Number(n.x), Number(n.y));
        if (d < minD) { minD = d; mejor = n; }
      }
    });
    return mejor;
  } catch (_) { return null; }
};

window.consumirEnArea = async function(codNodo, tipo) {
  if (!perfil || !sb) return;
  let codReal = codNodo;
  if (!codReal || codReal === 'RUTA_LIBRE') {
    const cercano = window.rtBuscarNodoCercano(['AREA', 'GASOLINERA', 'BASE', 'PUERTO'], 1.2);
    if (cercano) codReal = cercano.codigo;
  }
  const { data, error } = await sb.rpc('rt_consumir_area', { p_nodo_codigo: codReal, p_tipo: tipo });
  if (error) return toast(error.message, 'err');
  const txt = { cafe: 'Café tomado', comida: 'Menú completado', descanso: 'Descanso completado' };
  const extraDueno = (data && Number(data.comision) > 0) ? ' (50% al dueño del área)' : '';
  toast('✅ ' + (txt[tipo] || 'Listo') + ' (-' + data.coste + ' ' + M() + ')' + extraDueno, 'ok');
  window.rtHablarAhora((txt[tipo] || 'Servicio completado') + '. Listo para continuar.', true);
  if (typeof cargarPerfil === 'function') await cargarPerfil();
};

window.repararEnTaller = async function(pctManual) {
  if (!perfil || !sb) return;
  const taller = window.rtBuscarNodoCercano(['TALLER', 'BASE'], 1.2);
  const codTaller = taller ? taller.codigo : null;
  const { data, error } = await sb.rpc('rt_reparar_taller', { p_nodo_codigo: codTaller, p_pct_reparado: pctManual || null });
  if (error) return toast(error.message, 'err');
  const nomT = taller ? (taller.nombre || taller.codigo) : 'Taller en ruta';
  const extraDueno = (data && Number(data.comision) > 0) ? ' • Comisión pagada al dueño' : '';
  toast('🔧 Reparado en ' + nomT + ' (-' + data.coste + ' ' + M() + ')' + extraDueno, 'warn');
  window.rtHablarAhora('reparación completada en ' + nomT + '.', true);
  if (typeof cargarPerfil === 'function') await cargarPerfil();
};

/* ===== RUTAVOY EXTRAS (BLOQUE 2: UI Y VIP) ===== */
window.abrirModalVip = function() { if (typeof abrirModal === 'function') abrirModal('modal-vip-pro'); };

window._rtInitUI = function() {
  const header = document.querySelector('header');
  if (header) {
    
    
  }
  const btnSeguir = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Seguir mi camión'));
  const barra = btnSeguir ? btnSeguir.parentElement : null;
  if (barra && !document.getElementById('btn-toggle-voz')) {
    const bVoz = document.createElement('button'); bVoz.id = 'btn-toggle-voz'; bVoz.type = 'button';
    bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
    bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
    bVoz.onclick = function() {
      window.rtVozActiva = !window.rtVozActiva;
      localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
      bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
      bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
      if (window.rtVozActiva) window.rtHablarAhora('asistente de voz activado.', true);
      else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
    barra.appendChild(bVoz);

    const bFull = document.createElement('button'); bFull.id = 'btn-pc-fullscreen'; bFull.type = 'button'; bFull.className = 'btn btn-dark btn-sm'; bFull.innerHTML = '⛶ Ampliar mapa';
    bFull.onclick = function() {
      const act = document.body.classList.toggle('pc-mapa-full');
      bFull.innerHTML = act ? '🗗 Salir' : '⛶ Ampliar mapa';
      setTimeout(() => { if (typeof map !== 'undefined' && map) map.invalidateSize(); }, 150);
    };
    barra.appendChild(bFull);
  }
};

/* ===== RUTAVOY EXTRAS (BLOQUE 3: BUCLE Y COBRO) ===== */
(function() {
  let cobrando = false, litrosYaCobrados = 0, kmUltimoDesgaste = 0;

  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (!btn) return;
    if ((btn.textContent || '').includes('Quitar')) localStorage.removeItem('rt_contrato_activo'); if (sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
    else if ((btn.textContent || '').includes('Fijar')) {
      setTimeout(function() {
        if (typeof origenViaje !== 'undefined' && origenViaje && typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod]) {
          const dest = nodosMap[destinoManualCod];
          const txtRuta = (document.querySelector('aside.sidebar') && document.querySelector('aside.sidebar').innerText) || '';
          const mKm = txtRuta.match(/Ruta\s*~?(\d+)\s*km/i);
          const mBase = txtRuta.match(/Tarifa base[^\d]*([\d.]+)\s*R\$/i);
          const km = mKm ? Number(mKm[1]) : Math.max(25, Math.round(distKmEts(origenViaje.x, origenViaje.y, dest.x, dest.y)));
          const pago = mBase ? Number(mBase[1].replace(/\./g, '')) : Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + km * Number(CFG.tarifa_km || 6.8)) * Number(CFG.mult_evento || 1)));
          const c = { origenCod: origenViaje.codigo, origenNom: origenViaje.nombre || origenViaje.codigo, destinoCod: dest.codigo, destinoNom: dest.nombre || dest.codigo, km: km, pago: pago };
          localStorage.setItem('rt_contrato_activo', JSON.stringify(c));
          window.rtHablarAhora('ruta fijada de ' + c.origenNom + ' a ' + c.destinoNom + ' por ' + c.pago + ' créditos.', true);
        }
      }, 250);
    }
  }, true);

  setInterval(async function() {
    if (window._rtInitUI) window._rtInitUI();
    const sidebar = document.querySelector('aside.sidebar');
    if (sidebar && !document.getElementById('gps-drawer-bar')) {
      const bar = document.createElement('div'); bar.id = 'gps-drawer-bar';
      bar.innerHTML = '<span style="font-weight:700;font-size:13px;color:var(--gold)">☰ 📋 Cargas y ETS2</span><span id="gps-drawer-flecha" style="color:#94a3b8">▲</span>';
      sidebar.insertBefore(bar, sidebar.firstChild);
      bar.onclick = () => { const ab = sidebar.classList.toggle('gps-abierto'); document.getElementById('gps-drawer-flecha').textContent = ab ? '▼' : '▲'; };
    }

    const body = document.getElementById('ficha-nodo-body');
    if (body && !body.querySelector('#box-servicios-area')) {
      const txt = body.textContent || '';
      if (txt.includes('AREA') || txt.includes('GASOLINERA') || txt.includes('BASE')) {
        const m = body.innerHTML.match(/['"]([A-Z]{2}_[A-Z0-9_]+)['"]/);
        if (m && m[1]) {
          const cod = m[1], div = document.createElement('div');
          div.id = 'box-servicios-area'; div.className = 'box'; div.style.marginTop = '10px'; div.style.borderColor = 'var(--cyan)';
          div.innerHTML = '<h4 style="margin:0 0 6px;color:var(--cyan)">☕ Área de Servicio</h4><div class="buy-row"><button type="button" class="btn btn-dark btn-sm" onclick="toast('Mecánica automática con ETS2', 'info')">☕ Café (15 ' + M() + ')</button><button type="button" class="btn btn-dark btn-sm" onclick="toast('Mecánica automática con ETS2', 'info')">🍔 Comida (45 ' + M() + ')</button><button type="button" class="btn btn-cyan btn-sm" onclick="toast('Mecánica automática con ETS2', 'info')">🛏️ Dormir (90 ' + M() + ')</button></div>';
          body.appendChild(div);
        }
      }
    }

    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const e = Number(perfil.energia ?? 100), h = Number(perfil.hambre ?? 100), s = Number(perfil.sed ?? 100);
    if (document.getElementById('ui-energia')) document.getElementById('ui-energia').textContent = Math.round(e) + '%';
    if (document.getElementById('ui-hambre')) document.getElementById('ui-hambre').textContent = Math.round(h) + '%';
    if (document.getElementById('ui-sed')) document.getElementById('ui-sed').textContent = Math.round(s) + '%';

    if (e < 40) window.rtHablarAhora('tienes la energía al ' + Math.round(e) + ' por ciento. Para a descansar.', false);
    else if (s < 40) window.rtHablarAhora('tienes la hidratación al ' + Math.round(s) + ' por ciento. Para a beber algo.', false);
    else if (h < 40) window.rtHablarAhora('tienes el hambre al ' + Math.round(h) + ' por ciento. Para a comer algo.', false);

    let c = null; try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (c && c.destinoCod && typeof nodosMap !== 'undefined' && nodosMap[c.destinoCod]) {
      const orig = nodosMap[c.origenCod] || { x: ultimaTelemetria.x, y: ultimaTelemetria.z }, dest = nodosMap[c.destinoCod];
      if (nodosMap[c.origenCod]) origenViaje = nodosMap[c.origenCod];
      
      

      const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y), vel = Number(ultimaTelemetria.vel_kmh || 0);
      if (!cobrando && !isNaN(px) && !isNaN(pz) && distKmEts(px, pz, dest.x, dest.y) <= ((String(dest.cat || '').toUpperCase() === 'PUERTO' || String(dest.cat || '').toUpperCase() === 'BASE') ? 3.5 : 1.3) && (vel < 5 || ultimaTelemetria.viaje_listo || !ultimaTelemetria.viaje_activo)) {
        cobrando = true;
        try {
          const { data, error } = await sb.rpc('rt_registrar_viaje', {
            p_x_ini: Number(orig.x), p_y_ini: Number(orig.y), p_x_fin: Number(dest.x), p_y_fin: Number(dest.y),
            p_km: Math.round(Math.max(25, Number(c.km || 30))), p_dano: Number(ultimaTelemetria.dano_carga || 0),
            p_multas: 0, p_vel_max: Math.round(Number(ultimaTelemetria.vel_max_viaje || 85)),
            p_camion: ultimaTelemetria.camion || perfil.camion_actual || 'RENAULT_T',
            p_carga: ultimaTelemetria.carga || 'Mercancía RUTAVOY', p_masa_t: Number(ultimaTelemetria.peso_t || 15),
            p_origen_txt: c.origenNom, p_destino_txt: c.destinoNom
          });
          if (!error && data && data.ok) {
            localStorage.removeItem('rt_contrato_activo'); if (sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
            fetch('http://127.0.0', { method: 'POST' }).catch(() => {});
            if (typeof cargarPerfil === 'function') await cargarPerfil();
            const base = Number(data.pago_base || c.pago), tot = Number(data.premio || base);
            const box = document.getElementById('cobro-log'), msg = document.getElementById('cobro-msg');
            if (box) box.classList.remove('hidden');
            if (msg) msg.innerHTML = '✅ <b>' + c.origenNom + ' ➔ ' + c.destinoNom + '</b> • Total: <b style="color:var(--green)">+' + tot + ' ' + M() + '</b>';
             destinoManualCod = '';
            if (typeof limpiarLineasRuta === 'function') limpiarLineasRuta();
            window.rtHablarAhora('entrega completada en ' + c.destinoNom + '. Base ' + base + ' créditos, total ingresado ' + tot + ' créditos.', true);
            toast('💰 +' + tot + ' ' + M(), 'ok');
          } else { toast('⚠️ ' + ((error && error.message) || 'Viaje rechazado'), 'err'); }
        } finally { setTimeout(() => { cobrando = false; }, 10000); }
      }
    }

    const litros = Number(ultimaTelemetria.litros_repostados || 0), vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (litros === 0) litrosYaCobrados = 0;
    else if (litros > 1 && litros > litrosYaCobrados && vel > 5) {
      const aCobrar = Number((litros - litrosYaCobrados).toFixed(2)); litrosYaCobrados = litros;
      let codGas = null;
      try {
        const gx = Number(ultimaTelemetria.x), gz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
        if (!isNaN(gx) && !isNaN(gz) && typeof nodosMap !== 'undefined') {
          let minD = 1.2;
          Object.values(nodosMap).forEach(function(n) {
            if (String(n.cat || '').toUpperCase() === 'GASOLINERA') {
              const d = distKmEts(gx, gz, Number(n.x), Number(n.y));
              if (d < minD) { minD = d; codGas = n.codigo; }
            }
          });
        }
      } catch (_) {}
      const { data, error } = await sb.rpc('rt_repostar', { p_litros: aCobrar, p_nodo_codigo: codGas });
      if (!error && data && data.ok) { toast('⛽ Repostaje: ' + aCobrar + ' L (-' + data.coste + ' ' + M() + ')', 'warn'); if (typeof cargarPerfil === 'function') await cargarPerfil(); }
    }

    const kmAct = Number(ultimaTelemetria.km_viaje || 0);
    if (kmAct <= 0 || kmAct < kmUltimoDesgaste) kmUltimoDesgaste = kmAct;
    else if (vel > 5 && (kmAct - kmUltimoDesgaste) >= 2) {
      const delta = Math.min(3, kmAct - kmUltimoDesgaste); kmUltimoDesgaste = kmAct;
      perfil.energia = Math.max(0, e - (delta * 0.35)); perfil.hambre = Math.max(0, h - (delta * 0.50)); perfil.sed = Math.max(0, s - (delta * 0.65));
      await sb.rpc('rt_actualizar_estado_piloto', { p_energia: perfil.energia, p_hambre: perfil.hambre, p_sed: perfil.sed });
    }
  }, 2000);
})();

/* ===== PARADA RÁPIDA EN CUALQUIER ÁREA DE DESCANSO (CAMIÓN PARADO) ===== */
(function() {
  setInterval(function() {
    const sim = document.getElementById('sim-status');
    if (!sim) return;
    const boxPadre = sim.parentElement;
    if (!boxPadre) return;

    let panel = document.getElementById('panel-descanso-rapido');
    const vel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? Number(ultimaTelemetria.vel_kmh || 0) : 0;

    if (vel < 3) {
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'panel-descanso-rapido';
        panel.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);display:flex;gap:5px;flex-wrap:wrap;';
        panel.innerHTML =
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="toast('Mecánica automática con ETS2', 'info')">☕ Café (15 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="toast('Mecánica automática con ETS2', 'info')">🍔 Comida (45 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-cyan btn-sm" style="flex:1;font-size:11px" onclick="toast('Mecánica automática con ETS2', 'info')">🛏️ Dormir (90 ' + M() + ')</button>';
        boxPadre.appendChild(panel);
      }
      panel.style.display = 'flex';
    } else if (panel) {
      panel.style.display = 'none';
    }
  }, 1500);
})();




/* ===== RESTAURACIÓN INFALIBLE DE RUTA TRAS F5 O MÓVIL ===== */
(function() {
  let restaurada = false;

  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (!btn) return;
    const txt = btn.textContent || '';
    if (txt.includes('Quitar')) {
      restaurada = false;
      localStorage.removeItem('rt_contrato_activo');
      if (typeof sb !== 'undefined' && sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
    } else if (txt.includes('Fijar')) {
      setTimeout(function() {
        try {
          const c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null');
          if (c && typeof sb !== 'undefined' && sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: c });
        } catch (_) {}
      }, 450);
    }
  }, true);

  setInterval(function() {
    if (restaurada) return;
    if (typeof map === 'undefined' || !map || typeof nodosMap === 'undefined' || Object.keys(nodosMap).length === 0) return;

    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!c && typeof perfil !== 'undefined' && perfil && perfil.ruta_activa) {
      c = perfil.ruta_activa;
    }

    if (c && c.destinoCod && nodosMap[c.destinoCod]) {
      restaurada = true;
      localStorage.setItem('rt_contrato_activo', JSON.stringify(c));
      if (c.origenCod && nodosMap[c.origenCod]) origenViaje = nodosMap[c.origenCod];
      destinoManualCod = c.destinoCod;

      const inp = document.getElementById('inp-dest-manual');
      if (inp) inp.value = c.destinoCod;

      if (typeof fijarDestinoInput === 'function') fijarDestinoInput();
      if (typeof actualizarEstimacionRuta === 'function') actualizarEstimacionRuta();
    }
  }, 800);
})();

/* ===== SALUDO AUTOMÁTICO Y AL PRIMER CLIC TRAS F5 ===== */
(function() {
  let saludoPendiente = true;

  function intentarSaludar() {
    if (!saludoPendiente || !window.rtVozActiva) return;
    if (typeof perfil === 'undefined' || !perfil) return; // Esperar a que cargue el perfil

    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!c && perfil.ruta_activa) c = perfil.ruta_activa;

    const nom = (perfil.apodo || 'Toni').split('_')[0];
    if (c && c.destinoNom && c.pago && 'speechSynthesis' in window) {
      const msg = 'Hola ' + nom + ', tienes un viaje preparado hacia ' + c.destinoNom + ' y listo para entregar por la cantidad de ' + c.pago + ' créditos. Adelante y buena ruta.';
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(msg);
      u.lang = 'es-ES';
      u.rate = 1.03;
      u.onstart = function() { saludoPendiente = false; };
      window.speechSynthesis.speak(u);
    }
  }

  // Reintentar cada segundo hasta que el navegador permita hablar (o al hacer el primer clic)
  setInterval(intentarSaludar, 1200);
  document.addEventListener('pointerdown', intentarSaludar);
  document.addEventListener('keydown', intentarSaludar);
})();


/* ===== AVISO PREVIO DE SOBREPESO AL ENGANCHAR REMOLQUE ===== */
(function() {
  let avisoPesoDado = false;
  setInterval(function() {
    if (!perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    if (!ultimaTelemetria.viaje_activo) { avisoPesoDado = false; return; }

    const peso = Number(ultimaTelemetria.peso_t || 0);
    const fl = (typeof FLOTA !== 'undefined' && Array.isArray(FLOTA)) ? FLOTA.find(x => x.id === perfil.camion_actual) : null;
    const maxT = fl ? Number(fl.pesoMaxT || 40) : 40;

    if (peso > maxT && !avisoPesoDado) {
      avisoPesoDado = true;
      toast('⚠️ Sobrepeso: llevas ' + peso + ' t y tu camión admite máx. ' + maxT + ' t.', 'err');
      if (window.rtHablarAhora) {
        window.rtHablarAhora('atención, la carga pesa ' + Math.round(peso) + ' toneladas y tu camión actual solo admite ' + maxT + ' toneladas. Cambia de carga o mejora tu tractora antes de salir.', true);
      }
    }
  }, 2500);
})();

/* ===== CABINA GPS: MENÚS ÍNDICE Y BARRA HUD INFERIOR ===== */
(function() {
  function getBarraFiltros() {
    const b = Array.from(document.querySelectorAll('button')).find(x => (x.textContent || '').includes('Seguir mi camión'));
    return b ? b.parentElement : null;
  }

  
})();


/* ===== TIMBRE MECÁNICO CORTO (ESTILO TELÉFONO ANTIGUO / CAMPANA) ===== */
(function() {
  let ctx = null;
  let ultimoSonido = 0;

  function despertar() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  window.sonarCajaYa = function() {
    if (Date.now() - ultimoSonido < 1500) return; // Evitar que suene 2 veces seguidas
    ultimoSonido = Date.now();

    const c = despertar();
    if (!c) return;
    const t = c.currentTime;

    // 14 golpes rápidos del martillo sobre la campana de bronce (duración total ~0.55s)
    const golpes = 14;
    const intervalo = 0.036; // ~28 golpes por segundo, idéntico al timbre antiguo
    for (let i = 0; i < golpes; i++) {
      const inicio = t + i * intervalo;
      const env = 1 - (i / (golpes + 3)); // Decaimiento natural al final

      // Dos frecuencias metálicas de campana de latón (1760 Hz y 2637 Hz)
      [1760, 2637].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, inicio);

        const vol = (idx === 0 ? 0.45 : 0.25) * env;
        gain.gain.setValueAtTime(0.001, inicio);
        gain.gain.linearRampToValueAtTime(vol, inicio + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.001, inicio + 0.08);

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(inicio);
        osc.stop(inicio + 0.085);
      });
    }
  };

  document.addEventListener('click', function(e) {
    despertar();
    const b = e.target && e.target.closest('button');
    if (b && (b.textContent || '').includes('+1M')) {
      setTimeout(window.sonarCajaYa, 200);
    }
  }, true);

  let ultimoSaldoTxt = '';
  setInterval(function() {
    const pill = Array.from(document.querySelectorAll('header .pill')).find(p => (p.textContent || '').includes('Saldo:'));
    if (!pill) return;
    const num = Number((pill.textContent || '').replace(/[^\d.-]/g, ''));
    if (ultimoSaldoTxt !== '' && !isNaN(num) && num > Number(ultimoSaldoTxt)) {
      window.sonarCajaYa();
    }
    if (!isNaN(num)) ultimoSaldoTxt = String(num);
  }, 600);
})();


/* ===== FIX DEFINITIVO APERTURA DE PESTAÑAS DESDE ÍNDICE ===== */
(function() {
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('#rv-dropdown-indice button');
    if (!btn || btn.classList.contains('btn-x-cerrar')) return;

    const esMapa = (btn.textContent || '').includes('Mapa');
    setTimeout(function() {
      const drop = document.getElementById('rv-dropdown-indice');
      if (drop) drop.classList.add('hidden');
      const sbPanel = document.querySelector('aside.sidebar');

      if (!esMapa) {
        document.body.classList.add('en-tab-no-mapa');
        if (sbPanel) sbPanel.classList.add('rv-drawer-open');
      } else {
        document.body.classList.remove('en-tab-no-mapa');
        if (sbPanel) sbPanel.classList.remove('rv-drawer-open');
      }
    }, 200); // Se ejecuta DESPUÉS del antiguo setTimeout(150) para ganar siempre
  }, true);
})();



/* ===== ICONOS ETS2 SOLO EN GASOLINERAS, TALLERES, ÁREAS Y PUERTOS ===== */
(function() {
  const SVGS_ETS2 = {
    GASOLINERA: '<svg viewBox="0 0 28 28" width="24" height="24"><circle cx="14" cy="14" r="12.5" fill="#16a34a" stroke="#fff" stroke-width="2"/><path d="M9 8h7v12H9zm7 3h2l2 2v5a1 1 0 0 1-2 0v-4h-2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    TALLER: '<svg viewBox="0 0 28 28" width="24" height="24"><circle cx="14" cy="14" r="12.5" fill="#2563eb" stroke="#fff" stroke-width="2"/><path d="M17.5 8.5a4 4 0 0 0-4.9 4.9L8 18l2 2 4.6-4.6a4 4 0 0 0 4.9-4.9l-2.2 2.2-1.8-1.8 2-2.4z" fill="#fff"/></svg>',
    AREA: '<svg viewBox="0 0 28 28" width="20" height="20"><circle cx="14" cy="14" r="12" fill="#0284c7" stroke="#fff" stroke-width="1.8"/><path d="M7 17h14M8 14h12v3H8zm1-3h4v3H9z" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
    PUERTO: '<svg viewBox="0 0 28 28" width="24" height="24"><circle cx="14" cy="14" r="12.5" fill="#0891b2" stroke="#fff" stroke-width="2"/><path d="M14 7v13m-5-5c0 3 2.2 5 5 5s5-2 5-5m-7-5h4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  setInterval(function() {
    document.querySelectorAll('.leaflet-marker-icon').forEach(function(el) {
      if (el.dataset.etsPintado) return;
      const todo = ((el.outerHTML || '') + ' ' + (el.getAttribute('title') || '')).toLowerCase();
      const t = (el.textContent || '').trim().toUpperCase();

      if (t === 'E' || todo.includes('🏭')) {
        el.dataset.etsPintado = '1';
        const inner = el.firstElementChild || el;
        inner.style.transform = 'scale(1.18)';
        inner.style.opacity = '0.85';
        return;
      }

      let tipo = '';
      if (t === 'G' || todo.includes('⛽')) tipo = 'GASOLINERA';
      else if (t === 'T' || todo.includes('🔧')) tipo = 'TALLER';
      else if (t === 'A' || todo.includes('🛏')) tipo = 'AREA';
      else if (t === 'P' || todo.includes('⚓')) tipo = 'PUERTO';

      if (tipo) {
        el.dataset.etsPintado = '1';
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.innerHTML = SVGS_ETS2[tipo];
      }
    });
  }, 500);
})();

/* ===== CONTROL ÚNICO E INFALIBLE PARA ÍNDICE DEL MAPA ===== */
(function() {
  window._rvFiltrosVisibles = false;
  window._rvBarraFiltrosEl = null;

  function obtenerBarraFiltros() {
    if (window._rvBarraFiltrosEl && document.body.contains(window._rvBarraFiltrosEl)) {
      return window._rvBarraFiltrosEl;
    }
    const mf = document.querySelector('.map-filters');
    if (mf) { window._rvBarraFiltrosEl = mf; return mf; }
    const btnRef = Array.from(document.querySelectorAll('button')).find(x => {
      const t = (x.textContent || '');
      return (t.includes('Gasolineras') || t.includes('Seguir') || t.includes('Siguiendo') || t.includes('Cerrar filtros')) && !x.closest('#rv-top-indices');
    });
    if (btnRef && btnRef.parentElement) {
      window._rvBarraFiltrosEl = btnRef.parentElement;
      return window._rvBarraFiltrosEl;
    }
    return null;
  }

  function aplicarEstadoFiltros() {
    const bf = obtenerBarraFiltros();
    if (!bf) return;

    if (window._rvFiltrosVisibles) {
      bf.classList.remove('rv-filtros-ocultos', 'hidden');
      bf.classList.add('rv-filtros-abiertos');
      bf.style.setProperty('display', 'grid', 'important');
      bf.style.setProperty('z-index', '10005', 'important');
      if (!bf.dataset.wheelOk) {
        bf.dataset.wheelOk = '1';
        bf.addEventListener('wheel', function(ev) { ev.stopPropagation(); }, { passive: true });
      }
    } else {
      bf.classList.remove('rv-filtros-abiertos');
      bf.classList.add('rv-filtros-ocultos');
      bf.style.setProperty('display', 'none', 'important');
    }
  }

  setInterval(aplicarEstadoFiltros, 250);

  document.addEventListener('click', function(e) {
    // 1. Botón dorado ÍNDICE DEL MAPA
    if (e.target && e.target.closest('#btn-menu-filtros')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      window._rvFiltrosVisibles = !window._rvFiltrosVisibles;
      const drop = document.getElementById('rv-dropdown-indice');
      if (drop) drop.classList.add('hidden');
      aplicarEstadoFiltros();
      return;
    }

    // 2. Botón rojo X Cerrar filtros (captura directa con prioridad máxima)
    if (e.target && (e.target.closest('.btn-x-cerrar') || (e.target.textContent || '').includes('Cerrar filtros'))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      window._rvFiltrosVisibles = false;
      aplicarEstadoFiltros();
      return;
    }

    // 3. Clic fuera del panel mientras está abierto
    const bf = obtenerBarraFiltros();
    if (window._rvFiltrosVisibles && bf && !bf.contains(e.target)) {
      window._rvFiltrosVisibles = false;
      aplicarEstadoFiltros();
    }
  }, true);
})();


window.rtAdminDarVipFicha = async function(apodo) {
  const op = prompt('¿Qué plan VIP quieres activar para ' + apodo + '?\nEscribe 1 para Mensual (2 Emp + 2 Gas)\nEscribe 12 para Anual (24 Emp + 24 Gas)', '1');
  if (op === null) return;
  const meses = (parseInt(op, 10) === 12) ? 12 : 1;
  const { error } = await sb.rpc('rt_admin_dar_vip', { p_apodo: apodo, p_meses: meses });
  if (error) return toast(error.message, 'err');
  toast('👑 VIP activado (' + meses + ' mes/es) para ' + apodo, 'ok');
};

window.rtAdminQuitarVipFicha = async function(apodo) {
  if (!confirm('¿Retirar el pase VIP a "' + apodo + '" y liberar sus propiedades VIP?')) return;
  const { error } = await sb.rpc('rt_admin_quitar_vip', { p_apodo: apodo });
  if (error) return toast(error.message, 'err');
  toast('❌ Pase VIP retirado a ' + apodo, 'ok');
};

window.rtAdminBanearFicha = async function(apodo, uid) {
  const motivo = prompt('Motivo del baneo para ' + apodo + ' (opcional):', 'Incumplimiento de normas');
  if (motivo === null) return;
  const { error } = await sb.rpc('rt_admin_gestionar_piloto', {
    p_data: { id: uid, apodo: apodo, ban_horas: 87600, ban_motivo: motivo.trim() || 'Incumplimiento de normas' }
  });
  if (error) return toast(error.message, 'err');
  toast('🚫 Usuario ' + apodo + ' baneado permanentemente', 'ok');
};

window.rtAdminEliminarFicha = async function(apodo) {
  if (!confirm('¿Eliminar DEFINITIVAMENTE la cuenta de "' + apodo + '" y liberar sus propiedades?')) return;
  const { error } = await sb.rpc('rt_admin_eliminar_usuario', { p_apodo: apodo });
  if (error) return toast(error.message, 'err');
  toast('🗑️ Cuenta "' + apodo + '" eliminada por completo', 'ok');
  cerrarModal('modal-piloto');
  if (typeof cargarRanking === 'function') cargarRanking();
};

setInterval(function() {
  document.querySelectorAll('[id^="tab-"]').forEach(pane => {
    if (pane.id === 'tab-mapa' || pane.classList.contains('hidden')) return;
    if (pane.querySelector('.rt-btn-cerrar-tab')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn rt-btn-cerrar-tab';
    btn.style.cssText = 'width:100%;background:#dc2626;color:#fff;font-weight:900;font-size:14px;padding:10px;margin-bottom:12px;border-radius:10px;border:1px solid #f87171;cursor:pointer;letter-spacing:0.5px';
    btn.innerHTML = '✖ CERRAR VENTANA (Volver al mapa)';
    btn.setAttribute('onclick', "document.body.classList.remove('en-tab-no-mapa'); const sbEl = document.querySelector('aside.sidebar'); if (sbEl) sbEl.classList.remove('rv-drawer-open'); verTab('mapa', document.querySelector('.tabs button'))");
    pane.insertBefore(btn, pane.firstChild);
  });
}, 400);


/* ===== MENÚ MÓVIL INFALIBLE POR USER-AGENT + ANCHO ===== */
(function() {
  function esMovilReal() {
    const ua = navigator.userAgent || ''; const esTelefono = (/iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || (/Android/i.test(ua) && /Mobile/i.test(ua))); return esTelefono || window.innerWidth < 700;
  }

  function pulsarBoton(texto) {
    const b = Array.from(document.querySelectorAll('button')).find(el => !el.closest('.rv-mob-bars') && (el.textContent || '').includes(texto));
    if (b) b.click();
  }

  function aplicarModoMovil() {
    if (!esMovilReal()) { document.body.classList.remove('rv-es-movil'); const mb = document.getElementById('rv-mob-bars'); if (mb) mb.style.display = 'none'; return; } const mbOn = document.getElementById('rv-mob-bars'); if (mbOn) mbOn.style.display = 'flex';
    document.body.classList.add('rv-es-movil');

    // Eliminar físicamente la barra flotante que pisa la cabecera en Android
    const oldIdx = document.getElementById('rv-top-indices');
    if (oldIdx) oldIdx.remove();

    const mainEl = document.getElementById('app-main');
    if (!mainEl || document.getElementById('rv-mob-bars')) return;

    const wrap = document.createElement('div');
    wrap.id = 'rv-mob-bars';
    wrap.className = 'rv-mob-bars';
    wrap.innerHTML = `
      <button type="button" class="rv-mob-btn" id="rv-btn-mob-mapa">🗺️ Mapa ▾</button>
      <button type="button" class="rv-mob-btn" id="rv-btn-mob-todo" style="color:#38bdf8">☰ Menú ▾</button>
      <div class="rv-mob-drop" id="rv-drop-mapa">
        <button type="button" data-tab="mapa">🗺️ Ver Mapa GPS en Vivo</button>
        <button type="button" data-act="indice">📑 Índice / Cabina</button>
        <button type="button" data-act="indmapa">🗺️ Índice del Mapa</button>
        <button type="button" data-act="cargas">📋 Cargas / Destino</button>
        <button type="button" data-act="seguir">🎯 Seguir mi camión</button>
      </div>
      <div class="rv-mob-drop" id="rv-drop-todo">
        <button type="button" data-tab="flota">🚛 Flota y Camiones</button>
        <button type="button" data-tab="nodos">🏭 Nodos y Empresas</button>
        <button type="button" data-tab="misnodos">⭐ Mis Propiedades</button>
        <button type="button" data-tab="enviar">🤝 Mercado P2P / Enviar R$</button>
        <button type="button" data-tab="pasaporte">🎖️ Pasaporte y Ranking</button>
        <button type="button" data-tab="radio">📻 Radio CB Canal 19</button>
        <button type="button" data-tab="vtcs">🏢 Empresas VTC</button>
        <button type="button" data-tab="admin" id="rv-mob-adm">🛡️ Panel Admin</button>
        <button type="button" data-act="inst">📖 Instrucciones</button>
        <button type="button" data-act="vip">👑 Club VIP</button>
        <button type="button" data-act="voz">🔊 Voz GPS (ON / OFF)</button>
        <button type="button" data-act="copi">🎙️ Copiloto por Voz</button>
        <button type="button" data-act="manos">🟢 Manos Libres (ON / OFF)</button>
        <button type="button" data-act="ia">🧠 Configurar IA</button>
        <button type="button" data-act="salir" style="background:#991b1b;border-color:#ef4444">🚪 Cerrar sesión</button>
      </div>
    `;
    mainEl.parentElement.insertBefore(wrap, mainEl);

    const dropMapa = document.getElementById('rv-drop-mapa');
    const dropTodo = document.getElementById('rv-drop-todo');

    document.getElementById('rv-btn-mob-mapa').onclick = (e) => {
      e.stopPropagation();
      dropTodo.classList.remove('open');
      dropMapa.classList.toggle('open');
    };
    document.getElementById('rv-btn-mob-todo').onclick = (e) => {
      e.stopPropagation();
      dropMapa.classList.remove('open');
      dropTodo.classList.toggle('open');
      const admBtn = document.getElementById('rv-mob-adm');
      if (admBtn) admBtn.style.display = (typeof perfil !== 'undefined' && perfil && perfil.es_admin) ? 'block' : 'none';
    };
    document.addEventListener('click', () => {
      dropMapa.classList.remove('open');
      dropTodo.classList.remove('open');
    });

    wrap.querySelectorAll('[data-tab]').forEach(btn => {
      btn.onclick = () => {
        const t = btn.getAttribute('data-tab');
        dropMapa.classList.remove('open');
        dropTodo.classList.remove('open');
        if (typeof verTab === 'function') verTab(t, document.querySelector('.tabs button'));
      };
    });

    wrap.querySelectorAll('[data-act]').forEach(btn => {
      btn.onclick = () => {
        const a = btn.getAttribute('data-act');
        dropMapa.classList.remove('open');
        dropTodo.classList.remove('open');
        if (a === 'indice' || a === 'cargas') { const sb = document.querySelector('aside.sidebar'); if (sb) sb.classList.toggle('rv-drawer-open'); }
        else if (a === 'indmapa') pulsarBoton('ÍNDICE DEL MAPA');
        else if (a === 'cargas') pulsarBoton('Cargas / Destino');
        else if (a === 'seguir') pulsarBoton('Seguir mi camión');
        else if (a === 'inst') pulsarBoton('INSTRUCCIONES');
        else if (a === 'vip') pulsarBoton('VIP');
        else if (a === 'voz') pulsarBoton('Voz:');
        else if (a === 'copi') pulsarBoton('Copiloto');
        else if (a === 'manos') pulsarBoton('Manos libres');
        else if (a === 'ia') pulsarBoton('IA');
        else if (a === 'salir') { if (typeof salir === 'function') salir(); }
      };
    });
  }

  aplicarModoMovil(); window.addEventListener('resize', aplicarModoMovil);
})();


/* ===== ESTADO ACTUAL DEL CLUB VIP EN MODAL ===== */
setInterval(function() {
  const box = document.getElementById('vip-estado-actual');
  if (!box || typeof perfil === 'undefined' || !perfil) return;
  const esVip = (typeof window.rtEsVipActivo === 'function') ? window.rtEsVipActivo() : !!(perfil.vip || perfil.es_vip || perfil.corona_pro);
  const mios = (typeof nodosCache !== 'undefined' && Array.isArray(nodosCache)) ? nodosCache.filter(n => n.dueno_id === perfil.id) : [];
  const emp = mios.filter(n => String(n.cat).toUpperCase() === 'EMPRESA').length;
  const gas = mios.filter(n => String(n.cat).toUpperCase() === 'GASOLINERA').length;
  const fechaTxt = perfil.vip_hasta ? new Date(perfil.vip_hasta).toLocaleDateString('es-ES') : 'Activo';
  box.style.display = 'block';
  box.innerHTML = esVip
    ? '<b style="color:var(--green)">👑 ESTADO ACTUAL: MIEMBRO VIP PRO ACTIVO</b> (Válido hasta: <b>' + fechaTxt + '</b>)<br><small style="color:#cbd5e1">Tus concesiones activas: <b>' + emp + ' Empresas</b> y <b>' + gas + ' Gasolineras</b> + Flota Propia 100% + Bonus +15% viajes.</small>'
    : '<b style="color:var(--gold)">👤 ESTADO ACTUAL: CUENTA ESTÁNDAR GRATUITA</b><br><small style="color:#cbd5e1">Activa el Club VIP PRO para desbloquear tu Flota Propia 100%, +15% en viajes, VTC gratis y recibir 2 Empresas + 2 Gasolineras cada mes.</small>';
}, 900);




// ===== GESTOR UNIVERSAL DE CIERRE DE VENTANAS Y MODALES =====
(function() {
  function forzarCierreModal(el) {
    if (!el) return;
    el.classList.add('hidden');
    el.style.display = 'none';
  }

  const origCerrar = window.cerrarModal;
  window.cerrarModal = function(id) {
    if (typeof origCerrar === 'function') { try { origCerrar(id); } catch (_) {} }
    if (id) {
      forzarCierreModal(document.getElementById(id));
    } else {
      document.querySelectorAll('.overlay, .modal-bg, #modal-vip-proximamente').forEach(forzarCierreModal);
    }
  };

  const origAbrir = window.abrirModal;
  window.abrirModal = function(id) {
    const el = document.getElementById(id);
    if (el) { el.style.display = ''; el.classList.remove('hidden'); }
    if (typeof origAbrir === 'function') { try { origAbrir(id); } catch (_) {} }
  };

  document.addEventListener('click', function(ev) {
    const t = ev.target;
    if (!t) return;
    // 1. Clic en el fondo oscuro del modal
    if (t.classList && (t.classList.contains('overlay') || t.classList.contains('modal-bg') || t.id === 'modal-vip-proximamente')) {
      forzarCierreModal(t);
      return;
    }
    // 2. Clic en cualquier botón ✖ / Cerrar / Entendido dentro de un modal
    const btn = t.closest('button');
    if (btn) {
      const modalPadre = btn.closest('.overlay, .modal-bg, #modal-vip-proximamente');
      const txt = (btn.textContent || '').trim();
      const oc = btn.getAttribute('onclick') || '';
      if (modalPadre && (txt === '✖' || txt === '✕' || /^cerrar$/i.test(txt) || /^entendido/i.test(txt) || oc.includes('cerrarModal') || oc.includes('hidden'))) {
        forzarCierreModal(modalPadre);
      }
    }
  }, true);

  document.addEventListener('keydown', function(ev) {
    if (ev.key === 'Escape') {
      document.querySelectorAll('.overlay:not(.hidden), .modal-bg:not(.hidden), #modal-vip-proximamente:not(.hidden)').forEach(forzarCierreModal);
    }
  });
})();
