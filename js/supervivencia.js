/* ===== MÓDULO SUPERVIVENCIA, REPOSTAJE Y ORIGEN FIJO ===== */
(function() {
  let litrosYaCobrados = 0;
  let ultimoAvisoVoz = 0;
  let kmUltimoDesgaste = 0;

  // 1. Añadir indicadores de Energía, Hambre y Sed en la barra superior
  function initBarrasSupervivencia() {
    const header = document.querySelector('header');
    if (!header || document.getElementById('pill-supervivencia')) return;
    const pill = document.createElement('div');
    pill.id = 'pill-supervivencia';
    pill.className = 'pill';
    pill.title = 'Energía, Hambre y Sed (Recarga en Áreas y Gasolineras)';
    pill.innerHTML = '⚡ <b id="ui-energia">100%</b> | 🍔 <b id="ui-hambre">100%</b> | 💧 <b id="ui-sed">100%</b>';
    const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
    if (btnInst) header.insertBefore(pill, btnInst);
    else header.appendChild(pill);
  }

  function actualizarUISupervivencia() {
    if (!perfil) return;
    initBarrasSupervivencia();
    const e = Math.round(perfil.energia ?? 100);
    const h = Math.round(perfil.hambre ?? 100);
    const s = Math.round(perfil.sed ?? 100);
    const elE = document.getElementById('ui-energia');
    const elH = document.getElementById('ui-hambre');
    const elS = document.getElementById('ui-sed');
    if (elE) { elE.textContent = e + '%'; elE.style.color = e < 25 ? 'var(--red)' : 'var(--green)'; }
    if (elH) { elH.textContent = h + '%'; elH.style.color = h < 25 ? 'var(--red)' : 'var(--green)'; }
    if (elS) { elS.textContent = s + '%'; elS.style.color = s < 25 ? 'var(--red)' : 'var(--green)'; }
  }

  function avisarVoz(texto) {
    if (Date.now() - ultimoAvisoVoz < 180000) return; // Máximo 1 aviso cada 3 min
    ultimoAvisoVoz = Date.now();
    toast('🎙️ ' + texto, 'warn');
    try {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        u.rate = 1.02;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  // 2. Proteger origenViaje para que abrir el móvil en mitad de ruta no cambie la base
  function protegerOrigenViaje() {
    const guardado = localStorage.getItem('rt_origen_fijo');
    if (guardado && typeof nodosMap !== 'undefined' && nodosMap[guardado]) {
      if (typeof origenViaje !== 'undefined' && (!origenViaje || origenViaje.codigo !== guardado)) {
        origenViaje = nodosMap[guardado];
        const elUbic = document.getElementById('ui-ubic');
        if (elUbic) elUbic.textContent = origenViaje.nombre || origenViaje.codigo;
      }
    }
    if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) {
      if (ultimaTelemetria.viaje_activo && typeof origenViaje !== 'undefined' && origenViaje && !guardado) {
        localStorage.setItem('rt_origen_fijo', origenViaje.codigo);
      } else if (!ultimaTelemetria.viaje_activo && !ultimaTelemetria.viaje_listo && guardado) {
        localStorage.removeItem('rt_origen_fijo');
      }
    }
  }

  // 3. Cobro automático de combustible repostado al volver a arrancar
  async function verificarRepostaje() {
    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const litros = Number(ultimaTelemetria.litros_repostados || 0);
    const vel = Number(ultimaTelemetria.vel_kmh || 0);

    if (litros === 0) {
      litrosYaCobrados = 0;
      return;
    }

    // Cobrar en cuanto el camión se mueve (> 5 km/h) tras echar combustible
    if (litros > 1 && litros > litrosYaCobrados && vel > 5) {
      const aCobrar = Number((litros - litrosYaCobrados).toFixed(2));
      litrosYaCobrados = litros;

      // Buscar la gasolinera más cercana
      let codGas = null;
      if (Array.isArray(nodosCache) && ultimaTelemetria.x != null) {
        let minD = 999999;
        nodosCache.forEach(function(n) {
          if (n.categoria === 'GASOLINERA' || n.categoria === 'AREA') {
            const d = Math.hypot(Number(n.x) - Number(ultimaTelemetria.x), Number(n.y) - Number(ultimaTelemetria.z || ultimaTelemetria.y || 0));
            if (d < minD) { minD = d; codGas = n.codigo; }
          }
        });
      }

      const { data, error } = await sb.rpc('rt_repostar', {
        p_litros: aCobrar,
        p_nodo_codigo: codGas
      });

      if (!error && data && data.ok) {
        toast('⛽ Repostaje cobrado: ' + aCobrar + ' L (-' + data.coste + ' ' + M() + ')', 'warn');
        if (typeof cargarPerfil === 'function') await cargarPerfil();
      }
    }
  }

  // 4. Desgaste progresivo de energía, hambre y sed al conducir
  async function procesarDesgasteSupervivencia() {
    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const km = Number(ultimaTelemetria.km_viaje || 0);
    if (km <= 0 || km < kmUltimoDesgaste) {
      kmUltimoDesgaste = km;
      return;
    }
    const deltaKm = km - kmUltimoDesgaste;
    if (deltaKm >= 15) { // Cada 15 km reales en ruta
      kmUltimoDesgaste = km;
      perfil.energia = Math.max(0, Number(perfil.energia ?? 100) - (deltaKm * 0.14));
      perfil.hambre = Math.max(0, Number(perfil.hambre ?? 100) - (deltaKm * 0.18));
      perfil.sed = Math.max(0, Number(perfil.sed ?? 100) - (deltaKm * 0.24));

      await sb.rpc('rt_actualizar_estado_piloto', {
        p_energia: perfil.energia,
        p_hambre: perfil.hambre,
        p_sed: perfil.sed
      });

      if (perfil.energia < 25) avisarVoz('Atención conductor, nivel de fatiga elevado. Busca un área de servicio para descansar.');
      else if (perfil.sed < 25) avisarVoz('Nivel de hidratación bajo. Para en una gasolinera para beber algo.');
      else if (perfil.hambre < 25) avisarVoz('Tienes hambre. Haz una parada en un área de descanso para comer.');
    }
  }

  // 5. Botón global para comprar café, comida o descansar en un Área/Gasolinera
  window.consumirEnArea = async function(codNodo, tipo) {
    if (!perfil || !sb) return;
    const { data, error } = await sb.rpc('rt_consumir_area', {
      p_nodo_codigo: codNodo,
      p_tipo: tipo
    });
    if (error) return toast(error.message, 'err');
    const nombres = { cafe: '☕ Café tomado', comida: '🍔 Menú completado', descanso: '🛏️ Descanso completado' };
    toast((nombres[tipo] || 'Listo') + ' (-' + data.coste + ' ' + M() + ')', 'ok');
    if (typeof cargarPerfil === 'function') await cargarPerfil();
    actualizarUISupervivencia();
  };

  // Inyectar botones de tienda en el modal de nodos (Áreas y Gasolineras)
  const obsModal = new MutationObserver(function() {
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
  });
  const modalNodo = document.getElementById('ficha-nodo-body');
  if (modalNodo) obsModal.observe(modalNodo, { childList: true });

  // Bucle de vigilancia cada 2,5 segundos
  setInterval(function() {
    actualizarUISupervivencia();
    protegerOrigenViaje();
    verificarRepostaje();
    procesarDesgasteSupervivencia();
  }, 2500);
})();

/* ===== CONTROLADOR CAJÓN GPS MÓVIL ===== */
(function() {
  function initGpsDrawer() {
    const sidebar = document.querySelector('.sidebar, .panel-derecho, .side-panel');
    if (!sidebar || document.getElementById('gps-drawer-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'gps-drawer-bar';
    bar.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px;color:var(--gold,#f59e0b)">' +
        '<span>☰</span><span id="gps-drawer-titulo">📋 Cargas, Ruta y ETS2</span>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
        '<button type="button" id="btn-gps-centrar" class="btn btn-dark btn-sm" style="padding:4px 8px;font-size:11px">🎯 Centrar</button>' +
        '<span id="gps-drawer-flecha" style="font-size:14px;color:#94a3b8;padding:0 4px">▲</span>' +
      '</div>';

    sidebar.insertBefore(bar, sidebar.firstChild);

    bar.addEventListener('click', function(e) {
      if (e.target && e.target.id === 'btn-gps-centrar') {
        e.stopPropagation();
        if (typeof seguirCamion !== 'undefined') seguirCamion = true;
        if (typeof map !== 'undefined' && map && typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) {
          const ll = etsToLatLng(ultimaTelemetria.x, ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0);
          map.setView(ll, Math.max(map.getZoom(), 4));
        }
        toast('🎯 Centrado en tu camión', 'info');
        return;
      }
      const abierto = sidebar.classList.toggle('gps-abierto');
      const flecha = document.getElementById('gps-drawer-flecha');
      if (flecha) flecha.textContent = abierto ? '▼' : '▲';
    });

    // Cerrar automáticamente el cajón al pulsar "Fijar" una carga en móvil
    sidebar.addEventListener('click', function(e) {
      const btn = e.target && e.target.closest('button');
      if (btn && (btn.textContent || '').includes('Fijar')) {
        setTimeout(function() {
          sidebar.classList.remove('gps-abierto');
          const flecha = document.getElementById('gps-drawer-flecha');
          if (flecha) flecha.textContent = '▲';
        }, 250);
      }
    });
  }

  // Reajustar baldosas del mapa al girar el móvil entre vertical y horizontal
  window.addEventListener('orientationchange', function() {
    setTimeout(function() {
      if (typeof map !== 'undefined' && map) map.invalidateSize();
    }, 300);
  });

  setInterval(initGpsDrawer, 1500);
})();

/* ===== ESCAPARATE VIP (PRÓXIMAMENTE) ===== */
(function() {
  function initBotonVip() {
    const header = document.querySelector('header');
    if (!header || document.getElementById('btn-abrir-vip')) return;

    const btn = document.createElement('button');
    btn.id = 'btn-abrir-vip';
    btn.type = 'button';
    btn.className = 'btn btn-gold btn-sm';
    btn.style.margin = '0';
    btn.innerHTML = '👑 VIP';
    btn.onclick = abrirModalVip;

    const btnInst = header.querySelector('button[onclick*="modal-instrucciones"]');
    if (btnInst) header.insertBefore(btn, btnInst);
    else header.appendChild(btn);
  }

  window.abrirModalVip = function() {
    let modal = document.getElementById('modal-vip-proximamente');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-vip-proximamente';
      modal.className = 'modal-bg';
      modal.innerHTML =
        '<div class="modal-card" style="max-width:520px;border:2px solid var(--gold,#f59e0b)">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
            '<h3 style="margin:0;color:var(--gold,#f59e0b)">👑 RUTAVOY Club VIP</h3>' +
            '<button type="button" class="btn btn-dark btn-sm" onclick="cerrarModal(\'modal-vip-proximamente\')">✖</button>' +
          '</div>' +
          '<div style="background:rgba(245,158,11,0.12);border:1px solid var(--gold,#f59e0b);border-radius:10px;padding:10px;text-align:center;margin-bottom:14px">' +
            '<strong style="color:var(--gold,#f59e0b);font-size:14px">🚧 PRÓXIMAMENTE — ACTIVACIÓN EN ENERO</strong>' +
            '<div style="font-size:12px;color:var(--muted,#94a3b8);margin-top:4px">Durante esta fase Beta todo el juego es 100% gratuito. Las suscripciones oficiales se abrirán en enero con facturación legal.</div>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">' +
            '<div class="box" style="margin:0;text-align:center">' +
              '<div style="font-size:12px;color:var(--muted)">PLAN MENSUAL</div>' +
              '<div style="font-size:22px;font-weight:800;color:#fff;margin:4px 0">4,99 € <span style="font-size:12px;font-weight:400">/mes</span></div>' +
              '<div style="font-size:11px;color:var(--green)">Sin permanencia</div>' +
            '</div>' +
            '<div class="box" style="margin:0;text-align:center;border-color:var(--gold,#f59e0b)">' +
              '<div style="font-size:12px;color:var(--gold)">PLAN ANUAL (AHORRA 33%)</div>' +
              '<div style="font-size:22px;font-weight:800;color:#fff;margin:4px 0">40,00 € <span style="font-size:12px;font-weight:400">/año</span></div>' +
              '<div style="font-size:11px;color:var(--gold)">Equivale a 3,33 €/mes</div>' +
            '</div>' +
          '</div>' +
          '<ul style="font-size:13px;line-height:1.65;padding-left:18px;margin:0 0 14px 0;color:#e2e8f0">' +
            '<li><b>+15% de ingresos extra</b> en todas tus entregas oficiales.</li>' +
            '<li><b>Fundación de VTC gratuita</b> (ahorra los 150.000 R$ iniciales).</li>' +
            '<li><b>Pack Imperio VIP en concesión:</b> 1 Base de ciudad + 2 Empresas + 2 Gasolineras activas mientras dure tu VIP.</li>' +
            '<li><b>Corona PRO dorada</b> en el radar en vivo, ranking y Radio CB.</li>' +
          '</ul>' +
          '<button type="button" class="btn btn-gold" style="width:100%" onclick="cerrarModal(\'modal-vip-proximamente\')">Entendido, seguir jugando gratis</button>' +
        '</div>';
      document.body.appendChild(modal);
    }
    modal.classList.remove('hidden');
  };

  setInterval(initBotonVip, 1500);
})();


