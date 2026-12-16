(function() {
  const GUIAS = [
    ['/guias/como-instalar-telemetria-ets2-gps-vivo.html', 'Instalación de telemetría ETS2 y GPS en vivo'],
    ['/guias/comprar-empresas-gasolineras-talleres-ets2.html', 'Empresas, gasolineras, talleres y puertos'],
    ['/guias/copiloto-ia-voz-manos-libres-ets2.html', 'Copiloto por voz manos libres en cabina'],
    ['/guias/crear-gestionar-vtc-euro-truck-simulator-2.html', 'Crear y gestionar una VTC con caja común'],
    ['/guias/economia-virtual-euro-truck-simulator-2.html', 'Economía virtual y tarifas por kilómetro'],
    ['/guias/guante-blanco-racha-limpia-conduccion-realista-ets2.html', 'Conducción realista y límite de 92 km/h'],
    ['/guias/miradores-postales-pasaporte-europeo-ets2.html', 'Miradores, postales y pasaporte europeo'],
    ['/guias/radio-cb-canal-19-multijugador-ets2.html', 'Radio CB Canal 19 en directo'],
    ['/guias/rutavoy-euro-truck-simulator-2-american-truck-simulator.html', 'RUTAVOY en ETS2 y American Truck Simulator'],
    ['/guias/supervivencia-camionero-fatiga-gasoil-talleres-ets2.html', 'Gasoil real y mantenimiento en taller']
  ];

  function asegurarSoporteEnBody() {
    const btn = document.getElementById('btn-soporte-float');
    if (btn && btn.parentElement !== document.body) {
      document.body.appendChild(btn);
    }
  }

  function sincronizarVista() {
    asegurarSoporteEnBody();
    const main = document.getElementById('app-main');
    const logueado = Boolean(main && !main.classList.contains('hidden'));
    document.body.classList.toggle('en-app', logueado);
    if (logueado) return;

    const authCard = document.querySelector('.auth-card');
    const cont = authCard ? authCard.parentElement : null;
    if (cont) {
      cont.classList.add('rv-portada-columna');
    }
    if (authCard && !authCard.id) {
      authCard.id = 'rv-acceso-bloque';
    }

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle && !document.getElementById('rv-btn-ir-acceso') && heroTitle.parentElement) {
      const cta = document.createElement('a');
      cta.id = 'rv-btn-ir-acceso';
      cta.href = '#rv-acceso-bloque';
      cta.textContent = 'Entrar o registrarse';
      heroTitle.parentElement.appendChild(cta);
    }

    if (cont && !document.getElementById('rv-guias-portada')) {
      const sec = document.createElement('section');
      sec.id = 'rv-guias-portada';
      sec.innerHTML =
        '<h3>Guías y documentación de RUTAVOY</h3>' +
        '<div class="rv-guias-lista">' +
        GUIAS.map(function(g) { return '<a href="' + g[0] + '">' + g[1] + '</a>'; }).join('') +
        '</div>';
      cont.appendChild(sec);
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    sincronizarVista();
    const main = document.getElementById('app-main');
    if (main) {
      new MutationObserver(sincronizarVista).observe(main, { attributes: true, attributeFilter: ['class', 'style'] });
    }
  });
})();
