/* ===== REPOSTAJE REAL DE DIÉSEL EN GASOLINERAS (G) CON INGRESO AL DUEÑO ===== */
(function() {
  let prevCombL = null;
  let procesandoRepostaje = false;

  async function comprobarRepostaje() {
    if (procesandoRepostaje || typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;

    const combAct = Number(ultimaTelemetria.comb_l);
    if (isNaN(combAct) || combAct <= 0) return;

    if (prevCombL === null) {
      prevCombL = combAct;
      return;
    }

    const deltaLitros = Math.round((combAct - prevCombL) * 10) / 10;
    prevCombL = combAct;

    // Si sube al menos 5 litros, el jugador ha repostado en una gasolinera
    if (deltaLitros >= 5 && deltaLitros <= 1500) {
      procesandoRepostaje = true;
      try {
        const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
        let gasCercana = null, minD = 3.0;
        if (Array.isArray(nodosCache) && typeof distKmEts === 'function' && !isNaN(px) && !isNaN(pz)) {
          for (let i = 0; i < nodosCache.length; i++) {
            const n = nodosCache[i];
            if (String(n.cat || '').toUpperCase() === 'GASOLINERA' && n.x != null) {
              const d = distKmEts(px, pz, Number(n.x), Number(n.y));
              if (d < minD) { minD = d; gasCercana = n; }
            }
          }
        }

        const esPropia = gasCercana && gasCercana.dueno_id === perfil.id;
        const precioLitro = esPropia ? 1.15 : 1.35;
        const costeTotal = Math.max(5, Math.round(deltaLitros * precioLitro));
        const nuevoSaldo = Math.max(0, Number(perfil.saldo || 0) - costeTotal);

        await sb.from('rt_pilotos').update({ saldo: nuevoSaldo }).eq('id', perfil.id);
        perfil.saldo = nuevoSaldo;
        if (document.getElementById('ui-saldo')) {
          document.getElementById('ui-saldo').textContent = nuevoSaldo.toLocaleString('es-ES') + ' ' + (typeof M === 'function' ? M() : 'R$');
        }

        let msgExtra = '';
        if (gasCercana && gasCercana.dueno_id && !esPropia) {
          const comisionDueno = Math.max(2, Math.round(costeTotal * 0.35));
          const { data: dueno } = await sb.from('rt_pilotos').select('saldo').eq('id', gasCercana.dueno_id).maybeSingle();
          if (dueno) {
            await sb.from('rt_pilotos').update({ saldo: Number(dueno.saldo || 0) + comisionDueno }).eq('id', gasCercana.dueno_id);
          }
          msgExtra = ' (+' + comisionDueno + ' R$ al dueño)'; await sb.from('rt_comisiones_log').insert({ dueno_id: gasCercana.dueno_id, piloto_apodo: perfil.apodo || 'Un piloto', tipo: 'REPOSTAJE', establecimiento: gasCercana.nombre || 'Gasolinera', detalle: deltaLitros + ' litros repostados', importe: comisionDueno });
        }

        const nomEstacion = gasCercana ? gasCercana.nombre : 'Estación de Servicio'; await sb.from('rt_comisiones_log').insert({ dueno_id: perfil.id, piloto_apodo: perfil.apodo || 'Piloto', tipo: 'REPOSTAJE', establecimiento: nomEstacion, detalle: deltaLitros + ' L repostados', importe: -costeTotal });
        if (typeof toast === 'function') {
          toast('⛽ Repostaje: ' + deltaLitros + ' L en ' + nomEstacion + ' (-' + costeTotal + ' R$)' + msgExtra, 'info');
        }
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora('Repostaje de ' + Math.round(deltaLitros) + ' litros registrado en ' + nomEstacion + '. Coste: ' + costeTotal + ' créditos.', true);
        }
      } catch (_) {
      } finally {
        setTimeout(function() { procesandoRepostaje = false; }, 5000);
      }
    }
  }

  setInterval(comprobarRepostaje, 2500);
})();

/* ===== DESGASTE PROPIO POR KM (4.000 R$ AL 100%) Y REPARACIÓN EN TALLERES (T) ===== */
(function() {
  let prevXDesg = null, prevZDesg = null, kmSinGuardar = 0;
  let prevDanoEts = null, procesandoTaller = false;

  // 1. Acumular desgaste propio de RUTAVOY según kilómetros reales conducidos (1% cada 85 km -> 100% = 4.000 R$)
  setInterval(async function() {
    if (typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;
    const cx = Number(ultimaTelemetria.x), cz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
    if (isNaN(cx) || isNaN(cz)) return;

    if (prevXDesg !== null && prevZDesg !== null && typeof distKmEts === 'function') {
      const dKm = distKmEts(prevXDesg, prevZDesg, cx, cz);
      if (dKm > 0.05 && dKm < 15) {
        kmSinGuardar += dKm;
        if (kmSinGuardar >= 2.5) {
          const incPct = Math.round((kmSinGuardar / 25) * 100) / 100;
          kmSinGuardar = 0;
          const nuevoDesg = Math.min(100, Math.round((Number(perfil.desgaste_acum || 0) + incPct) * 100) / 100);
          perfil.desgaste_acum = nuevoDesg;
          await sb.from('rt_pilotos').update({ desgaste_acum: nuevoDesg }).eq('id', perfil.id);
        }
      }
    }
    prevXDesg = cx;
    prevZDesg = cz;
  }, 4000);

  // 2. Cobrar exactamente (desgaste_acum * 40 R$) al reparar en taller ETS2 (independiente del daño de ETS2)
  async function comprobarTallerProporcional() {
    if (procesandoTaller || typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;

    const danoAct = Number(ultimaTelemetria.dano_camion);
    if (isNaN(danoAct)) return;
    if (prevDanoEts === null) { prevDanoEts = danoAct; return; }

    const bajoDanoEts = (prevDanoEts - danoAct) >= 0.05 && danoAct <= 0.5; const velActT = Number(ultimaTelemetria.vel_kmh || 0);
    prevDanoEts = danoAct;

    const desgActual = Math.max(Number(perfil.desgaste_acum || 0), Number(localStorage.getItem('rt_desgaste_local') || 0)); let enTallerParado = false; if (velActT < 5 && Array.isArray(nodosCache) && typeof distKmEts === 'function') { enTallerParado = nodosCache.some(function(n) { return String(n.cat || '').toUpperCase() === 'TALLER' && n.x != null && distKmEts(Number(ultimaTelemetria.x), Number(ultimaTelemetria.z ?? ultimaTelemetria.y), Number(n.x), Number(n.y)) <= 0.8; }); }
    if ((bajoDanoEts || enTallerParado) && desgActual >= 0.2) {
      procesandoTaller = true;
      try {
        const costeRep = Math.max(20, Math.round(desgActual * 40));
        if (Number(perfil.saldo || 0) < costeRep) {
          if (typeof toast === 'function') toast('⚠️ Saldo insuficiente para cubrir la puesta a punto (' + costeRep + ' R$).', 'err');
          return;
        }

        const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
        let tallerCercano = null, minD = 4.0;
        if (Array.isArray(nodosCache) && typeof distKmEts === 'function' && !isNaN(px) && !isNaN(pz)) {
          for (let i = 0; i < nodosCache.length; i++) {
            const n = nodosCache[i];
            if (String(n.cat || '').toUpperCase() === 'TALLER' && n.x != null) {
              const d = distKmEts(px, pz, Number(n.x), Number(n.y));
              if (d < minD) { minD = d; tallerCercano = n; }
            }
          }
        }

        const nuevoSaldo = Math.max(0, Number(perfil.saldo || 0) - costeRep);
        await sb.from('rt_pilotos').update({ saldo: nuevoSaldo, desgaste_acum: 0 }).eq('id', perfil.id);
        perfil.saldo = nuevoSaldo;
        perfil.desgaste_acum = 0; localStorage.setItem('rt_desgaste_local', '0');
        if (document.getElementById('ui-saldo')) {
          document.getElementById('ui-saldo').textContent = nuevoSaldo.toLocaleString('es-ES') + ' ' + (typeof M === 'function' ? M() : 'R/* ===== AVISO POR VOZ EN TIEMPO REAL AL RECIBIR CUALQUIER COMISIÓN ===== */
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
        if (!c) return;
        if (typeof cargarPerfil === 'function') await cargarPerfil();

        const tipoTxt = c.tipo === 'REPOSTAJE' ? 'repostaje de combustible'
                      : c.tipo === 'TALLER' ? 'reparación mecánica'
                      : 'entrega de mercancía';
        const detTxt = c.detalle ? ' (' + c.detalle + ')' : '';
        const mensajeVoz = 'Atención. Has recibido una comisión de ' + c.importe + ' créditos por ' + tipoTxt + detTxt + ' realizada por el conductor ' + c.piloto_apodo + ' en tu establecimiento ' + c.establecimiento + '.';

        if (typeof toast === 'function') {
          toast('💰 +' + c.importe + ' R$ comisión de ' + c.piloto_apodo + ' en ' + c.establecimiento + ' (' + c.tipo + ')', 'ok');
        }
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora(mensajeVoz, true);
        }
      })
      .subscribe();
  }
  setInterval(iniciarEscuchaComisiones, 3000);
})();

);
        }

        const esPropio = tallerCercano && tallerCercano.dueno_id === perfil.id;
        let msgExtra = '';
        if (tallerCercano && tallerCercano.dueno_id && !esPropio) {
          const comisionDueno = Math.max(8, Math.round(costeRep * 0.40));
          const { data: dueno } = await sb.from('rt_pilotos').select('saldo').eq('id', tallerCercano.dueno_id).maybeSingle();
          if (dueno) {
            await sb.from('rt_pilotos').update({ saldo: Number(dueno.saldo || 0) + comisionDueno }).eq('id', tallerCercano.dueno_id);
          }
          await sb.from('rt_comisiones_log').insert({
            dueno_id: tallerCercano.dueno_id,
            piloto_apodo: perfil.apodo || 'Un piloto',
            tipo: 'TALLER',
            establecimiento: tallerCercano.nombre || 'Taller',
            detalle: Math.round(desgActual * 10) / 10 + '% de desgaste puesto a punto',
            importe: comisionDueno
          });
          msgExtra = ' (+' + comisionDueno + ' R$ al dueño del taller)';
        }

        const nomTaller = tallerCercano ? tallerCercano.nombre : 'Taller Mecánico'; await sb.from('rt_comisiones_log').insert({ dueno_id: perfil.id, piloto_apodo: perfil.apodo || 'Piloto', tipo: 'TALLER', establecimiento: nomTaller, detalle: (Math.round(desgActual * 10) / 10) + '% desgaste reparado', importe: -costeRep });
        if (typeof toast === 'function') {
          toast('🔧 Puesta a punto (' + (Math.round(desgActual * 10) / 10) + '% desgaste) en ' + nomTaller + ' (-' + costeRep + ' R$)' + msgExtra, 'info');
        }
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora('Puesta a punto completada en ' + nomTaller + '. Desgaste al cero por ciento. Coste: ' + costeRep + ' créditos.', true);
        }
      } catch (_) {
      } finally {
        setTimeout(function() { procesandoTaller = false; }, 5000);
      }
    }
  }

  setInterval(comprobarTallerProporcional, 2500);
})();

/* ===== AVISO POR VOZ EN TIEMPO REAL AL RECIBIR CUALQUIER COMISIÓN ===== */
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
        if (!c) return;
        if (typeof cargarPerfil === 'function') await cargarPerfil();

        const tipoTxt = c.tipo === 'REPOSTAJE' ? 'repostaje de combustible'
                      : c.tipo === 'TALLER' ? 'reparación mecánica'
                      : 'entrega de mercancía';
        const detTxt = c.detalle ? ' (' + c.detalle + ')' : '';
        const mensajeVoz = 'Atención. Has recibido una comisión de ' + c.importe + ' créditos por ' + tipoTxt + detTxt + ' realizada por el conductor ' + c.piloto_apodo + ' en tu establecimiento ' + c.establecimiento + '.';

        if (typeof toast === 'function') {
          toast('💰 +' + c.importe + ' R$ comisión de ' + c.piloto_apodo + ' en ' + c.establecimiento + ' (' + c.tipo + ')', 'ok');
        }
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora(mensajeVoz, true);
        }
      })
      .subscribe();
  }
  setInterval(iniciarEscuchaComisiones, 3000);
})();





