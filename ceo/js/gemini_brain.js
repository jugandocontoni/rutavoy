export class GeminiBrain {
    constructor() {
        this.apiKey = localStorage.getItem('ceo_gemini_key') || '';
        this.history = [];
    }
    promptKey() {
        const key = window.prompt('Pega tu API Key de Google AI Studio:', this.apiKey);
        if (key !== null && key.trim()) { this.apiKey = key.trim(); localStorage.setItem('ceo_gemini_key', this.apiKey); return true; }
        return false;
    }
    isEnabled() { return Boolean(this.apiKey && this.apiKey.length > 10); }

    async ask(userMessage, gameSnapshot) {
        const sys = `Eres el Director Adjunto IA de RUTAVOY (simulador realista de transporte, industria y economía en España). Hablas en español de España, de forma brillante, cercana y concisa (máximo 3 frases para leerse en voz alta), llamando al usuario ${gameSnapshot.userName}. La moneda es R$.

ESTADO ACTUAL EN TIEMPO REAL:
- Capital en caja: ${Math.round(gameSnapshot.money)} R$
- Conductores contratados: ${JSON.stringify(gameSnapshot.drivers)}
- Empresas y Refinerías: ${JSON.stringify(gameSnapshot.companies)}

REGLAS DE ACCIÓN OBLIGATORIAS:
Responde SIEMPRE en JSON válido con esta estructura exacta:
{
  "speech": "Lo que dirás en voz alta a ${gameSnapshot.userName}",
  "actions": []
}

Si ${gameSnapshot.userName} te pide contratar un conductor/camión, DEBES incluir en "actions":
{ "type": "HIRE_DRIVER" }
(Nota: Cuesta 38.000 R$. Los nombres se asignan por orden: Pepe, Carlos, Lucía, Javier, Marta, Antonio. Si acabas de contratar al primer conductor, se llamará "Pepe", y puedes encadenar en el mismo array "actions" una orden DISPATCH para "Pepe").

Si ${gameSnapshot.userName} te pide mandar a un conductor a algún sitio, DEBES incluir en "actions":
{ "type": "DISPATCH", "driverName": "Pepe", "targetId": "ID_DESTINO", "action": "TAREA" }
- IDs válidos de destino: "ref_gibraltar" (San Roque), "ref_huelva" (Huelva), "es_cordoba_a4" (Gasolinera Córdoba), "es_ecija_a4" (Gasolinera Écija), "es_sevilla_se30" (Gasolinera Sevilla), "es_bailen_a4" (Gasolinera Jaén), "es_malaga_a45" (Gasolinera Málaga), "es_madrid_a4" (Gasolinera Madrid), "aserradero_cordoba" (Aserradero Córdoba), "fabrica_muebles_alcala" (Fábrica Muebles Alcalá/Sevilla), "tienda_muebles_sevilla" (Tienda Muebles Sevilla), "almazara_jaen" (Almazara Jaén), "puerto_algeciras" (Puerto Algeciras), "hub_madrid_coslada" (Madrid), "puerto_valencia" (Valencia), "zal_barcelona" (Barcelona).
- Tareas válidas para "action": "LOAD_FUEL" (cargar gasoil), "UNLOAD_FUEL" (descargar gasoil), "LOAD_WOOD" (cargar madera), "UNLOAD_WOOD" (descargar madera) o null.

Si te pide comprar una empresa o refinería, incluye:
{ "type": "BUY_COMPANY", "targetId": "ID_EMPRESA" }`;

        this.history.push({ role: 'user', parts: [{ text: userMessage }] });
        const host = ['https://generativelanguage', 'googleapis', 'com'].join('.');
        const url = host + '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(this.apiKey);

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    system_instruction: { parts: [{ text: sys }] },
                    contents: this.history.slice(-6),
                    generationConfig: { temperature: 0.6, response_mime_type: 'application/json' }
                })
            });
            const data = await res.json();
            if (!res.ok || data.error) return null;
            let txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            txt = txt.replace(/```json|```/g, '').trim();
            this.history.push({ role: 'model', parts: [{ text: txt }] });
            return JSON.parse(txt);
        } catch (err) {
            return null;
        }
    }
}

