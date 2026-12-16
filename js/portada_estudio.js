(function() {
  const GUIAS = [
    ['guias/como-instalar-telemetria-ets2-gps-vivo.html', 'Instalación de telemetría ETS2 y GPS en vivo'],
    ['guias/comprar-empresas-gasolineras-talleres-ets2.html', 'Empresas, gasolineras, talleres y puertos'],
    ['guias/copiloto-ia-voz-manos-libres-ets2.html', 'Copiloto por voz manos libres en cabina'],
    ['guias/crear-gestionar-vtc-euro-truck-simulator-2.html', 'Crear y gestionar una VTC con caja común'],
    ['guias/economia-virtual-euro-truck-simulator-2.html', 'Economía virtual y tarifas por kilómetro'],
    ['guias/guante-blanco-racha-limpia-conduccion-realista-ets2.html', 'Conducción realista y límite de 92 km/h'],
    ['guias/miradores-postales-pasaporte-europeo-ets2.html', 'Miradores, postales y pasaporte europeo'],
    ['guias/radio-cb-canal-19-multijugador-ets2.html', 'Radio CB Canal 19 en directo'],
    ['guias/rutavoy-euro-truck-simulator-2-american-truck-simulator.html', 'RUTAVOY en ETS2 y American Truck Simulator'],
    ['guias/supervivencia-camionero-fatiga-gasoil-talleres-ets2.html', 'Gasoil real y mantenimiento en taller']
  ];

  function limpiarEmojisDecorativos(str) {
    return String(str || '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/\s{2,}/g, ' ').trim();
  }

  function actualizarEstadoApp() {
    const main = document.getElementById('app-main');
    const dentro = Boolean(main && !main.classList.contains('hidden') && main.offsetParent !== null);
    document.body.classList.toggle('en-app', dentro);
  }

  function pulirPortada() {
    actualizarEstadoApp();
    if (document.body.classList.contains('en-app')) return;

    document.querySelectorAll('div, p, small, span, li').forEach(function(el) {
      if (el.children.length > 3) return;
      const t = el.textContent || '';
      if (/modo alquiler|Pase\s*VIP|mantengas la suscripci/i.test(t) && t.length < 420) {
        el.textContent = 'Acceso gratuito desde el primer kilómetro: conduce cualquier camión de ETS2 y cobra el 100% de cada entrega, sin suscripciones ni límite de viajes.';
      }
    });

    document.querySelectorAll('button, .pill, .tag, .badge, h1, h2').forEach(function(el) {
      if (el.children.length > 0) return;
      const limpio = limpiarEmojisDecorativos(el.textContent);
      if (limpio && limpio !== el.textContent.trim()) {
        el.textContent = limpio;
      }
    });

    const h1 = document.querySelector('h1');
    if (h1 && !document.getElementById('rv-banda-metricas') && h1.parentElement) {
      const banda = document.createElement('div');
      banda.id = 'rv-banda-metricas';
      banda.innerHTML =
        '<div><strong>1.600+</strong><span>Empresas, talleres y gasolineras</span></div>' +
        '<div><strong>100%</strong><span>Tarifa base gratis desde el día 1</span></div>' +
        '<div><strong>+20%</strong><span>En destinos de otros jugadores</span></div>' +
        '<div><strong>CB 19</strong><span>Radio y copiloto por voz</span></div>';
      h1.parentElement.insertBefore(banda, h1.nextSibling ? h1.nextSibling.nextSibling : null);
    }

    if (!document.getElementById('rv-footer-guias')) {
      const foot = document.createElement('footer');
      foot.id = 'rv-footer-guias';
      foot.innerHTML =
        '<h3>Documentación y guías técnicas</h3>' +
        '<div class="rv-guias-grid">' +
        GUIAS.map(function(g) { return '<a href="' + g[0] + '">' + g[1] + '</a>'; }).join('') +
        '</div>';
          const authCard = document.querySelector('.auth-card');
    if (authCard && authCard.parentElement) {
      authCard.parentElement.classList.add('rv-bloque-unico');
    }
    const _cont = (authCard && authCard.parentElement) || document.body;
    _cont.appendChild(foot);
    }
  }

  document.addEventListener('DOMContentLoaded', pulirPortada);
  function vigilarLogin() {
    const main = document.getElementById('app-main');
    if (!main) return;
    const limpiarSiLogueado = function() {
      const logueado = !main.classList.contains('hidden');
      document.body.classList.toggle('en-app', logueado);
      if (logueado) {
        const fg = document.getElementById('rv-footer-guias');
        const bm = document.getElementById('rv-banda-metricas');
        if (fg) fg.remove(); document.querySelectorAll('a[href*="/guias/"]').forEach(function(a) { const p = a.closest('section, footer, div'); if (p && !p.closest('#app-main')) p.style.display = 'none'; });
        if (bm) bm.remove();
      }
    };
    limpiarSiLogueado();
    new MutationObserver(limpiarSiLogueado).observe(main, { attributes: true, attributeFilter: ['class', 'style'] });
  }
  document.addEventListener('DOMContentLoaded', vigilarLogin);
  window.addEventListener('load', pulirPortada);
})();





