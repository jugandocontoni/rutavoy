export class VoiceCopilot {
  constructor(options = {}) {
    this.storageNameKey = options.storageNameKey || 'rv_nombre_copiloto';
    this.storageHandsFreeKey = 'rv_manos_libres';
    this.userName = localStorage.getItem(this.storageNameKey) || options.defaultName || 'Toni';
    this.muted = false;
    this.listening = false;
    this.speaking = false;
    this.handsFree = localStorage.getItem(this.storageHandsFreeKey) === '1'; this.wakeWindowUntil = 0; this.wakeWindowUntil = 0;
    this.onCommand = typeof options.onCommand === 'function' ? options.onCommand : () => {};

    this.btnMic = document.getElementById(options.btnMicId || 'btn-voice-mic');
    this.btnMute = document.getElementById(options.btnMuteId || 'btn-voice-mute');
    this.btnHandsFree = document.getElementById(options.btnHandsFreeId || 'btn-voice-handsfree');
    this.inputCmd = document.getElementById(options.inputCmdId || 'input-text-cmd');

    this.selectedVoice = null;
    this.recognition = null;
    this.lastAutoMsg = '';
    this.lastAutoTime = 0;

    this._initSynthesis();
    this._initRecognition();
    this._bindEvents();
    this._syncUI();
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

  getNombrePiloto() {
    if (typeof perfil !== 'undefined' && perfil && perfil.apodo) {
      const base = String(perfil.apodo).split('_')[0];
      if (base) return base;
    }
    return this.userName;
  }

  speak(text, priority = false) {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    const clean = String(text).trim();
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

    // Pausar micrófono mientras habla para evitar eco
    if (this.listening && this.recognition) {
      try { this.recognition.stop(); } catch (_) {}
    }

    this.lastAutoMsg = clean;
    this.lastAutoTime = now;
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();

    const sentences = finalText.split(/(?<=[.!?])\s+/).filter(Boolean);
    let idx = 0;
    this.speaking = true;

    const finishSpeaking = () => {
      this.speaking = false;
      if (this.handsFree && !this.listening && this.recognition) {
        setTimeout(() => { try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {} }, 350);
      }
    };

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
    this.handsFree = !this.handsFree;
    localStorage.setItem(this.storageHandsFreeKey, this.handsFree ? '1' : '0');
    if (this.recognition) {
      this.recognition.continuous = this.handsFree;
      if (this.handsFree && !this.listening && !this.speaking) {
        try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {}
        this.speak('Modo manos libres activado. Di Oye Copiloto o Ruta Voy seguido de tu orden.', true);
      } else if (!this.handsFree && this.listening) {
        try { this.recognition.stop(); } catch (_) {}
      }
    }
    this._syncUI();
  }

  _initRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'es-ES';
    rec.interimResults = true;
    rec.continuous = this.handsFree;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      this.listening = true;
      if (this.inputCmd) {
        this.inputCmd.placeholder = this.handsFree ? '🟢 Manos libres: di "Oye copiloto..."' : '🎙️ Escuchando orden...';
      }
      this._syncUI();
    };

    rec.onresult = (event) => {
      if (this.speaking) return;
      let interim = '', finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += t;
        else interim += t;
      }
      const liveTxt = (finalTranscript || interim).trim();
      if (this.inputCmd && liveTxt) this.inputCmd.value = liveTxt;

      if (finalTranscript.trim()) {
        let cmd = finalTranscript.trim();
        // En modo manos libres continuo, exigir palabra de activación ("copiloto", "ruta voy", "rutavoy", "oye")
        if (this.handsFree) {
          const soloWake = /^(?:oye|eh|ey|copiloto|ruta\s*voy|rutavoy|asistente)[.!?,\s]*$/i;
          if (soloWake.test(cmd)) {
            this.wakeWindowUntil = Date.now() + 25000; if (this.inputCmd) this.inputCmd.placeholder = '🎙️ Te escucho, di tu orden...';
            if (this.inputCmd) this.inputCmd.value = '';
            this.speak('Dime, te escucho.', true);
            return;
          }
          const wakeConOrden = /^(?:oye\s+|eh\s+|ey\s+)?(?:copiloto|ruta\s*voy|rutavoy|asistente|oye)[,.:;\s]+(.+)/i;
          const m = cmd.match(wakeConOrden);
          if (m && m[1]) {
            cmd = m[1].trim();
            this.wakeWindowUntil = 0;
          } else if (Date.now() < this.wakeWindowUntil) {
            this.wakeWindowUntil = 0;
          } else {
            return;
          }
        }
        if (this.inputCmd) this.inputCmd.value = '';
        this.onCommand(cmd);
      }
    };

    rec.onerror = (ev) => {
      this.listening = false;
      this._syncUI();
      if (this.handsFree && ev.error !== 'not-allowed' && !this.speaking) {
        setTimeout(() => { try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {} }, 1000);
      }
    };

    rec.onend = () => {
      this.listening = false;
      if (this.inputCmd) {
        this.inputCmd.placeholder = this.handsFree ? '🟢 Di "Oye copiloto..."' : 'Orden al copiloto (o Espacio)...';
      }
      this._syncUI();
      // Reiniciar escucha automáticamente si está en modo manos libres
      if (this.handsFree && !this.speaking) {
        setTimeout(() => { try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {} }, 350);
      }
    };

    this.recognition = rec;
    setInterval(() => {
      if (!this.handsFree || this.listening || this.speaking) return;
      if (window.speechSynthesis && window.speechSynthesis.speaking) return;
      try { this.recognition.start(); } catch (_) {}
    }, 1500);
    if (this.handsFree) {
      setTimeout(() => { try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {} }, 1200);
    }
  }

  toggleListening() {
    if (!this.recognition) {
      this.speak('Tu navegador no soporta micrófono por voz. Escribe tu orden en el cuadro.', true);
      if (this.inputCmd) this.inputCmd.focus();
      return;
    }
    if (this.listening) {
      try { this.recognition.stop(); } catch (_) {}
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      this.speaking = false;
      try { this.recognition.start(); if (typeof toast === "function") toast("🎙️ Micrófono activo", "ok"); } catch (_) {}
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

    if (this.btnMic) this.btnMic.addEventListener('click', () => this.toggleListening());
    if (this.btnMute) this.btnMute.addEventListener('click', () => this.toggleMute());
    if (this.btnHandsFree) this.btnHandsFree.addEventListener('click', () => this.toggleHandsFree());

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
    if (this.btnMic) {
      this.btnMic.style.border = this.listening ? '1.5px solid #ef4444' : '';
      this.btnMic.style.color = this.listening ? '#fca5a5' : '';
      this.btnMic.textContent = this.listening ? '🔴 Escuchando' : '🎙️ Copiloto';
    }
    if (this.btnHandsFree) {
      this.btnHandsFree.textContent = this.handsFree ? '🟢 Manos libres: ON' : '⚪ Manos libres';
      this.btnHandsFree.style.border = this.handsFree ? '1.5px solid #22c55e' : '';
      this.btnHandsFree.style.color = this.handsFree ? '#86efac' : '';
    }
    if (this.btnMute) this.btnMute.textContent = this.muted ? '🔇 Voz: OFF' : '🔊 Voz: ON';
  }
}




