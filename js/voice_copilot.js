export class VoiceCopilot {
  constructor(options = {}) {
    this.storageNameKey = options.storageNameKey || 'rv_nombre_copiloto';
    this.userName = localStorage.getItem(this.storageNameKey) || options.defaultName || 'Toni';
    this.muted = false;
    this.listening = false;
    this.speaking = false;
    this.onCommand = typeof options.onCommand === 'function' ? options.onCommand : () => {};

    this.btnMic = document.getElementById(options.btnMicId || 'btn-voice-mic');
    this.btnMute = document.getElementById(options.btnMuteId || 'btn-voice-mute');
    this.btnName = document.getElementById(options.btnNameId || 'btn-voice-name');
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

    this.lastAutoMsg = clean;
    this.lastAutoTime = now;
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();

    const sentences = finalText.split(/(?<=[.!?])\s+/).filter(Boolean);
    let idx = 0;
    this.speaking = true;

    const speakNext = () => {
      if (this.muted || idx >= sentences.length) { this.speaking = false; return; }
      const utter = new SpeechSynthesisUtterance(sentences[idx++]);
      utter.lang = 'es-ES';
      utter.rate = 1.03;
      if (this.selectedVoice) utter.voice = this.selectedVoice;
      utter.onend = speakNext;
      utter.onerror = () => { this.speaking = false; };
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

  askUserName() {
    const nuevo = window.prompt('¿Cómo quieres que te llame tu copiloto de RUTAVOY?', this.getNombrePiloto());
    if (nuevo && nuevo.trim()) {
      this.userName = nuevo.trim().slice(0, 24);
      localStorage.setItem(this.storageNameKey, this.userName);
      this._syncUI();
      this.speak(`Entendido, te llamaré ${this.userName}.`, true);
    }
  }

  _initRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'es-ES';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      this.listening = true;
      if (this.inputCmd) { this.inputCmd.value = ''; this.inputCmd.placeholder = '🎙️ Escuchando orden...'; }
      this._syncUI();
    };

    rec.onresult = (event) => {
      let interim = '', finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += t;
        else interim += t;
      }
      if (this.inputCmd) this.inputCmd.value = (finalTranscript || interim).trim();
      if (finalTranscript.trim()) this.onCommand(finalTranscript.trim());
    };

    rec.onerror = () => { this.listening = false; this._syncUI(); };
    rec.onend = () => {
      this.listening = false;
      if (this.inputCmd) this.inputCmd.placeholder = 'Orden al copiloto (o Espacio)...';
      this._syncUI();
    };
    this.recognition = rec;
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

    if (this.btnMic) this.btnMic.addEventListener('click', () => this.toggleListening());
    if (this.btnMute) this.btnMute.addEventListener('click', () => this.toggleMute());
    if (this.btnName) this.btnName.addEventListener('click', () => this.askUserName());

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
      this.btnMic.textContent = this.listening ? '🔴 Escuchando...' : '🎙️ Copiloto';
    }
    if (this.btnMute) this.btnMute.textContent = this.muted ? '🔇 Voz: OFF' : '🔊 Voz: ON';
    if (this.btnName) this.btnName.textContent = `👤 ${this.getNombrePiloto()}`;
  }
}
