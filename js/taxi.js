window.RUTAVOY_TAXI = (() => {
  const PUENTE_URL = "http://127.0.0.1:8765";

  const NOMBRES_NPC = [
    "Carmen", "Antonio", "Lucía", "Manuel", "Sofía",
    "João", "Inês", "Claire", "Lucas", "Giulia", "Matteo"
  ];

  const HUMORES = ["alegre", "rimador", "con_prisa", "tranquilo"];

  const BANCO_LOCAL = {
    saludo: [
      "¡Buenas! Si llegamos sin botar, te dejo reseña de altar.",
      "¿Sabes qué le dice un semáforo a otro? No me mires, que me pongo rojo.",
      "Vengo con el tiempo justo, pero prefiero llegar entero que dar un susto.",
      "Qué lujo de taxi, oye: ni en el AVE se va tan fino."
    ],
    frenazo: [
      "¡Uy, que casi saludo al parabrisas sin pagar peaje!",
      "Freno de campeón: el café ya cambió de estación.",
      "Tranquilo, jefe, que el cinturón también quería hacer ejercicio."
    ],
    lluvia: [
      "Con esta lluvia en la luna, tu volante vale una fortuna.",
      "Llueve tanto que los limpiaparabrisas van a pedir horas extra.",
      "Día gris en carretera, buena charla y marcha entera."
    ],
    frontera: [
      "Cambiamos de país y de acento, pero el taxímetro sigue contento.",
      "Otra frontera cruzada sin sacar ni la empanada."
    ],
    llegada: [
      "Clavado en la parada, ni un rasguño en la fachada. ¡Gracias!",
      "Así da gusto viajar: puntual, suave y sin marear.",
      "¡Llegamos! Te mereces cinco estrellas y un café bien cargado."
    ]
  };

  function elegir(lista) {
    return lista[Math.floor(Math.random() * lista.length)];
  }

  function crearPasajeroNPC() {
    return {
      nombre: elegir(NOMBRES_NPC),
      humor: elegir(HUMORES),
      usadas: new Set()
    };
  }

  async function enviarAlOverlay(modo, fraseNpc) {
    try {
      await fetch(`${PUENTE_URL}/estado_taxi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modo, frase_npc: fraseNpc })
      });
    } catch (_) {}
  }

  async function generarFraseNPC(evento, pasajero, contexto = {}) {
    const apiKey = (window.GEMINI_API_KEY || localStorage.getItem("rt_gemini_key") || "").trim();
    const usarGemini = Boolean(apiKey && window.GEMINI_ACTIVO !== false);

    if (usarGemini) {
      const prompt = [
        `Eres ${pasajero.nombre}, un pasajero NPC en un taxi de Euro Truck Simulator 2 (RUTAVOY).`,
        `Tu humor es "${pasajero.humor}". Evento actual: "${evento}".`,
        `Ciudad/zona: ${contexto.ciudad || "en ruta"}.`,
        "Responde en español con UNA sola frase corta (máx. 140 caracteres).",
        "Si tu humor es alegre o rimador, mete un chiste corto de carretera o una rima simpática."
      ].join(" ");

      try {
        const url = `https://googleapis.com{encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await res.json();
        const texto = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (texto) {
          const limpia = `${pasajero.nombre}: ${texto.replace(/\s+/g, " ").slice(0, 150)}`;
          await enviarAlOverlay("taxi", limpia);
          return limpia;
        }
      } catch (_) {}
    }

    const pool = BANCO_LOCAL[evento] || BANCO_LOCAL.saludo;
    const disponibles = pool.filter((f) => !pasajero.usadas.has(f));
    const elegida = elegir(disponibles.length ? disponibles : pool);
    pasajero.usadas.add(elegida);
    const salida = `${pasajero.nombre}: ${elegida}`;
    await enviarAlOverlay("taxi", salida);
    return salida;
  }

  async function cambiarModo(sb, pilotoId, nuevoModo) {
    if (nuevoModo !== "camion" && nuevoModo !== "taxi") return;
    await sb.from("rt_pilotos").update({ modo_activo: nuevoModo }).eq("id", pilotoId);
    await sb.from("rt_radar").update({ modo: nuevoModo }).eq("piloto_id", pilotoId);
    await enviarAlOverlay(
      nuevoModo,
      nuevoModo === "taxi"
        ? "Modo TAXI activo: esperando carrera en parada."
        : "Modo CAMIÓN activo."
    );
  }

  return { crearPasajeroNPC, generarFraseNPC, cambiarModo, enviarAlOverlay };
})();
(function () {
  function montarBarraTaxi() {
    if (document.getElementById("rt-btn-modo-taxi") || !window.RUTAVOY_TAXI) return;
    let modo = localStorage.getItem("rt_modo_activo") || "camion";
    let npc = window.RUTAVOY_TAXI.crearPasajeroNPC();

    const wrap = document.createElement("div");
    wrap.id = "rt-barra-taxi";
    wrap.style.cssText = "position:fixed;bottom:58px;right:14px;z-index:999999;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:Segoe UI,sans-serif;";

    const globo = document.createElement("div");
    globo.id = "rt-globo-npc";
    globo.style.cssText = "display:none;max-width:300px;padding:8px 10px;border-radius:8px;background:rgba(15,23,42,0.94);color:#fde047;border:1px solid #facc15;font-size:12px;";

    const fila = document.createElement("div");
    fila.style.cssText = "display:flex;gap:6px;";

    const btnModo = document.createElement("button");
    btnModo.id = "rt-btn-modo-taxi";
    btnModo.style.cssText = "padding:8px 12px;border:0;border-radius:8px;background:#facc15;color:#0f172a;font-weight:700;cursor:pointer;";

    const btnCarrera = document.createElement("button");
    btnCarrera.id = "rt-btn-pedir-carrera";
    btnCarrera.textContent = "Pedir carrera";
    btnCarrera.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#22c55e;color:#052e16;font-weight:700;cursor:pointer;";

    const btnNpc = document.createElement("button");
    btnNpc.id = "rt-btn-npc-frase";
    btnNpc.textContent = "Pasajero NPC";
    btnNpc.style.cssText = "padding:8px 10px;border:0;border-radius:8px;background:#0f172a;color:#fde047;border:1px solid #facc15;cursor:pointer;";

    const mostrar = (txt) => {
      globo.textContent = txt;
      globo.style.display = txt ? "block" : "none";
    };

    const pintar = () => {
      btnModo.textContent = modo === "taxi" ? "Modo: TAXI" : "Modo: CAMION";
      btnCarrera.style.display = modo === "taxi" ? "inline-block" : "none";
      btnNpc.style.display = modo === "taxi" ? "inline-block" : "none";
      if (modo !== "taxi") globo.style.display = "none";
    };

    btnModo.onclick = async () => {
      modo = modo === "taxi" ? "camion" : "taxi";
      localStorage.setItem("rt_modo_activo", modo);
      pintar();
      const sb = window.sb || window.supabaseClient;
      const pid = window.perfil && window.perfil.id;
      if (sb && pid) await window.RUTAVOY_TAXI.cambiarModo(sb, pid, modo);
      if (modo === "taxi") {
        npc = window.RUTAVOY_TAXI.crearPasajeroNPC();
        mostrar(await window.RUTAVOY_TAXI.generarFraseNPC("saludo", npc));
      }
    };

    btnCarrera.onclick = async () => {
      const sb = window.sb || window.supabaseClient;
      const pid = window.perfil && window.perfil.id;
      if (!sb || !pid || !window.RUTAVOY_TAXI_CARRERAS) {
        mostrar("Inicia sesión y espera a cargar las paradas.");
        return;
      }
      const c = await window.RUTAVOY_TAXI_CARRERAS.iniciarCarrera(sb, pid);
      mostrar(c ? `${c.origen.nombre} -> ${c.destino.nombre} (${c.kmGps} km · +${c.pagoBase} R$)` : "Sin paradas de taxi cargadas.");
    };

    btnNpc.onclick = async () => {
      const evs = ["saludo", "frenazo", "lluvia", "frontera", "llegada"];
      mostrar(await window.RUTAVOY_TAXI.generarFraseNPC(evs[Math.floor(Math.random() * evs.length)], npc));
    };

    pintar();
    fila.append(btnModo, btnCarrera, btnNpc);
    wrap.append(globo, fila);
    document.body.appendChild(wrap);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", montarBarraTaxi);
  } else {
    montarBarraTaxi();
  }
})();