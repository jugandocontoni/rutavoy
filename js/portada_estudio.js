(function() {
  function sincronizar() {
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
    const authCard = document.querySelector('.auth-card');
    const portadaVisible = Boolean(authCard && authCard.offsetParent !== null);
    const logueado = !portadaVisible && Boolean(main && !main.classList.contains('hidden'));
    document.body.classList.toggle('en-app', logueado);

    document.querySelectorAll('#rv-guias-portada, #rv-footer-guias, #rv-guias-seo').forEach(function(el) {
      if (logueado) el.remove();
    });

    document.querySelectorAll('a[href*="guias/"]').forEach(function(a) {
      const caja = a.closest('section, footer, div');
      if (caja && caja !== document.body && !caja.closest('#app-main')) {
        if (logueado) {
          caja.style.setProperty('display', 'none', 'important');
        } else {
          caja.style.removeProperty('display');
        }
      }
    });

    document.querySelectorAll('h2, h3').forEach(function(h) {
      if (/RUTAVOY Academy|Guías Oficiales/i.test(h.textContent || '')) {
        const contGuias = h.closest('section, footer, div');
        if (contGuias && contGuias !== document.body && !contGuias.closest('#app-main')) {
          if (logueado) contGuias.style.setProperty('display', 'none', 'important');
          else contGuias.style.removeProperty('display');
        }
      }
    });
    if (logueado || !authCard || !authCard.parentElement) return;

    const cont = authCard.parentElement;
    cont.style.setProperty('display', 'flex', 'important');
    cont.style.setProperty('flex-direction', 'column', 'important');
    cont.style.setProperty('align-items', 'stretch', 'important');
    cont.style.setProperty('width', 'calc(100% - 32px)', 'important');
    cont.style.setProperty('max-width', '760px', 'important');
    cont.style.setProperty('margin', '24px auto 72px', 'important');
    cont.style.setProperty('gap', '20px', 'important');

    authCard.id = 'rv-acceso-bloque';
    authCard.style.setProperty('width', '100%', 'important');
    authCard.style.setProperty('max-width', '100%', 'important');
    authCard.style.setProperty('order', '2', 'important');

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle && heroTitle.parentElement && !document.getElementById('rv-btn-ir-acceso')) {
      const cta = document.createElement('a');
      cta.id = 'rv-btn-ir-acceso';
      cta.href = '#rv-acceso-bloque';
      cta.textContent = 'Entrar o registrarse';
      cta.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;margin:14px 0 6px;padding:12px 22px;border-radius:8px;background:#e2a03f;color:#0e1015;font-weight:800;font-size:14px;text-decoration:none;border:1px solid #c98828;width:fit-content';
      heroTitle.parentElement.appendChild(cta);
    }
  }

  sincronizar();
  document.addEventListener('DOMContentLoaded', sincronizar);
  window.addEventListener('load', sincronizar);
  new MutationObserver(sincronizar).observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ['class', 'style']
  });
})();

