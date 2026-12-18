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