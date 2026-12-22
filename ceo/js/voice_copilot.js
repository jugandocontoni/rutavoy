export class VoiceCopilot {
    constructor(onCommandCallback) {
        this.userName = localStorage.getItem('rutavoy_username') || 'Toni';
        this.muted = false;
        this.onCommand = onCommandCallback;
        this.synth = window.speechSynthesis;
        this.spanishVoice = null;
        this.recognition = null;
        this.isListening = false;

        this.initVoices();
        this.initRecognition();
        this.bindTextInput();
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

    speak(text, priority = false) {
        if (this.muted || !this.synth) return;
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


