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
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px;">' +
      '<button id="rt-audio-camion" type="button" style="padding:9px;border-radius:10px;border:1px solid #38bdf8;background:#0b1e33;color:#7dd3fc;font-weight:800;cursor:pointer;">🔊 Cómo funciona el camión</button>' +
      '<button id="rt-audio-taxi" type="button" style="padding:9px;border-radius:10px;border:1px solid #facc15;background:#2a2103;color:#fde047;font-weight:800;cursor:pointer;">🔊 Cómo funciona el taxi</button>' +
      '</div></div>';

    ov.querySelector("#rt-pick-camion").onclick = () => { localStorage.setItem("rt_modo_activo", "camion"); if (/taxi\.html/.test(location.pathname)) { window.location.href = "index.html" + (new URLSearchParams(window.location.search).get("hud")==="1" ? "?hud=1&modo=camion" : "?modo=camion"); } else ov.remove(); };
    ov.querySelector("#rt-pick-taxi").onclick = () => { localStorage.setItem("rt_modo_activo", "taxi"); try { if (window.perfil && window.perfil.id) localStorage.setItem("rt_uid_taxi", window.perfil.id); } catch (_) {} window.location.href = "taxi.html" + (new URLSearchParams(window.location.search).get("hud")==="1" ? "?hud=1" : ""); };
    function explicar(modo) {
      const txt = modo === 'camion'
        ? 'Hola, soy tu copiloto de RUTAVOY. Te lo explico paso a paso. Primero, abre Euro Truck Simulator 2 y el puente de RUTAVOY en tu PC. Segundo, entra en rutavoy punto com, inicia sesión y elige camión. Tercero, pulsa el botón HUD: se abrirá una ventanita que se queda siempre encima del juego. Colócala abajo y ajusta su tamaño, quedará guardado. Cuarto, en el juego pulsa la tecla 5 del teclado para ver la cámara que mejor te venga, y deja el GPS de ETS2 visible. Quinto, para pillar rutas tienes dos formas: coge una carga en ETS2 y engancha el remolque, RUTAVOY detecta solo destino, empresa y pago; o pulsa Buscar trabajo y elige ruta corta, media o larga. Sexto, sigue la línea amarilla y los kilómetros exactos de la barra inferior. A 10 kilómetros te aviso por voz y el contador se pone verde. Séptimo, entrega en la empresa de ETS2 y cobras una sola vez. Si reparas el camión en un taller de ETS2, RUTAVOY lo repara al máximo y te cobra según el desgaste. Y recuerda: puedes hablarme manos libres sin tocar el ratón. Buena ruta.'
        : 'Hola, soy tu copiloto de RUTAVOY. Te lo explico paso a paso. Primero, abre Euro Truck Simulator 2 con tu Skoda Superb y el puente de RUTAVOY en tu PC. Segundo, entra en rutavoy punto com, inicia sesión y elige taxi. Tercero, pulsa el botón HUD: se abrirá una ventanita que se queda siempre encima del juego. Colócala abajo y ajusta su tamaño, quedará guardado. Cuarto, en el juego pulsa la tecla 5 del teclado para la cámara que mejor te venga. Quinto, pulsa Pedir carrera: te mando a recoger un pasajero cercano y luego a su destino, entre 70 y 150 kilómetros. Sexto, sigue la línea amarilla. Al recoger no cobras, cobras al entregar al pasajero, una sola vez. Séptimo, si reparas el Skoda en un taller de ETS2, RUTAVOY lo repara al máximo y te cobra según el desgaste. Y puedes hablarme manos libres sin tocar el ratón. Buena carrera.';
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(txt);
        u.lang = 'es-ES'; u.rate = 0.95;
        const v = speechSynthesis.getVoices().find(function(x){ return /es/i.test(x.lang); });
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      } catch (_) {}
    }
    ov.querySelector("#rt-audio-camion").onclick = function(e) { e.stopPropagation(); explicar('camion'); };
    ov.querySelector("#rt-audio-taxi").onclick = function(e) { e.stopPropagation(); explicar('taxi'); };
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
