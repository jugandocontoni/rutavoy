/* ===== MÓDULO SUPERVIVENCIA, VOZ GPS Y PANTALLA COMPLETA v2 ===== */
(function() {
  let litrosYaCobrados = 0;
  let ultimoAvisoVoz = 0;
  let kmRealesUltimoDesgaste = 0;
  let vozActiva = localStorage.getItem('rt_voz_gps') !== '0';
  let ultimoHitoKmVoz = 999999;

  function hablarAhora(texto, forzar) {
    if (!vozActiva && !forzar) return;
    if (!forzar && Date.now() - ultimoAvisoVoz < 45000) return;
    ultimoAvisoVoz = Date.now();
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-ES';
        u.rate = 1.03;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  // Botones flotantes en la barra de filtros del mapa: Voz GPS y Pantalla Completa
  function initControlesMapa() {
    const filtros = document.querySelector('.map-filters');
    if (!filtros) return;

    if (!document.getElementById('btn-toggle-voz')) {
      const bVoz = document.createElement('button');
      bVoz.id = 'btn-toggle-voz';
      bVoz.type = 'button';
      bVoz.className = 'btn btn-sm ' + (vozActiva ? 'btn-cyan' : 'btn-dark');
      bVoz.innerHTML = vozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
      bVoz.onclick = function() {
        vozActiva = !vozActiva;
        localStorage.setItem('rt_voz_gps', vozActiva ? '1' : '0');
        bVoz.className = 'btn btn-sm ' + (vozActiva ? 'btn-cyan' : 'btn-dark');
        bVoz.innerHTML = vozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
        if (vozActiva) {
          hablarAhora('Asistente de voz GPS activado. Buena ruta conductor.', true);
          toast('🔊 Voz GPS activada', 'ok');
        } else {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          toast('🔇 Voz GPS silenciada', 'info');
        }
      };
      filtros.appendChild(bVoz);
    }

    if (!document.getElementById('btn-pc-fullscreen')) {
      const bFull = document.createElement('button');
      bFull.id = 'btn-pc-fullscreen';
      bFull.type = 'button';
      bFull.className = 'btn btn-dark btn-sm';
      bFull.innerHTML = '⛶ Ampliar mapa';
      bFull.onclick = function() {
        const activo = document.body.classList.toggle('pc-mapa-full');
        bFull.innerHTML = activo ? '🗗 Salir pantalla completa' : '⛶ Ampliar mapa';
        setTimeout(function() {
          if (typeof map !== 'undefined' && map) map.invalidateSize();
        }, 150);
      };
      filtros.appendChild(bFull);
    }
  }

  // Indicadores de Energía, Hambre y Sed
  function initBarrasSupervivencia() {
    const header = document.querySelector('header');
    if (!header || document.getElementById('pill-supervivencia')) return;
    const pill = document.createElement('div');
    pill.id = 'pill-supervivencia';
    pill.className = 'pill';
    pill.title = 'Energía, Hambre y Sed (Recarga en Áreas y Gasolineras)';
    pill.innerHTML = '⚡ <b id="ui-energia">100%</b> | 🍔 <b id="ui-hambre">100%</b> | 💧 <b id="ui-sed">100%</b>';
    const btnVip = document.getElementById('btn-abrir-vip');
    if (btnVip) header.insertBefore(pill, btnVip);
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
    if (elE) { elE.textContent = e + '%'; elE.style.color = e < 30 ? 'var(--red)' : 'var(--green)'; }
    if (elH) { elH.textContent = h + '%'; elH.style.color = h < 30 ? 'var(--red)' : 'var(--green)'; }
    if (elS) { elS.textContent = s + '%'; elS.style.color = s < 30 ? 'var(--red)' : 'var(--green)'; }
  }

  // Desgaste real multiplicando por escala x19 de ETS2 (cada 20 km reales)
  async function procesarDesgasteYGuiadoVoz() {
    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;
    const kmBrutos = Number(ultimaTelemetria.km_viaje || 0);
    const kmReales = kmBrutos * 19;

    if (kmReales <= 0 || kmReales < kmRealesUltimoDesgaste) {
      kmRealesUltimoDesgaste = kmReales;
      ultimoHitoKmVoz = 999999;
      return;
    }

    const deltaKmReales = kmReales - kmRealesUltimoDesgaste;
    if (deltaKmReales >= 20) {
      kmRealesUltimoDesgaste = kmReales;
      // Baja aprox. 1% de energía cada 12 km, hambre cada 10 km, sed cada 8 km
      perfil.energia = Math.max(0, Number(perfil.energia ?? 100) - (deltaKmReales * 0.08));
      perfil.hambre = Math.max(0, Number(perfil.hambre ?? 100) - (deltaKmReales * 0.10));
      perfil.sed = Math.max(0, Number(perfil.sed ?? 100) - (deltaKmReales * 0.13));
      actualizarUISupervivencia();

      await sb.rpc('rt_actualizar_estado_piloto', {
        p_energia: perfil.energia,
        p_hambre: perfil.hambre,
        p_sed: perfil.sed
      });

      if (perfil.energia < 25) hablarAhora('Atención conductor, nivel de fatiga elevado. Busca un área de servicio para descansar.', false);
      else if (perfil.sed < 25) hablarAhora('Nivel de hidratación bajo. Para en una gasolinera para beber algo.', false);
      else if (perfil.hambre < 25) hablarAhora('Tienes hambre. Haz una parada en un área de descanso para comer.', false);
    }

    // Avisos por voz del GPS según distancia al destino fijado
    if (ultimaTelemetria.viaje_activo && typeof destinoManualCod !== 'undefined' && destinoManualCod && typeof nodosMap !== 'undefined' && nodosMap[destinoManualCod]) {
      const dest = nodosMap[destinoManualCod];
      if (ultimaTelemetria.x != null && dest.x != null) {
        const distRestante = Math.round(distKmEts(ultimaTelemetria.x, ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0, dest.x, dest.y));
        if (distRestante <= 50 && ultimoHitoKmVoz > 50) {
          ultimoHitoKmVoz = 50;
          hablarAhora('Te acercas a ' + (dest.nombre || destinoManualCod) + '. Quedan cincuenta kilómetros para el destino.', true);
        } else if (distRestante <= 15 && ultimoHitoKmVoz > 15) {
          ultimoHitoKmVoz = 15;
          hablarAhora('Estás llegando a ' + (dest.nombre || destinoManualCod) + '. Prepara la maniobra de descarga.', true);
        }
      }
    }
  }

  // Verificar si la caja de Entrega Cobrada salió vacía por algún motivo
  function revisarCajaCobro() {
    const box = document.getElementById('cobro-log');
    const msg = document.getElementById('cobro-msg');
    if (box && !box.classList.contains('hidden') && msg && !msg.textContent.trim()) {
      msg.textContent = '⚠️ El viaje terminó pero no cumplió los requisitos mínimos de pago (ej. distancia menor a ' + (CFG.min_km_bono || 25) + ' km o carga cancelada).';
    }
  }

  setInterval(function() {
    initControlesMapa();
    actualizarUISupervivencia();
    procesarDesgasteYGuiadoVoz();
    revisarCajaCobro();
  }, 2000);
})();
