window.rtActivarSeguimientoMapa = function() {
  const btnMapa = Array.from(document.querySelectorAll('.tabs button')).find(function(b) { return (b.textContent || '').includes('Mapa'); });
  if (btnMapa && document.body.classList.contains('en-tab-no-mapa')) btnMapa.click();
  if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true);
};
import { buscarEnBaseConocimiento } from './copilot_kb.js';
import { VoiceCopilot } from './voice_copilot.js?v=20261222202500';
import { GeminiBrain } from './gemini_brain.js?v=20261216154805';
import { CopilotMemory } from './copilot_memory.js';
const mem = new CopilotMemory();

let ultimasOpcionesLocales = [];
let ultimoNodoConsultado = null;

function guardarOpcionesDesdeMapa() {
  if (typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return;
  ultimasOpcionesLocales = nodosCache
    .filter(n => n && n.dueno_id && (typeof perfil === 'undefined' || !perfil || n.dueno_id !== perfil.id) && n.x != null && n.y != null)
    .map(n => ({ n, km: distKmCamion(n) ?? 99999 }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 5)
    .map(x => x.n);
}
function buscarEntregasMasInteresantes() {
  if (typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return [];
  return nodosCache
    .filter(n => n && n.x != null && n.y != null && String(n.cat || '').toUpperCase() !== 'BASE')
    .map(n => {
      const est = estimarPagoRapido(n);
      const ratioKm = est.base / Math.max(1, est.km);
      // Priorizar destinos entre 60 km y 650 km con dueño ajeno (+20%) o puertos
      const bonusScore = (est.tieneDuenoOtro ? 3.5 : 0) + (String(n.cat).toUpperCase() === 'PUERTO' ? 1.5 : 0);
      const rangoOptimo = (est.km >= 60 && est.km <= 650) ? 2.0 : 0;
      return { n, km: est.km, base: est.base, tieneDuenoOtro: est.tieneDuenoOtro, score: ratioKm + bonusScore + rangoOptimo };
    })
    .filter(x => x.km >= 40 && x.km <= 1100)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
function normTxt(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function distKmCamion(nodo) {
  if (!nodo || nodo.x == null || nodo.y == null) return null;
  let px = null, pz = null;
  if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null) {
    px = Number(ultimaTelemetria.x);
    pz = Number(ultimaTelemetria.z ?? ultimaTelemetria.y);
  } else if (typeof origenViaje !== 'undefined' && origenViaje) {
    px = Number(origenViaje.x);
    pz = Number(origenViaje.y);
  }
  if (px === null || pz === null || isNaN(px) || isNaN(pz)) return null;
  return Math.max(10, Math.round((Math.hypot(Number(nodo.x) - px, Number(nodo.y) - pz) * 19) / 1000));
}

function buscarNodoInteligente(busqueda, soloDeOtros = false, catFiltro = null) {
  if (typeof nodosCache === 'undefined' || !Array.isArray(nodosCache)) return null;
  const q = normTxt(busqueda)
    .replace(/\b(la|el|los|las|de|del|al|a|en|hacia|para|un|una|puerto|gasolinera|empresa|taller|area|ciudad)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();

  let candidatos = nodosCache.filter(n => n && n.x != null && n.y != null);
  if (soloDeOtros) {
    candidatos = candidatos.filter(n => n.dueno_id && (typeof perfil === 'undefined' || !perfil || n.dueno_id !== perfil.id));
  }
  if (catFiltro) {
    candidatos = candidatos.filter(n => String(n.cat || '').toUpperCase() === catFiltro);
  }

  if (!q) {
    return candidatos.map(n => ({ n, km: distKmCamion(n) ?? 99999 })).sort((a, b) => a.km - b.km)[0]?.n || null;
  }

  const exacto = candidatos.find(n => normTxt(n.nombre) === q || normTxt(n.codigo) === q);
  if (exacto) return exacto;

  const parciales = candidatos.filter(n => normTxt(n.nombre).includes(q) || normTxt(n.codigo).includes(q));
  if (parciales.length) {
    return parciales.map(n => ({ n, km: distKmCamion(n) ?? 99999 })).sort((a, b) => a.km - b.km)[0].n;
  }
  return null;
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

function estimarPagoRapido(nodo) {
  const km = distKmCamion(nodo) || 150;
  const propio = typeof window.rtEsCamionPropio === 'function' ? window.rtEsCamionPropio() : true;
  const tieneDuenoOtro = !!(nodo.dueno_id && (typeof perfil === 'undefined' || !perfil || nodo.dueno_id !== perfil.id));
  let base = Math.round(350 + km * 6.8);
  if (!propio) base = Math.round(base * 0.80);
  if (tieneDuenoOtro) base = Math.round(base * 1.20);
  return { km, base, tieneDuenoOtro };
}

function obtenerContextoRutavoy() {
  const codDest = (typeof destinoManualCod !== 'undefined' && destinoManualCod)
    ? destinoManualCod
    : (typeof perfil !== 'undefined' && perfil && perfil.destino_activo ? perfil.destino_activo : '');
  const destObj = (codDest && typeof nodosMap !== 'undefined' && nodosMap[codDest]) ? nodosMap[codDest] : null;
  const kmRestTxt = document.getElementById('hud-km-rest')?.textContent || '';
  const pagoNetoTxt = document.getElementById('hud-pago')?.textContent || '';
  const combTxt = document.getElementById('hud-comb')?.textContent || '';
  const tel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : null;

  let rutaTxt = 'Sin ruta fijada';
  if (destObj || codDest) {
    const nom = destObj ? destObj.nombre : codDest;
    rutaTxt = 'Destino: ' + nom + (kmRestTxt && kmRestTxt !== '—' ? ' | Restante: ' + kmRestTxt : '') + (pagoNetoTxt && pagoNetoTxt !== '—' ? ' | Pago neto estimado: ' + pagoNetoTxt : '');
  }

  return {
    piloto: copilot.getNombrePiloto(),
    saldo_R$: typeof perfil !== 'undefined' && perfil ? Number(perfil.saldo || 0) : 0,
    camion_actual: document.getElementById('ui-camion')?.textContent || 'RENAULT_T',
    racha_limpia: typeof perfil !== 'undefined' && perfil ? Number(perfil.racha_limpia || 0) : 0,
    combustible: combTxt || '—',
    telemetria_ets2: tel && tel.conectado ? {
      conectado: true,
      vel_kmh: Number(tel.vel_kmh ?? tel.vel ?? 0),
      carga: tel.carga || 'Sin remolque',
      origen_juego: tel.origen || '',
      destino_juego: tel.destino || ''
    } : { conectado: false },
    memoria_usuario: mem.resumenParaPrompt(),
    ruta_activa: rutaTxt
  };
}

function ejecutarAccionesRutavoy(actions = []) {
  for (const act of actions) {
    if (!act || !act.type) continue;
    const tipo = String(act.type || '').toUpperCase();
    try {
      switch (tipo) {
        case 'FIJAR_DESTINO': {
          const nodo = act.nodoObj || buscarNodoInteligente(act.busqueda, !!act.soloDeOtros, act.cat || null);
          if (nodo && typeof fijarDestinoManual === 'function') fijarDestinoManual(nodo.codigo);
          else copilot.speak(`No he encontrado ningún destino llamado ${act.busqueda || 'así'} en el mapa.`, true);
          break;
        }
        case 'DESFIJAR_RUTA':
          if (typeof window.desfijarRutaYRecomendar === 'function') window.desfijarRutaYRecomendar();
          break;
        case 'ZOOM_MAPA': {
          const m = window.map || (typeof map !== 'undefined' ? map : null);
          const dir = String(act.direccion || 'acercar').toLowerCase();
          const pct = Number(act.porcentaje || 20);
          const delta = Math.max(1, Math.round(pct / 15));
          if (m && typeof m.getZoom === 'function' && typeof m.setZoom === 'function') {
            const zAct = Number(m.getZoom());
            const zMin = typeof m.getMinZoom === 'function' ? m.getMinZoom() : 0;
            const zMax = typeof m.getMaxZoom === 'function' ? m.getMaxZoom() : 12;
            let zDest = zAct;
            if (dir === 'alejar' || dir === 'bajar' || dir === 'reducir' || dir === 'menos') {
              zDest = Math.max(zMin, zAct - delta);
            } else if (dir === 'europa') {
              zDest = Math.max(zMin, Math.min(zMax, 4));
            } else if (dir === 'maximo') {
              zDest = zMax;
            } else {
              zDest = Math.min(zMax, zAct + delta);
            }
            m.setZoom(zDest, { animate: true });
          } else {
            const sel = (dir === 'alejar' || dir === 'bajar' || dir === 'reducir' || dir === 'menos')
              ? '.leaflet-control-zoom-out'
              : '.leaflet-control-zoom-in';
            const b = document.querySelector(sel);
            if (b) { b.click(); if (delta > 1) b.click(); }
          }
          break;
        }
        case 'VER_CIUDAD':
          if (act.busqueda && typeof nodosCache !== 'undefined' && typeof irAMonumento === 'function') {
            const q = String(act.busqueda).toLowerCase().trim();
            const n = nodosCache.find(x => (x.nombre || '').toLowerCase().includes(q));
            if (n && n.x != null && n.y != null) irAMonumento(n.x, n.y);
          }
          break;
        case 'FILTRAR_MAPA':
          if (typeof aplicarFiltroMapa === 'function') aplicarFiltroMapa(act.filtro || 'todos');
          break;
        case 'BUSCAR_GASOLINERA': {
          const tel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : null;
          const cx = (tel && tel.x != null) ? Number(tel.x) : null;
          const cz = (tel && (tel.z ?? tel.y) != null) ? Number(tel.z ?? tel.y) : null;
          let mejorGas = null, dMin = Infinity;
          if (typeof nodosCache !== 'undefined' && typeof distKmEts === 'function' && cx !== null && cz !== null) {
            for (const n of nodosCache) {
              if (String(n.cat || '').toUpperCase() !== 'GASOLINERA' || n.x == null || n.y == null) continue;
              const d = distKmEts(cx, cz, n.x, n.y);
              if (d < dMin) { dMin = d; mejorGas = n; }
            }
          }
          if (typeof aplicarFiltroMapa === 'function') aplicarFiltroMapa('gas');
          if (mejorGas) {
            if (typeof irAMonumento === 'function') irAMonumento(mejorGas.x, mejorGas.y);
            if (typeof abrirFichaNodo === 'function') abrirFichaNodo(mejorGas.codigo);
            copilot.speak('Gasolinera más cercana: ' + (mejorGas.nombre || mejorGas.codigo) + ', a ' + Math.max(1, Math.round(dMin)) + ' kilómetros. Al repostar en ETS2 y arrancar se cobrará automáticamente.', true);
          } else {
            copilot.speak('He filtrado las gasolineras en el mapa. Reposta directamente en ETS2 y el cobro será automático al arrancar.', true);
          }
          break;
        }
        case 'BUSCAR_MEJOR_RUTA': {
          if (typeof generarBolsa === 'function') generarBolsa();
          const sbEl = document.querySelector('aside.sidebar');
          if (sbEl) sbEl.classList.add('rv-drawer-open');
          break;
        }
        case 'ABRIR_MODAL':
          if (act.modal === 'cerrar') document.querySelectorAll('.overlay:not(.hidden), .modal-bg:not(.hidden)').forEach(m => m.classList.add('hidden'));
          else if (act.modal === 'instrucciones' && typeof abrirModal === 'function') abrirModal('modal-instrucciones');
          else if (act.modal === 'soporte' && typeof abrirSoporte === 'function') abrirSoporte();
          break;
        case 'CONTROL_VOZ':
          if (act.modo === 'silenciar' && window.rvVoiceCopilot && !window.rvVoiceCopilot.isMuted) window.rvVoiceCopilot.toggleMute();
          else if (act.modo === 'activar' && window.rvVoiceCopilot && window.rvVoiceCopilot.isMuted) window.rvVoiceCopilot.toggleMute();
          else if (act.modo === 'manos_libres_on' && window.rvVoiceCopilot && !window.rvVoiceCopilot.handsFree) window.rvVoiceCopilot.toggleHandsFree();
          else if (act.modo === 'manos_libres_off' && window.rvVoiceCopilot && window.rvVoiceCopilot.handsFree) window.rvVoiceCopilot.toggleHandsFree();
          break;
        case 'SEGUIR_CAMION': {
          const activar = act.activar !== false;
          if (activar) {
            if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true);
            const btn = document.getElementById('btn-seguir');
            if (btn) btn.classList.add('follow-on');
          } else {
            if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(false);
            if (window._rtSeguirMapaTimer) {
              clearInterval(window._rtSeguirMapaTimer);
              window._rtSeguirMapaTimer = null;
            }
            const btn = document.getElementById('btn-seguir');
            if (btn) btn.classList.remove('follow-on');
          }
          break;
        }
        case 'CENTRAR_CAMION': {
          const btnSeg = document.getElementById('btn-seguir');
          if (typeof seguirCamion !== 'undefined' && !seguirCamion && typeof toggleSeguirCamion === 'function') {
            toggleSeguirCamion(); if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true);
          } else if (btnSeg && !btnSeg.classList.contains('active')) {
            btnSeg.click();
          } else if (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && ultimaTelemetria.x != null && typeof irAMonumento === 'function') {
            if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true);
          }
          break;
        }
        case 'CONSUMIR_AREA': {
          const area = buscarNodoCercanoPorCategoria(['AREA', 'GASOLINERA', 'BASE']);
          if (area && typeof consumirEnArea === 'function') consumirEnArea(area.codigo, act.servicio || 'cafe');
          else copilot.speak('No tienes ningún área de servicio o gasolinera a menos de 5 kilómetros.', true);
          break;
        }
        case 'REPARAR_TALLER': {
          (async function() {
            if (typeof window.rtTieneOfertaParada === 'function' && window.rtTieneOfertaParada()) {
              window.rtConfirmarServicioParada();
              return;
            }
            const taller = buscarNodoCercanoPorCategoria(['TALLER', 'BASE']);
            if (!taller) {
              copilot.speak('No detecto ningún taller cercano a menos de 5 kilómetros.', true);
              return;
            }
            const desgAct = Math.min(100, Math.max(Number((perfil && perfil.desgaste_acum) || 0), Number(localStorage.getItem('rt_desgaste_local') || 0)));
            if (desgAct < 0.5) {
              copilot.speak('El camión no tiene desgaste suficiente para reparar.', true);
              return;
            }
            await sb.from('rt_pilotos').update({ desgaste_acum: desgAct }).eq('id', perfil.id);
            const costeT = Math.max(10, Math.round(desgAct * 20));
            const esAjenoT = Boolean(taller.dueno_id && taller.dueno_id !== perfil.id);
            const comT = esAjenoT ? Math.max(5, Math.round(costeT * 0.40)) : 0;
            if (!window._rvPermitirReparacionAuto) {
              window._rvPropuestaTaller = { taller: taller, expira: Date.now() + 30000 };
              if (window.rvVoiceCopilot) window.rvVoiceCopilot.wakeWindowUntil = Date.now() + 30000;
              copilot.speak('Reparar en ' + (taller.nombre || 'el taller') + ' cuesta ' + costeT + ' créditos R$. Di sí o acepto para confirmar.', true);
              return;
            }
            window._rvPermitirReparacionAuto = false;
            const { error: errT } = await sb.rpc('rt_procesar_servicio_parada', {
              p_dueno_id: esAjenoT ? taller.dueno_id : null,
              p_piloto_apodo: perfil.apodo || 'Piloto',
              p_tipo: 'TALLER',
              p_establecimiento: taller.nombre || 'Taller',
              p_detalle: (Math.round(desgAct * 10) / 10) + '% de desgaste puesto a punto',
              p_coste: costeT,
              p_comision: comT,
              p_limpiar_desgaste: true,
              p_desgaste: desgAct
            });
            if (errT) {
              if (typeof toast === 'function') toast(errT.message, 'err');
            } else {
              perfil.desgaste_acum = 0;
              localStorage.setItem('rt_desgaste_local', '0');
              if (typeof cargarPerfil === 'function') await cargarPerfil();
              copilot.speak('Puesta a punto completada en ' + (taller.nombre || 'el taller') + '. Desgaste al cero por ciento por ' + costeT + ' créditos.', true);
            }
          })();
          break;
        }
        case 'CAMBIAR_TAB':
          if (typeof verTab === 'function' && act.tab) verTab(act.tab, document.querySelector('.tabs button'));
          break;
        case 'CAMBIAR_CANAL_CB':
          if (typeof cambiarCanalCB === 'function' && act.canal) cambiarCanalCB(Number(act.canal));
          break;
        case 'EJECUTAR_JS':
          if (act.codigo) {
            const fn = new Function(String(act.codigo));
            fn();
          }
          break;
      }
    } catch (e) {
      console.warn('[Copiloto Acción]', tipo, e);
    }
  }
}

function auditarSistemaRutavoy(ctx) {
  const consejos = [];
  if (!ctx.telemetria_ets2 || !ctx.telemetria_ets2.conectado) {
    consejos.push('El puente de telemetría 8765 no está conectado ahora mismo; abre puente_rutavoy.exe si vas a conducir.');
  }
  
  const numMios = typeof nodosCache !== 'undefined' && typeof perfil !== 'undefined' && perfil ? nodosCache.filter(n => n.dueno_id === perfil.id).length : 0;
  if (ctx.saldo_R$ >= 250000) {
    consejos.push(`Tienes ${ctx.saldo_R$.toLocaleString('es-ES')} créditos disponibles y ${numMios} propiedades: te recomiendo invertir en un puerto o base estratégica para cobrar tasas pasivas altas.`);
  }
  if (ctx.ruta_activa === 'Sin ruta fijada') {
    consejos.push('No tienes ruta fijada; di desfija la ruta para ver los cinco destinos cercanos de compañeros con veinte por ciento extra.');
  }
  if (!consejos.length) {
    return 'He revisado todo el sistema y está impecable: telemetría activa, camión en buen estado, necesidades cubiertas y economía saneada. ¡A hacer kilómetros!';
  }
  return 'Auditoría completada. ' + consejos.join(' ');
}
function respaldoLocalRutavoy(texto, ctx) {
  const _rawMem = String(texto || '').trim();
  const _tMem = normTxt(_rawMem);
  if (typeof window.rtTieneOfertaParada === 'function' && window.rtTieneOfertaParada() && /\b(si|vale|adelante|repara|reposta|autorizo|confirmo|hazlo)\b/.test(_tMem)) {
    window.rtConfirmarServicioParada();
    return { speech: '', actions: [] };
  }

  const _mAlias = _rawMem.match(/^(?:hola\s+|oye\s+|ey\s+)?(?:aprende|memoriza|recuerda)\s+que\s+(?:cuando\s+diga\s+)?["']?([^"']+?)["']?\s+(?:significa|es|equivale\s+a|quiere\s+decir)\s+["']?(.+?)["']?$/i);
  if (_mAlias && _mAlias[1] && _mAlias[2]) {
    mem.aprenderAlias(_mAlias[1], _mAlias[2]);
    return { speech: `Aprendido. Cuando digas ${_mAlias[1].trim()}, ejecutaré ${_mAlias[2].trim()}.`, actions: [] };
  }
  const _mNota = _rawMem.match(/^(?:recuerda|memoriza|apunta|guarda)\s+que\s+(.+)/i);
  if (_mNota && _mNota[1]) {
    mem.guardarNota(_mNota[1]);
    return { speech: `Memorizado: ${_mNota[1].trim()}.`, actions: [] };
  }
  if (/(que tienes memorizado|qué tienes memorizado|que has aprendido|qué has aprendido|lee tu memoria|tus notas)/.test(_tMem)) {
    const todo = [...Object.entries(mem.data.alias).map(([k, v]) => `${k} equivale a ${v}`), ...mem.data.notas.map(n => n.texto)];
    return { speech: todo.length ? `Tengo memorizado: ${todo.slice(0, 6).join('. ')}.` : 'Todavía no me has enseñado nada.', actions: [] };
  }
  if (/(borra tu memoria|olvida todo|borra lo aprendido)/.test(_tMem)) {
    mem.borrarTodo();
    return { speech: 'Memoria borrada por completo.', actions: [] };
  }
  if (/(que sabes|qué sabes|que puedo pedirte|qué puedo pedirte|que haces|qué haces)\s+(?:de|sobre|del|de las|de los)\s+(.+)/.test(_tMem)) {
    if (_tMem.includes('gasolinera')) return { speech: 'Sobre gasolineras puedo: marcar solo gasolineras en el mapa, llevarte a la gasolinera más cercana, pedir café o comida si estás cerca, o decirte cuánto gasoil te queda.', actions: [] };
    if (_tMem.includes('ruta') || _tMem.includes('entrega') || _tMem.includes('viaje')) return { speech: 'Sobre rutas puedo: fijar destino a cualquier ciudad o empresa, buscarte las tres entregas más rentables, llevarte a la propiedad más cercana de un compañero con veinte por ciento extra, desfijar la ruta o calcular cuánto tardas en llegar.', actions: [] };
    if (_tMem.includes('mapa') || _tMem.includes('zoom')) return { speech: 'Sobre el mapa puedo: subir o bajar el zoom por porcentaje, seguir o soltar tu camión, centrarte en tu posición y filtrar gasolineras, empresas, talleres o tus propiedades.', actions: [] };
    if (_tMem.includes('taller') || _tMem.includes('camion') || _tMem.includes('camión')) return { speech: 'Sobre talleres y camión puedo: mostrar solo talleres en el mapa, decirte tu velocidad y desgaste, o reparar el camión si estás a menos de 5 kilómetros de un taller.', actions: [] };
  }
  texto = mem.traducirAlias(_tMem);
  {
    const _tProt = String(texto || '').toLowerCase().replace(/^[,.;:!\s]+|[,.;:!\s]+$/g, '').trim();
    const _destActCod = (typeof destinoManualCod !== 'undefined' && destinoManualCod)
      ? destinoManualCod
      : ((typeof perfil !== 'undefined' && perfil && perfil.destino_activo) ? perfil.destino_activo : '');
    const _hayRutaActiva = Boolean(
      _destActCod &&
      !(window._rvCadenaActiva && (window._rvCadenaActiva.fase === 'recogida' || window._rvCadenaActiva.fase === 'eligiendo_destino'))
    );
    if (_hayRutaActiva && /^(?:oye\s+|copiloto\s+)?(?:sigue|sigueme|sígueme|continua|continúa|seguir|seguir\s+(?:ruta|camion|camión))$/.test(_tProt)) {
      if (typeof window.rtFijarSeguimiento === 'function') window.rtFijarSeguimiento(true);
      const _nomDest = (typeof nodosMap !== 'undefined' && nodosMap[_destActCod] && nodosMap[_destActCod].nombre)
        ? nodosMap[_destActCod].nombre
        : _destActCod;
      return { speech: `Seguimos en tu ruta activa hacia ${_nomDest}. No he cambiado el destino.`, actions: [] };
    }
  }
  {
    const _tFull = String(texto || '').toLowerCase().replace(/^[,.;:!\s]+|[,.;:!\s]+$/g, '').trim();
    if (/^(?:oye\s+|copiloto\s+)?(?:pantalla\s+completa|mapa\s+(?:en\s+grande|completo)|cerrar\s+todo)$/.test(_tFull)) {
      document.querySelectorAll('.overlay').forEach(function(el) { el.classList.add('hidden'); });
      const barraPng = document.getElementById('rv-tarjeta-bar');
      if (barraPng) barraPng.style.display = 'none';
      const btnMapa = document.querySelector("button[onclick*=\"verTab('mapa'\"]");
      if (btnMapa) btnMapa.click();
      else if (typeof verTab === 'function') verTab('mapa');
      try {
        if (!document.fullscreenElement && document.documentElement && typeof document.documentElement.requestFullscreen === 'function') {
          document.documentElement.requestFullscreen().catch(function() {});
        }
      } catch (_) {}
      setTimeout(function() {
        if (typeof map !== 'undefined' && map && typeof map.invalidateSize === 'function') {
          map.invalidateSize();
        }
      }, 180);
      return { speech: 'Mapa en pantalla completa.', actions: [] };
    }
  }
  {
    const _tCargas = String(texto || '').toLowerCase().replace(/^[,.;:!\s]+|[,.;:!\s]+$/g, '').trim();
    if (/^(?:oye\s+|copiloto\s+)?cerrar\s+cargas?$/.test(_tCargas)) {
      const btnMapa = document.querySelector("button[onclick*=\"verTab('mapa'\"]");
      if (btnMapa) btnMapa.click();
      else if (typeof verTab === 'function') verTab('mapa');
      return { speech: 'Cerrando ventana de cargas.', actions: [] };
    }
    if (/^(?:oye\s+|copiloto\s+)?cargas?$/.test(_tCargas)) {
      const btnNodos = document.querySelector("button[onclick*=\"verTab('nodos'\"]");
      if (btnNodos) btnNodos.click();
      else if (typeof verTab === 'function') verTab('nodos');
      return { speech: 'Abriendo cargas y destinos.', actions: [] };
    }
  }
  if (window._rvPropuestaTaller && Date.now() < window._rvPropuestaTaller.expira) {
    const _tTal = String(texto || '').toLowerCase().trim();
    if (/^(?:oye\s+|copiloto\s+)?(?:si|sí|acepto|repara|reparar|vale|dale)\b/.test(_tTal)) {
      const pt = window._rvPropuestaTaller;
      window._rvPropuestaTaller = null;
      const esAjeno = Boolean(pt.taller.dueno_id && perfil && pt.taller.dueno_id !== perfil.id);
      const com = esAjeno ? Math.max(5, Math.round(pt.coste * 0.40)) : 0;
      sb.rpc('rt_reparar_en_nodo_rutavoy', {
        p_taller_codigo: pt.taller.codigo || '',
        p_taller_nombre: pt.taller.nombre || 'Taller',
        p_desgaste: pt.desgaste,
        p_coste: pt.coste,
        p_dueno_id: esAjeno ? pt.taller.dueno_id : null,
        p_comision: com
      }).then(async function(res) {
        const d = res && res.data;
        if (!d || !d.ok) {
          const msgErr = (d && d.error) || (res && res.error && res.error.message) || 'no se pudo reparar';
          if (window.rvVoiceCopilot) window.rvVoiceCopilot.speak('No se completó la reparación: ' + msgErr + '.', true);
          return;
        }
        window._rvDesgastePuestoACeroHasta = Date.now() + 15000;
        try { localStorage.setItem('rt_desgaste_local', '0'); } catch (_) {}
        if (typeof cargarPerfil === 'function') await cargarPerfil();
        if (perfil) {
          perfil.saldo = Number(d.nuevo_saldo);
          perfil.desgaste_acum = 0;
        }
        const pctEl = document.getElementById('hud-desg-pct');
        const barEl = document.getElementById('hud-desg-bar');
        if (pctEl) pctEl.textContent = '0.0%';
        if (barEl) { barEl.style.width = '0%'; barEl.style.background = '#22c55e'; barEl.style.animation = 'none'; }
        const wrapEl = document.getElementById('hud-desg-wrap');
        if (wrapEl) wrapEl.classList.add('rv-sin-pulso');
        document.querySelectorAll('.rv-ico-emergencia').forEach(function(el) { el.classList.remove('rv-ico-emergencia'); });
        if (window.rvVoiceCopilot) {
          window.rvVoiceCopilot.speak('Reparado en ' + pt.taller.nombre + ' por ' + d.coste + ' créditos R$. Desgaste al cero por ciento.', true);
        }
      });
      return { speech: '', actions: [] };
    }
    if (/^(?:oye\s+|copiloto\s+)?(?:no|cancelar|ahora no)\b/.test(_tTal)) {
      window._rvPropuestaTaller = null;
      return { speech: 'Perfecto, seguimos sin reparar.', actions: [] };
    }
  }
  {
    const t = String(texto || '').toLowerCase().trim();
  const tLimpio = String(t || '').replace(/^[,.;:!\s]+/, '').trim();
  let idxOpcion = -1;
  if (/^(?:oye\s+|copiloto\s+)?(?:opcion\s*|opción\s*|la\s*|el\s*|numero\s*|número\s*)?(1|uno|una|primera|si|sí|acepto|aceptar|vale|vamos|dale)\b/.test(tLimpio)) idxOpcion = 0;
  else if (/^(?:oye\s+|copiloto\s+)?(?:opcion\s*|opción\s*|la\s*|el\s*|numero\s*|número\s*)?(2|dos|segunda)\b/.test(tLimpio)) idxOpcion = 1;
  else if (/^(?:oye\s+|copiloto\s+)?(?:opcion\s*|opción\s*|la\s*|el\s*|numero\s*|número\s*)?(3|tres|tercera)\b/.test(tLimpio)) idxOpcion = 2;

  const _rutaYaFijada = Boolean(((typeof destinoManualCod !== "undefined" && destinoManualCod) || (typeof perfil !== "undefined" && perfil && perfil.destino_activo)) && !(window._rvCadenaActiva && window._rvCadenaActiva.fase === "eligiendo_destino")); if (!_rutaYaFijada && idxOpcion >= 0 && (!window._rvPropuestasRuta || !window._rvPropuestasRuta.opciones || !window._rvPropuestasRuta.opciones[idxOpcion])) {
    if (typeof window.rvOfrecerDestinosParaMaterial === 'function') {
      const est = window._rvCadenaActiva || null;
      const orig = (est && est.origen) ? est.origen : (Array.isArray(nodosCache) ? nodosCache.find(n => n && String(n.cat || '').toUpperCase() === 'EMPRESA') : null);
      if (orig) window.rvOfrecerDestinosParaMaterial(orig, (est && est.material) ? est.material : 'bobinas de acero');
    }
  }
  if (idxOpcion >= 0 && window._rvPropuestasRuta && window._rvPropuestasRuta.opciones && window._rvPropuestasRuta.opciones[idxOpcion]) {
    const pack = window._rvPropuestasRuta;
    const elegida = pack.opciones[idxOpcion];
    ultimasOpcionesLocales = [];
    if (window._rvCadenaActiva) { window._rvCadenaActiva.fase = 'entrega'; window._rvCadenaActiva.cargado = true; }
    window._rvPropuestasRuta = null;
    window._rvPropuestaRuta = null;
    window._rvRutaActiva = {
      fase: 'entrega',
      origen: pack.origen,
      destino: elegida.nodo,
      km: elegida.km,
      premio: elegida.premio
    };
    const oxSal = pack.origen && pack.origen.x != null ? Number(pack.origen.x) : null;
    const oySal = pack.origen && pack.origen.y != null ? Number(pack.origen.y) : null;
    const kmSal = Math.max(0, Math.round(Number(elegida.km || 0)));
    window._rvRutaTarifaFija = {
      cod: elegida.nodo.codigo,
      km: kmSal,
      ox: oxSal,
      oy: oySal
    };
    if (typeof origenViaje !== 'undefined' && pack.origen) origenViaje = pack.origen;
    if (typeof destinoManualCod !== 'undefined') destinoManualCod = '';
    if (typeof perfil !== 'undefined' && perfil) {
      perfil.origen_activo = pack.origen ? pack.origen.codigo : null;
      perfil.destino_activo = elegida.nodo.codigo;
      perfil.origen_x = oxSal;
      perfil.origen_y = oySal;
      perfil.km_fijados = kmSal;
    }
    window._rvPermitirCambioDestino = true; if (typeof window.fijarDestinoManual === 'function') window.fijarDestinoManual(elegida.nodo.codigo);
    else if (typeof fijarDestinoManual === 'function') fijarDestinoManual(elegida.nodo.codigo);
    const premioTxt = Number(elegida.premio || 0).toLocaleString('es-ES');
    return {
      speech: `Opción ${idxOpcion + 1} aceptada (${elegida.tipo}, ${elegida.km} kilómetros, ganas ${premioTxt} créditos R$). Destino fijado en ${elegida.nodo.nombre}.`,
      actions: []
    };
  }  if (/(dame rutas|que rutas|qué rutas|propon ruta|propón ruta|nuevas rutas)/.test(t)) {
    if (typeof window.rvIniciarRecogidaCercana === 'function') window.rvIniciarRecogidaCercana(0); else if (typeof window.rtProponerRutaPorVoz === 'function') window.rtProponerRutaPorVoz(0);
    return { speech: '', actions: [] };
  }  if (typeof window.rvBuscarFaqExtendida === 'function' && /\b(como|cómo|que|qué|cual|cuál|cuanto|cuánto|cuanta|cuánta|donde|dónde|por que|por qué|explica|explicame|explícame|dime|funciona|sirve|comandos|ayuda|tarifa|peaje|combustible|taller|desgaste|saldo|duplicado|vtc|mercado|p2p|radio|png|pasaporte|flota|puente|8765|92|racha|f5|memoria)\b/i.test(t)) {
    const _respFaq = window.rvBuscarFaqExtendida(t);
    if (_respFaq) return { speech: _respFaq, actions: [] };
  }  if (/(donde pagan mas|dónde pagan más|demanda alta|cargas calientes|mejores destinos)/.test(t)) {
    const top = typeof window.rtNodosDemandaAlta === 'function' ? window.rtNodosDemandaAlta() : [];
    if (!top.length) return { speech: 'Aún no tengo nodos cargados en el mapa.', actions: [] };
    const nombres = top.map(n => n.nombre).join(', ');
    return { speech: `Los cinco destinos con demanda alta esta hora son: ${nombres}.`, actions: [] };
  }  if (/(zoom|acerca|acercar|aleja|alejar|amplia|ampliar|reduce|reducir)/.test(t)) {
    const mPct = t.match(/(\d+)\s*(?:%|por\s*ciento)?/);
    const pct = mPct ? Math.max(5, Math.min(100, Number(mPct[1]))) : 20;
    const bajar = /(baja|bajar|disminuye|disminuir|aleja|alejar|reduce|reducir|menos|quitar|vista general)/.test(t);
    return { speech: bajar ? `Bajando el zoom un ${pct} por ciento.` : `Subiendo el zoom un ${pct} por ciento.`, actions: [{ type: 'ZOOM_MAPA', direccion: bajar ? 'bajar' : 'subir', porcentaje: pct }] };
  }
  }
  {
    const t = String(texto || '').toLowerCase().trim();
  }
  const raw = String(texto || '').trim();
  const t = normTxt(raw);

  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|que tal|como estas|ey|hey)\b/.test(t)) {
    return {
      speech: `¡Muy buenas! Aquí estoy en cabina listo. Llevas ${ctx.camion_actual} y tienes ${ctx.saldo_R$.toLocaleString('es-ES')} créditos. ¿Adónde ponemos rumbo?`,
      actions: []
    };
  }
  if (/(deja de seguir|no sigas|suelta el camion|suelta el camión|mapa libre|dejar de seguir)/.test(t)) {
    return { speech: 'Seguimiento desactivado, mapa libre.', actions: [{ type: 'SEGUIR_CAMION', activar: false }] };
  }
  if (/(sigue al camion|sigue al camión|sigue mi camion|sigue mi camión|seguir camion|seguir camión|activa seguimiento|activar seguimiento|no me pierdas)/.test(t)) {
    return { speech: 'Seguimiento activado, te sigo en el GPS.', actions: [{ type: 'SEGUIR_CAMION', activar: true }] };
  }
  if (/(quien (esta|está) jugando|jugadores en ruta|ver jugadores|cuantos jugadores|cuántos jugadores|quien hay en el mapa|quién hay en el mapa)/.test(t)) {
    const lista = Object.values(window._rvRadarJugadores || {});
    const yo = window._rvYoEnRadar ? ' Tú también apareces en ruta.' : '';
    if (!lista.length) return { speech: 'Ahora mismo no hay otros jugadores en ruta en el mapa.' + yo, actions: [] };
    return { speech: 'Hay ' + lista.length + (lista.length === 1 ? ' jugador' : ' jugadores') + ' en ruta: ' + lista.map(function(j) { return (j.apodo || 'jugador') + (j.modo === 'taxi' ? ' en taxi' : ' en camión'); }).join(', ') + '.' + yo, actions: [] };
  }
  const mSeguir = t.match(/(?:sigue|seguir|centra en|enfoca a)\s+(?:a\s+)?([a-z0-9_.-]{2,30})$/);
  if (mSeguir && !/(camion|taxi|coche|skoda|vehiculo)/.test(mSeguir[1])) {
    const buscado = mSeguir[1].trim();
    const lista = Object.values(window._rvRadarJugadores || {});
    const j = lista.find(function(x) { return String(x.apodo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === buscado; }) ||
              lista.find(function(x) { return String(x.apodo || '').toLowerCase().includes(buscado); });
    if (j && typeof window.rtSeguirJugador === 'function') { window.rtSeguirJugador(j.piloto_id); return { speech: 'Siguiendo a ' + (j.apodo || 'ese jugador') + ' en el mapa.', actions: [] }; }
    return { speech: 'No veo a ' + buscado + ' en ruta ahora mismo.', actions: [] };
  }
  if (/(marca|marcame|márcame|filtra|solo|muestra|ensena|enseña|pon|ponme|ver|dame)\s+(?:solo\s+|las\s+|los\s+)?(gasolineras|empresas|talleres|mis propiedades|mis nodos|con dueno|con dueño|todos|todo)/.test(t)) {
    const mapF = { gasolineras: 'GASOLINERA', empresas: 'EMPRESA', talleres: 'TALLER', 'mis propiedades': 'MIOS', 'mis nodos': 'MIOS', 'con dueno': 'DUENO', 'con dueño': 'DUENO', todos: 'TODOS' };
    const clave = Object.keys(mapF).find(k => t.includes(k)) || 'TODOS'; if (clave === 'TODOS') return { speech: 'Mostrando todos los puntos en el mapa.', actions: [{ type: 'FILTRAR_MAPA', filtro: 'TODOS' }] };
    return { speech: `Mostrando ${clave} en el mapa.`, actions: [{ type: 'FILTRAR_MAPA', filtro: mapF[clave] }] };
  }
  if (/(cierra|cerrar)\s+(?:la\s+|esta\s+)?(ventana|modal|todo)/.test(t)) {
    return { speech: 'Cerrando ventana.', actions: [{ type: 'ABRIR_MODAL', cerrar: true }] };
  }
  if (/(abre|ver|ensena|enseña)\s+(?:las\s+|el\s+)?(instrucciones|manual|vip|cargas)/.test(t)) {
    return { speech: 'Abriendo ventana.', actions: [{ type: 'ABRIR_MODAL', modalId: idMod }] };
  }
  if (/(cuanto tardo|cuánto tardo|hora de llegada|tiempo restante|cuanto queda de ruta|cuánto queda de ruta)/.test(t)) {
    let contrato = null;
    contrato = (typeof window._rvContratoEts2 !== 'undefined' && window._rvContratoEts2) ? window._rvContratoEts2 : null;
    if (!contrato) return { speech: 'No tienes ninguna ruta fijada ahora mismo.', actions: [] };
    const vel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria && Number(ultimaTelemetria.vel_kmh) > 15) ? Number(ultimaTelemetria.vel_kmh) : 80;
    const mins = Math.max(1, Math.round((Number(contrato.km || 100) / vel) * 60));
    const h = Math.floor(mins / 60), m = mins % 60;
    return { speech: `Para llegar a ${contrato.destinoNom} te quedan unos ${h > 0 ? h + ' horas y ' + m + ' minutos' : m + ' minutos'}.`, actions: [] };
  }
  if (/(velocidad|combustible|gasoil|litros|autonomia|autonomía)/.test(t)) {
    if (typeof ultimaTelemetria === 'undefined' || !ultimaTelemetria) return { speech: window.rtEsMovilTablet ? 'En modo espectador no tengo tu velocidad hasta que aparezcas en ruta desde el PC.' : 'El puente de telemetría no está conectado ahora mismo.', actions: [] };
    return { speech: `Vas a ${Math.round(Number(ultimaTelemetria.vel_kmh || 0))} kilómetros por hora y te quedan ${Math.round(Number(ultimaTelemetria.comb_l || 0))} litros de gasoil.`, actions: [] };
  }
  if (/(mis propiedades|que tengo comprado|qué tengo comprado|cuantas propiedades|cuántas propiedades)/.test(t)) {
    const mios = (typeof nodosCache !== 'undefined' && typeof perfil !== 'undefined' && perfil) ? nodosCache.filter(n => n.dueno_id === perfil.id) : [];
    return { speech: mios.length ? `Tienes ${mios.length} propiedades: ${mios.slice(0, 5).map(n => n.nombre).join(', ')}.` : 'Aún no tienes propiedades a tu nombre.', actions: [] };
  }
  if (/(desfija|quita la ruta|quitar ruta|borra ruta|cancela ruta|que hago|donde llevo|recomienda|compañero|companero|5 puntos|cinco puntos)/.test(t)) {
    guardarOpcionesDesdeMapa(); return { speech: '', actions: [{ type: 'DESFIJAR_RUTA' }] };
  }
  const mConsulta = t.match(/(?:cuanto|precio|pagan|distancia|kilometros|km|lejos)\s+(?:hay\s+a|esta|a|hacia|hasta|por\s+ir\s+a)?\s*(.+)/);
  if (mConsulta && mConsulta[1] && !/(saldo|dinero|gasoil|combustible|tengo)/.test(mConsulta[1])) {
    const nodo = buscarNodoInteligente(mConsulta[1]);
    if (nodo) {
      ultimoNodoConsultado = nodo; const est = estimarPagoRapido(nodo);
      const extra = est.tieneDuenoOtro ? ' Además tiene dueño, así que lleva un veinte por ciento extra.' : '';
      return { speech: `${nodo.nombre} está a unos ${est.km} kilómetros y paga unos ${est.base.toLocaleString('es-ES')} créditos.${extra} Dime llévame a ${nodo.nombre} si quieres fijarla.`, actions: [] };
    }
  }
  if (/(propiedad|dueno|dueño|veinte por ciento|20%|20 por ciento)/.test(t) && /(fija|lleva|pon|busca|ruta|destino|ir)/.test(t)) {
    const nodoOtro = buscarNodoInteligente('', true);
    if (nodoOtro) {
      const est = estimarPagoRapido(nodoOtro);
      return { speech: `Fijando ruta hacia ${nodoOtro.nombre}, propiedad de un compañero a ${est.km} kilómetros con veinte por ciento extra.`, actions: [{ type: 'FIJAR_DESTINO', nodoObj: nodoOtro }] };
    }
  }
  const mDest = t.match(/(?:fija|fijar|fijame|pon|poner|ponme|llevame|llévame|rumbo a|ruta a|ruta hacia|destino a|ir a|vamos a|navega a)\s+(.+)/);
  if (mDest && mDest[1]) {
    const destTxt = mDest[1].trim();
    const cat = destTxt.includes('gasolinera') ? 'GASOLINERA' : destTxt.includes('taller') ? 'TALLER' : destTxt.includes('puerto') ? 'PUERTO' : null;
    const nodo = buscarNodoInteligente(destTxt, false, cat);
    if (nodo) {
      ultimoNodoConsultado = nodo; const est = estimarPagoRapido(nodo);
      return { speech: `Ruta fijada hacia ${nodo.nombre}, a ${est.km} kilómetros.`, actions: [{ type: 'FIJAR_DESTINO', nodoObj: nodo }] };
    }
    return { speech: `No encuentro ningún destino llamado ${destTxt} en el mapa.`, actions: [] };
  }
  if (/(cafe|café|despierta|sueno|sueño|dormir|descans|cansad)/.test(t)) {
    const esDormir = /(dormir|descans|cansad|sueno|sueño)/.test(t) && !/(cafe|café)/.test(t);
    return { speech: esDormir ? 'Buscando área cercana para descansar.' : 'Marchando un café bien cargado en el área cercana.', actions: [{ type: 'CONSUMIR_AREA', servicio: esDormir ? 'descanso' : 'cafe' }] };
  }
  if (/(repara|arregla|taller|averia|avería|roto)/.test(t)) {
    return { speech: 'Comprobando taller cercano para reparar el camión.', actions: [{ type: 'REPARAR_TALLER' }] };
  }
  if (/(canal 9|canal nueve|auxilio|emergencia)/.test(t)) {
    return { speech: 'Cambiando al Canal 9 de auxilio.', actions: [{ type: 'CAMBIAR_TAB', tab: 'radio' }, { type: 'CAMBIAR_CANAL_CB', canal: 9 }] };
  }
  if (/(canal 19|canal diecinueve|carretera)/.test(t)) {
    return { speech: 'Sintonizando Canal 19 de carretera.', actions: [{ type: 'CAMBIAR_TAB', tab: 'radio' }, { type: 'CAMBIAR_CANAL_CB', canal: 19 }] };
  }
  if (/(abre|ver|ensena|enseña|pon|ir a)\s+(?:la\s+|el\s+|los\s+|las\s+|mis\s+)?(mapa|flota|camiones|nodos|propiedades|mercado|pasaporte|medallas|radio|emisora|vtc|empresa)/.test(t)) {
    const mapTab = { mapa: 'mapa', flota: 'flota', camiones: 'flota', nodos: 'nodos', propiedades: 'misnodos', mercado: 'mercado', pasaporte: 'pasaporte', medallas: 'pasaporte', radio: 'radio', emisora: 'radio', vtc: 'vtcs', empresa: 'vtcs' };
    const clave = Object.keys(mapTab).find(k => t.includes(k)) || 'mapa';
    return { speech: `Abriendo ${clave}.`, actions: [{ type: 'CAMBIAR_TAB', tab: mapTab[clave] }] };
  }
  if (/(centra|donde estoy|ubicacion|ubicación|mi camion|mi camión)/.test(t)) {
    return { speech: 'Centrando el GPS sobre tu camión.', actions: [{ type: 'CENTRAR_CAMION' }] };
  }
  if (/(ruta activa|donde voy|adonde voy|cuanto falta|destino actual)/.test(t)) {
    return { speech: ctx.ruta_activa === 'Sin ruta fijada' ? 'Ahora mismo no tienes ruta fijada.' : `Tu ruta actual es ${ctx.ruta_activa}.`, actions: [] };
  }
  if (/(saldo|dinero|credito|crédito|estado|como voy|resumen)/.test(t)) { const _s = Math.round(Number((typeof perfil !== "undefined" && perfil && perfil.saldo) || 0)); return { speech: "Tu saldo actual es de " + _s.toLocaleString("es-ES") + " créditos.", actions: [] }; }
  if (/(ayuda|que sabes|comandos|ordenes|órdenes|funciones)/.test(t)) {
    return { speech: 'Puedes decirme: fíjame ruta a una ciudad, llévame a la propiedad más cercana de un compañero, cuánto pagan por ir a un sitio, desfija la ruta, pide café o comida, repara el camión, o dime cómo voy de estado.', actions: [] };
  }
  // Inteligencia local ampliada para consultas naturales en cabina
  const nombre = (ctx && ctx.piloto) || (typeof perfil !== 'undefined' && perfil && perfil.apodo) || 'Toni';
  const nList = (typeof nodosCache !== 'undefined' && Array.isArray(nodosCache)) ? nodosCache : [];
  const tel = (typeof ultimaTelemetria !== 'undefined' && ultimaTelemetria) ? ultimaTelemetria : null;
  const cx = tel && tel.x != null ? tel.x : null;
  const cz = tel && (tel.z ?? tel.y) != null ? (tel.z ?? tel.y) : null;

  function masCercano(catFiltro) {
    if (cx == null || cz == null || !nList.length) return null;
    let mejor = null, dMin = Infinity;
    for (const n of nList) {
      if (n.x == null || n.y == null) continue;
      if (catFiltro && String(n.cat || '').toUpperCase() !== catFiltro) continue;
      const d = Math.hypot(n.x - cx, n.y - cz) / 1000 * 18;
      if (d < dMin) { dMin = d; mejor = { nodo: n, km: Math.max(1, Math.round(d)) }; }
    }
    return mejor;
  }

  if (/(gasolina|gasoil|repost|combustible|diesel)/.test(t)) {
    const g = masCercano('GASOLINERA');
    const ir = /(lleva|lléva|fija|ruta|pon|ve|ir)/.test(t);
    if (g) {
      return {
        speech: `${nombre}, la gasolinera más cercana es ${g.nodo.nombre}, a unos ${g.km} kilómetros.${ir ? ' Te fijo ruta allí ahora mismo.' : ' Dime llévame a la gasolinera si quieres que te marque el GPS.'}`,
        actions: ir ? [{ type: 'FIJAR_DESTINO', busqueda: g.nodo.nombre }] : []
      };
    }
  }

  if (/(taller|repar|averi|averí|mecanico|mecánico|desgaste)/.test(t)) {
    const tl = masCercano('TALLER');
    const ir = /(lleva|lléva|fija|ruta|pon|ve|ir)/.test(t);
    const desg = Math.round(tel?.desgaste ?? perfil?.desgaste ?? 0);
    if (tl) {
      return {
        speech: `${nombre}, llevas el camión al ${desg} por ciento de desgaste. El taller más cercano es ${tl.nodo.nombre}, a ${tl.km} kilómetros.${ir ? ' Te pongo rumbo al taller.' : ''}`,
        actions: ir ? [{ type: 'FIJAR_DESTINO', busqueda: tl.nodo.nombre }] : []
      };
    }
  }

  if (/(descans|cafe|café|comer|)/.test(t)) {
    const ar = masCercano('AREA');
    const ir = /(lleva|lléva|fija|ruta|pon|ve|ir)/.test(t);
    if (ar) {
      return {
        speech: `${nombre}, tienes el área de servicio ${ar.nodo.nombre} a ${ar.km} kilómetros.${ir ? ' Te marco la ruta allí ahora.' : ''}`,
        actions: ir ? [{ type: 'FIJAR_DESTINO', busqueda: ar.nodo.nombre }] : []
      };
    }
  }

  if (/(que tengo cerca|qué tengo cerca|alrededor|cerca de mi|cerca de mí)/.test(t)) {
    const g = masCercano('GASOLINERA'), tl = masCercano('TALLER'), ar = masCercano('AREA');
    const partes = [];
    if (g) partes.push(`gasolinera ${g.nodo.nombre} a ${g.km} km`);
    if (tl) partes.push(`taller ${tl.nodo.nombre} a ${tl.km} km`);
    if (ar) partes.push(`área ${ar.nodo.nombre} a ${ar.km} km`);
    if (partes.length) return { speech: `${nombre}, cerca de tu posición tienes: ${partes.join(', ')}.`, actions: [] };
  }

  if (/(recomiend|consejo|que hago|qué hago|estrategia)/.test(t)) {
    return {
      speech: `${nombre}, para sacar el máximo beneficio conduce por debajo de noventa y dos kilómetros por hora sin dañar la carga, y busca entregas hacia propiedades de otros jugadores para cobrar el veinte por ciento extra. Si quieres que busque la carga más rentable, dime cuál es la ruta más interesante.`,
      actions: []
    };
  }

  const _respKb = buscarEnBaseConocimiento(t);
  if (_respKb) return { speech: _respKb, actions: [] };
  return { speech: `${nombre}, dime qué necesitas: puedo buscarte gasolineras, talleres, áreas, fijar destinos, consultar tu estado o buscar las rutas más rentables.`, actions: [] };
}

const respaldoLocalExclusivo = function(texto, ctx) {
  if (window.rvGeminiActivo()) {
    return { speech: 'Gemini no ha podido responder en este momento. Pulsa el botón Gemini ON para cambiar a la IA local.', actions: [] };
  }
  return respaldoLocalRutavoy(texto, ctx);
};
const brain = new GeminiBrain({
  btnAiId: 'btn-gemini-ai',
  getContext: obtenerContextoRutavoy,
  fallbackHandler: respaldoLocalExclusivo
});
const _origProcessCommand = brain.processCommand.bind(brain);
brain.processCommand = async function(texto) {
  if (window.rvGeminiPausada()) {
    return respaldoLocalRutavoy(texto, obtenerContextoRutavoy());
  }
  return _origProcessCommand(texto);
};
window.rvGeminiPausada = function() {
  return localStorage.getItem('rv_gemini_pausada') === '1';
};
window.rvGeminiActivo = function() {
  return !window.rvGeminiPausada() && typeof brain !== 'undefined' && !!brain.apiKey;
};
window.rvToggleGeminiTemporal = function() {
  const pausar = !window.rvGeminiPausada();
  localStorage.setItem('rv_gemini_pausada', pausar ? '1' : '0');
  if (typeof window.rvActualizarBtnGeminiToggle === 'function') window.rvActualizarBtnGeminiToggle();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (typeof copilot !== 'undefined' && copilot) {
    copilot.speak(pausar ? 'Gemini en pausa. IA local activada.' : 'Gemini activado. IA local desactivada.', true);
  }
};
window.rvActualizarBtnGeminiToggle = function() {
  const b = document.getElementById('btn-gemini-toggle');
  if (!b) return;
  const tieneKey = typeof brain !== 'undefined' && !!brain.apiKey;
  const activa = tieneKey && !window.rvGeminiPausada();
  b.textContent = activa ? '✨ Gemini: ON' : '🤖 IA Local: ON';
  b.style.color = activa ? '#38bdf8' : '#fbbf24';
  b.title = activa ? 'Pulsa para pausar Gemini temporalmente y usar la IA local' : 'Pulsa para activar Gemini (si tienes API Key configurada)';
};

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







































// Enlace directo garantizado a los botones de cabecera
setTimeout(() => {
  const bHF = document.getElementById('btn-voice-handsfree');
  if (bHF && !bHF.dataset.rvBound) {
    bHF.dataset.rvBound = '1';
    bHF.onclick = () => copilot.toggleHandsFree();
  }
  const bMic = document.getElementById('btn-voice-mic');
  if (bMic && !bMic.dataset.rvBound) {
    bMic.dataset.rvBound = '1';
    bMic.onclick = () => copilot.toggleListening();
  }
  const bMute = document.getElementById('btn-voice-mute');
  if (bMute && !bMute.dataset.rvBound) {
    bMute.dataset.rvBound = '1';
    bMute.onclick = () => copilot.toggleMute();
  }
  const bAi = document.getElementById('btn-gemini-ai');
  if (bAi && !document.getElementById('btn-gemini-toggle') && bAi.parentElement) {
    const bTog = document.createElement('button');
    bTog.id = 'btn-gemini-toggle';
    bTog.type = 'button';
    bTog.className = 'pill';
    bTog.style.cursor = 'pointer';
    bTog.style.fontWeight = '700';
    bTog.onclick = function() { window.rvToggleGeminiTemporal(); };
    bAi.insertAdjacentElement('afterend', bTog);
    window.rvActualizarBtnGeminiToggle();
  }
  window.rvActualizarBtnGeminiToggle();
  if (bAi && !bAi.dataset.rvBound) {
    bAi.dataset.rvBound = '1';
    bAi.onclick = () => brain.promptApiKey();
  }
}, 300);





























