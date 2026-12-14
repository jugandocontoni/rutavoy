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
    if (!document.getElementById('pill-supervivencia')) {
      const pill = document.createElement('div'); pill.id = 'pill-supervivencia'; pill.className = 'pill';
      pill.innerHTML = '⚡ <b id="ui-energia">100%</b> | 🍔 <b id="ui-hambre">100%</b> | 💧 <b id="ui-sed">100%</b>';
      const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
      if (btnInst) header.insertBefore(pill, btnInst); else header.appendChild(pill);
    }
    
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
          div.innerHTML = '<h4 style="margin:0 0 6px;color:var(--cyan)">☕ Área de Servicio</h4><div class="buy-row"><button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'cafe\')">☕ Café (15 ' + M() + ')</button><button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'comida\')">🍔 Comida (45 ' + M() + ')</button><button type="button" class="btn btn-cyan btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'descanso\')">🛏️ Dormir (90 ' + M() + ')</button></div>';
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
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'cafe\')">☕ Café (15 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'comida\')">🍔 Comida (45 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-cyan btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'descanso\')">🛏️ Dormir (90 ' + M() + ')</button>';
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

  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil) return;

    const bf = getBarraFiltros();
    if (bf && !bf.classList.contains('rv-filtros-abiertos') && !bf.classList.contains('rv-filtros-ocultos')) {
      bf.classList.add('rv-filtros-ocultos');
    }

    if (!document.getElementById('rv-top-indices')) {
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
        const f = getBarraFiltros(); if (f) { f.classList.remove('rv-filtros-abiertos'); f.classList.add('rv-filtros-ocultos'); }
      };
      document.getElementById('btn-menu-filtros').onclick = function(e) {
        e.stopPropagation(); drop.classList.add('hidden');
        const f = getBarraFiltros(); if (f) { const ab = f.classList.toggle('rv-filtros-abiertos'); f.classList.toggle('rv-filtros-ocultos', !ab); }
      };
      document.getElementById('btn-abrir-cargas').onclick = function(e) {
        e.stopPropagation();
        const s = document.querySelector('aside.sidebar'); if (s) s.classList.toggle('rv-drawer-open');
      };
    }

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
          '<span>🔧 Desgaste: <b id="hud-desg" style="color:#f87171">0%</b></span>' +
          '<span>⛽ <b id="hud-comb">—</b></span>' +
          '<span>⚡<b id="hud-en">100%</b> 🍔<b id="hud-ha">100%</b> 💧<b id="hud-se">100%</b></span>' +
        '</div>';
      document.body.appendChild(hud);
    }

    let c = null; try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    const origNom = (c && c.origenNom) || (typeof origenViaje !== 'undefined' && origenViaje && (origenViaje.nombre || origenViaje.codigo)) || (perfil.ubicacion || '—');
    const destCod = (c && c.destinoCod) || (typeof destinoManualCod !== 'undefined' ? destinoManualCod : '');
    const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;
    const destNom = (c && c.destinoNom) || (destObj && (destObj.nombre || destCod)) || 'Sin destino';

    let kmTot = c && c.km ? Number(c.km) : 0;
    let pagoNeto = c && c.pago ? Number(c.pago) : 0;
    const panelDer = document.querySelector('aside.sidebar');
    const txtDer = panelDer ? (panelDer.innerText || '') : '';
    if (!kmTot && txtDer) {
      const mKm = txtDer.match(/Ruta(?:\s*1)?\s*:?\s*~?(\d+)\s*km/i);
      if (mKm) kmTot = Number(mKm[1]);
    }
    if (!pagoNeto && txtDer) {
      const mTar = txtDer.match(/Tarifa base[\s\S]{0,40}?([\d.]+)\s*R\$/i);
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
    const pagoFin = (typeof window.rtEsCamionPropio === 'function' && !window.rtEsCamionPropio()) ? Math.round(pagoNeto * 0.80) : pagoNeto; set('hud-pago', '+' + pagoFin + ' ' + M());
    set('hud-desg', Math.max(Number(perfil.desgaste || 0), Number((perfil.hangares && perfil.hangares[perfil.camion_actual] && perfil.hangares[perfil.camion_actual].desgaste) || 0)).toFixed(1).replace('.0', '') + '%');
    set('hud-comb', comb);
    set('hud-en', Math.round(perfil.energia ?? 100) + '%');
    set('hud-ha', Math.round(perfil.hambre ?? 100) + '%');
    set('hud-se', Math.round(perfil.sed ?? 100) + '%');
  }, 1000);
})();

/* ===== CIERRE AUTOMÁTICO DE DESPLEGABLES AL TOCAR FUERA O ELEGIR OPCIÓN ===== */
(function() {
  document.addEventListener('click', function(e) {
    const bf = document.querySelector('.rv-filtros-abiertos');
    if (bf && !e.target.closest('#btn-menu-filtros')) {
      // Si pincha fuera del menú O pulsa un botón de filtro dentro (salvo Voz GPS), cerrar menú
      if (!bf.contains(e.target) || (e.target.closest('button') && e.target.id !== 'btn-toggle-voz')) {
        setTimeout(function() {
          bf.classList.remove('rv-filtros-abiertos');
          bf.classList.add('rv-filtros-ocultos');
        }, 120);
      }
    }
    const drop = document.getElementById('rv-dropdown-indice');
    if (drop && !drop.classList.contains('hidden') && !drop.contains(e.target) && !e.target.closest('#btn-menu-indice')) {
      drop.classList.add('hidden');
    }
    const sbPanel = document.querySelector('aside.sidebar.rv-drawer-open');
    if (sbPanel && !sbPanel.contains(e.target) && !e.target.closest('#btn-abrir-cargas')) {
      sbPanel.classList.remove('rv-drawer-open');
    }
  }, true);
})();

/* ===== BOTÓN ROJO X CERRAR EN TODAS LAS VENTANAS + AUTOCIERRE ===== */
(function() {
  window.rtCerrarTodoMapa = function() {
    const drop = document.getElementById('rv-dropdown-indice');
    if (drop) drop.classList.add('hidden');
    const bf = document.querySelector('.rv-filtros-abiertos');
    if (bf) { bf.classList.remove('rv-filtros-abiertos'); bf.classList.add('rv-filtros-ocultos'); }
    const sbPanel = document.querySelector('aside.sidebar');
    if (sbPanel) sbPanel.classList.remove('rv-drawer-open');
    // Si estamos en otra pestaña (Flota, Nodos, VTCs, etc.), volver a Mapa
    if (document.body.classList.contains('en-tab-no-mapa')) {
      const btnMapa = Array.from(document.querySelectorAll('.tabs button')).find(b => (b.textContent || '').includes('Mapa'));
      if (btnMapa) btnMapa.click();
      document.body.classList.remove('en-tab-no-mapa');
      if (typeof map !== 'undefined' && map) setTimeout(() => map.invalidateSize(), 150);
    }
  };

  setInterval(function() {
    // 1. Botón X Cerrar dentro de ÍNDICE
    const drop = document.getElementById('rv-dropdown-indice');
    if (drop && !drop.querySelector('.btn-x-cerrar')) {
      const bx = document.createElement('button');
      bx.type = 'button'; bx.className = 'btn btn-red btn-sm btn-x-cerrar';
      bx.style.cssText = 'grid-column:1/-1;background:#dc2626;color:#fff;font-weight:800;text-align:center;';
      bx.innerHTML = '✖ Cerrar menú';
      bx.onclick = function(e) { e.stopPropagation(); window.rtCerrarTodoMapa(); };
      drop.insertBefore(bx, drop.firstChild);
    }

    // 2. Botón X Cerrar dentro de ÍNDICE DEL MAPA
    const bf = document.querySelector('.rv-filtros-abiertos, .rv-filtros-ocultos');
    if (bf && !bf.querySelector('.btn-x-cerrar')) {
      const bx = document.createElement('button');
      bx.type = 'button'; bx.className = 'btn btn-sm btn-x-cerrar';
      bx.style.cssText = 'background:#dc2626;color:#fff;font-weight:800;width:100%;margin-bottom:4px;';
      bx.innerHTML = '✖ Cerrar filtros';
      bx.onclick = function(e) { e.stopPropagation(); window.rtCerrarTodoMapa(); };
      bf.insertBefore(bx, bf.firstChild);
    }

    // 3. Botón X Volver al Mapa dentro del panel lateral / secciones (Flota, VTCs, Cargas, etc.)
    const sbPanel = document.querySelector('aside.sidebar');
    if (sbPanel && !sbPanel.querySelector('#btn-x-sidebar')) {
      const bx = document.createElement('button');
      bx.id = 'btn-x-sidebar'; bx.type = 'button'; bx.className = 'btn btn-sm';
      bx.style.cssText = 'position:sticky;top:0;z-index:99;width:100%;background:#dc2626;color:#fff;font-weight:800;margin-bottom:10px;padding:8px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.6);';
      bx.innerHTML = '✖ CERRAR VENTANA / VOLVER AL MAPA';
      bx.onclick = function(e) { e.stopPropagation(); window.rtCerrarTodoMapa(); };
      sbPanel.insertBefore(bx, sbPanel.firstChild);
    }
  }, 800);

  // Cerrar automáticamente al pulsar cualquier opción de menú, filtro o Fijar
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (!btn) return;
    if (btn.closest('#rv-dropdown-indice')) {
      setTimeout(function() {
        const drop = document.getElementById('rv-dropdown-indice');
        if (drop) drop.classList.add('hidden');
      }, 80);
    } else if (btn.closest('.rv-filtros-abiertos') || (btn.textContent || '').includes('Fijar')) {
      setTimeout(window.rtCerrarTodoMapa, 150);
    }
  });
})();

/* ===== BOTÓN VOZ GPS SIEMPRE VISIBLE ARRIBA AL LADO DE CARGAS ===== */
(function() {
  setInterval(function() {
    const topDiv = document.getElementById('rv-top-indices');
    if (!topDiv || document.getElementById('btn-voz-top')) return;

    // Quitar el botón duplicado si estaba escondido dentro de filtros
    const viejo = document.getElementById('btn-toggle-voz');
    if (viejo) viejo.remove();

    const bVoz = document.createElement('button');
    bVoz.id = 'btn-voz-top';
    bVoz.type = 'button';
    bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
    bVoz.style.cssText = 'font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.6);';
    bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';

    bVoz.onclick = function(e) {
      e.stopPropagation();
      window.rtVozActiva = !window.rtVozActiva;
      localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
      bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
      bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
      if (window.rtVozActiva) {
        if (window.rtHablarAhora) window.rtHablarAhora('asistente de voz activado.', true);
        toast('🔊 Voz GPS activada', 'ok');
      } else {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        toast('🔇 Voz GPS silenciada', 'info');
      }
    };

    topDiv.appendChild(bVoz);
  }, 800);
})();

/* ===== BLINDAJE ABSOLUTO DE ORIGEN REAL (IGNORANDO PUEBLOS DE PASO) ===== */
(function() {
  function obtenerCiudadRealMasCercana(px, pz) {
    if (!Array.isArray(nodosCache) || px == null || pz == null) return null;
    let mejor = null, minD = Infinity;
    nodosCache.forEach(function(n) {
      // Solo ciudades reales o empresas (nunca AREA de paso como Mengíbar)
      if ((n.cat === 'AREA' || n.categoria === 'AREA') || n.x == null || n.y == null) return;
      const d = Math.hypot(Number(n.x) - Number(px), Number(n.y) - Number(pz));
      if (d < minD) { minD = d; mejor = n; }
    });
    return mejor;
  }

  // Interceptar el clic en "Fijar" ANTES que nadie y congelar origen + destino
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (!btn) return;
    const txt = btn.textContent || '';

    if (txt.includes('Quitar')) {
      localStorage.removeItem('rt_contrato_activo');
      if (typeof sb !== 'undefined' && sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
      return;
    }

    if (txt.includes('Fijar')) {
      setTimeout(function() {
        const px = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) ? ultimaTelemetria.x : null;
        const pz = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null) ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : null;
        const origReal = (px != null && pz != null) ? obtenerCiudadRealMasCercana(px, pz) : (typeof origenViaje !== 'undefined' ? origenViaje : null);
        const destCod = (typeof destinoManualCod !== 'undefined') ? destinoManualCod : '';
        const destObj = (destCod && typeof nodosMap !== 'undefined') ? nodosMap[destCod] : null;

        if (origReal && destObj && origReal.codigo !== destObj.codigo) {
          origenViaje = origReal;
          const km = Math.max(25, Math.round(distKmEts(origReal.x, origReal.y, destObj.x, destObj.y)));
          const pago = Math.min(Number(CFG.tope_base || 65000), Math.round((Number(CFG.tarifa_fija || 350) + km * Number(CFG.tarifa_km || 6.8)) * Number(CFG.mult_evento || 1)));
          const contrato = {
            origenCod: origReal.codigo,
            origenNom: origReal.nombre || origReal.codigo,
            destinoCod: destObj.codigo,
            destinoNom: destObj.nombre || destObj.codigo,
            km: km,
            pago: pago
          };
          localStorage.setItem('rt_contrato_activo', JSON.stringify(contrato));
          if (typeof sb !== 'undefined' && sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: contrato });
          toast('🔒 Ruta blindada: ' + contrato.origenNom + ' ➔ ' + contrato.destinoNom + ' (' + pago + ' R$)', 'ok');
        }
      }, 300);
    }
  }, true);

  // Vigilar cada segundo que NADIE pise origenViaje mientras haya contrato activo
  setInterval(function() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (c && c.origenCod && typeof nodosMap !== 'undefined' && nodosMap[c.origenCod]) {
      origenViaje = nodosMap[c.origenCod];
      if (c.destinoCod && typeof destinoManualCod !== 'undefined' && !destinoManualCod) {
        destinoManualCod = c.destinoCod;
      }
    }
  }, 800);
})();



/* ===== SONIDO CAJA REGISTRADORA DESBLOQUEADO (¡CHA-CHING!) ===== */
(function() {
  let audioCtx = null;
  let saldoAnterior = null;

  function obtenerAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Despertar el audio en el primer clic del usuario en la web
  document.addEventListener('pointerdown', obtenerAudioCtx);
  document.addEventListener('keydown', obtenerAudioCtx);

  window.rtSonarCajaRegistradora = function() {
    const ctx = obtenerAudioCtx();
    if (!ctx) return;
    const ahora = ctx.currentTime;

    // 1. Golpe mecánico inicial ("Cha-")
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(1150, ahora);
    osc1.frequency.exponentialRampToValueAtTime(1900, ahora + 0.08);
    gain1.gain.setValueAtTime(0.45, ahora);
    gain1.gain.exponentialRampToValueAtTime(0.001, ahora + 0.10);
    osc1.connect(gain1); gain1.connect(ctx.destination);
    osc1.start(ahora); osc1.stop(ahora + 0.10);

    // 2. Campanilla metálica brillante ("-ching!")
    [2637.02, 5274.04].forEach(function(freq, idx) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ahora + 0.09);
      gain.gain.setValueAtTime(idx === 0 ? 0.50 : 0.25, ahora + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0008, ahora + 1.1);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ahora + 0.09); osc.stop(ahora + 1.1);
    });
  };

  // Disparar cada vez que suba el saldo real del piloto (aunque el panel esté cerrado)
  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil || perfil.saldo == null) return;
    const actual = Number(perfil.saldo);
    if (saldoAnterior !== null && actual > saldoAnterior) {
      window.rtSonarCajaRegistradora();
    }
    saldoAnterior = actual;
  }, 800);
})();

/* ===== CAJA REGISTRADORA DEFINITIVA (¡CHA-CHING!) ===== */
(function() {
  let ctx = null;
  function despertar() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  window.sonarCajaYa = function() {
    const c = despertar();
    if (!c) return;
    const t = c.currentTime;

    // 1. Mecanismo metálico del cajón abriéndose ("Ch-ch-kling") con ruido filtrado
    const bufSize = Math.floor(c.sampleRate * 0.16);
    const noiseBuf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.45));

    const noise = c.createBufferSource();
    noise.buffer = noiseBuf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, t);
    filter.Q.setValueAtTime(2.5, t);
    const gNoise = c.createGain();
    gNoise.gain.setValueAtTime(0.75, t);
    gNoise.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    noise.connect(filter); filter.connect(gNoise); gNoise.connect(c.destination);
    noise.start(t);

    // 2. Tintineo rápido de monedas chocando antes de la campana
    [3850, 4620, 5490].forEach((freq, idx) => {
      const om = c.createOscillator(), gm = c.createGain();
      om.type = 'sine';
      om.frequency.setValueAtTime(freq, t + 0.04 + idx * 0.025);
      gm.gain.setValueAtTime(0.18, t + 0.04 + idx * 0.025);
      gm.gain.exponentialRampToValueAtTime(0.001, t + 0.16 + idx * 0.025);
      om.connect(gm); gm.connect(c.destination);
      om.start(t + 0.04 + idx * 0.025); om.stop(t + 0.17 + idx * 0.025);
    });

    // 3. Campanilla real de latón ("¡CHING!") con armónicos metálicos de campana
    const campanaFreqs = [1567.98, 2349.32, 3135.96, 4186.01]; // Sol6 + armónicos reales de campana
    campanaFreqs.forEach((f, idx) => {
      const osc = c.createOscillator(), gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + 0.13);
      const vol = [0.55, 0.32, 0.22, 0.12][idx];
      const dur = [1.35, 0.95, 0.65, 0.40][idx];
      gain.gain.setValueAtTime(vol, t + 0.13);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.13 + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t + 0.13); osc.stop(t + 0.13 + dur);
    });
  };

  // Sonar inmediatamente si pulsa el botón +1M R$ (que sí tiene clic directo del usuario)
  document.addEventListener('click', function(e) {
    despertar();
    const b = e.target && e.target.closest('button');
    if (b && (b.textContent || '').includes('+1M')) {
      setTimeout(window.sonarCajaYa, 250);
    }
  }, true);

  // Vigilar subida de saldo en la cabecera (ej. al entregar viaje)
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

/* ===== DISTINTIVO ADMIN, ESTADÍSTICAS DE REGISTROS Y AVISO DE VOZ ===== */
(function() {
  let adminVozIniciada = false;

  // 1. Pintar etiqueta dorada (Admin) en la cabecera cuando el usuario es administrador
  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil || !perfil.es_admin) return;
    const pillCond = Array.from(document.querySelectorAll('header .pill')).find(p => (p.textContent || '').includes('Conductor:'));
    if (pillCond && !pillCond.dataset.adminBadge) {
      pillCond.dataset.adminBadge = '1';
      pillCond.innerHTML = '👑 Conductor: <b style="color:#fbbf24">' + (perfil.apodo || 'Admin') + '</b> <span style="background:#f59e0b;color:#090d16;font-weight:900;font-size:10px;padding:1px 6px;border-radius:6px;margin-left:4px;">(Admin)</span>';
    }
  }, 800);

  // 2. Sistema de Estadísticas de Registros dentro de la ficha Admin
  async function cargarEstadisticasRegistros() {
    const cont = document.getElementById('rv-admin-stats-body');
    if (!cont || typeof sb === 'undefined' || !sb) return;
    cont.innerHTML = '<span style="color:#94a3b8;font-size:12px">Cargando registros...</span>';

    const [{ count: totalPilotos }, { data: ultimos, error }] = await Promise.all([
      sb.from('rt_pilotos').select('*', { count: 'exact', head: true }),
      sb.from('rt_pilotos').select('apodo,created_at,ubicacion,viajes_totales,es_admin').order('created_at', { ascending: false }).limit(40)
    ]);

    if (error || !ultimos) {
      cont.innerHTML = '<span style="color:#f87171;font-size:12px">No se pudieron cargar las estadísticas.</span>';
      return;
    }

    const ahora = new Date();
    const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()).getTime();
    const hace7Dias = ahora.getTime() - (7 * 24 * 60 * 60 * 1000);

    let hoy = 0, semana = 0;
    ultimos.forEach(function(u) {
      const t = u.created_at ? new Date(u.created_at).getTime() : 0;
      if (t >= inicioHoy) hoy++;
      if (t >= hace7Dias) semana++;
    });

    let html =
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;text-align:center">' +
        '<div style="background:rgba(15,23,42,0.9);border:1px solid #334155;border-radius:10px;padding:8px"><div style="font-size:11px;color:#94a3b8">Total Pilotos</div><div style="font-size:18px;font-weight:900;color:#38bdf8">' + (totalPilotos || ultimos.length) + '</div></div>' +
        '<div style="background:rgba(15,23,42,0.9);border:1px solid #334155;border-radius:10px;padding:8px"><div style="font-size:11px;color:#94a3b8">Nuevos Hoy</div><div style="font-size:18px;font-weight:900;color:#4ade80">+' + hoy + '</div></div>' +
        '<div style="background:rgba(15,23,42,0.9);border:1px solid #334155;border-radius:10px;padding:8px"><div style="font-size:11px;color:#94a3b8">Últimos 7 días</div><div style="font-size:18px;font-weight:900;color:#fbbf24">+' + semana + '</div></div>' +
      '</div>' +
      '<div style="max-height:190px;overflow-y:auto;border:1px solid #1e293b;border-radius:8px;padding:6px;background:rgba(9,13,22,0.75);font-size:12px">';

    ultimos.forEach(function(u) {
      const fecha = u.created_at ? new Date(u.created_at).toLocaleString('es-ES', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—';
      const badge = u.es_admin ? ' <span style="color:#fbbf24;font-weight:800">(Admin)</span>' : '';
      html += '<div style="display:flex;justify-content:space-between;padding:4px 6px;border-bottom:1px solid rgba(255,255,255,0.06)">' +
        '<span>🚛 <b>' + (u.apodo || 'Piloto') + '</b>' + badge + '</span>' +
        '<span style="color:#94a3b8">' + fecha + ' • ' + (u.viajes_totales || 0) + ' viajes</span>' +
      '</div>';
    });
    html += '</div>';
    cont.innerHTML = html;
  }

  // Inyectar la tarjeta de estadísticas dentro del panel Admin
  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil || !perfil.es_admin) return;
    const panelAdmin = document.getElementById('tab-admin') || document.querySelector('[id*="admin"]');
    if (!panelAdmin || panelAdmin.classList.contains('hidden') || document.getElementById('rv-admin-stats-card')) return;

    const card = document.createElement('div');
    card.id = 'rv-admin-stats-card';
    card.style.cssText = 'background:rgba(15,23,42,0.95);border:1px solid #f59e0b;border-radius:12px;padding:12px;margin-bottom:14px;';
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
        '<b style="color:#fbbf24;font-size:14px">📊 Estadísticas de Registros Nuevos</b>' +
        '<button type="button" id="btn-refrescar-stats-admin" class="btn btn-dark btn-sm">🔄 Actualizar</button>' +
      '</div>' +
      '<div id="rv-admin-stats-body"></div>';

    const btnCerrar = panelAdmin.querySelector('#btn-x-sidebar');
    if (btnCerrar && btnCerrar.nextSibling) panelAdmin.insertBefore(card, btnCerrar.nextSibling);
    else panelAdmin.insertBefore(card, panelAdmin.firstChild);

    document.getElementById('btn-refrescar-stats-admin').onclick = cargarEstadisticasRegistros;
    cargarEstadisticasRegistros();
  }, 900);

    // 3. Aviso de Voz para Admin (rutavoy y toni) con hora, minutos y día exactos (offline + en vivo)
  function formatearRegistroVoz(apodo, fechaIso) {
    const f = fechaIso ? new Date(fechaIso) : new Date();
    const h = f.getHours();
    const m = f.getMinutes();
    const dia = f.getDate();
    const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    const mes = meses[f.getMonth()];
    return apodo + ' se ha registrado a las ' + h + ' horas ' + m + ' minutos del día ' + dia + ' de ' + mes + '.';
  }

  async function iniciarAlertaRegistrosAdmin() {
    if (adminVozIniciada || typeof perfil === 'undefined' || !perfil || !perfil.es_admin || typeof sb === 'undefined' || !sb) return;
    adminVozIniciada = true;

    const KEY_ULTIMO = 'rv_admin_ultimo_reg_' + perfil.id;
    const ultimoVisto = localStorage.getItem(KEY_ULTIMO);

    const { data: recientes } = await sb
      .from('rt_pilotos')
      .select('apodo,creado_at')
      .order('creado_at', { ascending: false })
      .limit(10);

    if (recientes && recientes.length > 0) {
      const masRecienteFecha = recientes[0].creado_at;
      if (ultimoVisto) {
        const nuevosOffline = recientes.filter(r => r.creado_at && r.creado_at > ultimoVisto && r.apodo !== perfil.apodo).reverse();
        if (nuevosOffline.length > 0) {
          const frases = nuevosOffline.map(r => formatearRegistroVoz(r.apodo, r.creado_at)).join(' ');
          setTimeout(function() {
            if (typeof toast === 'function') toast('🆕 ' + frases, 'ok');
            if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora(frases, true);
          }, 2000);
        }
      }
      if (masRecienteFecha) localStorage.setItem(KEY_ULTIMO, masRecienteFecha);
    }

    sb.channel('rv-admin-nuevos-pilotos-' + perfil.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'rt_pilotos' }, function(payload) {
        const nuevo = payload && payload.new;
        if (!nuevo || !nuevo.apodo) return;
        const fechaReg = nuevo.creado_at || new Date().toISOString();
        localStorage.setItem(KEY_ULTIMO, fechaReg);
        const frase = formatearRegistroVoz(nuevo.apodo, fechaReg);
        if (typeof toast === 'function') toast('🆕 ' + frase, 'ok');
        if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora(frase, true);
        if (document.getElementById('rv-admin-stats-body')) cargarEstadisticasRegistros();
      })
      .subscribe();
  }

  setInterval(iniciarAlertaRegistrosAdmin, 1500);
})();





/* ===== SELECTOR DE MICRÓFONO Y VÚMETRO VISUAL EN RADIO CB ===== */
(function() {
  let vumeterCtx = null;
  let vumeterAnalyser = null;
  let vumeterData = null;
  let vumeterLoop = null;
  let ultimoTrackId = null;

  async function cambiarMicrofonoCB(deviceId) {
    if (!deviceId) return;
    localStorage.setItem('rv_mic_id', deviceId);
    if (typeof streamMicrofono === 'undefined' || !streamMicrofono) return;
    try {
      const nuevoStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId }, echoCancellation: true, noiseSuppression: true }
      });
      const nuevoTrack = nuevoStream.getAudioTracks()[0];
      const activo = (typeof pttActivo !== 'undefined' && pttActivo);
      nuevoTrack.enabled = activo;

      // Reemplazar pista en todas las conexiones WebRTC activas sin cortar el canal
      if (typeof peersVoz !== 'undefined') {
        Object.values(peersVoz).forEach(function(pc) {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'audio');
          if (sender) sender.replaceTrack(nuevoTrack);
        });
      }

      streamMicrofono.getAudioTracks().forEach(t => t.stop());
      streamMicrofono = nuevoStream;
      ultimoTrackId = null;
      if (typeof toast === 'function') toast('🎤 Micrófono cambiado: ' + nuevoTrack.label, 'ok');
    } catch (err) {
      if (typeof toast === 'function') toast('No se pudo cambiar de micrófono', 'err');
    }
  }

  async function rellenarListaMicrofonos() {
    const sel = document.getElementById('rv-mic-select');
    if (!sel || !navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    const devs = await navigator.mediaDevices.enumerateDevices();
    const mics = devs.filter(d => d.kind === 'audioinput');
    const guardado = localStorage.getItem('rv_mic_id') || '';
    const actualLabel = (typeof streamMicrofono !== 'undefined' && streamMicrofono && streamMicrofono.getAudioTracks()[0])
      ? streamMicrofono.getAudioTracks()[0].label : '';

    sel.innerHTML = '';
    mics.forEach(function(m, idx) {
      const opt = document.createElement('option');
      opt.value = m.deviceId;
      opt.textContent = m.label || ('Micrófono ' + (idx + 1));
      if ((guardado && m.deviceId === guardado) || (!guardado && actualLabel && m.label === actualLabel)) {
        opt.selected = true;
      }
      sel.appendChild(opt);
    });
  }

  setInterval(function() {
    const panelVoz = document.getElementById('panel-voz-activa');
    const btnPtt = document.getElementById('btn-ptt');
    if (!panelVoz || !btnPtt) return;

    if (!document.getElementById('rv-cb-vumetro-box')) {
      const box = document.createElement('div');
      box.id = 'rv-cb-vumetro-box';
      box.style.cssText = 'margin-top:8px;padding:8px 10px;background:rgba(15,23,42,0.9);border:1px solid #334155;border-radius:8px;font-size:11px;color:#cbd5e1;min-width:250px;';
      box.innerHTML =
        '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">' +
          '<span>🎤</span>' +
          '<select id="rv-mic-select" style="flex:1;background:#0f172a;color:#f8fafc;border:1px solid #475569;border-radius:6px;padding:3px 6px;font-size:11px;max-width:210px"></select>' +
          '<span id="rv-mic-estado" style="color:#94a3b8;white-space:nowrap">En espera</span>' +
        '</div>' +
        '<div style="width:100%;height:7px;background:#1e293b;border-radius:4px;overflow:hidden">' +
          '<div id="rv-mic-barra" style="width:0%;height:100%;background:linear-gradient(90deg,#22c55e,#eab308,#ef4444);transition:width 0.06s linear"></div>' +
        '</div>';
      btnPtt.insertAdjacentElement('afterend', box);

      document.getElementById('rv-mic-select').addEventListener('change', function(e) {
        cambiarMicrofonoCB(e.target.value);
      });
      rellenarListaMicrofonos();
    }

    if (typeof streamMicrofono !== 'undefined' && streamMicrofono) {
      const track = streamMicrofono.getAudioTracks()[0];
      if (track && track.id !== ultimoTrackId) {
        ultimoTrackId = track.id;
        rellenarListaMicrofonos();

        // Si había un micro preferido guardado distinto al actual, aplicarlo automáticamente
        const guardado = localStorage.getItem('rv_mic_id');
        if (guardado && track.getSettings && track.getSettings().deviceId !== guardado) {
          cambiarMicrofonoCB(guardado);
          return;
        }

        try {
          if (vumeterCtx) vumeterCtx.close();
          const AC = window.AudioContext || window.webkitAudioContext;
          vumeterCtx = new AC();
          const src = vumeterCtx.createMediaStreamSource(streamMicrofono);
          vumeterAnalyser = vumeterCtx.createAnalyser();
          vumeterAnalyser.fftSize = 256;
          src.connect(vumeterAnalyser);
          vumeterData = new Uint8Array(vumeterAnalyser.frequencyBinCount);
        } catch (_) {}
      }

      if (!vumeterLoop) {
        vumeterLoop = setInterval(function() {
          const barra = document.getElementById('rv-mic-barra');
          const est = document.getElementById('rv-mic-estado');
          if (!barra || !vumeterAnalyser) return;
          if (vumeterCtx && vumeterCtx.state === 'suspended') vumeterCtx.resume();

          const activo = (typeof pttActivo !== 'undefined' && pttActivo);
          if (!activo) {
            barra.style.width = '0%';
            if (est) { est.textContent = 'En espera'; est.style.color = '#94a3b8'; }
            return;
          }

          vumeterAnalyser.getByteFrequencyData(vumeterData);
          let sum = 0;
          for (let i = 0; i < vumeterData.length; i++) sum += vumeterData[i];
          const nivel = Math.min(100, Math.round((sum / vumeterData.length) * 2.2));
          barra.style.width = nivel + '%';
          if (est) {
            est.textContent = nivel > 4 ? '🔴 AL AIRE (' + nivel + '%)' : '🔴 Sin voz';
            est.style.color = nivel > 4 ? '#4ade80' : '#f87171';
          }
        }, 70);
      }
    }
  }, 500);
})();


/* ===== SALDO INSTANTÁNEO SIN F5 + COPILOTO GPS ACTIVO EN RUTA ===== */
(function() {
  let ultimoSaldoPintado = null;

  // 1. Sincronizador visual instantáneo del marcador de saldo
  window.rtActualizarSaldoUI = function(nuevoSaldo) {
    if (nuevoSaldo == null || isNaN(Number(nuevoSaldo))) return;
    const val = Math.round(Number(nuevoSaldo));
    if (typeof perfil !== 'undefined' && perfil) perfil.saldo = val;
    const el = document.getElementById('ui-saldo');
    const mon = (typeof M === 'function') ? M() : 'R$';
    if (el) {
      el.textContent = val.toLocaleString('es-ES') + ' ' + mon;
      if (ultimoSaldoPintado !== null && val > ultimoSaldoPintado) {
        el.style.transition = 'color 0.25s, transform 0.25s';
        el.style.color = '#4ade80';
        el.style.transform = 'scale(1.15)';
        setTimeout(() => { el.style.color = ''; el.style.transform = ''; }, 900);
      }
    }
    ultimoSaldoPintado = val;
  };

  setInterval(function() {
    if (typeof perfil !== 'undefined' && perfil && perfil.saldo != null) {
      const s = Math.round(Number(perfil.saldo));
      if (s !== ultimoSaldoPintado) window.rtActualizarSaldoUI(s);
    }
  }, 300);

  // Interceptar respuestas de Supabase RPC para reflejar cobros/gastos al milisegundo
  const origFetch = window.fetch;
  window.fetch = async function(...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = String(args[0] || '');
      if (url.includes('/rpc/rt_')) {
        const clon = res.clone();
        const data = await clon.json();
        if (data && typeof data === 'object') {
          if (data.nuevo_saldo != null) window.rtActualizarSaldoUI(data.nuevo_saldo);
          else if (data.saldo != null) window.rtActualizarSaldoUI(data.saldo);
          else if (data.ok && data.premio && typeof perfil !== 'undefined' && perfil) {
            window.rtActualizarSaldoUI(Number(perfil.saldo || 0) + Number(data.premio));
          }
          if (typeof cargarPerfil === 'function') setTimeout(() => cargarPerfil(), 400);
        }
      }
    } catch (_) {}
    return res;
  };

  })();

/* ===== COPILOTO GPS AVANZADO: SIEMPRE POR TU NOMBRE + PUNTOS DE INTERÉS ===== */
(function() {
  const avisados = new Set();
  let ultimoHabladoMs = 0;
  let prevX = null, prevZ = null;
  let rutaKey = '';
  let danoPrevio = 0;

  function miNombre() {
    if (typeof perfil !== 'undefined' && perfil && perfil.apodo) {
      const limpio = String(perfil.apodo).split('_')[0].trim();
      return limpio.charAt(0).toUpperCase() + limpio.slice(1);
    }
    return 'Conductor';
  }

  function decirConNombre(frase, urgente) {
    if (!window.rtVozActiva) return;
    const ahora = Date.now();
    if (!urgente && ahora - ultimoHabladoMs < 35000) return;
    ultimoHabladoMs = ahora;

    const nom = miNombre();
    let texto = String(frase || '').trim();
    if (!texto.toLowerCase().startsWith(nom.toLowerCase())) {
      texto = nom + ', ' + texto.charAt(0).toLowerCase() + texto.slice(1);
    }

    try {
      if ('speechSynthesis' in window) {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        if (urgente) window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        u.rate = 1.03;
        u.pitch = 1.0;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  window.rtHablarAhora = function(texto, forzar) {
    decirConNombre(texto, !!forzar);
  };

  function ladoRelativo(px, pz, vx, vz, nx, nz) {
    const dx = nx - px, dz = nz - pz;
    const cruz = (vx * dz) - (vz * dx);
    return cruz >= 0 ? 'a la derecha' : 'a la izquierda';
  }

  function buscarAdelante(px, pz, vx, vz, filtroFn, maxKm) {
    if (typeof nodosMap === 'undefined') return null;
    let mejor = null, minD = maxKm || 60;
    Object.values(nodosMap).forEach(function(n) {
      if (!filtroFn(n)) return;
      const nx = Number(n.x), nz = Number(n.y);
      if (isNaN(nx) || isNaN(nz)) return;
      const dx = nx - px, dz = nz - pz;
      const dKm = (Math.hypot(dx, dz) * 19) / 1000;
      if (dKm < 0.3 || dKm > minD) return;
      if (Math.hypot(vx, vz) > 1 && ((dx * vx) + (dz * vz)) <= 0) return;
      minD = dKm;
      mejor = { nodo: n, km: Math.max(1, Math.round(dKm)), lado: ladoRelativo(px, pz, vx, vz, nx, nz) };
    });
    return mejor;
  }

  setInterval(function() {
    if (!window.rtVozActiva) return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    const px = Number(ultimaTelemetria.x);
    const pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    const comb = Number(ultimaTelemetria.comb_l ?? -1);
    const dano = Number(ultimaTelemetria.dano_carga || 0);
    if (isNaN(px) || isNaN(pz)) return;

    let vx = 0, vz = 0;
    if (prevX !== null && prevZ !== null) {
      vx = px - prevX;
      vz = pz - prevZ;
    }
    if (Math.hypot(vx, vz) > 2 || prevX === null) {
      prevX = px;
      prevZ = pz;
    }

    if (ultimaTelemetria.viaje_activo && dano > danoPrevio + 0.5) {
      danoPrevio = dano;
      decirConNombre('atención, la mercancía ha sufrido un roce. Daño actual al ' + Math.round(dano) + ' por ciento.', true);
      return;
    } else if (!ultimaTelemetria.viaje_activo) {
      danoPrevio = 0;
    }

    const limVel = Number((typeof CFG !== 'undefined' && CFG.realista_vel_max) || 92) + 2;
    const tagVel = 'vel_' + Math.floor(Date.now() / 120000);
    if (vel > limVel && !avisados.has(tagVel)) {
      avisados.add(tagVel);
      decirConNombre('vas a ' + Math.round(vel) + ' kilómetros por hora. Baja de noventa y dos para asegurar el bono realista del veinte por ciento.', false);
      return;
    }

    if (vel > 15) {
      if (typeof radarOtros !== 'undefined' && radarOtros && typeof radarOtros === 'object') {
        const lista = Array.isArray(radarOtros) ? radarOtros : Object.values(radarOtros);
        for (const r of lista) {
          if (!r || (typeof perfil !== 'undefined' && perfil && r.piloto_id === perfil.id)) continue;
          const rx = Number(r.x), rz = Number(r.y ?? r.z);
          if (isNaN(rx) || isNaN(rz)) continue;
          const dComp = Math.round((Math.hypot(rx - px, rz - pz) * 19) / 1000);
          const tagComp = 'comp_' + (r.piloto_id || r.apodo) + '_' + Math.floor(Date.now() / 600000);
          if (dComp > 0 && dComp <= 25 && !avisados.has(tagComp)) {
            avisados.add(tagComp);
            const apodoComp = String(r.apodo || 'un compañero').split('_')[0];
            decirConNombre('tienes al transportista ' + apodoComp + ' circulando a ' + dComp + ' kilómetros de ti. Puedes saludarle por el Canal 19 de la Radio CB.', false);
            return;
          }
        }
      }

      const mirador = buscarAdelante(px, pz, vx, vz, function(n) { return String(n.cat || '').toUpperCase() === 'MIRADOR'; }, 3.5);
      if (mirador && !avisados.has('mir_' + mirador.nodo.codigo)) {
        avisados.add('mir_' + mirador.nodo.codigo);
        decirConNombre('tienes un mirador fotográfico a ' + mirador.km + ' kilómetros ' + mirador.lado + '. Baja de noventa y cinco para sellar la postal y ganar créditos.', false);
        return;
      }

      const propCerca = buscarAdelante(px, pz, vx, vz, function(n) { return (n.dueno_id && typeof perfil !== 'undefined' && perfil && n.dueno_id !== perfil.id) ; }, 3.5);
      if (propCerca && !avisados.has('prop_' + propCerca.nodo.codigo)) {
        avisados.add('prop_' + propCerca.nodo.codigo);
        const nomNodo = propCerca.nodo.nombre || propCerca.nodo.codigo;
        if (false) {
          decirConNombre('estás pasando junto a ' + nomNodo + ', zona caliente con treinta por ciento de bonificación extra.', false);
        } else {
          const duenoNom = String(propCerca.nodo.dueno_apodo || 'un compañero').split('_')[0];
          decirConNombre('pasas junto a ' + nomNodo + ', propiedad de ' + duenoNom + ', a ' + propCerca.km + ' kilómetros ' + propCerca.lado + '.', false);
        }
        return;
      }

      const desg = Number((typeof perfil !== 'undefined' && perfil && perfil.desgaste) || 0);
      const tagTaller = 'taller_' + Math.floor(Date.now() / 300000);
      if (desg >= 40 && !avisados.has(tagTaller)) {
        avisados.add(tagTaller);
        const taller = buscarAdelante(px, pz, vx, vz, function(n) { return String(n.cat || '').toUpperCase() === 'TALLER'; }, 80);
        if (taller) {
          decirConNombre('el desgaste de tu camión está al ' + Math.round(desg) + ' por ciento. Tienes un taller a ' + taller.km + ' kilómetros ' + taller.lado + '.', false);
        } else {
          decirConNombre('el desgaste de tu camión está al ' + Math.round(desg) + ' por ciento. Conviene pasar por un taller para evitar penalización.', false);
        }
        return;
      }
    }

    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!c || !c.destinoCod || typeof nodosMap === 'undefined' || !nodosMap[c.destinoCod]) return;

    const key = c.origenCod + '->' + c.destinoCod;
    if (key !== rutaKey) {
      rutaKey = key;
      ['inicio', 'autonomia', '50', '15km', 'llegada'].forEach(function(k) { avisados.delete(k); });
    }

    const dest = nodosMap[c.destinoCod];
    const kmRest = Math.max(0, Math.round(distKmEts(px, pz, dest.x, dest.y)));
    const kmTot = Math.max(25, Number(c.km || kmRest));
    const pct = Math.round(((kmTot - kmRest) / kmTot) * 100);
    const catDest = String(dest.cat || '').toUpperCase();
    const radioLlegada = (catDest === 'PUERTO' || catDest === 'BASE') ? 2.5 : 1.2;

    if (vel > 20 && comb > 0 && (comb * 2.5) < (kmRest + 30) && !avisados.has('autonomia')) {
      avisados.add('autonomia');
      const gas = buscarAdelante(px, pz, vx, vz, function(n) { return String(n.cat || '').toUpperCase() === 'GASOLINERA'; }, 90);
      if (gas) {
        decirConNombre('con ' + Math.round(comb) + ' litros vas justo para los ' + kmRest + ' kilómetros que faltan. Tienes una gasolinera a ' + gas.km + ' kilómetros ' + gas.lado + '.', false);
      } else {
        decirConNombre('atención al combustible, te quedan ' + Math.round(comb) + ' litros para ' + kmRest + ' kilómetros hasta destino.', false);
      }
      return;
    }

    if (vel > 15 && !avisados.has('inicio')) {
      avisados.add('inicio');
      decirConNombre('en ruta hacia ' + c.destinoNom + '. Te quedan ' + kmRest + ' kilómetros para cobrar ' + c.pago + ' créditos.', false);
    } else if (pct >= 50 && pct < 75 && kmTot >= 90 && !avisados.has('50')) {
      avisados.add('50');
      decirConNombre('llevas la mitad del viaje completada. Faltan ' + kmRest + ' kilómetros hasta ' + c.destinoNom + '.', false);
    } else if (kmRest <= 15 && kmRest > radioLlegada && !avisados.has('15km')) {
      avisados.add('15km');
      decirConNombre('te estás aproximando a ' + c.destinoNom + ', quedan unos ' + kmRest + ' kilómetros. Prepara la maniobra de llegada.', true);
    } else if (kmRest <= radioLlegada && !avisados.has('llegada')) {
      avisados.add('llegada');
      decirConNombre('has llegado a ' + c.destinoNom + '. Detén el camión para registrar la descarga y cobrar.', true);
    }
  }, 4000);
})();


/* ===== BOTONES RÁPIDOS EN BARRA SUPERIOR: VOZ GPS + SEGUIR CAMIÓN ===== */
(function() {
  setInterval(function() {
    const topDiv = document.getElementById('rv-top-indices');
    if (!topDiv) return;

    // Permitir que la barra superior se adapte sin recortar botones
    topDiv.style.setProperty('display', 'flex', 'important');
    topDiv.style.setProperty('flex-wrap', 'wrap', 'important');
    topDiv.style.setProperty('gap', '6px', 'important');
    

    // 1. Botón Voz GPS ON/OFF
    let bVoz = document.getElementById('btn-voz-top');
    if (!bVoz) {
      const viejo = document.getElementById('btn-toggle-voz');
      if (viejo) viejo.remove();
      bVoz = document.createElement('button');
      bVoz.id = 'btn-voz-top';
      bVoz.type = 'button';
      bVoz.style.cssText = 'font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.6);';
      bVoz.onclick = function() {
        window.rtVozActiva = !window.rtVozActiva;
        localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
        bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
        bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
        if (window.rtVozActiva && typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora('asistente de voz activado y listo en ruta.', true);
        } else if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      };
      topDiv.appendChild(bVoz);
    }
    bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
    bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';

    // 2. Botón Seguir Camión sincronizado en tiempo real
    let bSeg = document.getElementById('btn-seguir-top');
    if (!bSeg) {
      bSeg = document.createElement('button');
      bSeg.id = 'btn-seguir-top';
      bSeg.type = 'button';
      bSeg.style.cssText = 'font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,0.6);';
      bSeg.onclick = function() {
        if (typeof toggleSeguirCamion === 'function') {
          toggleSeguirCamion();
        } else {
          const orig = Array.from(document.querySelectorAll('button')).find(x => {
            const t = (x.textContent || '');
            return (t.includes('Seguir mi camión') || t.includes('Siguiendo')) && !x.closest('#rv-top-indices');
          });
          if (orig) orig.click();
        }
      };
      topDiv.appendChild(bSeg);
    }
    const activoSeg = (typeof seguirCamion !== 'undefined' && !!seguirCamion);
    bSeg.className = 'btn btn-sm ' + (activoSeg ? 'btn-green' : 'btn-dark');
    bSeg.style.border = activoSeg ? '1px solid #4ade80' : '1px solid #475569';
    bSeg.innerHTML = activoSeg ? '🎯 Siguiendo' : '🎯 Seguir camión';
  }, 500);
})();








/* ===== SOPORTE GARANTIZADO + MODERACIÓN ADMIN (BORRAR Y BANEAR TEMPORAL/DEFINITIVO) ===== */
(function() {
  window.borrarTicketSoporte = async function(id) {
    if (!id || typeof sb === 'undefined') return;
    if (!confirm('¿Eliminar este mensaje de soporte definitivamente?')) return;
    const { error } = await sb.rpc('rt_admin_borrar_soporte', { p_id: id });
    if (error) {
      if (typeof toast === 'function') toast(error.message, 'err');
    } else {
      if (typeof toast === 'function') toast('🗑️ Mensaje de soporte eliminado', 'ok');
      if (typeof abrirSoporte === 'function') abrirSoporte(true);
    }
  };

  window.abrirBanRapido = async function(apodoPre) {
    const apodo = (apodoPre || prompt('Apodo exacto del piloto a sancionar / desbanear:') || '').trim();
    if (!apodo) return;
    const opcion = prompt(
      'Sanción para "' + apodo + '":\n' +
      '1 = 1 hora\n' +
      '2 = 24 horas\n' +
      '3 = 7 días\n' +
      '4 = 30 días\n' +
      '5 = DEFINITIVO (Permanente)\n' +
      '0 = Quitar sanción (Desbanear)',
      '2'
    );
    if (opcion === null) return;
    const mapaHoras = { '0': 0, '1': 1, '2': 24, '3': 168, '4': 720, '5': 876000 };
    const horas = mapaHoras[opcion.trim()];
    if (horas === undefined) return alert('Opción no válida');
    const motivo = horas === 0 ? '' : (prompt('Motivo de la sanción:', 'Comportamiento inadecuado en RUTAVOY') || 'Comportamiento inadecuado');

    const { data, error } = await sb.rpc('rt_admin_banear_piloto', { p_apodo: apodo, p_horas: horas, p_motivo: motivo });
    if (error) {
      if (typeof toast === 'function') toast(error.message, 'err');
    } else {
      const txt = horas === 0 ? '✅ Sanción levantada a ' + apodo : '🔨 ' + apodo + ' baneado (' + (horas >= 876000 ? 'Definitivo' : horas + 'h') + ')';
      if (typeof toast === 'function') toast(txt, 'warn');
    }
  };

  // Garantizar que el botón Soporte siempre responda al clic aunque haya capas encima
  document.addEventListener('click', function(e) {
    const el = e.target && e.target.closest('button, a, div');
    if (!el) return;
    if ((el.id === 'btn-soporte' || (el.getAttribute('onclick') || '').includes('abrirSoporte')) && typeof abrirSoporte === 'function') {
      e.preventDefault();
      e.stopPropagation();
      abrirSoporte();
    }
  }, true);

  // Inyectar botón de Moderación / Baneos dentro del panel Admin
  setInterval(function() {
    document.querySelectorAll('button, a').forEach(function(b) {
      if ((b.getAttribute('onclick') || '').includes('abrirSoporte') || b.id === 'btn-soporte') {
        b.style.setProperty('pointer-events', 'auto', 'important');
        b.style.setProperty('z-index', '10010', 'important');
      }
    });

    const tabAdmin = document.getElementById('tab-admin');
    if (tabAdmin && !document.getElementById('rv-admin-ban-bar')) {
      const bar = document.createElement('div');
      bar.id = 'rv-admin-ban-bar';
      bar.className = 'box';
      bar.style.cssText = 'margin:8px 0;border:1px solid #ef4444;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;';
      bar.innerHTML =
        '<span style="font-size:12px;font-weight:800;color:#fca5a5">🛡️ Moderación y Sanciones</span>' +
        '<button type="button" class="btn btn-red btn-sm" style="margin:0" onclick="abrirBanRapido(\'\')">🔨 Banear / Desbanear Piloto</button>';
      tabAdmin.insertBefore(bar, tabAdmin.children[1] || null);
    }
  }, 1000);
})();


/* ===== DETECCIÓN CAMIÓN PROPIO VS ALQUILER (-20%) Y SIN LÍMITE DE DISTANCIA ===== */
(function() {
    window.rtEsCamionPropio = function() {
    if (typeof perfil === 'undefined' || !perfil) return true;
    if (Array.isArray(perfil.camiones) && perfil.camiones.length > 0) return true;
    if (perfil.hangares && typeof perfil.hangares === 'object') {
      for (const h of Object.values(perfil.hangares)) {
        if (!h) continue;
        if (h.tipo === 'propiedad' || h.en_propiedad === true) return true;
        if (h.tipo === 'aprendiz' && Number(h.viajes_restantes || 0) > 0) return true;
      }
    }
    return false;
  };
  setInterval(function() {
    const rutaEst = document.getElementById('ruta-est');
    if (rutaEst && rutaEst.innerHTML.includes('AUTONOM')) {
      rutaEst.innerHTML = rutaEst.innerHTML.replace(/⚠️[^<]*AUTONOM[^<]*/gi, '⛽ Ruta larga: reposta en gasolineras');
    }
    const hudPago = document.getElementById('hud-pago');
    if (hudPago) {
      const propio = window.rtEsCamionPropio();
      let badge = document.getElementById('hud-alq-badge');
      if (!propio && !badge) {
        badge = document.createElement('small');
        badge.id = 'hud-alq-badge';
        badge.style.cssText = 'color:#fbbf24;margin-left:4px;font-weight:700;';
        badge.textContent = '(Alquiler -20%)';
        hudPago.insertAdjacentElement('afterend', badge);
      } else if (propio && badge) badge.remove();
    }
  }, 800);
})();


/* ===== DESGASTE DE HAMBRE, SED Y ENERGÍA POR KM GPS REAL + DETECCIÓN DE CABINA EN VIVO ===== */
(function() {
  let gpsPrevX = null, gpsPrevZ = null, kmAcumSinc = 0;

  // Detectar el ID de camión del catálogo que corresponde a lo que llevas en ETS2
  window.rtDetectarCamionSim = function() {
    if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.camion && typeof FLOTA_ALL !== 'undefined') {
      const tit = String(ultimaTelemetria.camion).toUpperCase();
      const encontrado = FLOTA_ALL.find(function(f) {
        if (tit.includes(String(f.id).toUpperCase())) return true;
        if (Array.isArray(f.alias)) return f.alias.some(a => a && tit.includes(String(a).toUpperCase()));
        return false;
      });
      if (encontrado) return encontrado.id;
    }
    return (typeof perfil !== 'undefined' && perfil && perfil.camion_actual) ? perfil.camion_actual : 'RENAULT_T';
  };

  // Sobrescribir rtEsCamionPropio para que mire el camión real que llevas en ETS2
    window.rtEsCamionPropio = function() {
    if (typeof perfil === 'undefined' || !perfil) return true;
    if (Array.isArray(perfil.camiones) && perfil.camiones.length > 0) return true;
    if (perfil.hangares && typeof perfil.hangares === 'object') {
      for (const h of Object.values(perfil.hangares)) {
        if (!h) continue;
        if (h.tipo === 'propiedad' || h.en_propiedad === true) return true;
        if (h.tipo === 'aprendiz' && Number(h.viajes_restantes || 0) > 0) return true;
      }
    }
    return false;
  };

  setInterval(async function() {
    if (typeof perfil === 'undefined' || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    // 1. Mantener Base fija en origen de ruta
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    const elUbic = document.getElementById('ui-ubic');
    if (elUbic && c && c.origenNom && elUbic.textContent !== c.origenNom) {
      elUbic.textContent = c.origenNom;
    }

    // 2. Actualizar etiqueta de camión arriba con el camión real de ETS2
    const camReal = window.rtDetectarCamionSim();
    const elCam = document.getElementById('ui-camion');
    if (elCam && camReal) {
      const propio = window.rtEsCamionPropio();
      elCam.textContent = camReal + (propio ? '' : ' (Alquiler)');
    }

    // 3. Medir km reales recorridos por GPS (x, z) estando en movimiento (vel > 5)
    const px = Number(ultimaTelemetria.x);
    const pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (isNaN(px) || isNaN(pz)) return;

    if (gpsPrevX !== null && gpsPrevZ !== null && vel > 5) {
      const dKm = (Math.hypot(px - gpsPrevX, pz - gpsPrevZ) * 19) / 1000;
      // Filtrar saltos por teletransporte/ferry (> 15 km en 2 segundos)
      if (dKm > 0.01 && dKm < 15) {
        const e = Number(perfil.energia ?? 100);
        const h = Number(perfil.hambre ?? 100);
        const s = Number(perfil.sed ?? 100);

        // Baja de forma realista: cada 100 km -> -12% energía, -18% hambre, -24% sed
        perfil.energia = Math.max(0, Number((e - dKm * 0.12).toFixed(2)));
        perfil.hambre  = Math.max(0, Number((h - dKm * 0.18).toFixed(2)));
        perfil.sed     = Math.max(0, Number((s - dKm * 0.24).toFixed(2)));

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = Math.round(v) + '%'; };
        setTxt('ui-energia', perfil.energia); setTxt('hud-en', perfil.energia);
        setTxt('ui-hambre', perfil.hambre);   setTxt('hud-ha', perfil.hambre);
        setTxt('ui-sed', perfil.sed);         setTxt('hud-se', perfil.sed);

        kmAcumSinc += dKm;
        // Guardar en Supabase cada 10 km reales para no saturar la API
        if (kmAcumSinc >= 10 && typeof sb !== 'undefined' && sb) {
          kmAcumSinc = 0;
          await sb.rpc('rt_actualizar_estado_piloto', {
            p_energia: perfil.energia,
            p_hambre: perfil.hambre,
            p_sed: perfil.sed
          });
        }
      }
    }
    gpsPrevX = px;
    gpsPrevZ = pz;
  }, 2000);
})();




/* ===== BOTÓN DE DESCARGA MANUAL DE RESPALDO EN DESTINO (< 4 KM Y PARADO) ===== */
(function() {
  window.rtForzarEntregaDestino = async function() {
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!c || !c.destinoCod || typeof nodosMap === 'undefined' || !nodosMap[c.destinoCod]) {
      return (typeof toast === 'function') && toast('No hay ruta fijada activa', 'err');
    }
    const orig = nodosMap[c.origenCod] || { x: ultimaTelemetria.x, y: ultimaTelemetria.z };
    const dest = nodosMap[c.destinoCod];
    const { data, error } = await sb.rpc('rt_registrar_viaje', {
      p_x_ini: Number(orig.x), p_y_ini: Number(orig.y), p_x_fin: Number(dest.x), p_y_fin: Number(dest.y),
      p_km: Math.round(Math.max(25, Number(c.km || 30))), p_dano: Number(ultimaTelemetria.dano_carga || 0),
      p_multas: 0, p_vel_max: Math.round(Number(ultimaTelemetria.vel_max_viaje || 85)),
      p_camion: ultimaTelemetria.camion || perfil.camion_actual || 'RENAULT_T',
      p_carga: ultimaTelemetria.carga || 'Mercancía RUTAVOY', p_masa_t: Number(ultimaTelemetria.peso_t || 15),
      p_origen_txt: c.origenNom, p_destino_txt: c.destinoNom
    });
    if (!error && data && data.ok) {
      localStorage.removeItem('rt_contrato_activo');
      if (sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
      if (typeof cargarPerfil === 'function') await cargarPerfil();
      const tot = Number(data.premio || data.pago_base || c.pago);
      if (typeof limpiarLineasRuta === 'function') limpiarLineasRuta();
      if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora('entrega completada en ' + c.destinoNom + '. Total ingresado ' + tot + ' créditos.', true);
      if (typeof toast === 'function') toast('💰 +' + tot + ' ' + M(), 'ok');
    } else {
      if (typeof toast === 'function') toast('⚠️ ' + ((error && error.message) || 'No se pudo registrar la entrega'), 'err');
    }
  };

  setInterval(function() {
    const panel = document.getElementById('panel-descanso-rapido');
    if (!panel || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    let c = null;
    try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    let cercaDest = false;
    if (c && c.destinoCod && typeof nodosMap !== 'undefined' && nodosMap[c.destinoCod]) {
      const dest = nodosMap[c.destinoCod];
      const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
      if (!isNaN(px) && !isNaN(pz) && distKmEts(px, pz, dest.x, dest.y) <= 4.0) cercaDest = true;
    }
    let btnEnt = document.getElementById('btn-parada-entregar');
    if (vel < 5 && cercaDest && !btnEnt) {
      btnEnt = document.createElement('button');
      btnEnt.id = 'btn-parada-entregar';
      btnEnt.type = 'button';
      btnEnt.className = 'btn btn-green btn-sm';
      btnEnt.style.cssText = 'flex:1 1 100%;font-size:12px;font-weight:800;margin-top:4px';
      btnEnt.textContent = '🏁 Cobrar entrega en destino';
      btnEnt.onclick = window.rtForzarEntregaDestino;
      panel.appendChild(btnEnt);
    } else if ((!cercaDest || vel >= 5) && btnEnt) {
      btnEnt.remove();
    }
  }, 1500);
})();



/* ===== BOTÓN DESFIJAR + RADAR VOZ 5 PROPIEDADES CERCANAS (SÓLIDO/LÍQUIDO) + AVISO SIN RUTA ===== */
(function() {
  let avisoSinRutaHecho = false;
  let cargaEnganchadaPrevia = false;

  function necesidadPorCategoria(cat) {
    const c = String(cat || '').toUpperCase();
    if (c === 'GASOLINERA') {
      return { tipo: 'líquido', material: 'combustible líquido (diésel o gasolina)', remolque: 'remolque cisterna' };
    }
    if (c === 'AREA') {
      return { tipo: 'sólido', material: 'suministros sólidos y refrigerados de alimentación', remolque: 'remolque frigorífico o lona' };
    }
    if (c === 'TALLER') {
      return { tipo: 'sólido', material: 'carga sólida de recambios y neumáticos', remolque: 'remolque furgón o lona' };
    }
    if (c === 'PUERTO' || c === 'BASE') {
      return { tipo: 'sólido', material: 'contenedores de carga general', remolque: 'portacontenedores o lona' };
    }
    return { tipo: 'sólido', material: 'mercancía sólida paletizada o maquinaria', remolque: 'remolque lona o plataforma' };
  }

  window.desfijarRutaYRecomendar = function() {
    localStorage.removeItem('rt_contrato_activo');
    if (typeof destinoManualCod !== 'undefined') destinoManualCod = '';
    const inp = document.getElementById('inp-dest-manual');
    if (inp) inp.value = '';
    if (typeof limpiarLineasRuta === 'function') limpiarLineasRuta();
    if (typeof sb !== 'undefined' && sb) sb.rpc('rt_guardar_ruta_activa', { p_ruta: null });
    avisoSinRutaHecho = false;

    // Buscar posición actual del camión (o origen/ubicación si aún no hay telemetría)
    let px = null, pz = null;
    if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) {
      px = Number(ultimaTelemetria.x);
      pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    } else if (typeof origenViaje !== 'undefined' && origenViaje) {
      px = Number(origenViaje.x);
      pz = Number(origenViaje.y);
    }

    if (px === null || pz === null || isNaN(px) || isNaN(pz) || typeof nodosMap === 'undefined') {
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('ruta desfijada. Conecta el simulador para localizar los establecimientos cercanos.', true);
      }
      if (typeof toast === 'function') toast('❌ Ruta desfijada', 'warn');
      return;
    }

    // Filtrar propiedades de OTROS jugadores (+20% bonus) y ordenar por cercanía real
    const propiosDeOtros = Object.values(nodosMap)
      .filter(function(n) {
        return n && n.dueno_id && (typeof perfil === 'undefined' || !perfil || n.dueno_id !== perfil.id) && n.x != null && n.y != null;
      })
      .map(function(n) {
        const km = Math.max(10, Math.round((Math.hypot(Number(n.x) - px, Number(n.y) - pz) * 19) / 1000));
        return { nodo: n, km: km, nec: necesidadPorCategoria(n.cat) };
      })
      .sort(function(a, b) { return a.km - b.km; })
      .slice(0, 5);

    const rutaEl = document.getElementById('ruta-est');

    if (propiosDeOtros.length === 0) {
      if (rutaEl) rutaEl.innerHTML = '<small style="color:var(--muted)">❌ Ruta desfijada. Aún no hay propiedades de otros jugadores cerca.</small>';
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('ruta desfijada. No hay propiedades de otros compañeros en las cercanías todavía.', true);
      }
      return;
    }

    // Pintar las 5 recomendaciones clicables en el panel derecho
    if (rutaEl) {
      rutaEl.innerHTML =
        '<div style="font-weight:800;color:var(--cyan);margin-bottom:6px">📡 5 destinos cercanos de compañeros (+20% bonus):</div>' +
        propiosDeOtros.map(function(it, idx) {
          const dueno = String(it.nodo.dueno_apodo || 'Compañero').split('_')[0];
          return '<div class="mission-row" style="margin-bottom:5px;padding:6px 8px">' +
            '<div style="font-size:11.5px;line-height:1.4">' +
              '<b>' + (idx + 1) + '. ' + it.nodo.nombre + '</b> <span style="color:var(--gold)">(' + it.km + ' km • ' + dueno + ')</span><br>' +
              '<span style="color:#cbd5e1">Carga <b>' + it.nec.tipo + '</b>: ' + it.nec.material + ' ➔ <b>' + it.nec.remolque + '</b></span>' +
            '</div>' +
            '<button type="button" class="btn btn-cyan btn-sm" onclick="fijarDestinoManual(\'' + it.nodo.codigo + '\')">🎯 Fijar</button>' +
          '</div>';
        }).join('');
    }

    // Dictar los 5 puntos por voz llamándote por tu nombre
    const frases = propiosDeOtros.map(function(it, idx) {
      const dueno = String(it.nodo.dueno_apodo || 'un compañero').split('_')[0];
      return 'Número ' + (idx + 1) + ': ' + it.nodo.nombre + ', de ' + dueno + ', a ' + it.km + ' kilómetros; necesita ' + it.nec.material + ', engancha ' + it.nec.remolque + '.';
    }).join(' ');

    if (typeof window.rtHablarAhora === 'function') {
      window.rtHablarAhora('ruta desfijada. Los cinco puntos más cercanos de compañeros que necesitan mercancía son: ' + frases, true);
    }
    if (typeof toast === 'function') toast('❌ Ruta desfijada • 5 destinos cercanos listos', 'ok');
  };

  // Vigilancia en ruta: avisar por voz si conduces sin ruta fijada o al enganchar carga
  setInterval(function() {
    if (!window.rtVozActiva) return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    const enViajeSim = !!ultimaTelemetria.viaje_activo;

    // 1. Aviso al enganchar un remolque/carga en ETS2
    if (enViajeSim && !cargaEnganchadaPrevia) {
      cargaEnganchadaPrevia = true;
      const nomCarga = String(ultimaTelemetria.carga || 'mercancía');
      const peso = Math.round(Number(ultimaTelemetria.peso_t || 0));
      let c = null;
      try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
      if (!c && typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('remolque enganchado con ' + nomCarga + (peso > 0 ? ' de ' + peso + ' toneladas' : '') + '. Recuerda fijar destino en Ruta Voy.', true);
      }
    } else if (!enViajeSim) {
      cargaEnganchadaPrevia = false;
    }

    // 2. Aviso si arrancas a conducir (> 12 km/h) sin tener ruta fijada en RUTAVOY
    let contrato = null;
    try { contrato = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    const tieneRuta = !!(contrato && contrato.destinoCod);

    if (tieneRuta) {
      avisoSinRutaHecho = false;
    } else if (vel > 12 && !avisoSinRutaHecho) {
      avisoSinRutaHecho = true;
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('aún no tienes ninguna ruta fijada. Elige un destino o pulsa Desfijar para escuchar los cinco establecimientos cercanos de compañeros que necesitan mercancía.', false);
      }
    }
  }, 3000);
})();




window.rtComprarFlotaPropia = async function() {
  if (typeof sb === 'undefined' || !sb || typeof perfil === 'undefined' || !perfil) return;
  if (!window.confirm('¿Comprar tu Flota Propia por 45.000 R$ (45.000 €)?\n\nCobrarás el 100% de todas tus entregas con CUALQUIER camión de ETS2 para siempre.')) return;
  const { data, error } = await sb.rpc('rt_comprar_flota_propia');
  if (error || !data || !data.ok) {
    return (typeof toast === 'function') && toast('⚠️ ' + ((data && data.error) || (error && error.message) || 'No se pudo completar la compra'), 'err');
  }
  if (typeof cargarPerfil === 'function') await cargarPerfil();
  if (typeof renderFlota === 'function') renderFlota();
  if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora('enhorabuena, ya tienes tu flota propia activa al cien por cien con cualquier camión.', true);
  if (typeof toast === 'function') toast('👑 ¡Flota Propia activada al 100%!', 'ok');
};


(function() {
    window.rtEsVipActivo = function() {
    if (typeof perfil === 'undefined' || !perfil) return false;
    if (perfil.vip === true || perfil.es_vip === true || perfil.corona_pro === true) return true;
    if (perfil.vip_hasta && new Date(perfil.vip_hasta).getTime() > Date.now()) return true;
    return false;
  };

  window.rtSolicitarVip = function(meses) {
    const plan = meses === 12
      ? 'Plan Anual VIP PRO (40,00 €/año — 24 Empresas + 24 Gasolineras al instante)'
      : 'Plan Mensual VIP PRO (4,99 €/mes — 2 Empresas + 2 Gasolineras cada mes)';
    const apodo = (typeof perfil !== 'undefined' && perfil && perfil.apodo) ? perfil.apodo : 'Piloto';
    if (typeof cerrarModal === 'function') cerrarModal('modal-vip-pro');
    if (typeof abrirModal === 'function') abrirModal('modal-soporte');
    const txt = document.getElementById('soporte-texto');
    if (txt) txt.value = `Hola Admin, quiero activar mi ${plan} para la cuenta "${apodo}".`;
    if (typeof toast === 'function') toast('👑 Solicitud VIP preparada en Soporte', 'ok');
  };

  window.rtAdminActivarVipPropio = async function(meses) {
    if (typeof sb === 'undefined' || !sb || typeof perfil === 'undefined' || !perfil || !perfil.es_admin) return;
    const { data, error } = await sb.rpc('rt_activar_pack_vip', { p_piloto_id: perfil.id, p_meses: meses });
    if (error || !data || !data.ok) {
      return (typeof toast === 'function') && toast('⚠️ ' + ((data && data.error) || (error && error.message) || 'Error activando VIP'), 'err');
    }
    if (typeof cargarPerfil === 'function') await cargarPerfil();
    if (typeof sincronizarEstadosNodos === 'function') await sincronizarEstadosNodos();
    if (typeof cargarMisNodos === 'function') await cargarMisNodos();
    if (typeof renderFlota === 'function') renderFlota();
    if (typeof toast === 'function') toast(`👑 VIP activado (+${data.meses} mes/es): +${data.empresas_asignadas} Emp y +${data.gasolineras_asignadas} Gas`, 'ok');
  };

  setInterval(function() {
    const box = document.getElementById('vip-estado-actual');
    if (!box || typeof perfil === 'undefined' || !perfil) return;
    const esVip = window.rtEsVipActivo();
    const mios = (typeof nodosCache !== 'undefined') ? nodosCache.filter(n => n.dueno_id === perfil.id) : [];
    const emp = mios.filter(n => String(n.cat).toUpperCase() === 'EMPRESA').length;
    const gas = mios.filter(n => String(n.cat).toUpperCase() === 'GASOLINERA').length;
    const fechaTxt = perfil.vip_hasta ? new Date(perfil.vip_hasta).toLocaleDateString('es-ES') : 'Activo';
    box.innerHTML = esVip
      ? `<b style="color:var(--green)">👑 ESTADO ACTUAL: MIEMBRO VIP PRO ACTIVO</b> (Válido hasta: <b>${fechaTxt}</b>)<br><small style="color:#cbd5e1">Tus concesiones activas: <b>${emp} Empresas</b> y <b>${gas} Gasolineras</b> + Flota Propia 100% + Bonus +15% viajes.</small>`
      : `<b style="color:var(--gold)">👤 ESTADO ACTUAL: CUENTA ESTÁNDAR GRATUITA</b><br><small style="color:#cbd5e1">Activa el Club VIP PRO para desbloquear tu Flota Propia 100%, +15% en viajes, VTC gratis y recibir 2 Empresas + 2 Gasolineras cada mes.</small>`;
    const admBox = document.getElementById('vip-admin-box');
    if (admBox) admBox.classList.toggle('hidden', !perfil.es_admin);
  }, 1200);
})();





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
  document.querySelectorAll('.modal-bg:not(.hidden)').forEach(m => m.classList.add('hidden'));
  if (typeof cargarRanking === 'function') cargarRanking();
};

setInterval(function() {
  if (typeof perfil === 'undefined' || !perfil || !perfil.es_admin) return;
  const modales = document.querySelectorAll('.modal-bg:not(.hidden)');
  modales.forEach(m => {
    const h = m.querySelector('h2, h3, b');
    const txt = (m.textContent || '');
    if (!txt.includes('Últimos viajes') || m.querySelector('.rt-admin-ficha-bar')) return;
    const apodoMatch = txt.match(/🚛\s*([^\n\r]+?)\s*Base:/);
    const apodo = apodoMatch ? apodoMatch[1].trim() : '';
    if (!apodo || apodo.toLowerCase() === String(perfil.apodo || '').toLowerCase()) return;
    const btnCerrar = Array.from(m.querySelectorAll('button')).find(b => (b.textContent || '').trim() === 'Cerrar');
    if (btnCerrar) {
      const bar = document.createElement('div');
      bar.className = 'rt-admin-ficha-bar';
      bar.style.cssText = 'display:flex;gap:8px;margin-bottom:10px';
      bar.innerHTML =
        '<button type="button" class="btn btn-sm" style="flex:1;background:#b45309;color:#fff;font-weight:800" onclick="window.rtAdminBanearFicha(\'' + apodo.replace(/'/g, '') + '\', \'\')">🚫 Banear</button>' +
        '<button type="button" class="btn btn-sm" style="flex:1;background:#b91c1c;color:#fff;font-weight:800" onclick="window.rtAdminEliminarFicha(\'' + apodo.replace(/'/g, '') + '\')">🗑️ Eliminar cuenta</button>';
      btnCerrar.parentElement.insertBefore(bar, btnCerrar);
    }
  });
}, 600);
