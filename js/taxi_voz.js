(function () {
  const Recon = window.SpeechRecognition || window.webkitSpeechRecognition;
  let ultimoTexto = "";

  function hablar(texto) {
    if (!texto || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const limpio = String(texto).replace(/->/g, " hacia ").replace(/R\$/g, " R dólares ").replace(/·/g, ", "); const u = new SpeechSynthesisUtterance(limpio);
      u.lang = "es-ES";
      u.rate = 1.03;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function observarGlobo() {
    const globo = document.querySelector("#rt-barra-taxi div");
    if (!globo) return false;
    new MutationObserver(() => {
      const t = (globo.textContent || "").trim();
      if (t && t !== ultimoTexto) {
        ultimoTexto = t;
        hablar(t);
      }
    }).observe(globo, { childList: true, subtree: true, characterData: true });
    return true;
  }

  async function ejecutarOrden(frase) {
    const f = frase.toLowerCase();
    const btnModo = document.getElementById("rt-btn-modo-taxi");
    const botones = Array.from(document.querySelectorAll("#rt-barra-taxi button"));
    const btnCarrera = botones.find((b) => /pedir carrera/i.test(b.textContent));
    const btnNpc = botones.find((b) => /pasajero npc/i.test(b.textContent));

    if (f.includes("modo taxi") && btnModo && btnModo.textContent.includes("CAMION")) {
      btnModo.click();
      return;
    }
    if ((f.includes("modo camion") || f.includes("modo camión")) && btnModo && btnModo.textContent.includes("TAXI")) {
      btnModo.click();
      return;
    }
    if (f.includes("carrera") && btnCarrera) {
      btnCarrera.click();
      return;
    }
    if ((f.includes("parada admin") || f.includes("guardar parada")) && window.RUTAVOY_TAXI_CARRERAS) {
      const sb = window.sb || window.supabaseClient;
      if (sb) {
        const cod = await window.RUTAVOY_TAXI_CARRERAS.subirParadaAdmin(sb, "Córdoba", "España");
        hablar("Parada guardada con código " + cod);
      }
      return;
    }
    if (btnNpc) btnNpc.click();
  }

  function montarBotonVoz() {
    const fila = document.querySelector("#rt-barra-taxi div:last-child");
    if (!fila || document.getElementById("rt-btn-voz-taxi")) return false;
    const btn = document.createElement("button");
    btn.id = "rt-btn-voz-taxi";
    btn.textContent = "Hablar taxi";
    btn.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#38bdf8;color:#082f49;font-weight:700;cursor:pointer;";
    btn.onclick = () => {
      if (!Recon) {
        hablar("Tu navegador no admite reconocimiento de voz.");
        return;
      }
      const r = new Recon();
      r.lang = "es-ES";
      r.interimResults = false;
      btn.textContent = "Escuchando...";
      r.onresult = (e) => ejecutarOrden(e.results[0][0].transcript || "");
      r.onend = () => { btn.textContent = "Hablar taxi"; };
      r.onerror = () => { btn.textContent = "Hablar taxi"; };
      r.start();
    };
    fila.appendChild(btn);
    return true;
  }

  const timer = setInterval(() => {
    if (observarGlobo() && montarBotonVoz()) clearInterval(timer);
  }, 600);
})();