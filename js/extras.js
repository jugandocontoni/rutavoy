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

window.consumirEnArea = async function(codNodo, tipo) {
  if (!perfil || !sb) return;
  const { data, error } = await sb.rpc('rt_consumir_area', { p_nodo_codigo: codNodo, p_tipo: tipo });
  if (error) return toast(error.message, 'err');
  const txt = { cafe: 'Café tomado', comida: 'Menú completado', descanso: 'Descanso completado' };
  toast('✅ ' + (txt[tipo] || 'Listo') + ' (-' + data.coste + ' ' + M() + ')', 'ok');
  window.rtHablarAhora((txt[tipo] || 'Servicio completado') + '. Listo para continuar.', true);
  if (typeof cargarPerfil === 'function') await cargarPerfil();
};

/* ===== RUTAVOY EXTRAS (BLOQUE 2: UI Y VIP) ===== */
window.abrirModalVip = function() {
  let m = document.getElementById('modal-vip-proximamente');
  if (!m) {
    m = document.createElement('div'); m.id = 'modal-vip-proximamente';
    m.innerHTML = '<div class="modal-card" style="border:2px solid var(--gold)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0;color:var(--gold)">👑 RUTAVOY Club VIP</h3><button type="button" class="btn btn-dark btn-sm" onclick="document.getElementById(\'modal-vip-proximamente\').classList.add(\'hidden\')">✖</button></div><div style="background:rgba(245,158,11,0.12);border:1px solid var(--gold);border-radius:10px;padding:10px;text-align:center;margin-bottom:12px"><strong style="color:var(--gold)">🚧 PRÓXIMAMENTE — ENERO</strong><div style="font-size:12px;color:var(--muted);margin-top:4px">Durante la Beta todo es 100% gratuito.</div></div><ul style="font-size:13px;line-height:1.6;padding-left:18px;margin:0 0 12px"><li><b>4,99 €/mes</b> o <b>40,00 €/año</b></li><li><b>+15% ingresos</b> en viajes y <b>VTC gratis</b></li><li><b>Pack Imperio en concesión:</b> 1 Base + 2 Empresas + 2 Gasolineras</li><li><b>Corona PRO dorada</b> en radar y Radio CB</li></ul><button type="button" class="btn btn-gold" style="width:100%" onclick="document.getElementById(\'modal-vip-proximamente\').classList.add(\'hidden\')">Entendido</button></div>';
    document.body.appendChild(m);
  }
  m.classList.remove('hidden');
};

window._rtInitUI = function() {
  const header = document.querySelector('header');
  if (header) {
    if (!document.getElementById('pill-supervivencia')) {
      const pill = document.createElement('div'); pill.id = 'pill-supervivencia'; pill.className = 'pill';
      pill.innerHTML = '⚡ <b id="ui-energia">100%</b> | 🍔 <b id="ui-hambre">100%</b> | 💧 <b id="ui-sed">100%</b>';
      const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
      if (btnInst) header.insertBefore(pill, btnInst); else header.appendChild(pill);
    }
    if (!document.getElementById('btn-abrir-vip')) {
      const btn = document.createElement('button'); btn.id = 'btn-abrir-vip'; btn.type = 'button'; btn.className = 'btn btn-gold btn-sm'; btn.style.margin = '0'; btn.innerHTML = '👑 VIP';
      btn.onclick = window.abrirModalVip;
      const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
      if (btnInst) header.insertBefore(btn, btnInst); else header.appendChild(btn);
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
          const txtRuta = (document.getElementById('ruta-est') && document.getElementById('ruta-est').textContent) || '';
          const mKm = txtRuta.match(/Ruta\s*~?(\d+)\s*km/i);
          const mBase = txtRuta.match(/Tarifa base[^\d]*(\d+)\s*R\$/i);
          const km = mKm ? Number(mKm[1]) : Math.max(25, Math.round(distKmEts(origenViaje.x, origenViaje.y, dest.x, dest.y)));
          const pago = mBase ? Number(mBase[1]) : Math.min(Number(CFG.tope_base || 24000), Math.round((Number(CFG.tarifa_fija || 120) + km * Number(CFG.tarifa_km || 2.4)) * Number(CFG.mult_evento || 1)));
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
          div.innerHTML = '<h4 style="margin:0 0 6px;color:var(--cyan)">☕ Área de Servicio</h4><div class="buy-row"><button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'cafe\')">☕ Café (25 ' + M() + ')</button><button type="button" class="btn btn-dark btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'comida\')">🍔 Comida (80 ' + M() + ')</button><button type="button" class="btn btn-cyan btn-sm" onclick="consumirEnArea(\'' + cod + '\',\'descanso\')">🛏️ Dormir (150 ' + M() + ')</button></div>';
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
      if (!cobrando && !isNaN(px) && !isNaN(pz) && distKmEts(px, pz, dest.x, dest.y) <= 1.0 && (vel < 5 || ultimaTelemetria.viaje_listo || !ultimaTelemetria.viaje_activo)) {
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
      const { data, error } = await sb.rpc('rt_repostar', { p_litros: aCobrar, p_nodo_codigo: null });
      if (!error && data && data.ok) { toast('⛽ Repostaje: ' + aCobrar + ' L (-' + data.coste + ' ' + M() + ')', 'warn'); if (typeof cargarPerfil === 'function') await cargarPerfil(); }
    }

    const kmAct = Number(ultimaTelemetria.km_viaje || 0);
    if (kmAct <= 0 || kmAct < kmUltimoDesgaste) kmUltimoDesgaste = kmAct;
    else if (vel > 5 && (kmAct - kmUltimoDesgaste) >= 2) {
      const delta = Math.min(3, kmAct - kmUltimoDesgaste); kmUltimoDesgaste = kmAct;
      perfil.energia = Math.max(0, e - (delta * 0.7)); perfil.hambre = Math.max(0, h - (delta * 1.0)); perfil.sed = Math.max(0, s - (delta * 1.3));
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
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'cafe\')">☕ Café (25 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-dark btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'comida\')">🍔 Comida (80 ' + M() + ')</button>' +
          '<button type="button" class="btn btn-cyan btn-sm" style="flex:1;font-size:11px" onclick="consumirEnArea(\'RUTA_LIBRE\',\'descanso\')">🛏️ Dormir (150 ' + M() + ')</button>';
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

    let kmTot = c && c.km ? Number(c.km) : 0, kmRest = 0;
    if (destObj && destObj.x != null && typeof distKmEts === 'function') {
      const px = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) ? ultimaTelemetria.x : (origenViaje ? origenViaje.x : null);
      const pz = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null) ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : (origenViaje ? origenViaje.y : null);
      if (px != null && pz != null) kmRest = Math.max(0, Math.round(distKmEts(px, pz, destObj.x, destObj.y)));
      if (!kmTot && typeof origenViaje !== 'undefined' && origenViaje) kmTot = Math.max(kmRest, Math.round(distKmEts(origenViaje.x, origenViaje.y, destObj.x, destObj.y)));
    }

    const pagoNeto = (c && c.pago) ? Number(c.pago) : (kmTot > 0 ? Math.round((Number(CFG.tarifa_fija || 120) + kmTot * Number(CFG.tarifa_km || 2.4)) * Number(CFG.mult_evento || 1)) : 0);
    const comb = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.comb_l != null) ? Math.round(Number(ultimaTelemetria.comb_l)) + ' L' : '—';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('hud-orig', origNom); set('hud-dest', destNom);
    set('hud-km-tot', kmTot + ' km'); set('hud-km-rest', kmRest + ' km');
    set('hud-pago', '+' + pagoNeto + ' ' + M());
    set('hud-desg', Number(perfil.desgaste || 0).toFixed(1) + '%');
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
          const pago = Math.min(Number(CFG.tope_base || 24000), Math.round((Number(CFG.tarifa_fija || 120) + km * Number(CFG.tarifa_km || 2.4)) * Number(CFG.mult_evento || 1)));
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

/* ===== ICONOS ETS2: EMPRESAS DISCRETAS SALVO CALIENTES (NARANJA) O URGENTES (ROJO) ===== */
(function() {
  const SVGS_ETS2 = {
    GASOLINERA: '<svg viewBox="0 0 28 28" width="24" height="24"><circle cx="14" cy="14" r="12.5" fill="#16a34a" stroke="#fff" stroke-width="2"/><path d="M9 8h7v12H9zm7 3h2l2 2v5a1 1 0 0 1-2 0v-4h-2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    TALLER: '<svg viewBox="0 0 28 28" width="24" height="24"><circle cx="14" cy="14" r="12.5" fill="#2563eb" stroke="#fff" stroke-width="2"/><path d="M17.5 8.5a4 4 0 0 0-4.9 4.9L8 18l2 2 4.6-4.6a4 4 0 0 0 4.9-4.9l-2.2 2.2-1.8-1.8 2-2.4z" fill="#fff"/></svg>',
    AREA: '<svg viewBox="0 0 28 28" width="21" height="21"><circle cx="14" cy="14" r="12" fill="#0284c7" stroke="#fff" stroke-width="1.8"/><path d="M7 17h14M8 14h12v3H8zm1-3h4v3H9z" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
    PUERTO: '<svg viewBox="0 0 28 28" width="25" height="25"><circle cx="14" cy="14" r="12.5" fill="#0891b2" stroke="#fff" stroke-width="2"/><path d="M14 7v13m-5-5c0 3 2.2 5 5 5s5-2 5-5m-7-5h4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    EMP_NORMAL: '<svg viewBox="0 0 14 14" width="11" height="11"><circle cx="7" cy="7" r="5" fill="#9333ea" stroke="#fff" stroke-width="1.5"/></svg>',
    EMP_CALIENTE: '<svg viewBox="0 0 28 28" width="26" height="26"><circle cx="14" cy="14" r="12.5" fill="#ea580c" stroke="#fde047" stroke-width="2.4"/><path d="M8 20V11l4 2.5V11l4 2.5V9h4v11H8z" fill="#fff"/></svg>',
    EMP_EMERGENCIA: '<svg viewBox="0 0 28 28" width="28" height="28"><circle cx="14" cy="14" r="12.5" fill="#dc2626" stroke="#fef08a" stroke-width="2.6"/><path d="M8 20V11l4 2.5V11l4 2.5V9h4v11H8z" fill="#fff"/></svg>'
  };

  setInterval(function() {
    if (typeof map === 'undefined' || !map || typeof nodosCache === 'undefined' || !nodosCache.length) return;

    const latLngNodos = [];
    if (typeof etsToLatLng === 'function') {
      nodosCache.forEach(function(n) {
        if ((n.es_emergencia || n.es_caliente) && n.x != null && n.y != null) {
          const ll = etsToLatLng(n.x, n.y);
          latLngNodos.push({ lat: ll[0], lng: ll[1], estado: n.es_emergencia ? 'EMERGENCIA' : 'CALIENTE' });
        }
      });
    }

    map.eachLayer(function(layer) {
      if (!layer || typeof layer.getLatLng !== 'function' || !layer._icon) return;
      const el = layer._icon;
      const todo = ((el.outerHTML || '') + ' ' + (el.getAttribute('title') || '')).toLowerCase();
      const t = (el.textContent || '').trim().toUpperCase();

      let tipo = el.dataset.etsTipo || '';
      if (!tipo) {
        if (t === 'G' || todo.includes('⛽')) tipo = 'GASOLINERA';
        else if (t === 'T' || todo.includes('🔧')) tipo = 'TALLER';
        else if (t === 'A' || todo.includes('🛏')) tipo = 'AREA';
        else if (t === 'E' || todo.includes('🏭')) tipo = 'EMPRESA';
        else if (t === 'P' || todo.includes('⚓')) tipo = 'PUERTO';
        if (tipo) el.dataset.etsTipo = tipo;
      }
      if (!tipo) return;

      const pos = layer.getLatLng();
      let estado = el.classList.contains('rv-halo-emergencia') ? 'EMERGENCIA' : el.classList.contains('rv-halo-caliente') ? 'CALIENTE' : 'NORMAL';
      if (estado === 'NORMAL') {
        for (let i = 0; i < latLngNodos.length; i++) {
          const item = latLngNodos[i];
          if (Math.abs(pos.lat - item.lat) < 0.0025 && Math.abs(pos.lng - item.lng) < 0.0025) {
            estado = item.estado;
            if (estado === 'EMERGENCIA') break;
          }
        }
      }

      if (!el.dataset.etsPintado || el.dataset.etsEstado !== estado) {
        el.dataset.etsPintado = '1';
        el.dataset.etsEstado = estado;
        el.style.background = 'transparent';
        el.style.border = 'none';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';

        if (tipo === 'EMPRESA') {
          el.innerHTML = estado === 'EMERGENCIA' ? SVGS_ETS2.EMP_EMERGENCIA : estado === 'CALIENTE' ? SVGS_ETS2.EMP_CALIENTE : SVGS_ETS2.EMP_NORMAL;
        } else {
          el.innerHTML = SVGS_ETS2[tipo];
        }

        const svgEl = el.querySelector('svg');
        if (svgEl) {
          svgEl.classList.toggle('rv-halo-emergencia', estado === 'EMERGENCIA');
          svgEl.classList.toggle('rv-halo-caliente', estado === 'CALIENTE');
        }
      }
    });
  }, 600);
})();

/* ===== REEMPLAZAR COMPRA EN EUROS DE FICHAS POR BOTÓN VIP ===== */
(function() {
  setInterval(function() {
    const ficha = document.getElementById('ficha-nodo-body');
    if (!ficha) return;

    // 1. Ocultar cualquier botón de compra con € o PayPal
    ficha.querySelectorAll('button, a').forEach(function(el) {
      const txt = (el.textContent || '') + ' ' + (el.getAttribute('onclick') || '');
      if (txt.includes('€') || txt.toLowerCase().includes('paypal') || txt.toLowerCase().includes('euro')) {
        el.style.display = 'none';
      }
    });

    // 2. Limpiar textos sueltos con precios en € dentro de la ficha
    ficha.querySelectorAll('p, div, span, small').forEach(function(el) {
      if (el.children.length === 0 && (el.textContent || '').includes('€')) {
        el.textContent = el.textContent.replace(/[\d.,]+\s*€/g, '').replace(/\(\s*o\s*\)/gi, '').trim();
      }
    });

    // 3. Añadir botón directo "👑 Hacerse VIP" si el nodo está en venta y aún no está el botón
    if (!ficha.querySelector('#btn-ficha-vip') && (ficha.textContent || '').includes('Comprar')) {
      const btnVip = document.createElement('button');
      btnVip.id = 'btn-ficha-vip';
      btnVip.type = 'button';
      btnVip.className = 'btn btn-gold btn-sm';
      btnVip.style.cssText = 'width:100%;margin-top:8px;font-weight:800;';
      btnVip.innerHTML = '👑 Hacerse VIP (Pack Imperio y +15% ingresos)';
      btnVip.onclick = function() {
        if (window.abrirModalVip) window.abrirModalVip();
        else {
          const bTop = document.getElementById('btn-abrir-vip');
          if (bTop) bTop.click();
        }
      };
      ficha.appendChild(btnVip);
    }
  }, 400);
})();

/* ===== QUITAR BOTÓN MORADO RAYO (⚡) Y LIMPIAR BARRA '/' EN FICHAS ===== */
(function() {
  setInterval(function() {
    const ficha = document.getElementById('ficha-nodo-body');
    if (!ficha) return;

    // 1. Ocultar el botón morado del rayo (⚡) de compra rápida en euros y expandir el de R$
    ficha.querySelectorAll('button').forEach(function(b) {
      const t = (b.textContent || '').trim();
      const oc = b.getAttribute('onclick') || '';
      if (t === '⚡' || oc.toLowerCase().includes('eur') || oc.toLowerCase().includes('stripe') || oc.toLowerCase().includes('checkout')) {
        b.style.display = 'none';
      }
      if (t.startsWith('Comprar (')) {
        b.style.width = '100%';
        b.style.flex = '1 1 100%';
      }
    });

    // 2. Limpiar la barra "/" suelta en "Valor oficial: 45.000 R$ /"
    ficha.querySelectorAll('p, div, span').forEach(function(el) {
      if (el.children.length <= 1 && (el.innerHTML || '').includes('R$ /')) {
        el.innerHTML = el.innerHTML.replace(/R\$\s*\//g, 'R$');
      }
    });
  }, 300);
})();

/* ===== ASEGURAR QUE EL MODAL VIP SALTE POR ENCIMA DE CUALQUIER FICHA ===== */
(function() {
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('#btn-ficha-vip, #btn-abrir-vip');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    // Cerrar el modal de ficha de nodo si estaba abierto
    document.querySelectorAll('.modal, [id*="modal"]').forEach(function(mod) {
      if (mod.id !== 'modal-vip-proximamente' && !mod.classList.contains('hidden')) {
        mod.classList.add('hidden');
      }
    });

    if (typeof window.abrirModalVip === 'function') {
      window.abrirModalVip();
    }

    const mVip = document.getElementById('modal-vip-proximamente');
    if (mVip) {
      mVip.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;';
      mVip.classList.remove('hidden');
    }
  }, true);
})();

/* ===== ASEGURAR QUE EL MODAL VIP SALTE POR ENCIMA DE CUALQUIER FICHA ===== */
(function() {
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('#btn-ficha-vip, #btn-abrir-vip');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    // Cerrar el modal de ficha de nodo si estaba abierto
    document.querySelectorAll('.modal, [id*="modal"]').forEach(function(mod) {
      if (mod.id !== 'modal-vip-proximamente' && !mod.classList.contains('hidden')) {
        mod.classList.add('hidden');
      }
    });

    if (typeof window.abrirModalVip === 'function') {
      window.abrirModalVip();
    }

    const mVip = document.getElementById('modal-vip-proximamente');
    if (mVip) {
      mVip.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;';
      mVip.classList.remove('hidden');
    }
  }, true);
})();

/* ===== FILTRO QUIRÚRGICO DE FICHA: SOLO QUITA EL RAYO (⚡) Y DEJA COMPRAR EN R$ ===== */
(function() {
  setInterval(function() {
    const ficha = document.getElementById('ficha-nodo-body');
    if (!ficha) return;

    ficha.querySelectorAll('button').forEach(function(b) {
      const t = (b.textContent || '').trim();
      // Si es el botón de comprar en R$ o fijar destino, asegurar que sea 100% visible
      if (t.includes('R$') || t.includes('Fijar')) {
        b.style.display = '';
        if (t.includes('Comprar')) {
          b.style.width = '100%';
          b.style.flex = '1 1 100%';
        }
        return;
      }
      // Ocultar únicamente el botón morado del rayo (⚡)
      if (t === '⚡') {
        b.style.display = 'none';
      }
    });

    // Limpiar la barra "/" suelta en "Valor oficial: 35.000 R$ /"
    ficha.querySelectorAll('p, div, span').forEach(function(el) {
      if (el.children.length <= 1 && (el.innerHTML || '').includes('R$ /')) {
        el.innerHTML = el.innerHTML.replace(/R\$\s*\//g, 'R$');
      }
    });

    // Añadir botón directo "👑 Hacerse VIP"
    if (!ficha.querySelector('#btn-ficha-vip')) {
      const btnVip = document.createElement('button');
      btnVip.id = 'btn-ficha-vip';
      btnVip.type = 'button';
      btnVip.className = 'btn btn-gold btn-sm';
      btnVip.style.cssText = 'width:100%;margin-top:8px;font-weight:800;';
      btnVip.innerHTML = '👑 Hacerse VIP (Pack Imperio y +15% ingresos)';
      ficha.appendChild(btnVip);
    }
  }, 300);

  // Abrir ventana VIP al frente cerrando la ficha
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('#btn-ficha-vip, #btn-abrir-vip');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    document.querySelectorAll('.modal, [id*="modal"]').forEach(function(mod) {
      if (mod.id !== 'modal-vip-proximamente' && !mod.classList.contains('hidden')) {
        mod.classList.add('hidden');
      }
    });

    if (typeof window.abrirModalVip === 'function') window.abrirModalVip();
    const mVip = document.getElementById('modal-vip-proximamente');
    if (mVip) {
      mVip.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);display:flex;align-items:center;justify-content:center;z-index:99999;padding:16px;';
      mVip.classList.remove('hidden');
    }
  }, true);
})();






/* ===== ILUMINAR TAMBIÉN PUNTOS PEQUEÑOS EN ZOOM ALEJADO ===== */
(function() {
  setInterval(function() {
    if (typeof map === 'undefined' || !map || typeof nodosCache === 'undefined' || typeof etsToLatLng !== 'function') return;

    const alertas = [];
    nodosCache.forEach(function(n) {
      if ((n.es_emergencia || n.es_caliente) && n.x != null && n.y != null) {
        const ll = etsToLatLng(n.x, n.y);
        alertas.push({ lat: ll[0], lng: ll[1], tipo: n.es_emergencia ? 'EMERGENCIA' : 'CALIENTE' });
      }
    });
    if (!alertas.length) return;

    map.eachLayer(function(layer) {
      if (!layer || typeof layer.getLatLng !== 'function') return;
      const el = layer._icon || layer._path;
      if (!el) return;

      const pos = layer.getLatLng();
      let estado = null;
      for (let i = 0; i < alertas.length; i++) {
        if (Math.abs(pos.lat - alertas[i].lat) < 0.0025 && Math.abs(pos.lng - alertas[i].lng) < 0.0025) {
          estado = alertas[i].tipo;
          if (estado === 'EMERGENCIA') break;
        }
      }

      if (estado) {
        el.classList.toggle('rv-halo-emergencia', estado === 'EMERGENCIA');
        el.classList.toggle('rv-halo-caliente', estado === 'CALIENTE');
      }
    });
  }, 900);
})();

