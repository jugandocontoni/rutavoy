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

  function aplicar() {
    const btnSop = document.getElementById('btn-soporte-float');
    if (btnSop) {
      if (btnSop.parentElement !== document.body) document.body.appendChild(btnSop);
      btnSop.style.setProperty('position', 'fixed', 'important');
      btnSop.style.setProperty('right', '16px', 'important');
      btnSop.style.setProperty('bottom', '14px', 'important');
      btnSop.style.setProperty('top', 'auto', 'important');
      btnSop.style.setProperty('left', 'auto', 'important');
      btnSop.style.setProperty('z-index', '99995', 'important');
      btnSop.style.setProperty('display', 'inline-flex', 'important');
      btnSop.style.setProperty('visibility', 'visible', 'important');
      btnSop.style.setProperty('opacity', '1', 'important');
    }

    const main = document.getElementById('app-main');
    const logueado = Boolean(main && !main.classList.contains('hidden'));
    document.body.classList.toggle('en-app', logueado);

    const gPrev = document.getElementById('rv-guias-portada');
    if (logueado) {
      if (gPrev) gPrev.style.setProperty('display', 'none', 'important');
      return;
    }

    const authCard = document.querySelector('.auth-card');
    const cont = authCard ? authCard.parentElement : null;
    if (cont) {
      cont.style.setProperty('display', 'flex', 'important');
      cont.style.setProperty('flex-direction', 'column', 'important');
      cont.style.setProperty('align-items', 'stretch', 'important');
      cont.style.setProperty('width', 'calc(100% - 32px)', 'important');
      cont.style.setProperty('max-width', '760px', 'important');
      cont.style.setProperty('margin', '24px auto 72px', 'important');
      cont.style.setProperty('gap', '20px', 'important');
    }

    if (authCard) {
      authCard.id = 'rv-acceso-bloque';
      authCard.style.setProperty('width', '100%', 'important');
      authCard.style.setProperty('max-width', '100%', 'important');
      authCard.style.setProperty('order', '2', 'important');
    }

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle && heroTitle.parentElement && !document.getElementById('rv-btn-ir-acceso')) {
      const cta = document.createElement('a');
      cta.id = 'rv-btn-ir-acceso';
      cta.href = '#rv-acceso-bloque';
      cta.textContent = 'Entrar o registrarse';
      cta.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;margin:14px 0 6px;padding:12px 22px;border-radius:8px;background:#e2a03f;color:#0e1015;font-weight:800;font-size:14px;text-decoration:none;border:1px solid #c98828;width:fit-content';
      heroTitle.parentElement.appendChild(cta);
    }

    if (cont && !gPrev) {
      const sec = document.createElement('section');
      sec.id = 'rv-guias-portada';
      sec.style.cssText = 'order:3;display:block;width:100%;max-width:760px;padding:20px 22px;background:rgba(15,19,26,0.94);border:1px solid rgba(255,255,255,0.12);border-radius:12px';
      sec.innerHTML =
        '<h3 style="margin:0 0 12px;font-size:12px;text-transform:uppercase;letter-spacing:0.09em;color:#9ca3af">Guías y documentación de RUTAVOY</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:6px 18px">' +
        GUIAS.map(function(g) {
          return '<a href="' + g[0] + '" style="display:block;color:#7dd3fc;text-decoration:none;font-size:13px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.07)">' + g[1] + '</a>';
        }).join('') +
        '</div>';
      cont.appendChild(sec);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', aplicar);
  } else {
    aplicar();
  }
  const main = document.getElementById('app-main');
  if (main) {
    new MutationObserver(aplicar).observe(main, { attributes: true, attributeFilter: ['class', 'style'] });
  }
})();
