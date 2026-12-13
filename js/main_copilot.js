import { VoiceCopilot } from './voice_copilot.js';
import { GeminiBrain } from './gemini_brain.js';

function buscarNodoPorTexto(busqueda) {
  if (!busqueda || typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return null;
  const q = String(busqueda).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  if (!q) return null;
  return nodosCache.find(n => {
    const nom = String(n.nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cod = String(n.codigo || '').toLowerCase();
    return nom.includes(q) || cod.includes(q);
  }) || null;
}

function buscarNodoCercanoPorCategoria(categorias) {
  if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria || typeof nodosCache === 'undefined') return null;
  const px = Number(ultimaTelemetria.x);
  const pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
  if (isNaN(px) || isNaN(pz)) return null;
  let mejor = null, minKm = 5.0;
  for (const n of nodosCache) {
    if (!categorias.includes(String(n.cat || '').toUpperCase())) continue;
    const km = (Math.hypot(Number(n.x) - px, Number(n.y) - pz) * 19) / 1000;
    if (km < minKm) { minKm = km; mejor = n; }
  }
  return mejor;
}

function obtenerContextoRutavoy() {
  let contrato = null;
  try { contrato = JSON.parse(localStorage.getItem('rt_contrato_activo') || 'null'); } catch (_) {}
  return {
    piloto: copilot.getNombrePiloto(),
    saldo_R$: typeof perfil !== 'undefined' && perfil ? Number(perfil.saldo || 0) : 0,
    camion_actual: document.getElementById('ui-camion')?.textContent || 'RENAULT_T',
    desgaste_pct: typeof perfil !== 'undefined' && perfil ? Number(perfil.desgaste || 0) : 0,
    energia_pct: typeof perfil !== 'undefined' && perfil ? Math.round(Number(perfil.energia ?? 100)) : 100,
    hambre_pct: typeof perfil !== 'undefined' && perfil ? Math.round(Number(perfil.hambre ?? 100)) : 100,
    sed_pct: typeof perfil !== 'undefined' && perfil ? Math.round(Number(perfil.sed ?? 100)) : 100,
    racha_limpia: typeof perfil !== 'undefined' && perfil ? Number(perfil.racha_limpia || 0) : 0,
    ruta_activa: contrato ? `${contrato.origenNom} -> ${contrato.destinoNom} (${contrato.km} km, +${contrato.pago} R$)` : 'Sin ruta fijada',
    telemetria_ets2: (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? {
      conectado: true,
      velocidad_kmh: Math.round(Number(ultimaTelemetria.vel_kmh || 0)),
      carga: ultimaTelemetria.carga || 'Sin remolque',
      combustible_l: Math.round(Number(ultimaTelemetria.comb_l || 0))
    } : { conectado: false }
  };
}

function ejecutarAccionesRutavoy(actions = []) {
  for (const act of actions) {
    if (!act || !act.type) continue;
    switch (act.type) {
      case 'FIJAR_DESTINO': {
        const nodo = buscarNodoPorTexto(act.busqueda);
        if (nodo && typeof fijarDestinoManual === 'function') fijarDestinoManual(nodo.codigo);
        else copilot.speak(`No he encontrado ningún destino llamado ${act.busqueda} en el mapa.`, true);
        break;
      }
      case 'DESFIJAR_RUTA':
        if (typeof window.desfijarRutaYRecomendar === 'function') window.desfijarRutaYRecomendar();
        break;
      case 'CENTRAR_CAMION':
        if (typeof centrarCamion === 'function') centrarCamion();
        break;
      case 'CONSUMIR_AREA': {
        const area = buscarNodoCercanoPorCategoria(['AREA', 'GASOLINERA', 'BASE']);
        if (area && typeof consumirEnArea === 'function') consumirEnArea(area.codigo, act.servicio || 'cafe');
        else copilot.speak('No tienes ningún área de servicio o gasolinera a menos de 5 kilómetros.', true);
        break;
      }
      case 'REPARAR_TALLER': {
        const taller = buscarNodoCercanoPorCategoria(['TALLER', 'BASE']);
        if (taller && typeof repararEnTaller === 'function') repararEnTaller(taller.codigo);
        else copilot.speak('No detecto ningún taller cercano a menos de 5 kilómetros.', true);
        break;
      }
      case 'CAMBIAR_TAB':
        if (typeof verTab === 'function' && act.tab) verTab(act.tab);
        break;
      case 'CAMBIAR_CANAL_CB':
        if (typeof cambiarCanalCB === 'function' && act.canal) cambiarCanalCB(Number(act.canal));
        break;
    }
  }
}

function respaldoLocalRutavoy(texto, ctx) {
  const t = texto.toLowerCase();
  if (t.includes('desfija') || t.includes('quita ruta') || t.includes('quitar ruta') || t.includes('recomienda') || t.includes('cercan')) {
    return { speech: '', actions: [{ type: 'DESFIJAR_RUTA' }] };
  }
  const mDest = t.match(/(?:fija|fijar|llevame|llévame|ruta a|destino a|ir a)\s+(.+)/i);
  if (mDest && mDest[1]) {
    const destTxt = mDest[1].trim();
    return { speech: `Buscando ruta hacia ${destTxt}.`, actions: [{ type: 'FIJAR_DESTINO', busqueda: destTxt }] };
  }
  if (t.includes('centra') || t.includes('donde estoy') || t.includes('dónde estoy')) {
    return { speech: 'Centrando el mapa en tu camión.', actions: [{ type: 'CENTRAR_CAMION' }] };
  }
  if (t.includes('cafe') || t.includes('café')) return { speech: 'Pidiendo un café en el área cercana.', actions: [{ type: 'CONSUMIR_AREA', servicio: 'cafe' }] };
  if (t.includes('comer') || t.includes('comida') || t.includes('hambre')) return { speech: 'Pidiendo comida en el área cercana.', actions: [{ type: 'CONSUMIR_AREA', servicio: 'comida' }] };
  if (t.includes('descans') || t.includes('dormir') || t.includes('sueño') || t.includes('cansad')) return { speech: 'Iniciando descanso reglamentario.', actions: [{ type: 'CONSUMIR_AREA', servicio: 'descanso' }] };
  if (t.includes('repara') || t.includes('taller')) return { speech: 'Solicitando reparación en el taller cercano.', actions: [{ type: 'REPARAR_TALLER' }] };
  if (t.includes('saldo') || t.includes('dinero') || t.includes('estado') || t.includes('como voy') || t.includes('cómo voy')) {
    return { speech: `Tienes ${ctx.saldo_R$} créditos, energía al ${ctx.energia_pct} por ciento, hambre al ${ctx.hambre_pct} por ciento y sed al ${ctx.sed_pct} por ciento.`, actions: [] };
  }
  return { speech: `He oído "${texto}". Puedes decirme fijar ruta a una ciudad, desfijar ruta, pedir café, reparar o consultar tu saldo; o activa el botón IA con tu clave para hablar libremente.`, actions: [] };
}

const brain = new GeminiBrain({ btnAiId: 'btn-gemini-ai', getContext: obtenerContextoRutavoy, fallbackHandler: respaldoLocalRutavoy });
const copilot = new VoiceCopilot({
  btnMicId: 'btn-voice-mic', btnMuteId: 'btn-voice-mute', btnNameId: 'btn-voice-name', inputCmdId: 'input-text-cmd', defaultName: 'Toni',
  onCommand: async (spokenOrTyped) => {
    const res = await brain.processCommand(spokenOrTyped);
    if (res.speech) copilot.speak(res.speech, true);
    if (res.actions && res.actions.length) ejecutarAccionesRutavoy(res.actions);
  }
});

window.rtHablarAhora = function(texto, prioridad) { copilot.speak(texto, !!prioridad); };
window.rvVoiceCopilot = copilot;
window.rvGeminiBrain = brain;
