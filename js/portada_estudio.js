(function() {
  let ultimoEstado = null;

  function sincronizar() {
    const main = document.getElementById('app-main');
    const authCard = document.querySelector('.auth-card');
    const portadaVisible = Boolean(authCard && authCard.offsetParent !== null);
    const logueado = !portadaVisible && Boolean(main && !main.classList.contains('hidden'));
    if (logueado === ultimoEstado) return;
    ultimoEstado = logueado;

    document.body.classList.toggle('en-app', logueado);

    const btnSop = document.getElementById('btn-soporte-float');
    if (btnSop && btnSop.parentElement !== document.body) {
      document.body.appendChild(btnSop);
    }

    document.querySelectorAll('#rv-guias-portada, #rv-footer-guias, #rv-guias-seo').forEach(function(el) {
      if (logueado) el.remove();
    });

    document.querySelectorAll('a[href*="guias/"], h2, h3').forEach(function(el) {
      const esGuias = el.tagName === 'A' || /RUTAVOY Academy|Guías Oficiales/i.test(el.textContent || '');
      if (!esGuias) return;
      const caja = el.closest('section, footer, div');
      if (caja && caja !== document.body && !caja.closest('#app-main')) {
        caja.style.display = logueado ? 'none' : '';
      }
    });

    if (logueado || !authCard || !authCard.parentElement) return;

    const cont = authCard.parentElement;
    cont.classList.add('rv-portada-columna');
    authCard.id = 'rv-acceso-bloque';

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle && heroTitle.parentElement && !document.getElementById('rv-btn-ir-acceso')) {
      const cta = document.createElement('a');
      cta.id = 'rv-btn-ir-acceso';
      cta.href = '#rv-acceso-bloque';
      cta.textContent = 'Entrar o registrarse';
      heroTitle.parentElement.appendChild(cta);
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    sincronizar();
    const main = document.getElementById('app-main');
    if (main) {
      new MutationObserver(sincronizar).observe(main, { attributes: true, attributeFilter: ['class'] });
    }
  });
})();
(function rvMontarHeroCamionCompleto() {
  function aplicar() {
    const img = document.querySelector('img[src*="portada-rutavoy"]');
    if (!img || img.dataset.rvHeroListo) return;
    const h1 = document.querySelector('h1');
    if (!h1 || !h1.parentElement) return;
    const contenedor = h1.parentElement;
    if (contenedor.closest('#app-main')) return;
    img.dataset.rvHeroListo = '1';

    const cajaFoto = img.closest('figure, .hero-media, .portada-foto, div') || img;
    const wrapper = document.createElement('div');
    wrapper.className = 'rv-hero-foto-completa';

    const izq = document.createElement('div');
    izq.className = 'rv-hero-izq';

    const der = document.createElement('div');
    der.className = 'rv-hero-der';

    const nodosIzq = [];
    let cur = contenedor.firstElementChild;
    while (cur) {
      const sig = cur.nextElementSibling;
      if (cur === cajaFoto || cur.contains(img)) break;
      nodosIzq.push(cur);
      cur = sig;
    }
    if (!nodosIzq.length) return;

    contenedor.insertBefore(wrapper, nodosIzq[0]);
    nodosIzq.forEach(function(n) { izq.appendChild(n); });
    der.appendChild(cajaFoto === contenedor ? img : cajaFoto);
    wrapper.appendChild(izq);
    wrapper.appendChild(der);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', aplicar);
  } else {
    aplicar();
  }
})();
