/* ===== MÓDULO RUTAVOY v4 (REPOSTAJE AUTOMÁTICO Y CONTROLES DE MAPA) ===== */
(function() {
  window.rtVozActiva = localStorage.getItem('rt_voz_gps') !== '0';
  let ultimoAvisoVoz = 0;

  window.rtHablarAhora = function(texto, forzar) {
    if (!window.rtVozActiva && !forzar) return;
    if (!forzar && Date.now() - ultimoAvisoVoz < 40000) return;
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
  };

  function initControlesMapa() {
    const btnSeguir = Array.from(document.querySelectorAll('button')).find(b => (b.textContent || '').includes('Seguir mi camión'));
    const barra = btnSeguir ? btnSeguir.parentElement : document.querySelector('.map-filters');
    if (!barra) return;

    if (!document.getElementById('btn-toggle-voz')) {
      const bVoz = document.createElement('button');
      bVoz.id = 'btn-toggle-voz';
      bVoz.type = 'button';
      bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
      bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
      bVoz.onclick = function() {
        window.rtVozActiva = !window.rtVozActiva;
        localStorage.setItem('rt_voz_gps', window.rtVozActiva ? '1' : '0');
        bVoz.className = 'btn btn-sm ' + (window.rtVozActiva ? 'btn-cyan' : 'btn-dark');
        bVoz.innerHTML = window.rtVozActiva ? '🔊 Voz GPS: ON' : '🔇 Voz GPS: OFF';
        if (window.rtVozActiva) {
          window.rtHablarAhora('Asistente de voz GPS activado. Buena ruta conductor.', true);
          toast('🔊 Voz GPS activada', 'ok');
        } else {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          toast('🔇 Voz GPS silenciada', 'info');
        }
      };
      barra.appendChild(bVoz);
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
        setTimeout(function() { if (typeof map !== 'undefined' && map) map.invalidateSize(); }, 150);
      };
      barra.appendChild(bFull);
    }
  }

  let litrosYaCobrados = 0;
  let ultimoHitoKmVoz = 999999;

  async function procesarRepostajeYHitos() {
    if (!perfil || !sb || typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return;

    const litros = Number(ultimaTelemetria.litros_repostados || 0);
    const vel = Number(ultimaTelemetria.vel_kmh ?? ultimaTelemetria.vel ?? 0);
    if (litros === 0) litrosYaCobrados = 0;
    else if (litros > 1 && litros > litrosYaCobrados && vel > 5) {
      const aCobrar = Number((litros - litrosYaCobrados).toFixed(2));
      litrosYaCobrados = litros;
      const { data, error } = await sb.rpc('rt_registrar_repostaje', { p_litros: aCobrar, p_x: ultimaTelemetria.x, p_y: ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0 });
      if (!error && data && data.ok) {
        toast('⛽ Repostaje: ' + aCobrar + ' L (-' + data.coste + ' ' + M() + ')', 'warn');
        window.rtHablarAhora('Repostaje completado.', true);
        if (typeof cargarPerfil === 'function') await cargarPerfil();
      }
    }

    if (ultimaTelemetria.viaje_activo && typeof destinoManualCod !== 'undefined' && destinoManualCod && typeof nodosMap !== 'undefined' && nodosMap[destinoManualCod]) {
      const dest = nodosMap[destinoManualCod];
      if (ultimaTelemetria.x != null && dest.x != null && typeof distKmEts === 'function') {
        const distRestante = Math.round(distKmEts(ultimaTelemetria.x, ultimaTelemetria.z ?? ultimaTelemetria.y ?? 0, dest.x, dest.y));
        if (distRestante <= 50 && ultimoHitoKmVoz > 50) { ultimoHitoKmVoz = 50; window.rtHablarAhora('Quedan cincuenta kilómetros para ' + (dest.nombre || destinoManualCod), true); }
        else if (distRestante <= 15 && ultimoHitoKmVoz > 15) { ultimoHitoKmVoz = 15; window.rtHablarAhora('Llegando a ' + (dest.nombre || destinoManualCod) + '. Prepara la descarga.', true); }
      }
    } else {
      ultimoHitoKmVoz = 999999;
    }
  }

  setInterval(function() { initControlesMapa(); procesarRepostajeYHitos(); }, 2500);
})();
