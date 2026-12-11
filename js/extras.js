
/* ===== ALERTAS DE VOZ (<40%) + TIENDA EN ÁREAS Y GASOLINERAS ===== */
(function() {
  window.consumirEnArea = async function(codNodo, tipo) {
    if (!perfil || !sb) return;
    const { data, error } = await sb.rpc('rt_consumir_area', { p_nodo_codigo: codNodo, p_tipo: tipo });
    if (error) return toast(error.message, 'err');
    const txt = { cafe: 'Café tomado', comida: 'Menú completado', descanso: 'Descanso completado' };
    toast('✅ ' + (txt[tipo] || 'Listo') + ' (-' + data.coste + ' ' + M() + ')', 'ok');
    if (window.rtHablarAhora) window.rtHablarAhora((txt[tipo] || 'Servicio completado') + '. Ya estás listo para continuar la ruta.', true);
    if (typeof cargarPerfil === 'function') await cargarPerfil();
  };

  setInterval(function() {
    // 1. Inyectar botones de Café / Comida / Dormir en fichas de Áreas, Gasolineras y Bases
    const body = document.getElementById('ficha-nodo-body');
    if (body && !body.querySelector('#box-servicios-area')) {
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
    }

    // 2. Alertas por voz si Energía, Hambre o Sed bajan del 40%
    if (!perfil || !window.rtVozActiva) return;
    const e = Number(perfil.energia ?? 100);
    const h = Number(perfil.hambre ?? 100);
    const s = Number(perfil.sed ?? 100);

    if (e < 40) {
      window.rtHablarAhora('tienes el nivel de energía al ' + Math.round(e) + ' por ciento. Debes parar a descansar en un área de servicio.', false);
    } else if (s < 40) {
      window.rtHablarAhora('tienes la hidratación al ' + Math.round(s) + ' por ciento. Para en una gasolinera o área para beber algo.', false);
    } else if (h < 40) {
      window.rtHablarAhora('tienes el hambre al ' + Math.round(h) + ' por ciento. Haz una parada en un área de descanso para comer.', false);
    }
  }, 2500);
})();
