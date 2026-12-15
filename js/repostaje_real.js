/* ===== CONFIRMACIÓN POR VOZ ("OYE SÍ") EN GASOLINERAS (G) Y TALLERES (T) ===== */
(function() {
  let ofertaPendiente = null;
  let ultimoAvisoNodoTs = 0;
  let ultimoNodoAvisado = '';
  let reconocimientoActivo = null;

  function iniciarEscuchaConfirmacion() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || !ofertaPendiente) return;
    try {
      if (reconocimientoActivo) { try { reconocimientoActivo.abort(); } catch (_) {} }
      const rec = new SR();
      rec.lang = 'es-ES';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      reconocimientoActivo = rec;

      rec.onresult = function(ev) {
        if (!ofertaPendiente) return;
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const txt = String(ev.results[i][0].transcript || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          if (txt.includes('oye si') || txt.includes('si') || txt.includes('vale') || txt.includes('adelante') || txt.includes('autorizo') || txt.includes('confirmo')) {
            try { rec.stop(); } catch (_) {}
            window.rtConfirmarServicioParada();
            break;
          }
        }
      };
      rec.onerror = function() {};
      rec.start();
      setTimeout(function() { try { rec.stop(); } catch (_) {} }, 14000);
    } catch (_) {}
  }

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
    const ico = ofertaPendiente.tipo === 'GAS' ? '⛽' : '🔧';
    btn.textContent = ico + ' Di "Oye sí" o pulsa: Autorizar (' + ofertaPendiente.importe + ' R$)';
  }
  window.rtConfirmarServicioParada = async function() {
    const of = ofertaPendiente;
    if (!of || typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    ofertaPendiente = null;
    pintarBotonConfirmacion();

    if (Number(perfil.saldo || 0) < of.importe) {
      if (typeof toast === 'function') toast('⚠️ Saldo insuficiente (' + of.importe + ' R$).', 'err');
      if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora('No tienes saldo suficiente para autorizar este servicio.', true);
      return;
    }

    try {
      const nuevoSaldo = Math.max(0, Number(perfil.saldo || 0) - of.importe);
      const updPiloto = { saldo: nuevoSaldo };
      if (of.tipo === 'TALLER') {
        updPiloto.desgaste_acum = 0;
        perfil.desgaste_acum = 0;
        localStorage.setItem('rt_desgaste_local', '0');
      }
      await sb.from('rt_pilotos').update(updPiloto).eq('id', perfil.id);
      perfil.saldo = nuevoSaldo;
      if (document.getElementById('ui-saldo')) {
        document.getElementById('ui-saldo').textContent = nuevoSaldo.toLocaleString('es-ES') + ' ' + (typeof M === 'function' ? M() : 'R$');
      }

      const tipoLog = of.tipo === 'GAS' ? 'REPOSTAJE' : 'TALLER';
      const nomEst = of.nodo ? (of.nodo.nombre || tipoLog) : tipoLog;
      await sb.from('rt_comisiones_log').insert({
        dueno_id: perfil.id,
        piloto_apodo: perfil.apodo || 'Piloto',
        tipo: tipoLog,
        establecimiento: nomEst,
        detalle: of.detalle,
        importe: -of.importe
      });

      let msgExtra = '';
      if (of.nodo && of.nodo.dueno_id && of.nodo.dueno_id !== perfil.id) {
        const pctCom = of.tipo === 'GAS' ? 0.35 : 0.40;
        const comisionDueno = Math.max(5, Math.round(of.importe * pctCom));
        const { data: dueno } = await sb.from('rt_pilotos').select('saldo').eq('id', of.nodo.dueno_id).maybeSingle();
        if (dueno) {
          await sb.from('rt_pilotos').update({ saldo: Number(dueno.saldo || 0) + comisionDueno }).eq('id', of.nodo.dueno_id);
        }
        await sb.from('rt_comisiones_log').insert({
          dueno_id: of.nodo.dueno_id,
          piloto_apodo: perfil.apodo || 'Un piloto',
          tipo: tipoLog,
          establecimiento: nomEst,
          detalle: of.detalle,
          importe: comisionDueno
        });
        msgExtra = ' (+' + comisionDueno + ' R$ al dueño)';
      }

      if (typeof toast === 'function') toast('✅ ' + of.detalle + ' en ' + nomEst + ' (-' + of.importe + ' R$)' + msgExtra, 'ok');
      if (typeof window.rtHablarAhora === 'function') {
        const respVoz = of.tipo === 'GAS'
          ? 'Repostaje autorizado en ' + nomEst + '. Ya puedes llenar el depósito en el juego. Se han descontado ' + of.importe + ' créditos.'
          : 'Puesta a punto completada en ' + nomEst + '. Desgaste al cero por ciento. Se han descontado ' + of.importe + ' créditos.';
        window.rtHablarAhora(respVoz, true);
      }
    } catch (_) {}
  };

  setInterval(function() {
    if (typeof perfil === 'undefined' || !perfil || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    if (!Array.isArray(nodosCache) || typeof distKmEts !== 'function') return;

    const vel = Number(ultimaTelemetria.vel_kmh || 0);
    const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(px) || isNaN(pz)) return;

    if (ofertaPendiente && ofertaPendiente.nodo) {
      const dSal = distKmEts(px, pz, Number(ofertaPendiente.nodo.x), Number(ofertaPendiente.nodo.y));
      if (dSal > 1.2) {
        ofertaPendiente = null;
        pintarBotonConfirmacion();
      }
      return;
    }

    if (vel >= 4) return;

    let cercano = null, minD = 0.8;
    for (let i = 0; i < nodosCache.length; i++) {
      const n = nodosCache[i];
      const cat = String(n.cat || '').toUpperCase();
      if ((cat === 'GASOLINERA' || cat === 'TALLER') && n.x != null) {
        const d = distKmEts(px, pz, Number(n.x), Number(n.y));
        if (d < minD) { minD = d; cercano = n; }
      }
    }
    if (!cercano) return;
    if (ultimoNodoAvisado === cercano.codigo && (Date.now() - ultimoAvisoNodoTs) < 60000) return;

    const cat = String(cercano.cat || '').toUpperCase();
    if (cat === 'GASOLINERA') {
      const combAct = Number(ultimaTelemetria.comb_l || 0);
      const combCap = Number(ultimaTelemetria.comb_cap || 800);
      const faltanL = Math.max(0, Math.round(combCap - combAct));
      if (faltanL < 25) return;
      const esPropia = cercano.dueno_id === perfil.id;
      const coste = Math.max(15, Math.round(faltanL * (esPropia ? 1.15 : 1.35)));
      ofertaPendiente = { tipo: 'GAS', nodo: cercano, importe: coste, detalle: faltanL + ' L de diésel' };
      ultimoNodoAvisado = cercano.codigo;
      ultimoAvisoNodoTs = Date.now();
      pintarBotonConfirmacion();
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('Hemos parado en ' + (cercano.nombre || 'la gasolinera') + '. Llenar el depósito son ' + faltanL + ' litros y nos costará ' + coste + ' créditos. Si estás de acuerdo, di: Oye, sí.', true);
      }
      setTimeout(iniciarEscuchaConfirmacion, 4500);
    } else if (cat === 'TALLER') {
      const desg = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0));
      if (desg < 0.5) return;
      const coste = Math.max(20, Math.round(desg * 40));
      ofertaPendiente = { tipo: 'TALLER', nodo: cercano, importe: coste, detalle: (Math.round(desg * 10) / 10) + '% de desgaste puesto a punto' };
      ultimoNodoAvisado = cercano.codigo;
      ultimoAvisoNodoTs = Date.now();
      pintarBotonConfirmacion();
      if (typeof window.rtHablarAhora === 'function') {
        window.rtHablarAhora('Estamos en ' + (cercano.nombre || 'el taller') + '. El camión tiene un ' + (Math.round(desg * 10) / 10) + ' por ciento de desgaste y la revisión cuesta ' + coste + ' créditos. Si quieres que lo reparemos, di: Oye, sí.', true);
      }
      setTimeout(iniciarEscuchaConfirmacion, 4500);
    }
  }, 2000);
})();

(function() {
  let canalComisiones = null;
  function iniciarEscuchaComisiones() {
    if (canalComisiones || typeof sb === 'undefined' || typeof perfil === 'undefined' || !perfil || !perfil.id) return;
    canalComisiones = sb.channel('comisiones-dueno-' + perfil.id)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'rt_comisiones_log',
        filter: 'dueno_id=eq.' + perfil.id
      }, async function(payload) {
        const c = payload && payload.new;
        if (!c || Number(c.importe || 0) <= 0) return;
        if (typeof cargarPerfil === 'function') await cargarPerfil();
        const tipoTxt = c.tipo === 'REPOSTAJE' ? 'repostaje de combustible' : c.tipo === 'TALLER' ? 'reparación mecánica' : 'entrega de mercancía';
        const detTxt = c.detalle ? ' (' + c.detalle + ')' : '';
        const mensajeVoz = 'Atención. Has recibido una comisión de ' + c.importe + ' créditos por ' + tipoTxt + detTxt + ' realizada por el conductor ' + c.piloto_apodo + ' en tu establecimiento ' + c.establecimiento + '.';
        if (typeof toast === 'function') toast('💰 +' + c.importe + ' R$ comisión de ' + c.piloto_apodo + ' en ' + c.establecimiento, 'ok');
        if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora(mensajeVoz, true);
      })
      .subscribe();
  }
  setInterval(iniciarEscuchaComisiones, 3000);
})();
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'rt_comisiones_log',
        filter: 'dueno_id=eq.' + perfil.id
      }, async function(payload) {
        const c = payload && payload.new;
        if (!c || Number(c.importe || 0) <= 0) return;
        if (typeof cargarPerfil === 'function') await cargarPerfil();
        const tipoTxt = c.tipo === 'REPOSTAJE' ? 'repostaje de combustible' : c.tipo === 'TALLER' ? 'reparación mecánica' : 'entrega de mercancía';
        const detTxt = c.detalle ? ' (' + c.detalle + ')' : '';
        const mensajeVoz = 'Atención. Has recibido una comisión de ' + c.importe + ' créditos por ' + tipoTxt + detTxt + ' realizada por el conductor ' + c.piloto_apodo + ' en tu establecimiento ' + c.establecimiento + '.';
        if (typeof toast === 'function') toast('💰 +' + c.importe + ' R$ comisión de ' + c.piloto_apodo + ' en ' + c.establecimiento, 'ok');
        if (typeof window.rtHablarAhora === 'function') window.rtHablarAhora(mensajeVoz, true);
      })
      .subscribe();
  }
  setInterval(iniciarEscuchaComisiones, 3000);
})();
