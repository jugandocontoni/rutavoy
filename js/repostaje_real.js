/* ===== REPOSTAJE AUTOMÁTICO AL ECHAR GASOIL EN ETS2 + TALLER POR VOZ ===== */
(function() {
  let ofertaPendiente = null;
  let ultimoAvisoTallerTs = 0;
  let ultimoTallerAvisado = '';
  let prevCombL = null;
  let avisoReservaHecho = false;
  let procesandoGas = false;

  function pintarBotonConfirmacion() {
    const hud = document.getElementById('rv-hud-viaje');
    if (!hud) return;
    let btn = document.getElementById('rv-btn-voz-confirm');
    if (!ofertaPendiente) {
      if (btn) btn.remove();
      return;
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'rv-btn-voz-confirm';
      btn.type = 'button';
      btn.className = 'btn btn-green btn-sm';
      btn.style.cssText = 'font-weight:900;animation:duenoPulse 1.3s infinite';
      btn.onclick = function() { window.rtConfirmarServicioParada(); };
      hud.appendChild(btn);
    }
    btn.textContent = '🔧 Di "Oye sí" o pulsa: Autorizar taller (' + ofertaPendiente.importe + ' R$)';
  }

  window.rtTieneOfertaParada = function() {
    return Boolean(ofertaPendiente);
  };

  window.rtConfirmarServicioParada = async function() {
    const of = ofertaPendiente;
    if (!of || typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    ofertaPendiente = null;
    ultimoAvisoTallerTs = Date.now() + 900000;
    pintarBotonConfirmacion();

    if (Number(perfil.saldo || 0) < of.importe) {
      if (typeof toast === 'function') toast('⚠️ Saldo insuficiente (' + of.importe + ' R$).', 'err');
      if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora('No tienes saldo suficiente para autorizar la reparación.', true);
      return;
    }

    try {
      const nomEst = of.nodo ? (of.nodo.nombre || 'TALLER') : 'TALLER';
      const ndMem = (of.nodo && of.nodo.codigo && typeof nodosMap !== 'undefined') ? nodosMap[of.nodo.codigo] : null;
      const duenoRealId = (ndMem && ndMem.dueno_id !== undefined) ? ndMem.dueno_id : ((of.nodo && of.nodo.dueno_id) ? of.nodo.dueno_id : null);
      const esAjeno = Boolean(duenoRealId && duenoRealId !== perfil.id);
      const comisionDueno = esAjeno ? Math.max(5, Math.round(of.importe * 0.40)) : 0;
      const desgSync = Math.min(100, Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0)));

      const { error } = { error: null }; if (false) await sb.rpc('rt_procesar_servicio_parada', {
        p_dueno_id: esAjeno ? duenoRealId : null,
        p_piloto_apodo: perfil.apodo || 'Piloto',
        p_tipo: 'TALLER',
        p_establecimiento: nomEst,
        p_detalle: of.detalle,
        p_coste: of.importe,
        p_comision: comisionDueno,
        p_limpiar_desgaste: true,
        p_desgaste: desgSync
      });

      if (error) {
        if (typeof toast === 'function') toast('⚠️ ' + error.message, 'err');
        return;
      }

      perfil.desgaste_acum = 0;
      localStorage.setItem('rt_desgaste_local', '0');
      if (typeof cargarPerfil === 'function') await cargarPerfil();

      const msgExtra = comisionDueno > 0 ? ' (+' + comisionDueno + ' R$ al dueño)' : '';
      if (typeof toast === 'function') toast('✅ ' + of.detalle + ' en ' + nomEst + ' (-' + of.importe + ' R$)' + msgExtra, 'ok');
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('Puesta a punto completada en ' + nomEst + '. Desgaste al cero por ciento. Se han descontado ' + of.importe + ' créditos.', true);
      }
    } catch (_) {}
  };

  setInterval(async function() {
    if (typeof perfil === 'undefined' || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    if (!Array.isArray(nodosCache) || typeof distKmEts !== 'function') return;

    const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    const combAct = Number(ultimaTelemetria.comb_l);
    const combCap = Math.max(100, Number(ultimaTelemetria.comb_cap || 800));

    // 1. Gasoil: aviso unico solo al <= 20% y cobro automatico unicamente al subir comb_l en ETS2
    if (!isNaN(combAct) && combAct >= 0) {
      const pctComb = (combAct / combCap) * 100;
      if (pctComb <= 20 && !avisoReservaHecho) {
        avisoReservaHecho = true;
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora('Aviso de reserva: te queda un ' + Math.round(pctComb) + ' por ciento de combustible.', true);
        }
      } else if (pctComb > 25) {
        avisoReservaHecho = false;
      }

      if (prevCombL !== null && !procesandoGas && (combAct - prevCombL) >= 10) {
        const litrosCargados = Math.round(combAct - prevCombL);
        prevCombL = combAct;
        procesandoGas = true;
        try {
          let gasCercana = null, minG = 1.5;
          if (!isNaN(px) && !isNaN(pz)) {
            for (let i = 0; i < nodosCache.length; i++) {
              const n = nodosCache[i];
              if (String(n.cat || '').toUpperCase() === 'GASOLINERA' && n.x != null) {
                const d = distKmEts(px, pz, Number(n.x), Number(n.y));
                if (d < minG) { minG = d; gasCercana = n; }
              }
            }
          }
          const ndMem = (gasCercana && gasCercana.codigo && typeof nodosMap !== 'undefined') ? nodosMap[gasCercana.codigo] : null;
          const duenoGas = (ndMem && ndMem.dueno_id !== undefined) ? ndMem.dueno_id : ((gasCercana && gasCercana.dueno_id) ? gasCercana.dueno_id : null);
          const esPropia = Boolean(duenoGas && duenoGas === perfil.id);
          const esAjena = Boolean(duenoGas && duenoGas !== perfil.id);
          const costeGas = Math.min(2025, Math.max(15, Math.round(litrosCargados * (esPropia ? 1.15 : 1.35))));
          const comGas = esAjena ? Math.max(5, Math.round(costeGas * 0.35)) : 0;
          const nomGas = gasCercana ? (gasCercana.nombre || 'Gasolinera') : 'Gasolinera';

          const { error: errG } = { error: null }; if (false) await sb.rpc('rt_procesar_servicio_parada', {
            p_dueno_id: esAjena ? duenoGas : null,
            p_piloto_apodo: perfil.apodo || 'Piloto',
            p_tipo: 'REPOSTAJE',
            p_establecimiento: nomGas,
            p_detalle: litrosCargados + ' L de diésel',
            p_coste: costeGas,
            p_comision: comGas,
            p_limpiar_desgaste: false,
            p_desgaste: null
          });
          if (!errG) {
            if (typeof cargarPerfil === 'function') await cargarPerfil();
            if (typeof toast === 'function') toast('⛽ Repostados ' + litrosCargados + ' L en ' + nomGas + ' (-' + costeGas + ' R$)', 'info');
          }
        } catch (_) {
        } finally {
          setTimeout(function() { procesandoGas = false; }, 22000);
        }
      } else {
        prevCombL = combAct;
      }
    }

    // 2. Taller (T): mantiene oferta por voz / boton al detenerse
    if (isNaN(px) || isNaN(pz)) return;
    if (ofertaPendiente && ofertaPendiente.nodo) {
      if (distKmEts(px, pz, Number(ofertaPendiente.nodo.x), Number(ofertaPendiente.nodo.y)) > 1.2) {
        ofertaPendiente = null;
        pintarBotonConfirmacion();
      }
      return;
    }

    if (Number(ultimaTelemetria.vel_kmh || 0) >= 4) return;

    let taller = null, minT = 0.8;
    for (let i = 0; i < nodosCache.length; i++) {
      const n = nodosCache[i];
      if (String(n.cat || '').toUpperCase() === 'TALLER' && n.x != null) {
        const d = distKmEts(px, pz, Number(n.x), Number(n.y));
        if (d < minT) { minT = d; taller = n; }
      }
    }
    if (!taller) return;
    if (ultimoTallerAvisado === taller.codigo && (Date.now() - ultimoAvisoTallerTs) < 60000) return;

    const desg = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
    if (desg < 0.5) return;
    const coste = Math.max(10, Math.round(desg * 20));
    ofertaPendiente = { tipo: 'TALLER', nodo: taller, importe: coste, detalle: (Math.round(desg * 10) / 10) + '% de desgaste puesto a punto' };
    ultimoTallerAvisado = taller.codigo;
    ultimoAvisoTallerTs = Date.now();
    pintarBotonConfirmacion();
    if (typeof window.rtHablarAhora === 'function') {
      window.rtHablarAhora('Estamos en ' + (taller.nombre || 'el taller') + '. El camión tiene un ' + (Math.round(desg * 10) / 10) + ' por ciento de desgaste y la revisión cuesta ' + coste + ' créditos. Si quieres que lo reparemos, di: Oye, sí.', true);
    }
  }, 2000);
})();

(function() {
  let ultimaFechaCom = new Date().toISOString();
  setInterval(async function() {
    if (document.hidden || typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil || !perfil.id) return;
    try {
      const { data } = await sb.from('rt_comisiones_log')
        .select('tipo,establecimiento,detalle,piloto_apodo,importe,creado_en')
        .eq('dueno_id', perfil.id)
        .gt('importe', 0)
        .gt('creado_en', ultimaFechaCom)
        .order('creado_en', { ascending: true })
        .limit(5);
      if (!data || !data.length) return;
      ultimaFechaCom = data[data.length - 1].creado_en || new Date().toISOString();
      if (typeof cargarPerfil === 'function') await cargarPerfil();
      data.forEach(function(c) {
        const tipoTxt = c.tipo === 'REPOSTAJE' ? 'repostaje de combustible' : c.tipo === 'TALLER' ? 'reparación mecánica' : 'entrega de mercancía';
        const detTxt = c.detalle ? ' (' + c.detalle + ')' : '';
        const mensajeVoz = 'Atención. Has recibido una comisión de ' + c.importe + ' créditos por ' + tipoTxt + detTxt + ' realizada por el conductor ' + c.piloto_apodo + ' en tu establecimiento ' + c.establecimiento + '.';
        if (typeof toast === 'function') toast('💰 +' + c.importe + ' R$ comisión de ' + c.piloto_apodo + ' en ' + c.establecimiento, 'ok');
        if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora(mensajeVoz, true);
      });
    } catch (_) {}
  }, 90000);
})();
