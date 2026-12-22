(function () {
  function mostrarSelector() {
    if (document.getElementById("rt-modal-modo-juego")) return;
    const ov = document.createElement("div");
    ov.id = "rt-modal-modo-juego";
    ov.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.88);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;font:14px/1.4 Segoe UI,sans-serif;";
    ov.innerHTML =
      '<div style="width:430px;max-width:92vw;padding:22px;border-radius:16px;background:#0f172a;border:2px solid #facc15;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,.85);text-align:center;">' +
      '<div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;margin-bottom:4px;">RUTAVOY · Selección de servicio</div>' +
      '<h2 style="margin:0 0 8px;font-size:21px;color:#fde047;">¿Con qué juegas hoy?</h2>' +
      '<p style="margin:0 0 18px;font-size:12.5px;color:#cbd5e1;">Misma cuenta, mismo saldo R$ y mismos jugadores en ambas versiones.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
      '<button id="rt-pick-camion" type="button" style="padding:16px 12px;border-radius:12px;border:1.5px solid #38bdf8;background:#111c32;color:#f8fafc;cursor:pointer;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">🚛</div>' +
      '<div style="font-weight:900;font-size:15px;color:#38bdf8;">CAMIÓN</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:4px;">Cargas, mercancías y rutas largas</div>' +
      '</button>' +
      '<button id="rt-pick-taxi" type="button" style="padding:16px 12px;border-radius:12px;border:1.5px solid #facc15;background:#111c32;color:#f8fafc;cursor:pointer;text-align:center;">' +
      '<div style="font-size:28px;margin-bottom:6px;">🚕</div>' +
      '<div style="font-weight:900;font-size:15px;color:#fde047;">TAXI</div>' +
      '<div style="font-size:11px;color:#94a3b8;margin-top:4px;">Škoda Superb, paradas T y pasajeros</div>' +
      '</button>' +
      '</div></div>';

    ov.querySelector("#rt-pick-camion").onclick = () => { localStorage.setItem("rt_modo_activo", "camion"); if (/taxi\.html/.test(location.pathname)) { window.location.href = "index.html" + (new URLSearchParams(window.location.search).get("hud")==="1" ? "?hud=1&modo=camion" : "?modo=camion"); } else ov.remove(); };
    ov.querySelector("#rt-pick-taxi").onclick = () => { localStorage.setItem("rt_modo_activo", "taxi"); try { if (window.perfil && window.perfil.id) localStorage.setItem("rt_uid_taxi", window.perfil.id); } catch (_) {} window.location.href = "taxi.html" + (new URLSearchParams(window.location.search).get("hud")==="1" ? "?hud=1" : ""); };
    document.body.appendChild(ov);
  }

  let preguntado = false;
  setInterval(() => {
    const authOv = document.getElementById("auth-overlay");
    const authOculto = !!(authOv && (authOv.classList.contains("hidden") || authOv.style.display === "none"));
    const logueado = document.body.classList.contains("en-app") && authOculto;
    if (!logueado) {
      const modal = document.getElementById("rt-modal-modo-juego");
      if (modal) modal.remove();
      const btnTaxi = document.getElementById("rt-ir-taxi-btn");
      if (btnTaxi) btnTaxi.remove();
      return;
    }

    if (!document.getElementById("rt-ir-taxi-btn")) {
      const btn = document.createElement("button");
      btn.id = "rt-ir-taxi-btn";
      btn.type = "button";
      btn.textContent = "🚕 Modo TAXI";
      btn.style.cssText = "position:fixed;top:46px;right:14px;z-index:2147483645;padding:5px 10px;border-radius:8px;border:1.5px solid #facc15;background:#0f172a;color:#fde047;font:800 11px Segoe UI,sans-serif;cursor:pointer;";
      btn.onclick = () => { localStorage.setItem("rt_modo_activo", "taxi"); try { if (window.perfil && window.perfil.id) localStorage.setItem("rt_uid_taxi", window.perfil.id); } catch (_) {} window.location.href = "taxi.html" + (new URLSearchParams(window.location.search).get("hud")==="1" ? "?hud=1" : ""); };
      document.body.appendChild(btn);
    }

    if (!preguntado) {
      preguntado = true;
      const modoParam = new URLSearchParams(window.location.search).get("modo");
      if (modoParam === "camion") {
        localStorage.setItem("rt_modo_activo", "camion");
        return;
      }
if (!/taxi\.html/.test(location.pathname) || new URLSearchParams(window.location.search).get("hud")==="1") mostrarSelector();
    }
  }, 500);
})();
