(function() {
  const baseItems = (window.CURRICULUM || []).slice();
  let temaActivo = 'Todos';
  let modoLibre = false;
  let historial = [];

  const guionesLocales = {
    Viajes: [
      { en: 'Hello! Where is the airport, please?', es: 'Di por ejemplo: "Where is the airport, please?" o "One ticket, please."' },
      { en: 'Great! Do you have a reservation at the hotel?', es: 'Prueba responder: "I have a reservation at this hotel."' },
      { en: 'Perfect! Have a safe trip.', es: 'Puedes cerrar diciendo: "Thank you, goodbye."' }
    ],
    Trabajo: [
      { en: 'Good morning! Do you have a meeting today?', es: 'Prueba decir: "I have a meeting at ten."' },
      { en: 'Nice! Can you send the email today?', es: 'Responde: "I will send the email today."' },
      { en: 'Well done! See you at the office.', es: 'Cierra diciendo: "Thank you, goodbye."' }
    ],
    Compras: [
      { en: 'Hello! How can I help you?', es: 'Pregunta el precio: "How much is this?"' },
      { en: 'It is ten euros. Cash or card?', es: 'Responde: "Can I pay by card?"' },
      { en: 'Sure! Do you need a small bag?', es: 'Di: "Do you have a bag, please?"' }
    ],
    Restaurante: [
      { en: 'Good evening! Table for how many?', es: 'Responde: "A table for two, please."' },
      { en: 'Here you are. Ready to order?', es: 'Prueba: "Can I see the menu, please?" o "One coffee, thank you."' },
      { en: 'Anything else for your table?', es: 'Pide la cuenta: "Can we have the bill, please?"' }
    ],
    Todos: [
      { en: 'Hello, good morning! How are you?', es: 'Empieza sencillo: "Hello, good morning." o "I want water, please."' },
      { en: 'Nice work! Try one short sentence from the cards.', es: 'Repite cualquier frase del nivel 1, 2 o 3 en voz alta.' },
      { en: 'Keep going! Practice five minutes every day.', es: 'Puedes decir "thank you" o cambiar de tema arriba.' }
    ]
  };

  function aplicarFiltroTema(tema) {
    temaActivo = tema || 'Todos';
    const filtrados = temaActivo === 'Todos'
      ? baseItems
      : baseItems.filter(function(i) { return i.cat === temaActivo; });
    window.CURRICULUM.length = 0;
    (filtrados.length ? filtrados : baseItems).forEach(function(i) {
      window.CURRICULUM.push(i);
    });
    document.querySelectorAll('#selector-temas .tema-btn[data-tema]').forEach(function(b) {
      b.classList.toggle('active', b.dataset.tema === temaActivo);
    });
    const btnSig = document.getElementById('btn-siguiente');
    if (btnSig && !modoLibre) btnSig.click();
  }

  function pintarChat() {
    const box = document.getElementById('panel-chat-libre');
    if (!box) return;
    box.classList.toggle('hidden', !modoLibre);
    if (!modoLibre) return;
    const cabecera = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
      '<small style="color:#94a3b8">Diálogo guiado local · Tema: <b>' + temaActivo + '</b></small>' +
      '<button type="button" id="btn-limpiar-chat" class="btn btn-dark btn-sm">Limpiar chat</button></div>';
    if (!historial.length) {
      const inicio = (guionesLocales[temaActivo] || guionesLocales.Todos)[0];
      box.innerHTML = cabecera + '<div class="msg-ia"><b>Tutor:</b> ' + inicio.en + '<br><small style="color:#94a3b8">' + inicio.es + '</small></div>';
    } else {
      box.innerHTML = cabecera + historial.map(function(m) {
        if (m.rol === 'tu') return '<div class="msg-tu">' + m.texto + '</div>';
        return '<div class="msg-ia"><b>' + m.en + '</b>' + (m.es ? '<br><small style="color:#94a3b8">' + m.es + '</small>' : '') + '</div>';
      }).join('');
    }
    const bLimp = document.getElementById('btn-limpiar-chat');
    if (bLimp) bLimp.onclick = function() { historial = []; pintarChat(); };
    box.scrollTop = box.scrollHeight;
  }

  function responderLocal(texto) {
    const limpio = String(texto || '').trim();
    if (!limpio) return;
    historial.push({ rol: 'tu', texto: limpio });
    const lista = guionesLocales[temaActivo] || guionesLocales.Todos;
    const turno = historial.filter(function(m) { return m.rol === 'tu'; }).length;
    const paso = lista[turno % lista.length];
    historial.push({ rol: 'ia', en: paso.en, es: paso.es });
    pintarChat();
    if (window.VoiceEngine) {
      const acento = (document.getElementById('sel-acento') || {}).value || 'en-US';
      window.VoiceEngine.hablar(paso.en, acento, 0.9);
    }
  }

  window._rtEnviarChatLibre = function(txt) {
    if (!modoLibre) return false;
    responderLocal(txt);
    return true;
  };

  document.querySelectorAll('#selector-temas .tema-btn[data-tema]').forEach(function(btn) {
    btn.onclick = function() {
      aplicarFiltroTema(btn.dataset.tema);
      if (modoLibre) pintarChat();
    };
  });

  const btnLibre = document.getElementById('btn-modo-libre');
  if (btnLibre) {
    btnLibre.onclick = function() {
      modoLibre = !modoLibre;
      btnLibre.classList.toggle('active', modoLibre);
      pintarChat();
    };
  }

  const form = document.getElementById('form-texto');
  const inp = document.getElementById('inp-texto');
  if (form && inp) {
    form.addEventListener('submit', function(ev) {
      if (!modoLibre) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const val = inp.value.trim();
      inp.value = '';
      responderLocal(val);
    }, true);
  }
})();
