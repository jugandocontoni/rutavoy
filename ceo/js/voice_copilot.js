export class VoiceCopilot {
    constructor(onCommandCallback) {
        this.userName = localStorage.getItem('rutavoy_username') || 'Toni';
        this.muted = false;
        this.onCommand = onCommandCallback;
        this.synth = window.speechSynthesis;
        this.spanishVoice = null;
        this.recognition = null;
        this.isListening = false;

        this.modoVoz = localStorage.getItem('rt_ceo_voz_modo') || 'importante'; // importante | todo | silencio
        this.resumenPendiente = { entregas: 0, importe: 0 };
        this.initVoices();
        this.initRecognition();
        this.bindTextInput();
        this.bindModoVoz();
        // Resumen agrupado periodico: en vez de hablar cada camion, un aviso cada 3 minutos.
        setInterval(() => this.flushResumen(), 180000);
    }

    bindTextInput() {
        const inp = document.getElementById('input-text-cmd');
        if (!inp) return;
        inp.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const cmd = inp.value.trim().toLowerCase();
                if (!cmd) return;
                inp.value = '';
                if (this.onCommand) this.onCommand(cmd);
            }
        };
    }

    initVoices() {
                const load = () => {
            const voices = this.synth.getVoices();
            this.spanishVoice =
                voices.find(v => v.name.includes('Alvaro') && v.lang.includes('es')) ||
                voices.find(v => v.name.includes('Elvira') && v.lang.includes('es')) ||
                voices.find(v => v.name.includes('Natural') && v.lang.includes('es')) ||
                voices.find(v => v.name.includes('Google español')) ||
                voices.find(v => v.lang.includes('es-ES')) ||
                voices.find(v => v.lang.includes('es')) || null;
        };
        load();
        if (this.synth.onvoiceschanged !== undefined) this.synth.onvoiceschanged = load;
    }

    setUserName(name) {
        if (name && name.trim()) {
            this.userName = name.trim();
            localStorage.setItem('rutavoy_username', this.userName);
            this.speak(this.userName + ', nombre guardado.');
        }
    }

    bindModoVoz() {
        const sel = document.getElementById('select-voz-modo');
        if (sel) {
            sel.value = this.modoVoz;
            sel.onchange = () => {
                this.modoVoz = sel.value;
                localStorage.setItem('rt_ceo_voz_modo', this.modoVoz);
                if (this.modoVoz === 'silencio') this.synth.cancel();
                if (window.showToast) window.showToast('🔊 Voz: ' + sel.options[sel.selectedIndex].text);
            };
        }
    }

    importeDe(text) {
        const t = String(text).toLowerCase();
        const mil = t.match(/(\d+)\s*mil(?:\s*(\d+))?/);
        if (mil) return Number(mil[1]) * 1000 + Number(mil[2] || 0);
        const num = t.match(/([\d.]{4,})/);
        return num ? Number(num[1].replace(/\./g, '')) : 0;
    }

    esImportante(text) {
        const t = String(text).toLowerCase();
        if (/oportunidad|demanda|aver[ií]a|problema|sin saldo|saldo insuficiente|no tenemos saldo|bienvenido de nuevo|resumen|enhorabuena|hemos fundado|empresa fundada|hemos contratado|inteligencia artificial conectada/.test(t)) return true;
        if (/(cobr|ingresad|descargad)/.test(t) && this.importeDe(t) >= 10000) return true; // cobro grande
        if (/^hola |director adjunto|estoy a tu disposici|tienes .* en caja|dime a qu/.test(t)) return true; // respuesta al jugador
        if (/orden (enviada|confirmada)|sale hacia|pone rumbo|inicia ruta|ruta autom[aá]tica detenida|ruta peque|origen fijado|nombre guardado/.test(t)) return true; // orden del jugador
        return false;
    }

    avisoSinVoz(text) {
        try {
            let box = document.getElementById('ceo-avisos-sin-voz');
            if (!box) {
                const hud = document.getElementById('hud-left');
                if (!hud) return;
                box = document.createElement('div');
                box.innerHTML = '<h3 style="margin-top:12px;">🔕 Avisos sin voz</h3><div id="ceo-avisos-list"></div>';
                hud.appendChild(box);
            }
            const list = document.getElementById('ceo-avisos-list');
            const item = document.createElement('div');
            item.className = 'comp-item';
            item.style.cssText = 'border-left-color:#64748b;font-size:.76rem;color:#cbd5e1;';
            item.textContent = text;
            list.prepend(item);
            while (list.children.length > 5) list.lastChild.remove();
        } catch (e) {}
    }

    flushResumen() {
        const r = this.resumenPendiente;
        if (!r.entregas || this.modoVoz !== 'importante' || this.muted) return;
        this.resumenPendiente = { entregas: 0, importe: 0 };
        this.speak('Resumen, ' + this.userName + ': ' + r.entregas + (r.entregas === 1 ? ' entrega hecha' : ' entregas hechas') +
            (r.importe ? ', más ' + r.importe.toLocaleString('es-ES') + ' R dólares' : '') + '.', false, true);
    }

    speak(text, priority = false, importante = false) {
        if (this.muted || !this.synth || this.modoVoz === 'silencio') return;
        if (this.modoVoz === 'importante' && !importante && !this.esImportante(text)) {
            // Rutina de camiones: sin voz. Cobros pequenos se agrupan en el resumen.
            const t = String(text).toLowerCase();
            if (/(cobr|ingresad|descargad|entregad)/.test(t)) {
                this.resumenPendiente.entregas++;
                this.resumenPendiente.importe += this.importeDe(t);
                if (this.resumenPendiente.entregas >= 5) this.flushResumen();
            }
            this.avisoSinVoz(text);
            return;
        }
        if (priority) this.synth.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        if (this.spanishVoice) utter.voice = this.spanishVoice;
        utter.lang = 'es-ES';
        utter.rate = 1.03;
        this.synth.speak(utter);
    }

    initRecognition() {
        const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRec) return;
        this.recognition = new SpeechRec();
        this.recognition.lang = 'es-ES';
        this.recognition.continuous = false;
        this.recognition.interimResults = true;

        this.recognition.onresult = (event) => {
            const last = event.results[event.results.length - 1];
            const transcript = last[0].transcript.toLowerCase();
            const inp = document.getElementById('input-text-cmd');
            if (inp) inp.value = transcript;
            if (last.isFinal && this.onCommand) {
                if (inp) inp.value = '';
                this.onCommand(transcript);
            }
        };

        this.recognition.onerror = (event) => {
            window.showToast('⚠️ Micro: ' + event.error + ' (Revisa micro predeterminado de Windows)');
        };

        this.recognition.onend = () => {
            this.isListening = false;
            const btn = document.getElementById('btn-voice-mic');
            if (btn) { btn.classList.remove('listening'); btn.textContent = '🎙️ Hablar'; }
        };
    }

    toggleListen() {
        if (!this.recognition) return;
        if (this.isListening) {
            this.recognition.stop();
        } else {
            this.synth.cancel();
            this.isListening = true;
            const btn = document.getElementById('btn-voice-mic');
            if (btn) { btn.classList.add('listening'); btn.textContent = '🔴 Habla ahora...'; }
            try { this.recognition.start(); } catch (e) {}
        }
    }
}


