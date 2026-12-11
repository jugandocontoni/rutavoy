/* ===== CONTRATO DE RUTA FIJO, AUTO-DESTINO Y COPILOTO PERSONALIZADO ===== */
(function() {
  let ultimoAvisoLuz = 0;

  function nombrePiloto() {
    return (typeof perfil !== 'undefined' && perfil && perfil.apodo)
      ? perfil.apodo.split('_')[0]
      : 'Toni';
  }

  // Envuelve rtHablarAhora para garantizar que SIEMPRE empieza por tu nombre
  const hablarOriginal = window.rtHablarAhora;
  window.rtHablarAhora = function(texto, forzar) {
    const nom = nombrePiloto();
    let msg = String(texto || '').trim();
    if (msg && !msg.toLowerCase().startsWith(nom.toLowerCase()) && !msg.toLowerCase().startsWith('hola ' + nom.toLowerCase())) {
      msg = nom + ', ' + msg.charAt(0).toLowerCase() + msg.slice(1);
    }
    if (typeof hablarOriginal === 'function') {
      hablarOriginal(msg, forzar);
    } else if (window.rtVozActiva && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(msg);
      u.lang = 'es-ES';
      window.speechSynthesis.speak(u);
    }
  };

  // Busca el nodo más cercano a las coordenadas actuales
  function nodoMasCercano(x, z) {
    if (!Array.isArray(nodosCache) || nodosCache.length === 0) return null;
    let mejor = null, minD = Infinity;
    nodosCache.forEach(function(n) {
      if (n.x == null || n.y == null) return;
      const d = Math.hypot(Number(n.x) - Number(x), Number(n.y) - Number(z));
      if (d < minD) { minD = d; mejor = n; }
    });
    return mejor;
  }

  // Busca un nodo por nombre de ciudad (ej: "Madrid" -> ES_MADRID)
  function buscarNodoPorNombreCiudad(nombreCiudad) {
    if (!nombreCiudad || !Array.isArray(nodosCache)) return null;
    const limpio = String(nombreCiudad).trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!limpio) return null;
    return nodosCache.find(function(n) {
      const nom = String(n.nombre || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const cod = String(n.codigo || '').toUpperCase();
      return (n.categoria === 'BASE' || n.categoria === 'PUERTO') && (nom === limpio || cod.endsWith('_' + limpio) || nom.includes(limpio));
    }) || nodosCache.find(function(n) {
      const nom = String(n.nombre || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return nom.includes(limpio);
    }) || null;
  }

  // Calcular pago estimado fijo desde origen a destino
  function calcularPagoContrato(orig, dest) {
    const km = Math.max(25, Math.round(distKmEts(orig.x, orig.y, dest.x, dest.y)));
    const base = Number(CFG.tarifa_fija || 120) + (km * Number(CFG.tarifa_km || 2.4));
    const mult = Number(CFG.mult_evento || 1.0);
    const pago = Math.min(Number(CFG.tope_base || 24000), Math.round(base * mult));
    return { km: km, pago: pago };
  }

  // Bloquear contrato en localStorage
  function guardarContrato(orig, dest) {
    if (!orig || !dest || orig.codigo === dest.codigo) return;
    const calc = calcularPagoContrato(orig, dest);
    const contrato = {
      origenCod: orig.codigo,
      origenNom: orig.nombre || orig.codigo,
      destinoCod: dest.codigo,
      destinoNom: dest.nombre || dest.codigo,
      km: calc.km,
      pago: calc.pago
    };
    localStorage.setItem('rt_contrato_activo', JSON.stringify(contrato));
    localStorage.setItem('rt_origen_fijo', orig.codigo);
    localStorage.setItem('rt_destino_fijo', dest.codigo);
    return contrato;
  }

  // Detectar si el usuario pulsa "Fijar" manualmente para actualizar el contrato
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (btn && (btn.textContent || '').includes('Fijar')) {
      setTimeout(function() {
        const px = ultimaTelemetria && ultimaTelemetria.x != null ? ultimaTelemetria.x : null;
        const pz = ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : null;
        const orig = (px != null && pz != null) ? nodoMasCercano(px, pz) : origenViaje;
        const dest = (typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod]) ? nodosMap[destinoManualCod] : null;
        if (orig && dest) {
          const c = guardarContrato(orig, dest);
          if (c) window.rtHablarAhora('Contrato fijado de ' + c.origenNom + ' a ' + c.destinoNom + ' por ' + c.pago + ' créditos.', true);
        }
      }, 250);
    }
  }, true);

  setInterval(function() {
    if (!perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    let contrato = null;
    try { contrato = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}

    // 1. AUTO-FIJAR DESTINO si arrancas un trabajo y no hay contrato activo
    if (ultimaTelemetria.viaje_activo && !contrato && Array.isArray(nodosCache) && nodosCache.length > 0) {
      const px = ultimaTelemetria.x, pz = ultimaTelemetria.z ?? ultimaTelemetria.y;
      const orig = (px != null && pz != null) ? nodoMasCercano(px, pz) : origenViaje;
      let dest = (typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod])
        ? nodosMap[destinoManualCod]
        : buscarNodoPorNombreCiudad(ultimaTelemetria.destino);

      if (orig && dest && orig.codigo !== dest.codigo) {
        if (typeof destinoManualCod !== 'undefined') destinoManualCod = dest.codigo;
        const inp = document.getElementById('inp-dest-manual');
        if (inp) inp.value = dest.codigo;
        contrato = guardarContrato(orig, dest);
        if (contrato) {
          toast('🎯 Destino auto-fijado: ' + contrato.destinoNom + ' (' + contrato.pago + ' ' + M() + ')', 'ok');
          window.rtHablarAhora('He programado automáticamente tu ruta de ' + contrato.origenNom + ' a ' + contrato.destinoNom + '. Cobrarás ' + contrato.pago + ' créditos.', true);
        }
      }
    }

    // 2. MANTENER CONGELADO EL CARTEL VISUAL Y EL ORIGEN DURANTE TODO EL VIAJE
    if (contrato && ultimaTelemetria.viaje_activo) {
      if (typeof nodosMap !== 'undefined' && nodosMap[contrato.origenCod]) {
        origenViaje = nodosMap[contrato.origenCod];
      }
      if (typeof destinoManualCod !== 'undefined' && !destinoManualCod) {
        destinoManualCod = contrato.destinoCod;
      }
      const elEst = document.getElementById('ruta-est');
      const textoFijo = '🔒 Contrato: ' + contrato.origenNom + ' ➔ ' + contrato.destinoNom + ' (' + contrato.km + ' km) • Pago fijo: ' + contrato.pago + ' ' + M();
      if (elEst && elEst.textContent !== textoFijo) {
        elEst.textContent = textoFijo;
      }
    }

    // 3. AVISO DE LUCES APAGADAS (si el puente reporta luces === false en movimiento, o recordatorio al anochecer)
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (vel > 15 && ultimaTelemetria.luces === false && Date.now() - ultimoAvisoLuz > 90000) {
      ultimoAvisoLuz = Date.now();
      window.rtHablarAhora('llevas las luces apagadas. Enciende las luces de cruce para evitar multas.', true);
      toast('💡 ¡Enciende las luces del camión!', 'warn');
    }

    // 4. LIBERAR CONTRATO SOLO AL COBRAR O CANCELAR SIN CARGA
    if (!ultimaTelemetria.viaje_activo && !ultimaTelemetria.viaje_listo && contrato) {
      localStorage.removeItem('rt_contrato_activo');
      localStorage.removeItem('rt_origen_fijo');
      localStorage.removeItem('rt_destino_fijo');
    }
  }, 600);
})();

/* ===== COBRO GARANTIZADO DE CONTRATO CON PARÁMETROS EXACTOS Y VOZ ===== */
(function() {
  let cobrandoContrato = false;

  setInterval(async function() {
    if (cobrandoContrato || !perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    let contrato = null;
    try { contrato = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!contrato || !contrato.destinoCod || typeof nodosMap === 'undefined' || !nodosMap[contrato.destinoCod]) return;

    const orig = nodosMap[contrato.origenCod] || { x: ultimaTelemetria.x, y: ultimaTelemetria.z };
    const dest = nodosMap[contrato.destinoCod];
    const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (isNaN(px) || isNaN(pz) || dest.x == null) return;

    const distKm = distKmEts(px, pz, dest.x, dest.y);
    const enDestino = distKm <= 1.0;
    const listoParaCobrar = enDestino && (vel < 5 || ultimaTelemetria.viaje_listo || !ultimaTelemetria.viaje_activo);

    if (listoParaCobrar) {
      cobrandoContrato = true;
      const saldoAntes = Number(perfil.saldo || 0);
      const dano = Number(ultimaTelemetria.dano_carga || 0);
      const velMax = Number(ultimaTelemetria.vel_max_viaje || 85);

      try {
        const { data, error } = await sb.rpc('rt_registrar_viaje', {
          p_x_ini: Number(orig.x),
          p_y_ini: Number(orig.y),
          p_x_fin: Number(dest.x),
          p_y_fin: Number(dest.y),
          p_km: Math.max(25, Number(contrato.km || 30)),
          p_dano: dano,
          p_multas: 0,
          p_vel_max: velMax,
          p_camion: ultimaTelemetria.camion || perfil.camion_actual || 'RENAULT_T',
          p_carga: ultimaTelemetria.carga || 'Mercancía RUTAVOY',
          p_masa_t: Number(ultimaTelemetria.peso_t || 15),
          p_origen_txt: contrato.origenNom,
          p_destino_txt: contrato.destinoNom
        });

        if (!error) {
          localStorage.removeItem('rt_contrato_activo');
          localStorage.removeItem('rt_origen_fijo');
          localStorage.removeItem('rt_destino_fijo');
          fetch('http://127.0.0', { method: 'POST' }).catch(() => {});
          fetch('http://127.0.0').catch(() => {});

          if (typeof cargarPerfil === 'function') await cargarPerfil();
          const saldoDespues = Number(perfil.saldo || saldoAntes);
          const totalReal = Math.round((data && (data.pago_total || data.total || data.pago)) || (saldoDespues - saldoAntes) || contrato.pago);
          const baseTarifa = Math.round((data && (data.pago_base || data.base)) || contrato.pago);
          const extraBonos = Math.max(0, totalReal - baseTarifa);

          const listaBonos = [];
          if (dano <= Number(CFG.vip_dano_max ?? 0.5)) listaBonos.push('entrega impecable sin daños');
          if (velMax <= Number(CFG.realista_vel_max ?? 92)) listaBonos.push('conducción realista');
          if (Number(perfil.racha || 0) > 1) listaBonos.push('racha activa');
          if (extraBonos > 0 && listaBonos.length === 0) listaBonos.push('incentivos de ruta');

          const textoBonosVoz = extraBonos > 0
            ? 'más ' + extraBonos + ' créditos extra en bonos por ' + listaBonos.join(' y ')
            : 'sin bonos adicionales';

          const box = document.getElementById('cobro-log');
          const msg = document.getElementById('cobro-msg');
          if (box) box.classList.remove('hidden');
          if (msg) {
            msg.innerHTML = '✅ <b>' + contrato.origenNom + ' ➔ ' + contrato.destinoNom + '</b> (' + contrato.km + ' km)<br>' +
              '• Base contrato: <b>' + baseTarifa + ' ' + M() + '</b><br>' +
              '• Bonos (' + (listaBonos.join(', ') || 'ninguno') + '): <b>+' + extraBonos + ' ' + M() + '</b><br>' +
              '• Total ingresado: <b style="color:var(--green)">+' + totalReal + ' ' + M() + '</b>';
          }

          const elEst = document.getElementById('ruta-est');
          if (elEst) elEst.textContent = '';
          destinoManualCod = '';

          if (window.rtHablarAhora) {
            window.rtHablarAhora(
              'Entrega completada en ' + contrato.destinoNom + '. ' +
              'Has cobrado ' + baseTarifa + ' créditos de tarifa base, ' + textoBonosVoz + '. ' +
              'Total ingresado en tu cuenta: ' + totalReal + ' créditos.',
              true
            );
          }
          toast('💰 +' + totalReal + ' ' + M() + ' (Base ' + baseTarifa + ' + Bonos ' + extraBonos + ')', 'ok');
        } else {
          toast('⚠️ Supabase: ' + error.message, 'err');
        }
      } finally {
        setTimeout(function() { cobrandoContrato = false; }, 10000);
      }
    }
  }, 1500);
})();
