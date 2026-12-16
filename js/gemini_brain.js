const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-31b-it'];

export class GeminiBrain {
  constructor(options = {}) {
    this.storageKey = options.storageKey || 'rv_user_gemini_api_key';
    this.apiKey = localStorage.getItem(this.storageKey) || '';
    this.btnAi = document.getElementById(options.btnAiId || 'btn-gemini-ai');
    this.getContext = typeof options.getContext === 'function' ? options.getContext : () => ({});
    this.fallbackHandler = typeof options.fallbackHandler === 'function' ? options.fallbackHandler : () => ({ speech: '', actions: [] });

    this.history = [];
    this.maxHistory = 8;
    this._busy = false;

    this._syncUI();
  }

  hasValidKey() {
    const k = String(this.apiKey || '').trim();
    return k.length >= 16;
  }

  promptApiKey() {
    const actual = this.apiKey ? `${this.apiKey.slice(0, 6)}...` : '';
    const input = window.prompt(
      'Pega tu API Key gratuita de Google AI Studio (formato AQ. o AIza...) para activar el Copiloto IA de RUTAVOY.\nDéjalo vacío para desconectarla:',
      actual
    );
    if (input === null) return;
    const trimmed = input.trim();
    if (!trimmed) {
      this.apiKey = '';
      localStorage.removeItem(this.storageKey);
      this.history = [];
      this._syncUI();
      if (typeof toast === 'function') toast('🧠 IA desconectada', 'info');
      return;
    }
    if (trimmed.endsWith('...') && this.apiKey) return;
    if (trimmed.length < 16) {
      window.alert('Clave demasiado corta. Pega la API Key completa.');
      return;
    }
    this.apiKey = trimmed;
    localStorage.setItem(this.storageKey, this.apiKey);
    this.history = [];
    this._syncUI();
    if (typeof toast === 'function') toast('🧠 API Key de Google Gemini guardada y activa', 'ok');
  }

  _buildSystemPrompt(ctx) {
    return `Eres el Copiloto Inteligente de cabina en RUTAVOY (simulador de economía real y GPS en vivo para Euro Truck Simulator 2).
Dirígete siempre al conductor por su nombre: "${ctx.piloto}".

ESTADO ACTUAL DE LA CABINA Y EL PILOTO:
${JSON.stringify(ctx, null, 2)}

ACCIONES REALES QUE PUEDES DEVOLVER EN EL ARRAY "actions" (puedes devolver varias a la vez si el usuario pide varias cosas):
- { "type": "ZOOM_MAPA", "direccion": "acercar" | "alejar" | "europa" | "maximo" }
- { "type": "CENTRAR_CAMION" }
- { "type": "VER_CIUDAD", "busqueda": "nombre de ciudad o nodo para mover la cámara del mapa" }
- { "type": "FILTRAR_MAPA", "filtro": "todos" | "gas" | "empresa" | "taller" | "mias" | "dueno" | "area" | "puerto" }
- { "type": "FIJAR_DESTINO", "busqueda": "nombre de ciudad, empresa, gasolinera, taller, área o puerto" }
- { "type": "DESFIJAR_RUTA" }
- { "type": "BUSCAR_MEJOR_RUTA" }
- { "type": "BUSCAR_GASOLINERA" } (úsala cuando pida o confirme ir a repostar o recargar combustible; recuerda que el cobro del gasoil es automático al repostar en ETS2)
- { "type": "REPARAR_TALLER" }
- { "type": "CAMBIAR_TAB", "tab": "mapa" | "flota" | "nodos" | "misnodos" | "mercado" | "pasaporte" | "radio" | "vtcs" | "admin" }
- { "type": "ABRIR_MODAL", "modal": "instrucciones" | "vip" | "soporte" | "cerrar" }
- { "type": "CAMBIAR_CANAL_CB", "canal": 9 | 19 }
- { "type": "CONTROL_VOZ", "modo": "silenciar" | "activar" | "manos_libres_on" | "manos_libres_off" }
- { "type": "EJECUTAR_JS", "codigo": "código JS válido usando funciones reales de la web como window.map, verTab, aplicarFiltroMapa, fijarDestinoManual, abrirModal, etc. si la orden no encaja en las anteriores" }

REGLAS ESTRICTAS:
1. Responde ÚNICAMENTE con un JSON válido con las claves exactas "speech" y "actions".
2. "speech": respuesta natural, directa y de camionero en español de España (máximo 3 frases) que se leerá en voz alta.
3. "actions": array con las acciones a ejecutar (vacío [] si el usuario solo pregunta datos).
4. Nunca inventes personajes ficticios: trabaja exclusivamente con los datos reales de RUTAVOY y ETS2.`;
  }

  async processCommand(userText) {
    const clean = String(userText || '').trim();
    if (!clean) return { speech: '', actions: [] };
    if (this._busy) return { speech: '', actions: [] };

    const ctx = this.getContext();
    if (!this.hasValidKey()) return this.fallbackHandler(clean, ctx);

    this.history.push({ role: 'user', parts: [{ text: clean }] });
    if (this.history.length > this.maxHistory) this.history = this.history.slice(-this.maxHistory);

    const baseUrl = 'https://' + 'generativelanguage.googleapis.com' + '/v1beta/models';
    let lastErr = null;
    this._busy = true;

    try {
      for (const model of GEMINI_MODELS) {
        try {
          const url = `${baseUrl}/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: this._buildSystemPrompt(ctx) }] },
              contents: this.history,
              generationConfig: { temperature: 0.4, maxOutputTokens: 320 }
            })
          });

          if (!res.ok) {
            const errTxt = await res.text();
            throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
          }

          const data = await res.json();
          const rawTxt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const jsonMatch = rawTxt.match(/\{[\s\S]*\}/);
          let parsed = {};
          if (jsonMatch) {
            try { parsed = JSON.parse(jsonMatch[0]); } catch (_) { parsed = { speech: rawTxt.replace(/```json|```/g, '').trim(), actions: [] }; }
          } else {
            parsed = { speech: rawTxt.trim(), actions: [] };
          }

          const out = {
            speech: typeof parsed.speech === 'string' ? parsed.speech : 'Orden recibida.',
            actions: Array.isArray(parsed.actions) ? parsed.actions : []
          };

          this.history.push({ role: 'model', parts: [{ text: JSON.stringify(out) }] });
          if (this.btnAi) {
            this.btnAi.textContent = '🧠 GEMINI: ' + model;
            this.btnAi.style.background = '#14532d';
            this.btnAi.style.color = '#86efac';
          }
          if (this.history.length > this.maxHistory) this.history = this.history.slice(-this.maxHistory);
          return out;
        } catch (err) {
          lastErr = err;
        }
      }

      console.warn('[GeminiBrain] Error conectando con Google Gemini:', lastErr);
      if (typeof toast === 'function') toast('⚠️ Gemini: ' + (lastErr ? lastErr.message : 'Error de conexión'), 'warn');
      if (this.btnAi && this.hasValidKey()) {
        this.btnAi.textContent = '🧠 IA: LOCAL (Fallback)';
        this.btnAi.style.background = '#78350f';
        this.btnAi.style.color = '#fde68a';
      }
      this.history.pop();
      return this.fallbackHandler(clean, ctx);
    } finally {
      this._busy = false;
    }
  }

  _syncUI() {
    if (!this.btnAi) return;
    const on = this.hasValidKey();
    this.btnAi.textContent = on ? '🧠 IA: ON' : '🧠 IA';
    this.btnAi.style.border = on ? '1.5px solid #22c55e' : '';
    this.btnAi.style.color = on ? '#86efac' : '';
  }
}








