const MEM_KEY = 'rv_copilot_memoria_v1';

export class CopilotMemory {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = JSON.parse(localStorage.getItem(MEM_KEY) || '{}');
      return {
        notas: Array.isArray(raw.notas) ? raw.notas : [],
        alias: (raw.alias && typeof raw.alias === 'object') ? raw.alias : {}
      };
    } catch (_) {
      return { notas: [], alias: {} };
    }
  }

  _save() {
    localStorage.setItem(MEM_KEY, JSON.stringify(this.data));
  }

  aprenderAlias(fraseDisparador, ordenReal) {
    const k = String(fraseDisparador || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const v = String(ordenReal || '').trim();
    if (!k || !v) return false;
    this.data.alias[k] = v;
    this._save();
    return true;
  }

  guardarNota(texto) {
    const clean = String(texto || '').trim();
    if (!clean) return false;
    this.data.notas.unshift({ texto: clean, fecha: new Date().toLocaleDateString('es-ES') });
    if (this.data.notas.length > 40) this.data.notas = this.data.notas.slice(0, 40);
    this._save();
    return true;
  }

  traducirAlias(textoNormalizado) {
    let out = textoNormalizado;
    for (const [k, v] of Object.entries(this.data.alias)) {
      if (out === k || out.includes(k)) {
        out = out.replace(k, v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      }
    }
    return out;
  }

  resumenParaPrompt() {
    return {
      comandos_ensenados_por_usuario: this.data.alias,
      notas_memorizadas: this.data.notas.map(n => n.texto)
    };
  }

  borrarTodo() {
    this.data = { notas: [], alias: {} };
    this._save();
  }
}
