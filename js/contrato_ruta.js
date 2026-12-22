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
    const _claveVoz = String(texto || '').trim().toLowerCase();
    if (/entrega completada|has cobrado|total ingresado|pago ingresado/.test(_claveVoz)) {
      const _ult = Number(localStorage.getItem('rt_voz_entrega_ts') || 0);
      const _ultTxt = localStorage.getItem('rt_voz_entrega_txt') || '';
      if (_ultTxt === _claveVoz && Date.now() - _ult < 180000) return;
      localStorage.setItem('rt_voz_entrega_ts', String(Date.now()));
      localStorage.setItem('rt_voz_entrega_txt', _claveVoz);
    }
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
    const limpiar = function(s) {
      return String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    };
    const limpio = limpiar(nombreCiudad);
    if (!limpio) return null;
    const palabras = limpio.split(' ').filter(function(w) { return w.length >= 3; });
    const lista = nodosCache.slice().sort(function(a,b){ return (String(b.cat||'').toUpperCase()==='EMPRESA'?1:0) - (String(a.cat||'').toUpperCase()==='EMPRESA'?1:0); });
    return lista.find(function(n) {
      const nom = limpiar(n.nombre);
      const cod = limpiar(n.codigo);
      return nom === limpio || cod.endsWith(' ' + limpio);
    }) || lista.find(function(n) {
      const nom = limpiar(n.nombre);
      return palabras.length >= 2 && palabras.every(function(w) { return nom.includes(w); });
    }) || (function() {
      let mejor = null, mejorPts = 0;
      lista.forEach(function(n) {
        const nom = limpiar(n.nombre);
        let pts = 0;
        palabras.forEach(function(w) {
          const raiz = w.replace(/S$/, '');
          if (nom.includes(w)) pts += 2;
          else if (raiz.length >= 4 && nom.includes(raiz)) pts += 1;
        });
        if (String(n.cat || '').toUpperCase() === 'EMPRESA') pts += 0.5;
        if (pts > mejorPts) { mejorPts = pts; mejor = n; }
      });
      return mejorPts >= 3 ? mejor : null;
    })();
  }

      function buscarNodoPorDistanciaGps(orig, kmObjetivo) {
    if (!orig || !kmObjetivo || kmObjetivo < 15 || !Array.isArray(nodosCache)) return null;
    let mejor = null, mejorScore = Infinity;
    nodosCache.forEach(function(n) {
      if (!n || n.codigo === orig.codigo || n.x == null || n.y == null) return;
      const cat = String(n.cat || n.categoria || n.tipo || '').toUpperCase();
      const nom = String(n.nombre || '').toUpperCase();
      if (cat.includes('GASOL') || cat.includes('AREA') || cat.includes('TALLER') || cat.includes('MIRADOR')) return;
      if (nom.startsWith('E.S.') || nom.startsWith('A.S.')) return;
      let dKm = distKmEts(orig.x, orig.y, n.x, n.y) * 1.22;
      if (typeof grafoRutas !== 'undefined' && grafoRutas && typeof calcularRutasAlternativas === 'function') {
        const rs = calcularRutasAlternativas(orig.x, orig.y, n.x, n.y);
        if (rs && rs[0] && rs[0].km) dKm = Number(rs[0].km);
      }
      const diff = Math.abs(dKm - kmObjetivo);
      if (diff <= Math.max(30, kmObjetivo * 0.15)) {
        const bonusCat = (cat === 'BASE' || cat === 'PUERTO') ? -12 : (cat === 'EMPRESA' ? -5 : 0);
        const score = diff + bonusCat;
        if (score < mejorScore) {
          mejorScore = score;
          mejor = n;
        }
      }
    });
    return mejor;
  }

  // Calcular pago estimado fijo desde origen a destino
  function calcularPagoContrato(orig, dest, kmEts) {
    const kmLinea = Math.max(25, Math.round(distKmEts(orig.x, orig.y, dest.x, dest.y))); const km = (Number(kmEts || 0) > 5) ? Math.round(Number(kmEts)) : kmLinea;
    const base = Number(CFG.tarifa_fija || 120) + (km * Number(CFG.tarifa_km || 2.4));
    const mult = Number(CFG.mult_evento || 1.0);
    const pago = Math.min(Number(CFG.tope_base || 24000), Math.round(base * mult));
    return { km: km, pago: pago };
  }

  // Bloquear contrato en localStorage
  function guardarContrato(orig, dest, kmEts) {
    if (!orig || !dest || orig.codigo === dest.codigo) return;
    const calc = calcularPagoContrato(orig, dest, kmEts);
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
    localStorage.setItem('rt_destino_fijo', dest.codigo); if (typeof sb !== 'undefined' && typeof perfil !== 'undefined' && perfil && perfil.id) { sb.from('rt_pilotos').update({ origen_activo: orig.codigo, destino_activo: dest.codigo, km_fijados: calc.km, origen_x: Number(orig.x), origen_y: Number(orig.y) }).eq('id', perfil.id).then(function(){ if (perfil) { perfil.origen_activo = orig.codigo; perfil.destino_activo = dest.codigo; perfil.km_fijados = calc.km; perfil.origen_x = Number(orig.x); perfil.origen_y = Number(orig.y); } }).then(function(){}, function(){}); }
    return contrato;
  }

  // Detectar si el usuario pulsa "Fijar" manualmente para actualizar el contrato
  document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest('button');
    if (btn && (btn.textContent || '').includes('Fijar')) {
      setTimeout(function() {
        const px = ultimaTelemetria && ultimaTelemetria.x != null ? ultimaTelemetria.x : null;
        const pz = ultimaTelemetria && (ultimaTelemetria.z ?? ultimaTelemetria.y) != null ? (ultimaTelemetria.z ?? ultimaTelemetria.y) : null;
        const origJuego = buscarNodoPorNombreCiudad(ultimaTelemetria.origen_juego || ultimaTelemetria.origen); const orig = origJuego || ((px != null && pz != null) ? nodoMasCercano(px, pz) : origenViaje);
        const dest = (typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod]) ? nodosMap[destinoManualCod] : null;
        if (orig && dest) {
          const c = guardarContrato(orig, dest);
          if (c && window.rtEsperarMaximoPro) window.rtEsperarMaximoPro(function(_mp) { if (_mp > 0) window.rtHablarAhora('Contrato fijado de ' + c.origenNom + ' a ' + c.destinoNom + ' por un total máximo pro de ' + _mp + ' R$.', true); });
        }
      }, 250);
    }
  }, true);

  setInterval(function() {
    if (!perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    let contrato = null;
    try { contrato = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}

    // 1. AUTO-FIJAR DESTINO si arrancas un trabajo y no hay contrato activo
    const kmGpsAct = Number(ultimaTelemetria.ruta_gps_km || 0); const destRealEts = String(ultimaTelemetria.destino_juego || ultimaTelemetria.destino || '').trim(); const empDestEts = String(ultimaTelemetria.empresa_destino || '').trim(); const hayTrabajoEts = Boolean(destRealEts && (ultimaTelemetria.viaje_activo || ultimaTelemetria.carga));
    if (hayTrabajoEts && contrato) {
      const _dn = String(contrato.destinoNom || '').toLowerCase();
      const _coincide = _dn.includes(destRealEts.toLowerCase());
      if (!_coincide) { localStorage.removeItem('rt_contrato_activo'); localStorage.removeItem('rt_destino_fijo'); localStorage.removeItem('rt_auto_anunciado'); if (typeof destinoManualCod !== 'undefined') destinoManualCod = ''; contrato = null; }
    } if (hayTrabajoEts && !contrato && Array.isArray(nodosCache) && nodosCache.length > 0) {
      const px = ultimaTelemetria.x, pz = ultimaTelemetria.z ?? ultimaTelemetria.y;
      const origJuego = buscarNodoPorNombreCiudad(ultimaTelemetria.origen_juego || ultimaTelemetria.origen); const orig = origJuego || ((px != null && pz != null) ? nodoMasCercano(px, pz) : origenViaje);
      let dest = (typeof destinoManualCod !== 'undefined' && destinoManualCod && nodosMap[destinoManualCod])
        ? nodosMap[destinoManualCod]
        : (buscarNodoPorNombreCiudad(empDestEts + ' ' + destRealEts) || buscarNodoPorNombreCiudad(destRealEts));

      if (orig && dest && orig.codigo !== dest.codigo) {
        if (typeof destinoManualCod !== 'undefined') destinoManualCod = dest.codigo; if (typeof rutaCalcClave !== 'undefined') rutaCalcClave = '';
        const inp = document.getElementById('inp-dest-manual');
        if (inp) inp.value = dest.codigo; if (typeof sincronizarRutaRemota === "function") sincronizarRutaRemota(dest.codigo, 0); if (typeof leerSimulador === "function") leerSimulador();
        const _ultCob = Number(localStorage.getItem('rt_ultimo_cobro_ts') || 0); const _ultDestCob = localStorage.getItem('rt_ultimo_cobro_dest') || ''; if ((Date.now() - _ultCob < 45000 && _ultDestCob === dest.codigo) || (dest.x != null && distKmEts(px, pz, dest.x, dest.y) <= 2.5)) { return; } contrato = guardarContrato(orig, dest, ultimaTelemetria.km_contrato || kmGpsAct);
        if (contrato && localStorage.getItem('rt_auto_anunciado') !== contrato.destinoCod) { localStorage.setItem('rt_auto_anunciado', contrato.destinoCod);
          toast('🎯 Destino auto-fijado: ' + contrato.destinoNom + ' (' + contrato.pago + ' ' + M() + ')', 'ok');
          if (window.rtEsperarMaximoPro) window.rtEsperarMaximoPro(function(_mp) { if (_mp > 0) window.rtHablarAhora('He programado automáticamente tu ruta de ' + contrato.origenNom + ' a ' + contrato.destinoNom + ' por un total máximo pro de ' + _mp + ' R$.', true); });
        }
      }
    }

    // 2. MANTENER CONGELADO EL CARTEL VISUAL Y ACTUALIZAR SI EL GRAFO TERMINO DE CALCULAR KM REALES
    if (contrato && typeof rutasCalculadas !== 'undefined' && Array.isArray(rutasCalculadas) && rutasCalculadas[0] && rutasCalculadas[0].km && Math.abs(Number(rutasCalculadas[0].km) - Number(contrato.km)) > 15 && typeof nodosMap !== 'undefined' && nodosMap[contrato.origenCod] && nodosMap[contrato.destinoCod]) {
      /* contrato congelado: no se recalcula al rodar */
    }
    if (contrato) {
      if (typeof nodosMap !== 'undefined' && nodosMap[contrato.origenCod]) {
        origenViaje = nodosMap[contrato.origenCod];
      }
      if (typeof destinoManualCod !== 'undefined' && !destinoManualCod) {
        destinoManualCod = contrato.destinoCod;
      }
      const elEst = document.getElementById('ruta-est');
      const textoFijo = '🔒 Contrato: ' + contrato.origenNom + ' ➔ ' + contrato.destinoNom + ' (' + contrato.km + ' km) • Pago fijo: ' + contrato.pago + ' ' + M();
      if (false && elEst) {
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
    if (false && !hayTrabajoEts && contrato) {
      localStorage.removeItem('rt_contrato_activo');
      localStorage.removeItem('rt_origen_fijo');
      localStorage.removeItem('rt_destino_fijo'); if (typeof sb !== 'undefined' && typeof perfil !== 'undefined' && perfil && perfil.id) { sb.from('rt_pilotos').update({ origen_activo: null, destino_activo: null, km_fijados: 0, origen_x: null, origen_y: null }).eq('id', perfil.id).then(function(){ if (perfil) { perfil.origen_activo = null; perfil.destino_activo = null; perfil.km_fijados = 0; } }).then(function(){}, function(){}); }
    }
  }, 600);
})();



/* ===== COBRO EXACTO CON DESGLOSE OFICIAL DE SUPABASE ===== */
(function() {
  let cobrando = false;
  setInterval(async function() {
    if (cobrando || !perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    let c = null; try { c = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
    if (!c || !c.destinoCod || typeof nodosMap === 'undefined' || !nodosMap[c.destinoCod]) return;
    const orig = nodosMap[c.origenCod] || { x: ultimaTelemetria.x, y: ultimaTelemetria.z };
    const dest = nodosMap[c.destinoCod];
    const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y), vel = Number(ultimaTelemetria.vel_kmh || 0);
    if (isNaN(px) || isNaN(pz) || dest.x == null) return;

    const _soltoCarga = window._rvTeniaCarga && !ultimaTelemetria.carga && !ultimaTelemetria.viaje_activo;
    if (ultimaTelemetria.carga || ultimaTelemetria.viaje_activo) window._rvTeniaCarga = true;
    if ((_soltoCarga || distKmEts(px, pz, dest.x, dest.y) <= 1.3 || ultimaTelemetria.viaje_listo || (!ultimaTelemetria.viaje_activo && distKmEts(px, pz, dest.x, dest.y) <= 6)) && (vel < 5 || ultimaTelemetria.viaje_listo || !ultimaTelemetria.viaje_activo)) {
      cobrando = true;
      const dano = Number(ultimaTelemetria.dano_carga || 0), vmax = Math.round(Number(ultimaTelemetria.vel_max_viaje || 85));
      try {
        const _estCad = window._rvCadenaActiva || null;
        const _esSoloRecogida = Boolean(_estCad && (_estCad.fase === 'recogida' || _estCad.fase === 'eligiendo_destino'));
        const _kmViajeCheck = Number(c.km || 0) > 0 ? Number(c.km) : (typeof km !== 'undefined' && Number(km) > 0)
          ? Number(km)
          : ((window._rvRutaTarifaFija && Number(window._rvRutaTarifaFija.km) > 0)
            ? Number(window._rvRutaTarifaFija.km)
            : Number((typeof perfil !== 'undefined' && perfil && perfil.km_fijados) || 0));
        if (_esSoloRecogida || _kmViajeCheck < 50) {
          cobrando = false;
          if (_esSoloRecogida && !_estCad.cargado && typeof window.rvOfrecerDestinosParaMaterial === 'function') {
            _estCad.cargado = true;
            _estCad.fase = 'eligiendo_destino';
            window.rvOfrecerDestinosParaMaterial(_estCad.origen, _estCad.material);
          }
          return;
        }
        const { data, error } = await sb.rpc('rt_registrar_viaje', {
          p_x_ini: Number(orig.x), p_y_ini: Number(orig.y), p_x_fin: Number(dest.x), p_y_fin: Number(dest.y),
          p_km: Math.round(Math.max(25, Number(c.km || 30))), p_dano: dano, p_multas: 0, p_vel_max: vmax,
          p_camion: ultimaTelemetria.camion || perfil.camion_actual || 'RENAULT_T',
          p_carga: ultimaTelemetria.carga || 'Mercancía RUTAVOY', p_masa_t: Number(ultimaTelemetria.peso_t || 15),
          p_origen_txt: c.origenNom, p_destino_txt: c.destinoNom
        });
        if (!error && data && data.ok) {
          localStorage.removeItem('rt_contrato_activo'); localStorage.removeItem('rt_origen_fijo'); localStorage.removeItem('rt_destino_fijo'); if (typeof sb !== 'undefined' && typeof perfil !== 'undefined' && perfil && perfil.id) { sb.from('rt_pilotos').update({ origen_activo: null, destino_activo: null, km_fijados: 0, origen_x: null, origen_y: null }).eq('id', perfil.id).then(function(){ if (perfil) { perfil.origen_activo = null; perfil.destino_activo = null; perfil.km_fijados = 0; } }).then(function(){}, function(){}); }
          fetch('http://127.0.0', { method: 'POST' }).catch(() => {});
          if (typeof cargarPerfil === 'function') await cargarPerfil();

          const base = Number(data.pago_base || c.pago);
          const tot = Number(data.premio || base);
          const partes = [];
          if (Number(data.bonus_racha || 0) > 0) partes.push(data.bonus_racha + ' por racha limpia');
          if (Number(data.bonus_convoy || 0) > 0) partes.push(data.bonus_convoy + ' por convoy');
          if (Number(data.bonus_emergencia || 0) > 0) partes.push(data.bonus_emergencia + ' por emergencia');

          const box = document.getElementById('cobro-log'), msg = document.getElementById('cobro-msg');
          if (box) box.classList.remove('hidden');
          if (msg) msg.innerHTML = '✅ <b>' + c.origenNom + ' ➔ ' + c.destinoNom + '</b><br>• Tarifa base: <b>' + base + ' ' + M() + '</b><br>• Bonos: <b>' + (partes.join(', ') || 'ninguno') + '</b><br>• Total ingresado: <b style="color:var(--green)">+' + tot + ' ' + M() + '</b>';
          if (document.getElementById('ruta-est')) document.getElementById('ruta-est').textContent = '';
          destinoManualCod = '';
          if (typeof limpiarLineasRuta === 'function') limpiarLineasRuta();

          const vozDetalle = partes.length > 0 ? 'más ' + partes.join(', ') : 'sin bonos adicionales';
          if (window.rtHablarAhora) window.rtHablarAhora('Entrega completada en ' + c.destinoNom + '. Has cobrado ' + base + ' R$ de tarifa base, ' + vozDetalle + '. Total ingresado en tu cuenta: ' + tot + ' R$.', true);
          toast('💰 +' + tot + ' ' + M() + ' cobrados', 'ok'); if (dest && dest.dueno_id && dest.dueno_id !== perfil.id) { const comEnt = Math.round(base * 0.20); if (comEnt > 0) sb.from('rt_comisiones_log').insert({ dueno_id: dest.dueno_id, piloto_apodo: perfil.apodo || 'Un piloto', tipo: 'ENTREGA', establecimiento: dest.nombre || c.destinoNom, detalle: 'ruta desde ' + c.origenNom + ' (' + c.km + ' km)', importe: comEnt }).then(function(){}, function(){}); }
        } else {
          const mot = (error && error.message) || 'Viaje rechazado';
          toast('⚠️ ' + mot, 'err');
          if (window.rtHablarAhora) window.rtHablarAhora('Atención, el viaje no se ha podido cobrar: ' + mot, true);
        }
      } finally { setTimeout(() => { cobrando = false; }, 10000); }
    }
  }, 1500);
})();



















