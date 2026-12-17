(function() {
  function hablarCorto(texto) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES';
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function montar() {
    if (document.getElementById('rv-portada-viva')) return;
    const ref = document.querySelector('.rv-preview-mapa') || document.getElementById('rv-acceso-bloque');
    if (!ref || !ref.parentElement) return;

    const caja = document.createElement('section');
    caja.id = 'rv-portada-viva';
    caja.className = 'rv-portada-viva rv-solo-portada';
    caja.setAttribute('aria-label', 'Actividad en directo y prueba del copiloto');

    const pulso = document.createElement('div');
    pulso.id = 'rv-pv-pulso';
    pulso.className = 'rv-pv-pulso';
    pulso.textContent = 'Cargando pulso en directo de carreteras ETS2...';

    const tit = document.createElement('div');
    tit.className = 'rv-pv-tit';
    tit.textContent = 'Prueba al copiloto por voz antes de entrar:';

    const fila = document.createElement('div');
    fila.className = 'rv-pv-chips';

    const resp = document.createElement('div');
    resp.id = 'rv-pv-resp';
    resp.className = 'rv-pv-resp';
    resp.textContent = 'Pulsa una pregunta para escuchar la respuesta en cabina.';

    const preguntas = [
      {
        label: '¿Dónde pagan más?',
        fn: function() {
          const top = typeof window.rtNodosDemandaAlta === 'function' ? window.rtNodosDemandaAlta() : [];
          if (top.length) {
            return 'Destinos con demanda alta esta hora: ' + top.map(function(n) { return n.nombre; }).join(', ') + '.';
          }
          return 'Cada hora rotan cinco destinos con demanda alta en el mapa para que siempre haya rutas calientes.';
        }
      },
      {
        label: '¿Cuánto cuesta entrar?',
        fn: function() {
          return 'Cero euros. RUTAVOY es cien por cien gratis desde el primer kilómetro, con cualquier camión disponible cobrando el cien por cien.';
        }
      },
      {
        label: '¿Cómo conecto ETS2?',
        fn: function() {
          return 'Crea tu licencia en diez segundos, descarga el instalador automático y abre Euro Truck Simulator 2. El GPS y el gasoil se sincronizan solos.';
        }
      }
    ];

    preguntas.forEach(function(item) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rv-pv-chip';
      b.textContent = item.label;
      b.onclick = function() {
        const txt = item.fn();
        resp.textContent = txt;
        hablarCorto(txt);
      };
      fila.appendChild(b);
    });

    caja.appendChild(pulso);
    caja.appendChild(tit);
    caja.appendChild(fila);
    caja.appendChild(resp);
    if (ref.classList.contains("rv-preview-mapa")) { ref.insertAdjacentElement("afterend", caja); } else { ref.parentElement.insertBefore(caja, ref); }

    actualizarPulso();
  }

  async function actualizarPulso() {
    const el = document.getElementById('rv-pv-pulso');
    if (!el) return;
    let activos = 0;
    try {
      if (typeof sb !== 'undefined' && sb) {
        const corte = new Date(Date.now() - 90000).toISOString();
        const { count } = await sb.from('rt_radar').select('piloto_id', { count: 'exact', head: true }).gt('actualizado_at', corte);
        activos = Number(count || 0);
      }
    } catch (_) {}
    const top = typeof window.rtNodosDemandaAlta === 'function' ? window.rtNodosDemandaAlta() : [];
    const parte1 = activos > 0
      ? activos + (activos === 1 ? ' piloto en ruta ahora' : ' pilotos en ruta ahora')
      : '+1.600 nodos reales listos en ETS2';
    const parte2 = top.length
      ? 'Demanda alta esta hora: ' + top.slice(0, 3).map(function(n) { return n.nombre; }).join(' · ')
      : '100% gratis desde el primer kilómetro · Copiloto IA y Radio CB 19';
    el.textContent = parte1 + '  ·  ' + parte2;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', montar);
  } else {
    montar();
  }
})();