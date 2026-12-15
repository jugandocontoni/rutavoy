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

        const nomEstacion = gasCercana ? gasCercana.nombre : 'Estación de Servicio';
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

/* ===== REPARACIÓN AUTOMÁTICA EN TALLERES (T) CON COMISIÓN AL DUEÑO (OTRO USUARIO) ===== */
(function() {
  let prevDanoCamion = null;
  let procesandoTaller = false;

  async function comprobarReparacionTaller() {
    if (procesandoTaller || typeof perfil === 'undefined' || !perfil || typeof sb === 'undefined') return;
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || !ultimaTelemetria.conectado) return;

    const danoAct = Number(ultimaTelemetria.dano_camion);
    if (isNaN(danoAct)) return;

    if (prevDanoCamion === null) {
      prevDanoCamion = danoAct;
      return;
    }

    const danoReparado = Math.round((prevDanoCamion - danoAct) * 10) / 10;
    prevDanoCamion = danoAct;

    // Si el daño del camión baja al menos un 1.5% (reparación en taller ETS2)
    if ((danoReparado >= 0.2 && danoAct <= 1.0) || (Number(ultimaTelemetria.puntos_reparados || 0) > 0 && danoAct <= 1.0 && prevDanoCamion > 0.1)) { const pctFinalRep = Math.max(0.5, danoReparado || Number(ultimaTelemetria.puntos_reparados || 1));
      procesandoTaller = true;
      try {
        const px = Number(ultimaTelemetria.x), pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
        let tallerCercano = null, minD = 3.5;
        if (Array.isArray(nodosCache) && typeof distKmEts === 'function' && !isNaN(px) && !isNaN(pz)) {
          for (let i = 0; i < nodosCache.length; i++) {
            const n = nodosCache[i];
            if (String(n.cat || '').toUpperCase() === 'TALLER' && n.x != null) {
              const d = distKmEts(px, pz, Number(n.x), Number(n.y));
              if (d < minD) { minD = d; tallerCercano = n; }
            }
          }
        }

        const esPropio = tallerCercano && tallerCercano.dueno_id === perfil.id;
        const costeRep = Math.max(50, Math.round(pctFinalRep * 35));
        const nuevoSaldo = Math.max(0, Number(perfil.saldo || 0) - costeRep);

        await sb.from('rt_pilotos').update({ saldo: nuevoSaldo, desgaste_acum: 0 }).eq('id', perfil.id);
        perfil.saldo = nuevoSaldo;
        if (document.getElementById('ui-saldo')) {
          document.getElementById('ui-saldo').textContent = nuevoSaldo.toLocaleString('es-ES') + ' ' + (typeof M === 'function' ? M() : 'R$');
        }

        let msgExtra = '';
        if (tallerCercano && tallerCercano.dueno_id && !esPropio) {
          const comisionDueno = Math.max(10, Math.round(costeRep * 0.40));
          const { data: dueno } = await sb.from('rt_pilotos').select('saldo').eq('id', tallerCercano.dueno_id).maybeSingle();
          if (dueno) {
            await sb.from('rt_pilotos').update({ saldo: Number(dueno.saldo || 0) + comisionDueno }).eq('id', tallerCercano.dueno_id);
          }
          msgExtra = ' (+' + comisionDueno + ' R$ al dueño del taller)'; await sb.from('rt_comisiones_log').insert({ dueno_id: tallerCercano.dueno_id, piloto_apodo: perfil.apodo || 'Un piloto', tipo: 'TALLER', establecimiento: tallerCercano.nombre || 'Taller', detalle: danoReparado + '% de daño reparado', importe: comisionDueno });
        }

        const nomTaller = tallerCercano ? tallerCercano.nombre : 'Taller Mecánico';
        if (typeof toast === 'function') {
          toast('🔧 Reparación (' + danoReparado + '%) en ' + nomTaller + ' (-' + costeRep + ' R$)' + msgExtra, 'info');
        }
        if (typeof window.rtHablarAhora === 'function') {
          window.rtHablarAhora('Reparación completada en ' + nomTaller + '. Coste: ' + costeRep + ' créditos.', true);
        }
      } catch (_) {
      } finally {
        setTimeout(function() { procesandoTaller = false; }, 5000);
      }
    }
  }

  setInterval(comprobarReparacionTaller, 2500);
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

