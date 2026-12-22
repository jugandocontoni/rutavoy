export class VoiceCopilot {
  constructor(options = {}) {
    this.storageNameKey = options.storageNameKey || 'rv_nombre_copiloto';
    this.storageHandsFreeKey = 'rv_manos_libres';
    this.userName = localStorage.getItem(this.storageNameKey) || options.defaultName || 'Toni';
    this.muted = false;
    this.listening = false;
    this.speaking = false;
    this.handsFree = localStorage.getItem(this.storageHandsFreeKey) !== '0'; /* manos libres activo por defecto */
    this.wakeWindowUntil = 0; this.muteListenUntil = 0; this.lastSpokenFull = '';
    this.onCommand = typeof options.onCommand === 'function' ? options.onCommand : () => {};

    this.btnMic = document.getElementById(options.btnMicId || 'btn-voice-mic');
    this.btnMute = document.getElementById(options.btnMuteId || 'btn-voice-mute');
    this.inputCmd = document.getElementById(options.inputCmdId || 'input-text-cmd');

    this.selectedVoice = null;
    this.recognition = null;
    this.lastAutoMsg = '';
    this.lastAutoTime = 0;
    this.speakWatchdog = null;

    this._initSynthesis();
    this._createPersistentRecognition();
    this._bindEvents();
    this._syncUI();
    if (this.handsFree && this.recognition) {
      const arrancar = () => { if (this.handsFree && !this.listening && this.recognition) { try { this.recognition.start(); } catch (_) {} } };
      setTimeout(arrancar, 800);
      document.addEventListener('pointerdown', arrancar, { once: true });
      document.addEventListener('keydown', arrancar, { once: true });
    }
  }

  _initSynthesis() {
    if (!('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return;
      this.selectedVoice =
        voices.find(v => /es-ES/i.test(v.lang) && /Alvaro/i.test(v.name)) ||
        voices.find(v => /es-ES/i.test(v.lang) && /Elvira/i.test(v.name)) ||
        voices.find(v => /es-ES/i.test(v.lang) && /Natural/i.test(v.name)) ||
        voices.find(v => /Google español/i.test(v.name)) ||
        voices.find(v => /^es-ES/i.test(v.lang)) ||
        voices.find(v => /^es/i.test(v.lang)) ||
        null;
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }

  _aplicarAliasWake(txt) {
    try {
      const mem = JSON.parse(localStorage.getItem('rv_copilot_memoria_v1') || '{}');
      const alias = mem.alias || {};
      let out = String(txt || '').trim();
      const norm = out.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      for (const [k, v] of Object.entries(alias)) {
        if (norm === k || norm.startsWith(k + ' ') || norm.startsWith(k + ',') || norm.startsWith(k + '.')) {
          out = v + out.slice(k.length);
          break;
        }
      }
      return out.trim();
    } catch (_) { return txt; }
  }
  getNombrePiloto() {
    if (typeof perfil !== 'undefined' && perfil && perfil.apodo) {
      const base = String(perfil.apodo).split('_')[0];
      if (base) return base;
    }
    return this.userName;
  }

  speak(text, priority = false) {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    const clean = String(text).replace(/R\$/g, 'erre dólar').trim();
    if (!clean) return;

    const now = Date.now();
    if (!priority && clean === this.lastAutoMsg && (now - this.lastAutoTime) < 25000) return;

    const nombre = this.getNombrePiloto();
    const finalText = clean.toLowerCase().includes(nombre.toLowerCase()) ? clean : `${nombre}, ${clean}`;

    if (priority) {
      window.speechSynthesis.cancel();
      this.speaking = false;
    } else if (this.speaking || window.speechSynthesis.speaking) {
      return;
    }

    // NO apagamos el micrófono (para que Chrome no apague el piloto rojo):
    // simplemente ignoramos resultados mientras speaking === true
    this.lastAutoMsg = clean;
    this.lastAutoTime = now;
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();

    const sentences = finalText.split(/(?<=[.!?])\s+/).filter(Boolean);
    let idx = 0;
    this.speaking = true;

    this.lastSpokenFull = finalText.toLowerCase();
    this.muteListenUntil = Date.now() + 30000;

    const finishSpeaking = () => {
      clearTimeout(this.speakWatchdog);
      this.muteListenUntil = Date.now() + 2200;
      setTimeout(() => { this.speaking = false; }, 2200);
    };

    clearTimeout(this.speakWatchdog);
    this.speakWatchdog = setTimeout(() => {
      if (!window.speechSynthesis || !window.speechSynthesis.speaking) finishSpeaking();
    }, Math.max(6000, finalText.length * 120));

    const speakNext = () => {
      if (this.muted || idx >= sentences.length) { finishSpeaking(); return; }
      const utter = new SpeechSynthesisUtterance(sentences[idx++]);
      utter.lang = 'es-ES';
      utter.rate = 1.03;
      if (this.selectedVoice) utter.voice = this.selectedVoice;
      utter.onend = speakNext;
      utter.onerror = finishSpeaking;
      window.speechSynthesis.speak(utter);
    };
    speakNext();
  }

  toggleMute() {
    this.muted = !this.muted;
    window.rtVozActiva = !this.muted;
    if (this.muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.speaking = false;
    }
    this._syncUI();
    return this.muted;
  }

  toggleHandsFree() {
    this._hfGen = (this._hfGen || 0) + 1;
    this._hfFastEnds = 0;
    this.handsFree = !this.handsFree;
    localStorage.setItem(this.storageHandsFreeKey, this.handsFree ? '1' : '0');
    if (this._hfRestartTimer) {
      clearTimeout(this._hfRestartTimer);
      this._hfRestartTimer = null;
    }
    if (this.recognition) {
      const prev = this.recognition;
      prev.onstart = null;
      prev.onresult = null;
      prev.onerror = null;
      prev.onend = null;
      try { prev.abort(); } catch (_) {}
      this.recognition = null;
    }
    this.listening = false;
    this._createPersistentRecognition();
    if (this.handsFree && this.recognition) {
      this.speaking = false;
      this.muteListenUntil = 0;
      this.wakeWindowUntil = Date.now() + 30000;
      try {
        this.recognition.start();
      } catch (e) {
        console.warn('[RV-VOZ] start:', e && e.message);
      }
      this.speak('Manos libres activo. Te escucho.', true);
      setTimeout(() => {
        if (!this.handsFree || typeof window.rtProponerRutaPorVoz !== 'function') return;
        const btnQuitar = document.getElementById('btn-quitar-destino');
        const hayRutaFijada = Boolean(btnQuitar && btnQuitar.offsetParent !== null);
        if (!hayRutaFijada) {
          window.rtProponerRutaPorVoz(0);
        }
      }, 2800);
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      this.speaking = false;
    }
    this._syncUI();
  }

  _createPersistentRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'es-ES';
    rec.interimResults = true;
    rec.continuous = this.handsFree;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      this._hfStartedAt = Date.now();
      this.listening = true;
      this._syncUI();
    };

    rec.onresult = (event) => {
      // Ignorar eco mientras el copiloto habla, sin apagar el micrófono
      const ttsActivo = Boolean(window.speechSynthesis && window.speechSynthesis.speaking); if (ttsActivo || Date.now() < this.muteListenUntil) return;

      let interim = '', finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += t;
        else interim += t;
      }
      const liveTxt = (finalTranscript || interim).trim();
      const inp = this.inputCmd || document.getElementById("input-text-cmd"); if (inp && liveTxt) { this.inputCmd = inp; inp.value = liveTxt; }

      if (finalTranscript.trim()) {
        let cmd = finalTranscript.trim(); const cmdLow = cmd.toLowerCase(); const esRespuestaOpcion = /^(?:oye\s+|copiloto\s+)?(?:opcion\s*|opción\s*|la\s*)?(?:1|2|3|uno|una|dos|tres|primera|segunda|tercera|si|sí|acepto|vale|vamos)[.!?,\s]*$/i.test(cmdLow); if (!esRespuestaOpcion && this.lastSpokenFull && cmdLow.length >= 6 && this.lastSpokenFull.includes(cmdLow)) { if (this.inputCmd) this.inputCmd.value = ""; return; }
        if (this.handsFree) {
          cmd = this._aplicarAliasWake(cmd);
          const soloWake = /^(?:oye|eh|ey|copiloto|ruta\s*voy|rutavoy|asistente)[.!?,\s]*$/i;
          if (soloWake.test(cmd)) {
            this.wakeWindowUntil = Date.now() + 25000;
            if (this.inputCmd) {
              this.inputCmd.value = '';
              this.inputCmd.placeholder = '🎙️ Te escucho, di tu orden...';
            }
            this.speak('Dime, te escucho.', true);
            return;
          }
          const wakeConOrden = /^(?:oye\s+|eh\s+|ey\s+)?(?:copiloto|ruta\s*voy|rutavoy|asistente|oye)[,.:;\s]+(.+)/i;
          const m = cmd.match(wakeConOrden);
          if (m && m[1]) {
            cmd = m[1].trim();
            this.wakeWindowUntil = 0; this.muteListenUntil = 0; this.lastSpokenFull = '';
          } else if (Date.now() < this.wakeWindowUntil) {
            this.wakeWindowUntil = 0; this.muteListenUntil = 0; this.lastSpokenFull = '';
          } else if (/(zoom|acerca|aleja|amplia|reduce|(?:sigue|seguir|centra|enfoca)\s*(?:al|el|mi|a)?\s*(?:cami|taxi|tasi|coche|skoda|veh[ií]culo)|suelta\s*(?:al|el|mi)?\s*(?:cami|taxi|tasi|coche|skoda)|pedir\s+carrera|cancelar\s+carrera|mapa\s+libre|jugadores|quien.*jugando|sigue\s+a\s+\w+|saldo|gasoil|combustible|desgaste|velocidad|desfija|centra|pagan m|demanda alta|cargas calientes|dame rutas|que rutas|qué rutas|propon ruta|propón ruta|^(?:si|sí|acepto|vale|vamos|uno|dos|tres|1|2|3|opcion\s*[123]|opción\s*[123]|la\s*(?:uno|dos|tres|1|2|3))\b)/i.test(cmd)) {
            this.wakeWindowUntil = 0; this.muteListenUntil = 0; this.lastSpokenFull = '';
          } else {
            if (this.inputCmd) this.inputCmd.value = '';
            return;
          }
        }
        if (this.inputCmd) {
          this.inputCmd.value = '';
          this.inputCmd.placeholder = this.handsFree ? '🟢 Di "Oye..."' : 'Orden al copiloto...';
        }
        this.onCommand(cmd);
      }
    };

    rec.onerror = (ev) => {
      const err = ev && ev.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        this.handsFree = false;
        localStorage.setItem(this.storageHandsFreeKey, '0');
        if (this._hfRestartTimer) {
          clearTimeout(this._hfRestartTimer);
          this._hfRestartTimer = null;
        }
        this.listening = false;
        this._syncUI();
      } else if (err === 'audio-capture' || err === 'network') {
        this._hfBackoffMs = 1500;
      }
    };

    rec.onend = () => {
      const gen = this._hfGen || 0;
      const dur = Date.now() - (this._hfStartedAt || 0);
      this.listening = false;
      if (this._hfRestartTimer) {
        clearTimeout(this._hfRestartTimer);
        this._hfRestartTimer = null;
      }
      if (!this.handsFree) {
        this._syncUI();
        return;
      }
      this._hfFastEnds = dur < 800 ? (this._hfFastEnds || 0) + 1 : 0;
      if (this._hfFastEnds >= 3) {
        this.handsFree = false;
        localStorage.setItem(this.storageHandsFreeKey, '0');
        const inp = this.inputCmd || document.getElementById('input-text-cmd');
        if (inp) inp.placeholder = 'Micrófono bloqueado o sin señal';
        this._syncUI();
        return;
      }
      const espera = this._hfBackoffMs || 600;
      this._hfBackoffMs = 0;
      this._hfRestartTimer = setTimeout(() => {
        this._hfRestartTimer = null;
        if ((this._hfGen || 0) !== gen || !this.handsFree || this.listening || this.recognition !== rec) return;
        try { rec.start(); } catch (_) {}
      }, espera);
    };

    this.recognition = rec;
  }

  toggleListening() {
    if (!this.recognition) return;
    if (this.listening) {
      try { this.recognition.stop(); } catch (_) {}
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      this.speaking = false;
      try { this.recognition.start(); } catch (_) {}
    }
  }

  _bindEvents() {
    document.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest('button');
      if (btn) btn.blur();
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        const tag = (document.activeElement && document.activeElement.tagName || '').toUpperCase();
        const isEditable = document.activeElement && document.activeElement.isContentEditable;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || isEditable) return;
        const tabRadio = document.getElementById('tab-radio');
        if (tabRadio && !tabRadio.classList.contains('hidden')) return;
        const authOv = document.getElementById('auth-overlay');
        if (authOv && !authOv.classList.contains('hidden')) return;
        e.preventDefault();
        this.toggleListening();
      }
    });

    if (this.inputCmd) {
      this.inputCmd.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = this.inputCmd.value.trim();
          if (cmd) { this.inputCmd.value = ''; this.onCommand(cmd); }
        }
      });
    }
  }

  _syncUI() {
    const btnHF = document.getElementById('btn-voice-handsfree');
    if (this.btnMic) {
      this.btnMic.style.boxSizing = 'border-box';
      this.btnMic.style.width = '132px';
      this.btnMic.style.minWidth = '132px';
      this.btnMic.style.whiteSpace = 'nowrap';
      this.btnMic.style.textAlign = 'center';
      this.btnMic.style.border = this.listening ? '1.5px solid #ef4444' : '1.5px solid transparent';
      this.btnMic.style.color = this.listening ? '#fca5a5' : '';
      this.btnMic.textContent = this.listening ? '🔴 Escuchando' : '🎙️ Copiloto';
    }
    if (btnHF) {
      btnHF.style.boxSizing = 'border-box';
      btnHF.style.width = '156px';
      btnHF.style.minWidth = '156px';
      btnHF.style.whiteSpace = 'nowrap';
      btnHF.style.textAlign = 'center';
      btnHF.textContent = this.handsFree ? '🟢 Manos libres: ON' : '⚪ Manos libres';
      btnHF.style.border = this.handsFree ? '1.5px solid #22c55e' : '1.5px solid transparent';
      btnHF.style.color = this.handsFree ? '#86efac' : '';
    }
    if (this.btnMute) this.btnMute.textContent = this.muted ? '🔇 Voz: OFF' : '🔊 Voz: ON';
  }
}





