import { EMPRESAS_ANDALUCIA } from './empresas_andalucia.js';
import { AREAS_SERVICIO } from './areas_servicio.js';
import { REFINERIAS_ESPANA } from './refinerias_espana.js';
import { EMPRESAS_NACIONAL, AREAS_NACIONAL } from './expansion_espana.js';
import { VoiceCopilot } from './voice_copilot.js?v=20261223003400';
import { EMPRESAS_CORTAS } from './empresas_cortas.js?v=1';

EMPRESAS_NACIONAL.forEach(e => { if (!EMPRESAS_ANDALUCIA.find(x => x.id === e.id)) EMPRESAS_ANDALUCIA.push(e); });
AREAS_NACIONAL.forEach(a => { if (!AREAS_SERVICIO.find(x => x.id === a.id)) AREAS_SERVICIO.push(a); });
EMPRESAS_CORTAS.forEach(e => { if (!EMPRESAS_ANDALUCIA.find(x => x.id === e.id)) EMPRESAS_ANDALUCIA.push(e); });

window.showToast = function(msg) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = msg; t.classList.remove('hidden'); setTimeout(() => t.classList.add('hidden'), 4000); }
};

window.getDistanceMeters = function([lon1, lat1], [lon2, lat2]) {
    const R = 6371000, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};


// --- ECONOMÍA CEO RENTABLE + BASE DEL CHÓFER ---
// Antes: pago 600+km*pagoKm NO cubria el coste de carga (Baena->Granada:
// 78,8 km, pago 2.491 R$ contra 3.800 R$ de carga = perder en bucle).
// Ahora el ingreso cubre carga + gastos (combustible, sueldo, comida,
// ida cargado y vuelta vacio) + margen segun material y demanda.
window.ceoBasePorDefecto = function() { return { nombre: 'Córdoba', coords: [-4.7945, 37.8565] }; };
window.ceoBaseDe = function(driver) {
    if (state.baseJugador) { if (driver) driver.base = state.baseJugador; return state.baseJugador; }
    if (!driver.base || !Array.isArray(driver.base.coords)) driver.base = window.ceoBasePorDefecto();
    return driver.base;
};
window.ceoNombreBase = function() { const b = state.baseJugador; return b ? (b.nombreBase || ('Base de ' + b.nombre)) + ' (' + b.nombre + ')' : 'Córdoba'; };
window.ceoCreditoRestante = function() { return Math.min(state.creditoInicial || 300000, Math.max(0, state.money)); };
window.ceoSaldoTransferible = function() { return Math.max(0, state.money - (state.creditoInicial || 300000)); };
window.ceoCosteCarga = function(emp) {
    if (!emp) return 4200;
    if (emp.buyCost) return emp.buyCost;
    const prod = emp.produce || '';
    return prod.includes('Mueble') ? 5800 : prod.includes('Aceite') ? 5400 : 4200;
};
window.ceoGastosViaje = function(km) { return Math.round(25 + 0.8 * Math.max(0, km || 0)); }; // real: ~30L/100km x1,45R$ + sueldo/desgaste
window.ceoEstimacionRuta = function(a, b) {
    if (!a || !b) return null;
    const km = window.getDistanceMeters(a.coords, b.coords) / 1000;
    const costeCarga = window.ceoCosteCarga(a);
    const pagoKm = a.pagoKm || 24;
    const demanda = window.ceoDemandaMult ? window.ceoDemandaMult(a.produce) : 1;
    const ingreso = Math.round(costeCarga + 900 + km * Math.max(16, pagoKm * 0.8) * demanda);
    const gastos = window.ceoGastosViaje(km);
    return { km, costeCarga, gastos, ingreso, beneficio: ingreso - costeCarga - gastos, demanda };
};
window.ceoPagoEntrega = function(cargo, kmRuta, destino) {
    const costeCarga = (cargo && cargo.costeCarga) || 4200;
    const pagoKm = (cargo && cargo.pagoKmBase) || (cargo && cargo.pagoKm) || 24;
    const demanda = (window.ceoDemandaMult && cargo && cargo.material) ? window.ceoDemandaMult(cargo.material) : 1;
    return Math.round(costeCarga + 900 + Math.max(0, kmRuta || 0) * Math.max(16, pagoKm * 0.8) * demanda);
};
window.ceoVolverABase = function(driver, motivo) {
    const base = window.ceoBaseDe(driver);
    driver.autoLoop = false;
    driver.ceoMision = { fase: 'volver_base', motivo: motivo || 'fin_ruta' };
    if (window.getDistanceMeters(driver.coords, base.coords) <= 650) {
        driver.ceoMision = null;
        driver.status = '⏸️ Esperando órdenes en su base (' + base.nombre + ')';
        renderDriversPanel();
        return;
    }
    dispatchDriver(driver, base.coords, 'su base (' + base.nombre + ')', null);
};
window.ceoAvisarNoRentable = function(driver, est, a, b) {
    const clave = (a && a.id) + '>' + (b && b.id);
    if (driver._avisoNoRentable === clave) return;
    driver._avisoNoRentable = clave;
    const txt = '⚠️ Ruta no rentable para ' + driver.name + ': ' + (a ? a.nombre : '?') + ' ➔ ' + (b ? b.nombre : '?') +
        ' · ingreso ~' + est.ingreso.toLocaleString('es-ES') + ' R$ · carga ' + est.costeCarga.toLocaleString('es-ES') +
        ' R$ · gastos ' + est.gastos.toLocaleString('es-ES') + ' R$ · beneficio ' + est.beneficio.toLocaleString('es-ES') + ' R$. Vuelve a su base.';
    window.showToast(txt);
    copilot.speak(copilot.userName + ', ruta no rentable para ' + driver.name + '. Ingreso estimado ' + est.ingreso.toLocaleString('es-ES') +
        ' R dólares, carga ' + est.costeCarga.toLocaleString('es-ES') + ' y gastos ' + est.gastos.toLocaleString('es-ES') +
        '. No repite: vuelve a su base de ' + window.ceoBaseDe(driver).nombre + '.', true, true);
};

document.addEventListener('click', (e) => { if (e.target && e.target.tagName === 'BUTTON') e.target.blur(); });

const hCarto = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const hPnoa = ['https://www.ign', 'es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}'].join('.');
const hOsrm = ['https://router.project-osrm', 'org/route/v1/driving/'].join('.');

const state = {
    money: 300000,
    gameMinutes: 8 * 60 + 30,
    timeMult: 1,
    isSatellite: false,
    buildMode: false,
    pendingBuildCoords: null,
    followedDriverId: null,
    driverNames: ['Pepe', 'Carlos', 'Lucía', 'Javier', 'Marta', 'Antonio', 'Elena', 'Raúl'],
    fleet: [],
    baseJugador: null, // base gratuita elegida al empezar; nunca se puede vender
    creditoInicial: 300000 // regalo CEO no transferible ni comercializable
};

window._ceoState = state;
const copilot = new VoiceCopilot(handleVoiceCommand);
document.getElementById('input-username').value = copilot.userName;
document.getElementById('input-username').onchange = (e) => copilot.setUserName(e.target.value);
document.getElementById('btn-voice-mic').onclick = () => copilot.toggleListen();
document.getElementById('btn-voice-mute').onclick = (e) => { copilot.muted = !copilot.muted; e.target.textContent = copilot.muted ? '🔇' : '🔊'; };

const styleVial = { version: 8, sources: { osm: { type: 'raster', tiles: [hCarto], tileSize: 256 } }, layers: [{ id: 'osm-layer', type: 'raster', source: 'osm' }] };
const styleSatelite = { version: 8, sources: { pnoa: { type: 'raster', tiles: [hPnoa], tileSize: 256 } }, layers: [{ id: 'pnoa-layer', type: 'raster', source: 'pnoa' }] };

const map = new maplibregl.Map({ container: 'map', style: styleVial, center: [-4.7945, 37.8565], zoom: 8, pitch: 20 });
map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

function createTruckElement(color = '#16a34a') {
    const el = document.createElement('div');
    el.className = 'truck-wrapper';
    el.innerHTML = '<svg class="truck-svg" viewBox="0 0 64 64"><rect x="24" y="20" width="16" height="38" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="2"/><rect x="25" y="6" width="14" height="13" rx="3" fill="' + color + '" stroke="#0f172a" stroke-width="2"/><rect x="26" y="8" width="12" height="4" rx="1" fill="#38bdf8"/></svg>';
    return el;
}

function updateSmoothRotation(el, currentAngle, fromCoords, toCoords) {
    const dLon = toCoords[0] - fromCoords[0], dLat = toCoords[1] - fromCoords[1];
    if (Math.abs(dLon) < 1e-7 && Math.abs(dLat) < 1e-7) return currentAngle;
    const targetAngle = Math.atan2(dLon * Math.cos(fromCoords[1] * Math.PI / 180), dLat) * 180 / Math.PI;
    const diff = ((targetAngle - currentAngle + 540) % 360) - 180;
    const nextAngle = currentAngle + diff * 0.25;
    const svg = el.querySelector('.truck-svg');
    if (svg) svg.style.transform = 'rotate(' + nextAngle.toFixed(1) + 'deg)';
    return nextAngle;
}
async function fetchOsrmRoute(fromCoords, toCoords) {
    try {
        const res = await fetch(hOsrm + fromCoords[0] + ',' + fromCoords[1] + ';' + toCoords[0] + ',' + toCoords[1] + '?overview=full&geometries=geojson');
        const data = await res.json();
        if (data.routes && data.routes.length > 0 && data.routes[0].geometry.coordinates.length > 1) return data.routes[0];
    } catch (e) {}
    const d = window.getDistanceMeters(fromCoords, toCoords);
    const steps = Math.max(20, Math.ceil(d / 400));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push([fromCoords[0] + (toCoords[0] - fromCoords[0]) * t, fromCoords[1] + (toCoords[1] - fromCoords[1]) * t]);
    }
    return { distance: d, geometry: { coordinates: pts } };
}

function addCompanyMarker(emp) {
    const el = document.createElement('div');
    el.className = 'poi-marker' + (emp.comprada ? ' owned' : '');
    el.innerHTML = '🏭 ' + emp.nombre;
    el.onclick = (e) => { e.stopPropagation(); openCompanyInspector(emp); };
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(emp.coords).addTo(map);
}
EMPRESAS_ANDALUCIA.forEach(addCompanyMarker);

REFINERIAS_ESPANA.forEach(ref => {
    const el = document.createElement('div');
    el.className = 'poi-marker refinery' + (ref.comprada ? ' owned' : '');
    el.innerHTML = '🛢️ ' + ref.nombre;
    el.onclick = (e) => { e.stopPropagation(); openRefineryInspector(ref); };
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(ref.coords).addTo(map);
});

AREAS_SERVICIO.forEach(st => {
    const el = document.createElement('div');
    el.className = 'poi-marker station';
    el.innerHTML = '⛽ ' + st.nombre;
    el.onclick = (e) => { e.stopPropagation(); openStationInspector(st); };
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(st.coords).addTo(map);
});

function hireNpcDriver(savedDriver = null) {
    if (!savedDriver && state.money < 38000) return window.showToast('❌ Necesitas 38.000 R$');
    if (!savedDriver) state.money -= 38000;
    const idx = state.fleet.length;
    const name = savedDriver ? savedDriver.name : state.driverNames[idx % state.driverNames.length];
    const coords = savedDriver ? savedDriver.coords : (state.baseJugador ? [...state.baseJugador.coords] : [-4.7945, 37.8565]);
    const el = createTruckElement('#16a34a');
    el.style.pointerEvents = 'auto';
    el.style.cursor = 'pointer';
    const marker = new maplibregl.Marker({ element: el }).setLngLat(coords).addTo(map);

    const driver = {
        id: idx + 1, name, coords: [...coords], angle: 0, el, marker,
        coordsList: [], routeIdx: 0,
        status: savedDriver ? savedDriver.status : 'En espera de orden',
        cargo: savedDriver ? savedDriver.cargo : null,
        fuel: savedDriver ? (savedDriver.fuel ?? 100) : 100,
        energy: savedDriver ? (savedDriver.energy ?? 100) : 100,
        hunger: savedDriver ? (savedDriver.hunger ?? 10) : 10,
        pauseTimer: 0,
        pendingAction: null,
        targetName: '',
        savedMission: null,
        base: (savedDriver && savedDriver.base && Array.isArray(savedDriver.base.coords)) ? savedDriver.base : window.ceoBasePorDefecto(),
        ultimoViaje: (savedDriver && savedDriver.ultimoViaje) || null,
        ceoMision: (savedDriver && savedDriver.ceoMision) || null
    };
    el.onclick = (e) => { e.stopPropagation(); state.followedDriverId = driver.id; map.flyTo({ center: driver.coords, zoom: 13 }); renderDriversPanel(); };
    state.fleet.push(driver);
    renderDriversPanel();
    if (!savedDriver) {
        copilot.speak(copilot.userName + ', hemos contratado a ' + name + '. Pincha su tarjeta y pulsa Ruta pequeña para probar una ruta corta, o dime por voz: ruta pequeña.', true);
    }
}

document.getElementById('btn-buy-truck').onclick = () => hireNpcDriver();

async function dispatchDriver(driver, destCoords, destName, action) {
    driver.status = 'Calculando ruta a ' + destName + '...';
    driver.targetName = destName;
    driver.pendingAction = action;
    renderDriversPanel();
    const route = await fetchOsrmRoute(driver.coords, destCoords);
    driver.coordsList = route.geometry.coordinates;
    driver.routeIdx = 0;
    driver.status = 'En ruta a ' + destName + ' (' + (route.distance / 1000).toFixed(1) + ' km)';
    renderDriversPanel();
}

function handleVoiceCommand(cmd) {
    window.showToast('🎙️ Orden: "' + cmd + '"');
    const u = copilot.userName;

    if (cmd.includes('preparar camión') || cmd.includes('comprar camión') || cmd.includes('contratar')) {
        hireNpcDriver();
        return;
    }

    const driver = state.fleet.find(d => cmd.includes(d.name.toLowerCase()));
    if (driver) {
        if (cmd.includes('refinería') || cmd.includes('refineria') || cmd.includes('san roque') || cmd.includes('gibraltar')) {
            const ref = REFINERIAS_ESPANA[0];
            dispatchDriver(driver, ref.coords, ref.nombre, 'LOAD_FUEL');
            copilot.speak('Entendido ' + u + ', ' + driver.name + ' sale hacia ' + ref.nombre + ' a cargar 24 mil litros de gasóleo.', true);
        } else if (cmd.includes('huelva')) {
            const ref = REFINERIAS_ESPANA[1];
            dispatchDriver(driver, ref.coords, ref.nombre, 'LOAD_FUEL');
            copilot.speak(driver.name + ' va a Huelva a cargar gasóleo, ' + u + '.', true);
        } else if (cmd.includes('gasolinera') || cmd.includes('repostar') || cmd.includes('descargar')) {
            let st = AREAS_SERVICIO[0];
            if (cmd.includes('écija') || cmd.includes('ecija')) st = AREAS_SERVICIO[1];
            else if (cmd.includes('sevilla')) st = AREAS_SERVICIO[2];
            else if (cmd.includes('bailén') || cmd.includes('jaén')) st = AREAS_SERVICIO[3];
            else if (cmd.includes('málaga') || cmd.includes('malaga')) st = AREAS_SERVICIO[4];
            else if (cmd.includes('madrid')) st = AREAS_SERVICIO.find(x => x.id === 'es_madrid_a4') || st;
            const act = (driver.cargo && driver.cargo.tipo.includes('Gasóleo')) ? 'UNLOAD_FUEL' : 'UNLOAD_WOOD';
            dispatchDriver(driver, st.coords, st.nombre, act);
            copilot.speak('Orden enviada: ' + driver.name + ' se dirige a ' + st.nombre + '.', true);
        } else if (cmd.includes('aserradero') || cmd.includes('córdoba') || cmd.includes('cordoba')) {
            const emp = EMPRESAS_ANDALUCIA[0];
            dispatchDriver(driver, emp.coords, emp.nombre, 'LOAD_WOOD');
            copilot.speak(driver.name + ' va al Aserradero de Córdoba a cargar madera, ' + u + '.', true);
        } else if (cmd.includes('fábrica') || cmd.includes('fabrica') || cmd.includes('alcalá')) {
            const emp = EMPRESAS_ANDALUCIA[1];
            dispatchDriver(driver, emp.coords, emp.nombre, 'UNLOAD_WOOD');
            copilot.speak(driver.name + ' pone rumbo a la Fábrica de Alcalá, ' + u + '.', true);
        } else {
            copilot.speak(u + ', dime a qué refinería, gasolinera o fábrica envío a ' + driver.name + '.', true);
        }
        return;
    }

    if (cmd.includes('estado') || cmd.includes('informe')) {
        copilot.speak(u + ', tienes ' + Math.round(state.money).toLocaleString('es-ES') + ' R dólares en caja y ' + state.fleet.length + ' conductores trabajando en tu empresa.', true);
    } else {
        copilot.speak(u + ', estoy a tu disposición. Dime qué quieres analizar o qué orden ejecutamos.', true);
    }
}
function openRefineryInspector(ref) {
    const panel = document.getElementById('company-inspector');
    panel.classList.remove('hidden');
    document.getElementById('insp-name').innerHTML = '🛢️ ' + ref.nombre + (ref.comprada ? ' <span class="owned-badge">TUYA</span>' : '');
    let html = '<div class="insp-row"><span>📍 Polo Energético:</span><strong>' + ref.ciudad + '</strong></div>' +
        '<div class="insp-row"><span>💼 Valor compra:</span><strong>' + ref.precioCompra.toLocaleString('es-ES') + ' R$</strong></div>' +
        '<div class="insp-row"><span>📈 Beneficio pasivo:</span><strong>+' + ref.beneficioPasivoHora + ' R$/h</strong></div>';
    if (!ref.comprada) html += '<button class="btn-success" id="ref-buy">🏢 Comprar Refinería (' + ref.precioCompra.toLocaleString('es-ES') + ' R$)</button>';
    document.getElementById('insp-body').innerHTML = html;
    if (document.getElementById('ref-buy')) document.getElementById('ref-buy').onclick = () => {
        if (state.money >= ref.precioCompra) { state.money -= ref.precioCompra; ref.comprada = true; openRefineryInspector(ref); copilot.speak('¡Enhorabuena ' + copilot.userName + ', has comprado ' + ref.nombre + '!'); }
    };
}

function openCompanyInspector(emp) {
    const panel = document.getElementById('company-inspector');
    panel.classList.remove('hidden');
    document.getElementById('insp-name').innerHTML = emp.nombre + (emp.comprada ? ' <span class="owned-badge">TUYA</span>' : '');
    let html = '<div class="insp-row"><span>📍 Ciudad:</span><strong>' + emp.ciudad + '</strong></div>' +
        '<div class="insp-row"><span>🏷️ Sector:</span><strong>' + (emp.sector || 'Empresa') + '</strong></div>' +
        (emp.produce ? '<div class="insp-row"><span>📦 Produce:</span><strong>' + emp.produce + '</strong></div>' : '') +
        (emp.necesita ? '<div class="insp-row"><span>📥 Necesita:</span><strong>' + emp.necesita + '</strong></div>' : '') +
        (emp.pagoKm ? '<div class="insp-row"><span>💶 Pago ruta:</span><strong>carga + gastos + margen según km/material</strong></div>' : '') +
        '<div class="insp-row"><span>💼 Valor compra:</span><strong>' + emp.precioCompra.toLocaleString('es-ES') + ' R$</strong></div>' +
        '<div class="insp-row"><span>📈 Beneficio pasivo:</span><strong>+' + emp.beneficioPasivoHora + ' R$/h</strong></div>';
    if (!emp.comprada) html += '<button class="btn-success" id="act-buy">🏢 Comprar Empresa (' + emp.precioCompra.toLocaleString('es-ES') + ' R$)</button>';
    document.getElementById('insp-body').innerHTML = html;
    if (document.getElementById('act-buy')) document.getElementById('act-buy').onclick = () => {
        if (state.money >= emp.precioCompra) { state.money -= emp.precioCompra; emp.comprada = true; openCompanyInspector(emp); copilot.speak('Empresa comprada, ' + copilot.userName + '.'); }
    };
}

function openStationInspector(st) {
    const panel = document.getElementById('company-inspector');
    panel.classList.remove('hidden');
    document.getElementById('insp-name').textContent = '⛽ ' + st.nombre;
    document.getElementById('insp-body').innerHTML = '<div class="insp-row"><span>📍 Zona:</span><strong>' + st.ciudad + '</strong></div><div class="insp-row"><span>⛽ Precio Diésel:</span><strong>' + st.precioDiesel + ' R$/L</strong></div><p class="hint">Tus conductores NPC paran aquí solos cuando necesitan repostar, comer o descansar.</p>';
}

function renderDriversPanel() {
    document.getElementById('ui-fleet-count').textContent = state.fleet.length;
    document.getElementById('ui-fleet-stat').textContent = state.fleet.length + ' activos';
    const panel = document.getElementById('active-drivers-panel');
    if (state.fleet.length === 0) return;
    panel.innerHTML = state.fleet.map(d =>
        '<div class="comp-item" style="border-left-color:' + (state.followedDriverId === d.id ? '#fbbf24' : '#16a34a') + '" data-drv="' + d.id + '">' +
        '<strong>🚛 ' + d.name + (state.followedDriverId === d.id ? ' (Siguiendo)' : '') + '</strong>' +
        '<div style="font-size:0.76rem;color:#cbd5e1;">' + d.status + '</div>' +
        '<div style="font-size:0.72rem;color:#94a3b8;margin-top:3px;">⛽ ' + Math.round(d.fuel) + '% | ⚡ ' + Math.round(d.energy) + '% | 🍔 ' + Math.round(d.hunger) + '%</div></div>'
    ).join('');
    document.querySelectorAll('[data-drv]').forEach(el => el.onclick = () => {
        const d = state.fleet.find(x => x.id === Number(el.dataset.drv));
        state.followedDriverId = (state.followedDriverId === d.id) ? null : d.id;
        map.flyTo({ center: d.coords, zoom: 13 });
        renderDriversPanel();
    });
}
function renderLists() {
    document.getElementById('station-list').innerHTML = AREAS_SERVICIO.slice(0, 6).map(s => '<div class="comp-item" style="border-left-color:#f59e0b" data-st="' + s.id + '"><strong>⛽ ' + s.nombre + '</strong></div>').join('');
    document.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { const s = AREAS_SERVICIO.find(x => x.id === el.dataset.st); map.flyTo({ center: s.coords, zoom: 13 }); openStationInspector(s); });
    document.getElementById('company-list').innerHTML = EMPRESAS_ANDALUCIA.slice(0, 8).map(emp => '<div class="comp-item" style="border-left-color:' + (emp.comprada ? '#22c55e' : '#38bdf8') + '" data-id="' + emp.id + '"><strong>' + emp.nombre + '</strong></div>').join('');
    document.querySelectorAll('[data-id]').forEach(el => el.onclick = () => { const emp = EMPRESAS_ANDALUCIA.find(x => x.id === el.dataset.id); map.flyTo({ center: emp.coords, zoom: 13 }); openCompanyInspector(emp); });
}
renderLists();

map.on('click', (e) => {
    if (state.buildMode) {
        state.pendingBuildCoords = [e.lngLat.lng, e.lngLat.lat];
        document.getElementById('modal-build').classList.remove('hidden');
    }
});

const btnBuild = document.getElementById('btn-build-mode');
btnBuild.onclick = () => { state.buildMode = !state.buildMode; btnBuild.classList.toggle('active', state.buildMode); };
document.getElementById('btn-cancel-build').onclick = () => document.getElementById('modal-build').classList.add('hidden');
document.getElementById('btn-confirm-build').onclick = () => {
    const name = document.getElementById('build-name').value.trim() || 'Empresa Rutavoy';
    if (state.money < 35000) return window.showToast('❌ Saldo insuficiente');
    state.money -= 35000;
    const emp = { id: 'emp_' + Date.now(), nombre: name, ciudad: 'España', coords: state.pendingBuildCoords, precioCompra: 35000, comprada: true, beneficioPasivoHora: 350 };
    EMPRESAS_ANDALUCIA.push(emp); addCompanyMarker(emp); renderLists();
    document.getElementById('modal-build').classList.add('hidden'); state.buildMode = false; btnBuild.classList.remove('active');
    copilot.speak(copilot.userName + ', nueva empresa ' + name + ' construida.');
};

document.getElementById('btn-fleet-modal').onclick = () => { document.getElementById('modal-fleet').classList.remove('hidden'); };
document.getElementById('btn-close-fleet').onclick = () => document.getElementById('modal-fleet').classList.add('hidden');
document.getElementById('btn-close-insp').onclick = () => document.getElementById('company-inspector').classList.add('hidden');
document.getElementById('btn-layer').onclick = () => { state.isSatellite = !state.isSatellite; map.setStyle(state.isSatellite ? styleSatelite : styleVial); };
document.querySelectorAll('.speed-btn').forEach(btn => btn.onclick = () => { document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active'); state.timeMult = Number(btn.dataset.mult); });
document.getElementById('btn-reset-save').onclick = () => { localStorage.clear(); location.reload(); };

let lastTime = performance.now();
function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    state.fleet.forEach(d => {
        if (d.pauseTimer > 0) {
            d.pauseTimer -= dt * state.timeMult;
            if (d.pauseTimer <= 0) {
                d.fuel = 100; d.energy = 100; d.hunger = 0;
                d.status = 'Reanudando ruta a ' + d.targetName;
                copilot.speak(copilot.userName + ', soy ' + d.name + ', ya he repostado y comido. Sigo hacia ' + d.targetName + '.');
            }
            return;
        }
        if (d.coordsList.length < 2 || d.routeIdx >= d.coordsList.length - 1) return;

        if (d.fuel < 18 || d.energy < 15 || d.hunger > 85 || (d.desgaste || 0) > 80) {
            if ((d.desgaste || 0) > 80) {
                const costeTaller = Math.round(120 + d.desgaste * 2);
                state.money -= costeTaller;
                const taller = (typeof EMPRESAS_ANDALUCIA !== 'undefined' ? EMPRESAS_ANDALUCIA : []).find(e => e.comprada && /taller/i.test((e.nombre||'')+(e.sector||'')));
                if (taller) { taller.ingresos = (taller.ingresos || 0) + costeTaller; }
                d.desgaste = 0;
                copilot.speak(copilot.userName + ', soy ' + d.name + ', paso por el taller a reparar el desgaste. Coste ' + costeTaller + ' R dólares' + (taller ? ', que cobra tu taller ' + taller.nombre : '') + '.');
            }
            d.pauseTimer = 6;
            state.money -= Math.round((100 - d.fuel) / 100 * 400 * 0.30 * 1.45); // solo gasoleo consumido
            d.status = '⛽ Parada autónoma (Repostando / Comiendo)';
            copilot.speak(copilot.userName + ', soy ' + d.name + ', hago parada en área de servicio para repostar y comer.');
            renderDriversPanel();
            return;
        }

        const step = (85 / 3.6) * dt * state.timeMult;
        const target = d.coordsList[d.routeIdx + 1];
        const dist = window.getDistanceMeters(d.coords, target);
        d.angle = updateSmoothRotation(d.el, d.angle, d.coords, target);
        const km = Math.min(step, dist) / 1000;
        d.fuel = Math.max(0, d.fuel - km * 0.07);
        d.desgaste = Math.min(100, (d.desgaste || 0) + km * 0.01);
        d.energy = Math.max(0, d.energy - km * 0.08);
        d.hunger = Math.min(100, d.hunger + km * 0.10);

        if (dist <= step) {
            d.coords = [...target];
            d.routeIdx++;
            if (d.routeIdx >= d.coordsList.length - 1) {
                d.coordsList = [];
                d.status = 'En destino (' + d.targetName + ')';
                if (d.pendingAction === 'LOAD_FUEL') { state.money -= 22080; d.cargo = { tipo: 'Gasóleo A (24.000L)' }; copilot.speak(copilot.userName + ', soy ' + d.name + '. Gasóleo cargado. Dime a qué gasolinera lo llevo.', true); }
                else if (d.pendingAction === 'UNLOAD_FUEL' && d.cargo) { state.money += 26880; d.cargo = null; copilot.speak(copilot.userName + ', soy ' + d.name + '. Gasóleo descargado, cobrados 26 mil 880 R dólares.', true); }
                else if (d.pendingAction === 'LOAD_WOOD') { state.money -= 4800; d.cargo = { tipo: 'Madera (24t)' }; copilot.speak(copilot.userName + ', soy ' + d.name + '. Madera cargada. Dime dónde descargo.', true); }
                else if (d.pendingAction === 'UNLOAD_WOOD' && d.cargo) { state.money += 6900; d.cargo = null; copilot.speak(copilot.userName + ', soy ' + d.name + '. Madera entregada, cobrados 6 mil 900 R dólares.', true); }
                d.pendingAction = null;
                renderDriversPanel();
            }
        } else {
            const r = step / dist;
            d.coords = [d.coords[0] + (target[0] - d.coords[0]) * r, d.coords[1] + (target[1] - d.coords[1]) * r];
        }
        d.marker.setLngLat(d.coords);
        if (state.followedDriverId === d.id) map.setCenter(d.coords);
    });

    state.gameMinutes = (state.gameMinutes + dt * 0.33 * state.timeMult) % 1440;
    document.getElementById('ui-money').textContent = Math.round(state.money).toLocaleString('es-ES') + ' R$';
    const chipCredito = document.getElementById('ceo-credito-chip');
    if (chipCredito) chipCredito.textContent = '🎁 Crédito inicial 300.000 R$ · no transferible · te quedan ' + Math.round(window.ceoCreditoRestante()).toLocaleString('es-ES') + ' R$ de crédito · transferible ' + Math.round(window.ceoSaldoTransferible()).toLocaleString('es-ES') + ' R$' + (state.baseJugador ? ' · 🏠 ' + window.ceoNombreBase() : '');
    document.getElementById('ui-time').textContent = String(Math.floor(state.gameMinutes / 60)).padStart(2, '0') + ':' + String(Math.floor(state.gameMinutes % 60)).padStart(2, '0');
}
requestAnimationFrame(loop);

// --- ACTUALIZACIÓN VISUAL: ICONOS CUADRADOS CON SIGLAS, TOOLTIP Y REMOLQUES REALES ---
import { BASES_REMOLQUES } from './bases_remolques.js';

function getNodeSigla(emp) {
    const n = (emp.nombre + ' ' + (emp.sector || '')).toLowerCase();
    if (n.includes('aserradero') || n.includes('pinares')) return { code: 'AS', cls: 'cat-AS', reqTrailer: 'Plataforma Maderera' };
    if (n.includes('mueble') || n.includes('factoría') || n.includes('sagra')) return { code: 'FM', cls: 'cat-FM', reqTrailer: 'Caja Cerrada' };
    if (n.includes('hogar') || n.includes('tienda') || n.includes('nervión') || n.includes('llobregat')) return { code: 'TM', cls: 'cat-TM', reqTrailer: 'Caja Cerrada' };
    if (n.includes('almazara') || n.includes('agroalimentaria')) return { code: 'AL', cls: 'cat-AL', reqTrailer: 'Cisterna Alimentaria' };
    return { code: 'P', cls: 'cat-P', reqTrailer: 'Portacontenedores' };
}

const tooltipEl = document.getElementById('map-tooltip');
function bindTooltip(el, getHtmlFn) {
    el.addEventListener('mouseenter', () => {
        tooltipEl.innerHTML = getHtmlFn();
        tooltipEl.classList.remove('hidden');
    });
    el.addEventListener('mousemove', (e) => {
        tooltipEl.style.left = (e.clientX + 14) + 'px';
        tooltipEl.style.top = (e.clientY + 14) + 'px';
    });
    el.addEventListener('mouseleave', () => tooltipEl.classList.add('hidden'));
}

// Reemplazar marcadores antiguos por los nuevos iconos cuadrados con siglas
document.querySelectorAll('.poi-marker').forEach(m => m.remove());

EMPRESAS_ANDALUCIA.forEach(emp => {
    const info = getNodeSigla(emp);
    if (emp.stock === undefined) emp.stock = 50;
    if (emp.stockMateria === undefined) emp.stockMateria = 15;
    if (emp.stockProducto === undefined) emp.stockProducto = 20;

    const el = document.createElement('div');
    el.className = 'node-badge ' + info.cls + (emp.comprada ? ' owned' : '');
    el.textContent = info.code;
    el.onclick = (e) => { e.stopPropagation(); openCompanyInspector(emp); };

    bindTooltip(el, () => {
        let rows = '<h4>[' + info.code + '] ' + emp.nombre + '</h4>';
        rows += '<div class="tt-row"><span>📍 Zona:</span><b>' + emp.ciudad + '</b></div>';
        if (emp.necesita) rows += '<div class="tt-row"><span>📥 Necesita:</span><b style="color:#fbbf24">' + emp.necesita + ' (' + Math.floor(emp.stockMateria) + 't)</b></div>';
        if (emp.produce) rows += '<div class="tt-row"><span>📦 Produce:</span><b style="color:#4ade80">' + emp.produce + ' (' + Math.floor(emp.produce === 'Muebles Terminados' ? emp.stockProducto : emp.stock) + 't)</b></div>';
        rows += '<div class="tt-row"><span>🚛 Remolque req.:</span><b>' + info.reqTrailer + '</b></div>';
        rows += '<div class="tt-row"><span>🏷️ Estado:</span><b>' + (emp.comprada ? '✅ Tu propiedad' : emp.precioCompra.toLocaleString('es-ES') + ' R$') + '</b></div>';
        return rows;
    });
    new maplibregl.Marker({ element: el }).setLngLat(emp.coords).addTo(map);
});

REFINERIAS_ESPANA.forEach(ref => {
    const el = document.createElement('div');
    el.className = 'node-badge cat-R' + (ref.comprada ? ' owned' : '');
    el.textContent = 'R';
    el.onclick = (e) => { e.stopPropagation(); openRefineryInspector(ref); };
    bindTooltip(el, () =>
        '<h4>[R] ' + ref.nombre + '</h4>' +
        '<div class="tt-row"><span>📍 Polo:</span><b>' + ref.ciudad + '</b></div>' +
        '<div class="tt-row"><span>🛢️ Produce:</span><b style="color:#4ade80">Gasóleo A (' + Math.floor(ref.stockGasoil) + ' mil L)</b></div>' +
        '<div class="tt-row"><span>🚛 Remolque req.:</span><b>Cisterna Gasóleo</b></div>'
    );
    new maplibregl.Marker({ element: el }).setLngLat(ref.coords).addTo(map);
});

AREAS_SERVICIO.forEach(st => {
    if (st.stockLitros === undefined) st.stockLitros = 18000;
    const el = document.createElement('div');
    el.className = 'node-badge cat-G';
    el.textContent = 'G';
    el.onclick = (e) => { e.stopPropagation(); openStationInspector(st); };
    bindTooltip(el, () =>
        '<h4>[G] ' + st.nombre + '</h4>' +
        '<div class="tt-row"><span>📍 Zona:</span><b>' + st.ciudad + '</b></div>' +
        '<div class="tt-row"><span>⛽ Depósito:</span><b style="color:#fbbf24">' + Math.floor(st.stockLitros).toLocaleString('es-ES') + ' L</b></div>' +
        '<div class="tt-row"><span>💶 Venta surtidor:</span><b>' + st.precioDiesel + ' R$/L</b></div>'
    );
    new maplibregl.Marker({ element: el }).setLngLat(st.coords).addTo(map);
});

BASES_REMOLQUES.forEach(bq => {
    const el = document.createElement('div');
    el.className = 'node-badge cat-BQ' + (bq.comprada ? ' owned' : '');
    el.textContent = 'BQ';
    bindTooltip(el, () =>
        '<h4>[BQ] ' + bq.nombre + '</h4>' +
        '<div class="tt-row"><span>🚛 Servicios:</span><b>Enganche / Alquiler Remolques</b></div>' +
        '<div class="tt-row"><span>💶 Alquiler viaje:</span><b>' + (bq.comprada ? 'Gratis (Base propia)' : bq.alquilerViaje + ' R$') + '</b></div>'
    );
    new maplibregl.Marker({ element: el }).setLngLat(bq.coords).addTo(map);
});

// Avisos proactivos por voz del asistente avisando a Toni qué materiales faltan en las fábricas



// --- CONEXIÓN CON GEMINI 2.5 FLASH (INTELIGENCIA ARTIFICIAL AVANZADA) ---
import { GeminiBrain } from './gemini_brain.js?v=140';

const gemini = new GeminiBrain();
const btnGemini = document.getElementById('btn-gemini-key');
function updateGeminiBtn() {
    if (!btnGemini) return;
    btnGemini.style.borderColor = gemini.isEnabled() ? '#22c55e' : '#475569';
    btnGemini.textContent = gemini.isEnabled() ? '🧠 IA: ON' : '🧠 IA';
}
updateGeminiBtn();

if (btnGemini) {
    btnGemini.onclick = () => {
        if (gemini.promptKey()) {
            updateGeminiBtn();
            copilot.speak(copilot.userName + ', inteligencia artificial conectada. Pregúntame lo que quieras o dame órdenes complejas.', true);
        }
    };
}

function getAllNodesMap() {
    const all = {};
    EMPRESAS_ANDALUCIA.forEach(e => all[e.id] = { coords: e.coords, nombre: e.nombre });
    REFINERIAS_ESPANA.forEach(r => all[r.id] = { coords: r.coords, nombre: r.nombre });
    AREAS_SERVICIO.forEach(s => all[s.id] = { coords: s.coords, nombre: s.nombre });
    return all;
}

const localFallbackHandler = handleVoiceCommand;
handleVoiceCommand = async function(cmd) {
    window.showToast('🎙️ Tú: "' + cmd + '"');

    if (!gemini.isEnabled()) {
        localFallbackHandler(cmd);
        return;
    }

    document.getElementById('ui-status') && (document.getElementById('ui-status').textContent = '🧠 Pensando...');
    const snapshot = {
        userName: copilot.userName,
        money: state.money,
        time: document.getElementById('ui-time')?.textContent || '08:30',
        drivers: state.fleet.map(d => ({ name: d.name, status: d.status, cargo: d.cargo?.tipo || 'Vacío', fuel: Math.round(d.fuel) + '%' })),
        companies: [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA]
            .sort((a, b) => (b.comprada ? 1 : 0) - (a.comprada ? 1 : 0))
            .map(c => ({
                id: c.id, nombre: c.nombre, ciudad: c.ciudad, comprada: Boolean(c.comprada),
                precioCompra: c.precioCompra, beneficioHora: c.beneficioPasivoHora,
                necesita: c.necesita || null, stockMateria: Math.floor(c.stockMateria || 0),
                produce: c.produce || null, stockProducto: Math.floor(c.stockProducto ?? c.stock ?? 0)
            }))
    };

    const aiResponse = await gemini.ask(cmd, snapshot);
    if (!aiResponse) {
        localFallbackHandler(cmd);
        return;
    }

    if (aiResponse.speech) {
        copilot.speak(aiResponse.speech, true);
    }

    if (Array.isArray(aiResponse.actions)) {
        const nodes = getAllNodesMap();
        for (const act of aiResponse.actions) {
            if (act.type === 'HIRE_DRIVER') {
                hireNpcDriver();
            } else if (act.type === 'DISPATCH' && act.driverName && act.targetId) {
                const drv = state.fleet.find(d => d.name.toLowerCase() === act.driverName.toLowerCase());
                const dest = nodes[act.targetId];
                if (drv && dest) {
                    dispatchDriver(drv, dest.coords, dest.nombre, act.action || null);
                }
            }
        }
    }
};

window.handleVoiceCommand = handleVoiceCommand;
copilot.onCommand = (txt) => window.handleVoiceCommand(txt);



const smartLocalHandler = handleVoiceCommand;
handleVoiceCommand = async function(cmd) {
    const u = copilot.userName;
    if (cmd.includes('ruta pequeña') || cmd.includes('ruta pequena') || cmd.includes('ruta corta')) {
        if (window.ceoRutaPequena) window.ceoRutaPequena();
        return;
    }
    if (!gemini.isEnabled() && (cmd.includes('hola') || cmd.includes('inteligencia') || cmd.includes('quién eres') || cmd.includes('quien eres'))) {
        copilot.speak('Hola ' + u + ', soy tu Director Adjunto de Rutavoy. Ahora mismo estoy en modo local. Si pulsas el botón I A arriba y pegas una clave AIza de Google AI Studio, activaremos mi cerebro completo. Mientras tanto dime qué quieres hacer con tus empresas o conductores.', true);
        return;
    }
    await smartLocalHandler(cmd);
};
window.handleVoiceCommand = handleVoiceCommand;
copilot.onCommand = (txt) => window.handleVoiceCommand(txt);





// --- REPARACIÓN DE FUNDAR EMPRESA Y EJECUCIÓN DE ACCIONES IA ---
function createSingleNodeMarker(emp) {
    const info = getNodeSigla(emp);
    const el = document.createElement('div');
    el.className = 'node-badge ' + info.cls + (emp.comprada ? ' owned' : '');
    el.textContent = info.code;
    el.onclick = (e) => { e.stopPropagation(); openCompanyInspector(emp); };
    bindTooltip(el, () =>
        '<h4>[' + info.code + '] ' + emp.nombre + '</h4>' +
        '<div class="tt-row"><span>📍 Ubicación:</span><b>' + emp.ciudad + '</b></div>' +
        '<div class="tt-row"><span>💼 Sector:</span><b>' + (emp.sector || 'Industria') + '</b></div>' +
        '<div class="tt-row"><span>📈 Beneficio:</span><b>+' + emp.beneficioPasivoHora + ' R$/h</b></div>' +
        '<div class="tt-row"><span>🏷️ Estado:</span><b>' + (emp.comprada ? '✅ Tu propiedad' : emp.precioCompra.toLocaleString('es-ES') + ' R$') + '</b></div>'
    );
    new maplibregl.Marker({ element: el }).setLngLat(emp.coords).addTo(map);
}

// Reemplazar botón Fundar Empresa para que funcione paso a paso sin fallos
const buildBtnClean = document.getElementById('btn-build-mode');
buildBtnClean.onclick = () => {
    state.buildMode = !state.buildMode;
    buildBtnClean.classList.toggle('active', state.buildMode);
    buildBtnClean.textContent = state.buildMode ? '📍 Pincha una parcela...' : '🏗️ Fundar Empresa';
    if (state.buildMode) window.showToast('🏗️ Haz clic en cualquier parcela libre del mapa para construir');
};

document.getElementById('btn-confirm-build').onclick = () => {
    if (!state.pendingBuildCoords) return window.showToast('⚠️ Primero haz clic en el mapa');
    const name = document.getElementById('build-name').value.trim() || 'Nueva Empresa Rutavoy';
    const type = document.getElementById('build-type').value;
    const cfgMap = {
        aserradero: { cost: 25000, sector: 'Madera', produce: 'Tablones de Madera', passive: 210 },
        fabrica: { cost: 50000, sector: 'Industria del Mueble', produce: 'Muebles Terminados', necesita: 'Tablones de Madera', passive: 450 },
        tienda: { cost: 35000, sector: 'Tienda Muebles', necesita: 'Muebles Terminados', passive: 330 },
        almazara: { cost: 40000, sector: 'Almazara / Aceite', produce: 'Aceite de Oliva Virgen', passive: 380 }
    };
    const cfg = cfgMap[type] || cfgMap.fabrica;
    if (state.money < cfg.cost) return window.showToast('❌ Necesitas ' + cfg.cost.toLocaleString('es-ES') + ' R$');

    state.money -= cfg.cost;
    const emp = {
        id: 'emp_' + Date.now(), nombre: name, ciudad: 'Parcela Propia (España)',
        sector: cfg.sector, coords: [...state.pendingBuildCoords],
        precioCompra: cfg.cost, comprada: true,
        produce: cfg.produce || null, necesita: cfg.necesita || null,
        stock: 50, stockMateria: 20, stockProducto: 10,
        beneficioPasivoHora: cfg.passive
    };
    EMPRESAS_ANDALUCIA.push(emp);
    createSingleNodeMarker(emp);
    renderLists();
    document.getElementById('modal-build').classList.add('hidden');
    document.getElementById('build-name').value = '';
    state.buildMode = false;
    buildBtnClean.classList.remove('active');
    buildBtnClean.textContent = '🏗️ Fundar Empresa';
    window.showToast('🎉 ¡Empresa "' + name + '" fundada!');
    copilot.speak(copilot.userName + ', hemos fundado ' + name + '. Ya aparece en el mapa con su icono y generando beneficios.', true);
};


// Detector garantizado de clic en parcela para Fundar Empresa
map.on('click', (e) => {
    if (!state.buildMode) return;
    state.pendingBuildCoords = [e.lngLat.lng, e.lngLat.lat];
    const lbl = document.getElementById('build-coords-label');
    if (lbl) lbl.textContent = 'Parcela seleccionada: ' + e.lngLat.lat.toFixed(4) + ', ' + e.lngLat.lng.toFixed(4);
    const modal = document.getElementById('modal-build');
    if (modal) {
        modal.classList.remove('hidden');
        const nameInp = document.getElementById('build-name');
        if (nameInp) nameInp.focus();
    }
});

// Detector garantizado de clic en parcela para Fundar Empresa
map.on('click', (e) => {
    if (!state.buildMode) return;
    state.pendingBuildCoords = [e.lngLat.lng, e.lngLat.lat];
    const lbl = document.getElementById('build-coords-label');
    if (lbl) lbl.textContent = 'Parcela seleccionada: ' + e.lngLat.lat.toFixed(4) + ', ' + e.lngLat.lng.toFixed(4);
    const modal = document.getElementById('modal-build');
    if (modal) {
        modal.classList.remove('hidden');
        const nameInp = document.getElementById('build-name');
        if (nameInp) nameInp.focus();
    }
});

// Captura directa sobre el contenedor HTML del mapa cuando está activo Fundar Empresa
document.getElementById('map').addEventListener('click', (ev) => {
    if (!state.buildMode) return;
    const rect = ev.currentTarget.getBoundingClientRect();
    const lngLat = map.unproject([ev.clientX - rect.left, ev.clientY - rect.top]);
    state.pendingBuildCoords = [lngLat.lng, lngLat.lat];
    const lbl = document.getElementById('build-coords-label');
    if (lbl) lbl.textContent = 'Parcela: ' + lngLat.lat.toFixed(4) + ', ' + lngLat.lng.toFixed(4);
    document.getElementById('modal-build').classList.remove('hidden');
    document.getElementById('build-name').focus();
}, true);

window.rutavoyMap = map;
window.rutavoyState = state;
window.rutavoyEmpresas = EMPRESAS_ANDALUCIA;
window.rutavoyCreateNode = createSingleNodeMarker;
window.rutavoyRenderLists = renderLists;
window.rutavoySpeak = (txt) => copilot.speak(txt, true);

// --- SISTEMA DE GUARDADO AUTOMÁTICO TOTAL (LOCALSTORAGE) ---
const RUTAVOY_MEM_KEY = 'rutavoy_ceo_empire_v1';

window.rutavoySaveAll = function() {
    try {
        const snapshot = {
            money: state.money,
            baseJugador: state.baseJugador,
            creditoInicial: state.creditoInicial,
            gameMinutes: state.gameMinutes,
            empresas: EMPRESAS_ANDALUCIA,
            refinerias: REFINERIAS_ESPANA.map(r => ({ id: r.id, comprada: r.comprada, stockGasoil: r.stockGasoil })),
            fleet: state.fleet.map(d => ({
                name: d.name, coords: d.coords, status: d.status,
                cargo: d.cargo, fuel: d.fuel, energy: d.energy, hunger: d.hunger
            }))
        };
        localStorage.setItem(RUTAVOY_MEM_KEY, JSON.stringify(snapshot));
    } catch (e) {}
};

// Cargar partida guardada al arrancar
(function restoreEmpire() {
    try {
        const raw = localStorage.getItem(RUTAVOY_MEM_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.money === 'number') state.money = data.money;
        if (data.baseJugador) state.baseJugador = data.baseJugador;
        if (typeof data.creditoInicial === 'number') state.creditoInicial = data.creditoInicial;
        if (typeof data.gameMinutes === 'number') state.gameMinutes = data.gameMinutes;

        if (Array.isArray(data.empresas)) {
            data.empresas.forEach(savedEmp => {
                const existing = EMPRESAS_ANDALUCIA.find(x => x.id === savedEmp.id);
                if (existing) {
                    Object.assign(existing, savedEmp);
                } else {
                    EMPRESAS_ANDALUCIA.push(savedEmp);
                    createSingleNodeMarker(savedEmp);
                }
            });
        }
        if (Array.isArray(data.refinerias)) {
            data.refinerias.forEach(sr => {
                const ref = REFINERIAS_ESPANA.find(x => x.id === sr.id);
                if (ref) Object.assign(ref, sr);
            });
        }
        if (Array.isArray(data.fleet)) {
            data.fleet.forEach(sd => hireNpcDriver(sd));
        }
        renderLists();
        const ownedCount = EMPRESAS_ANDALUCIA.filter(e => e.comprada).length + REFINERIAS_ESPANA.filter(r => r.comprada).length;
        const propEl = document.getElementById('ui-props-stat');
        if (propEl) propEl.textContent = ownedCount;
    } catch (e) {}
})();

// Guardar cada 3 segundos automáticamente y al pulsar Reset borrar memoria limpia
setInterval(() => {
    window.rutavoySaveAll();
    const ownedCount = EMPRESAS_ANDALUCIA.filter(e => e.comprada).length + REFINERIAS_ESPANA.filter(r => r.comprada).length;
    const propEl = document.getElementById('ui-props-stat');
    if (propEl) propEl.textContent = ownedCount;
}, 3000);

document.getElementById('btn-reset-save').onclick = () => {
    localStorage.removeItem(RUTAVOY_MEM_KEY);
    location.reload();
};

// Reparación directa del Modal de Contratación de Chóferes NPC
const fleetModalEl = document.getElementById('modal-fleet');
const btnOpenFleet = document.getElementById('btn-fleet-modal');
const btnCloseFleet = document.getElementById('btn-close-fleet');
const btnHireNpc = document.getElementById('btn-buy-truck');

if (btnOpenFleet && fleetModalEl) {
    btnOpenFleet.onclick = () => {
        fleetModalEl.classList.remove('hidden');
        fleetModalEl.style.display = 'flex';
        fleetModalEl.style.zIndex = '99999';
    };
}
if (btnCloseFleet && fleetModalEl) {
    btnCloseFleet.onclick = () => {
        fleetModalEl.classList.add('hidden');
        fleetModalEl.style.display = 'none';
    };
}
if (btnHireNpc) {
    btnHireNpc.onclick = () => {
        hireNpcDriver();
        if (window.rutavoySaveAll) window.rutavoySaveAll();
        const listDiv = document.getElementById('fleet-list');
        if (listDiv) {
            listDiv.innerHTML = state.fleet.map(u => '<div class="card" style="border-left-color:#16a34a;"><strong>🚛 ' + u.name + '</strong><br><small>' + u.status + '</small></div>').join('');
        }
    };
}

// --- RECORDAR VISTA DE MAPA (SATÉLITE/VIAL), POSICIÓN Y EVITAR PANTALLA BLANCA AL F5 ---
const savedViewPref = localStorage.getItem('rutavoy_map_view');
if (savedViewPref === 'sat') {
    state.isSatellite = true;
    map.setStyle(styleSatelite);
}

const savedCam = localStorage.getItem('rutavoy_map_cam');
if (savedCam) {
    try {
        const cam = JSON.parse(savedCam);
        map.jumpTo({ center: cam.center, zoom: cam.zoom, pitch: cam.pitch || 20 });
    } catch (e) {}
}

map.on('moveend', () => {
    try {
        const c = map.getCenter();
        localStorage.setItem('rutavoy_map_cam', JSON.stringify({ center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch() }));
    } catch (e) {}
});

document.getElementById('btn-layer').onclick = () => {
    state.isSatellite = !state.isSatellite;
    localStorage.setItem('rutavoy_map_view', state.isSatellite ? 'sat' : 'vial');
    map.setStyle(state.isSatellite ? styleSatelite : styleVial);
};

// Forzar redibujado tras cargar el DOM para evitar mapa en blanco al pulsar F5
window.addEventListener('load', () => {
    setTimeout(() => { if (map) map.resize(); }, 150);
    setTimeout(() => { if (map) map.resize(); }, 600);
});

// --- HISTORIAL DE MOVIMIENTOS R$ Y CONTINUIDAD DE RUTAS TRAS F5 ---
const ledgerBox = document.createElement('div');
ledgerBox.innerHTML = '<h3 style="margin-top:12px;">📊 Últimos Movimientos R$</h3><div id="money-ledger" style="max-height:140px;overflow-y:auto;font-size:0.76rem;"></div>';
document.getElementById('hud-left')?.appendChild(ledgerBox);

const ledgerHistory = JSON.parse(localStorage.getItem('rutavoy_ledger_v1') || '[]');
function renderLedger() {
    const el = document.getElementById('money-ledger');
    if (!el) return;
    el.innerHTML = ledgerHistory.length === 0 ? '<p class="hint">Sin movimientos aún.</p>' :
        ledgerHistory.slice(0, 12).map(m => '<div class="card" style="padding:5px 8px;margin-bottom:4px;border-left-color:' + (m.diff >= 0 ? '#22c55e' : '#ef4444') + ';"><b>' + (m.diff >= 0 ? '+' : '') + Math.round(m.diff).toLocaleString('es-ES') + ' R$</b> • ' + m.time + '</div>').join('');
}
renderLedger();

// Detectar automáticamente cualquier cambio de dinero mayor a 5 R$
let trackedMoney = state.money;
setInterval(() => {
    const diff = state.money - trackedMoney;
    if (Math.abs(diff) >= 250) {
        const timeStr = document.getElementById('ui-time')?.textContent || '';
        ledgerHistory.unshift({ diff, time: timeStr });
        if (ledgerHistory.length > 25) ledgerHistory.pop();
        localStorage.setItem('rutavoy_ledger_v1', JSON.stringify(ledgerHistory));
        renderLedger();
        window.showToast((diff > 0 ? '💰 +' : '💸 ') + Math.round(diff).toLocaleString('es-ES') + ' R$');
    }
    trackedMoney = state.money;
}, 400);

// Mejorar guardado para conservar rutas activas y cargas tras F5
window.rutavoySaveAll = function() {
    try {
        const snapshot = {
            money: state.money,
            baseJugador: state.baseJugador,
            creditoInicial: state.creditoInicial,
            gameMinutes: state.gameMinutes,
            empresas: EMPRESAS_ANDALUCIA,
            refinerias: REFINERIAS_ESPANA.map(r => ({ id: r.id, comprada: r.comprada, stockGasoil: r.stockGasoil })),
            fleet: state.fleet.map(d => ({
                name: d.name, coords: d.coords, status: d.status,
                cargo: d.cargo, fuel: d.fuel, energy: d.energy, hunger: d.hunger,
                coordsList: d.coordsList, routeIdx: d.routeIdx,
                pendingAction: d.pendingAction, targetName: d.targetName
            }))
        };
        localStorage.setItem('rutavoy_ceo_empire_v1', JSON.stringify(snapshot));
    } catch (e) {}
};

// Restaurar rutas activas de conductores que ya estaban cargados
try {
    const saved = JSON.parse(localStorage.getItem('rutavoy_ceo_empire_v1') || 'null');
    if (saved && Array.isArray(saved.fleet)) {
        saved.fleet.forEach((sd, i) => {
            if (state.fleet[i] && Array.isArray(sd.coordsList) && sd.coordsList.length > 1) {
                state.fleet[i].coordsList = sd.coordsList;
                state.fleet[i].routeIdx = sd.routeIdx || 0;
                state.fleet[i].pendingAction = sd.pendingAction || null;
                state.fleet[i].targetName = sd.targetName || '';
            }
        });
    }
} catch (e) {}

// --- SIMULACIÓN OFFLINE EN TIEMPO REAL (AUNQUE CIERRES NAVEGADOR O APAGUES EL PC) ---
setInterval(() => {
    localStorage.setItem('rutavoy_last_timestamp', String(Date.now()));
}, 2000);

(function simulateOfflineElapsedTime() {
    const lastTs = Number(localStorage.getItem('rutavoy_last_timestamp') || 0);
    if (!lastTs) return;
    const elapsedSec = Math.floor((Date.now() - lastTs) / 1000);
    if (elapsedSec < 10) return; // Ignorar recargas rápidas normales

    const mult = state.timeMult || 1;
    const simSec = elapsedSec * mult; // sin tope: todo el tiempo pasado
    let offlineEarnings = 0;
    let deliveriesDone = 0;
    const esperando = [];
    state.gameMinutes = (state.gameMinutes + elapsedSec * 0.33 * mult) % 1440;

    // 1. Adelantar el viaje de cada camión en ruta según los kilómetros reales recorridos mientras estabas fuera
    state.fleet.forEach(d => {
        if (Array.isArray(d.coordsList) && d.coordsList.length > 1 && d.routeIdx < d.coordsList.length - 1) {
            let metersBudget = (85 / 3.6) * simSec;
            while (metersBudget > 0 && d.routeIdx < d.coordsList.length - 1) {
                const target = d.coordsList[d.routeIdx + 1];
                const dist = window.getDistanceMeters(d.coords, target);
                if (metersBudget >= dist) {
                    metersBudget -= dist;
                    d.coords = [...target];
                    d.routeIdx++;
                } else {
                    const r = metersBudget / dist;
                    d.coords = [d.coords[0] + (target[0] - d.coords[0]) * r, d.coords[1] + (target[1] - d.coords[1]) * r];
                    metersBudget = 0;
                }
            }
            d.marker.setLngLat(d.coords);

            // Si llego mientras no estabas: entrega/carga UNA vez y se para esperando
            // ordenes. Nada de seguir en bucle infinito offline.
            if (d.routeIdx >= d.coordsList.length - 1) {
                d.coordsList = [];
                d.routeIdx = 0;
                d.autoLoop = false;
                const destino = EMPRESAS_ANDALUCIA.find(e => window.getDistanceMeters(d.coords, e.coords) < 650);
                if (d.pendingAction === 'LOAD_FUEL') { if (state.money >= 22080) { state.money -= 22080; offlineEarnings -= 22080; d.cargo = { tipo: 'Gasóleo A (24.000L)' }; } }
                else if (d.pendingAction === 'UNLOAD_FUEL' && d.cargo) { state.money += 26880; offlineEarnings += 26880; d.cargo = null; deliveriesDone++; }
                else if (d.pendingAction === 'LOAD_WOOD') { if (state.money >= 4800) { state.money -= 4800; offlineEarnings -= 4800; d.cargo = { tipo: 'Madera (24t)' }; } }
                else if (d.pendingAction === 'UNLOAD_WOOD' && d.cargo) { state.money += 6900; offlineEarnings += 6900; d.cargo = null; deliveriesDone++; }
                else if (d.cargo && destino && (destino.comprada || (destino.necesita && d.cargo.material === destino.necesita))) {
                    const kmRuta = d.cargo.origenCoords ? window.getDistanceMeters(d.cargo.origenCoords, destino.coords) / 1000 : 0;
                    const payout = window.ceoPagoEntrega(d.cargo, kmRuta, destino);
                    const gastosOff = window.ceoGastosViaje(kmRuta);
                    state.money += payout - gastosOff; offlineEarnings += payout - gastosOff;
                    d.ultimoViaje = { origen: d.cargo.origenNombre || 'Origen', destino: destino.nombre, km: kmRuta, ingreso: payout, costeCarga: d.cargo.costeCarga || 4200, gastos: gastosOff, beneficio: payout - (d.cargo.costeCarga || 4200) - gastosOff };
                    destino.stockMateria = (destino.stockMateria || 0) + 24;
                    if (window.ceoRegistrarEntrega) window.ceoRegistrarEntrega(destino, payout);
                    d.cargo = null; deliveriesDone++;
                } else if (!d.cargo && destino && destino.produce) {
                    const avail = destino.necesita ? (destino.stockProducto || 0) : (destino.stock ?? 50);
                    const cost = destino.buyCost || 4200;
                    if (avail >= 15 && state.money >= cost) {
                        state.money -= cost; offlineEarnings -= cost;
                        if (destino.necesita) destino.stockProducto -= 24;
                        else destino.stock = Math.max(0, (destino.stock || 50) - 24);
                        d.cargo = { tipo: destino.produce + ' (24t)', material: destino.produce, pagoKm: destino.pagoKm || 24, pagoKmBase: destino.pagoKm || 24, costeCarga: cost, origenCoords: [...destino.coords], origenNombre: destino.nombre };
                    }
                }
                d.pendingAction = null;
                d.fuel = Math.max(d.fuel || 0, 40); d.energy = 100; d.hunger = 0;
                d.status = '⏸️ Esperando órdenes en ' + (d.targetName || (destino && destino.nombre) || 'destino');
                esperando.push(d.name);
            }
        }
    });

    // 2. Adelantar beneficios pasivos de tus empresas compradas/fundadas
    const gameHoursPassed = (simSec * 0.33) / 60;
    let hourlyPassive = 0;
    [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA].forEach(c => { if (c.comprada) hourlyPassive += (c.beneficioPasivoHora || 0); });
    const passiveGain = 0; // economia viva aplica balance al volver
    state.money += passiveGain;
    offlineEarnings += passiveGain;

    renderDriversPanel();
    if (window.rutavoySaveAll) window.rutavoySaveAll();
    // El resumen completo (camiones + empresas) lo muestra la economia viva al volver.
    window.ceoVueltaCamiones = { entregas: deliveriesDone, neto: offlineEarnings, esperando };
})();

// --- INSPECTOR DE CAMIÓN AL PINCHAR + REMOLQUES VISUALES + AUTO-CARGA/DESCARGA ---
function updateTruckVisualTrailer(driver) {
    if (!driver || !driver.el) return;
    const cargoType = (driver.cargo && driver.cargo.tipo) ? driver.cargo.tipo.toLowerCase() : '';
    let trailerSvg = '<rect x="24" y="20" width="16" height="38" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="2"/>'; // Vacío / Caja blanca
    if (cargoType.includes('gasóleo') || cargoType.includes('gasoil')) {
        trailerSvg = '<rect x="24" y="20" width="16" height="38" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="2"/><rect x="28" y="22" width="8" height="34" rx="3" fill="#f59e0b"/>'; // Cisterna combustible
    } else if (cargoType.includes('madera')) {
        trailerSvg = '<rect x="24" y="20" width="16" height="38" rx="2" fill="#78350f" stroke="#451a03" stroke-width="2"/><line x1="28" y1="22" x2="28" y2="56" stroke="#d97706" stroke-width="3"/><line x1="36" y1="22" x2="36" y2="56" stroke="#d97706" stroke-width="3"/>'; // Plataforma maderera
    } else if (cargoType.includes('mueble')) {
        trailerSvg = '<rect x="24" y="20" width="16" height="38" rx="2" fill="#0284c7" stroke="#0f172a" stroke-width="2"/>'; // Caja cerrada muebles
    }
    const svg = driver.el.querySelector('.truck-svg');
    if (svg) {
        svg.innerHTML = trailerSvg + '<rect x="25" y="6" width="14" height="13" rx="3" fill="#16a34a" stroke="#0f172a" stroke-width="2"/><rect x="26" y="8" width="12" height="4" rx="1" fill="#38bdf8"/>';
    }
}

window.openDriverInspector = function(driver) {
    const panel = document.getElementById('company-inspector');
    panel.classList.remove('hidden');
    panel.style.display = 'block';
    document.getElementById('insp-name').textContent = '🚛 Conductor: ' + driver.name;
    const cargoLabel = driver.cargo ? driver.cargo.tipo : 'Remolque Vacío';
    document.getElementById('insp-body').innerHTML =
        '<div class="insp-row"><span>📍 Estado:</span><strong>' + driver.status + '</strong></div>' +
        '<div class="insp-row"><span>📦 Carga actual:</span><strong style="color:#4ade80">' + cargoLabel + '</strong></div>' +
        '<div class="insp-row"><span>⛽ Combustible:</span><strong>' + Math.round(driver.fuel) + '%</strong></div>' +
        '<div class="insp-row"><span>⚡ Energía / Hambre:</span><strong>' + Math.round(driver.energy) + '% / ' + Math.round(driver.hunger) + '%</strong></div>' +
        '<div class="insp-row"><span>🏠 Base:</span><strong>' + window.ceoNombreBase() + ' · gratis, nunca se vende</strong></div>' +
        (driver.ultimoViaje ? '<div class="card" style="margin-top:8px;border-left-color:' + (driver.ultimoViaje.beneficio >= 0 ? '#22c55e' : '#ef4444') + ';"><strong>🧾 Último viaje</strong>' +
            '<div class="insp-row"><span>Ruta:</span><strong>' + driver.ultimoViaje.origen + ' ➔ ' + driver.ultimoViaje.destino + ' (' + Math.round(driver.ultimoViaje.km) + ' km)</strong></div>' +
            '<div class="insp-row"><span>💰 Ingreso:</span><strong>+' + driver.ultimoViaje.ingreso.toLocaleString('es-ES') + ' R$</strong></div>' +
            '<div class="insp-row"><span>📦 Coste carga:</span><strong>-' + driver.ultimoViaje.costeCarga.toLocaleString('es-ES') + ' R$</strong></div>' +
            '<div class="insp-row"><span>⛽ Gastos (combustible, sueldo, comida):</span><strong>-' + driver.ultimoViaje.gastos.toLocaleString('es-ES') + ' R$</strong></div>' +
            '<div class="insp-row"><span>⚖️ Beneficio:</span><strong style="color:' + (driver.ultimoViaje.beneficio >= 0 ? '#4ade80' : '#f87171') + '">' + (driver.ultimoViaje.beneficio >= 0 ? '+' : '') + driver.ultimoViaje.beneficio.toLocaleString('es-ES') + ' R$</strong></div></div>' : '') +
        '<button class="btn-primary" style="width:100%;margin-top:10px;" id="btn-follow-drv-insp">' + (state.followedDriverId === driver.id ? '🎯 Dejar de seguir cámara' : '🎯 Seguir con cámara') + '</button>';

    document.getElementById('btn-follow-drv-insp').onclick = () => {
        state.followedDriverId = (state.followedDriverId === driver.id) ? null : driver.id;
        map.flyTo({ center: driver.coords, zoom: 14 });
        renderDriversPanel();
        window.openDriverInspector(driver);
    };
};

// Enlazar clic en todos los camiones actuales y futuros + mostrar carga en la ficha izquierda
setInterval(() => {
    state.fleet.forEach(d => {
        updateTruckVisualTrailer(d);
        if (d.el && !d.el.dataset.inspBound) {
            d.el.dataset.inspBound = '1';
            d.el.style.pointerEvents = 'auto';
            d.el.style.cursor = 'pointer';
            d.el.addEventListener('click', (e) => {
                e.stopPropagation();
                window.openDriverInspector(d);
            }, true);
        }
    });
    // Actualizar línea de carga en la lista izquierda
    document.querySelectorAll('[data-drv]').forEach(card => {
        const drv = state.fleet.find(x => x.id === Number(card.dataset.drv));
        if (drv && !card.querySelector('.drv-cargo-tag')) {
            const tag = document.createElement('div');
            tag.className = 'drv-cargo-tag';
            tag.style.cssText = 'font-size:0.74rem;color:#fbbf24;margin-top:2px;font-weight:700;';
            tag.textContent = '📦 ' + (drv.cargo ? drv.cargo.tipo : 'Vacío');
            card.appendChild(tag);
        } else if (drv) {
            card.querySelector('.drv-cargo-tag').textContent = '📦 ' + (drv.cargo ? drv.cargo.tipo : 'Vacío');
        }
    });
}, 1000);

// --- CONEXIÓN DE PRODUCCIÓN INDUSTRIAL Y NUEVAS CADENAS ---
import { initProductionAndChains } from './produccion_cadenas.js?v=20261223004500';
initProductionAndChains({
    state, map,
    empresas: EMPRESAS_ANDALUCIA,
    refinerias: REFINERIAS_ESPANA,
    areas: AREAS_SERVICIO,
    copilot, renderLists, renderDriversPanel
});


// --- RUTA PEQUEÑA: carga + cliente compatibles a 50-200 km, pago por distancia/material ---
window.ceoMejorRutaPequena = function(driver) {
    let best = null;
    EMPRESAS_ANDALUCIA.filter(e => e.produce).forEach(a => {
        if (driver.cargo && driver.cargo.material && a.produce !== driver.cargo.material) return;
        EMPRESAS_ANDALUCIA.filter(e => e.necesita === a.produce).forEach(b => {
            const km = window.getDistanceMeters(a.coords, b.coords) / 1000;
            if (km < 35 || km > 220) return;
            const est = window.ceoEstimacionRuta(a, b);
            if (!est || est.beneficio <= 0) return; // nunca mandar a perder dinero
            const llegada = window.getDistanceMeters(driver.coords, a.coords) / 1000;
            const _dem = (window.ceoDemandaEmpresa ? window.ceoDemandaEmpresa(b) : 0); const _stock = (a.necesita ? (a.stockProducto||0) : (a.stock??50)); const score = llegada + km + (km < 50 || km > 200 ? 80 : 0) - _dem * 1.6 - Math.min(_stock,120) * 0.15 - est.beneficio / 400;
            if (!best || score < best.score) best = { a, b, km, score, est };
        });
    });
    return best;
};
window.ceoRutaPequena = function(driver) {
    driver = driver || state.fleet.find(d => !d.coordsList || d.coordsList.length === 0) || state.fleet[0];
    if (!driver) { window.showToast('👥 Contrata primero un chófer NPC'); copilot.speak(copilot.userName + ', contrata primero un chófer y luego te busco una ruta pequeña.', true); return; }
    const r = window.ceoMejorRutaPequena(driver);
    if (!r) {
        window.showToast('⚠️ No hay ruta pequeña rentable cerca para ' + driver.name + '. Vuelve a su base (' + window.ceoBaseDe(driver).nombre + ').');
        copilot.speak(copilot.userName + ', no hay ruta pequeña rentable cerca para ' + driver.name + '. Vuelve a su base de ' + window.ceoBaseDe(driver).nombre + ' y espera órdenes.', true, true);
        if (!driver.cargo) window.ceoVolverABase(driver, 'sin_ruta_rentable');
        return;
    }
    driver._avisoNoRentable = null;
    driver.autoLoop = false; driver.loopContinuo = false; driver.loopA = r.a.id; driver.loopB = r.b.id;
    driver.ceoMision = { aId: r.a.id, bId: r.b.id, fase: driver.cargo ? 'ir_entregar' : 'ir_cargar', est: r.est };
    const pago = r.est.ingreso;
    const first = driver.cargo ? r.b : r.a;
    dispatchDriver(driver, first.coords, first.nombre, null);
    window.showToast('⚡ Ruta pequeña: ' + r.a.nombre + ' ➔ ' + r.b.nombre + ' · ' + Math.round(r.km) + ' km · ingreso ~' + pago.toLocaleString('es-ES') + ' R$ · beneficio ~+' + r.est.beneficio.toLocaleString('es-ES') + ' R$ · al terminar vuelve a ' + window.ceoBaseDe(driver).nombre);
    copilot.speak(copilot.userName + ', ruta pequeña para ' + driver.name + ': cargar ' + r.a.produce + ' en ' + r.a.nombre + ' y entregar en ' + r.b.nombre + ', unos ' + Math.round(r.km) + ' kilómetros, beneficio estimado ' + r.est.beneficio.toLocaleString('es-ES') + ' R dólares. Al terminar vuelve a su base de ' + window.ceoBaseDe(driver).nombre + '.', true);
    if (window.rutavoySaveAll) window.rutavoySaveAll();
};

// --- RUTA AUTOMÁTICA EN BUCLE DESDE LA FICHA DEL CAMIÓN ---
const prevDriverInspector = window.openDriverInspector;
window.openDriverInspector = function(driver) {
    prevDriverInspector(driver);
    const body = document.getElementById('insp-body');
    if (!body) return;

    const allDestinos = [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA, ...AREAS_SERVICIO]
        .slice().sort((a, b) => window.getDistanceMeters(driver.coords, a.coords) - window.getDistanceMeters(driver.coords, b.coords));
    const optionsHtml = allDestinos.map(d => '<option value="' + d.id + '">' + d.nombre + ' · ' + Math.round(window.getDistanceMeters(driver.coords, d.coords) / 1000) + ' km' + (d.produce ? ' · 📦 ' + d.produce : (d.necesita ? ' · 📥 ' + d.necesita : '')) + '</option>').join('');

    const loopBox = document.createElement('div');
    loopBox.className = 'card';
    loopBox.style.cssText = 'margin-top:12px; border-left-color:#fbbf24;';
    loopBox.innerHTML =
        '<strong>⚡ Ruta pequeña para probar</strong>' +
        '<div style="font-size:0.75rem;color:#94a3b8;margin:4px 0;">Busca carga y cliente compatibles a 50-200 km y sale solo. Pago según distancia y material.</div>' +
        '<button id="btn-ruta-pequena" class="btn-success" style="width:100%;margin-bottom:12px;">⚡ Ruta pequeña (50-200 km)</button>' +
        '<label style="font-size:0.75rem;display:block;">🏠 Base gratuita (todos salen y vuelven aquí; nunca se puede vender):</label>' +
        '<select id="drv-base" style="width:100%;padding:5px;background:#0f172a;color:white;border:1px solid #475569;border-radius:5px;margin-bottom:12px;">' +
        [['Córdoba',-4.7945,37.8565],['Sevilla',-5.9845,37.3891],['Málaga',-4.4214,36.7213],['Granada',-3.5986,37.1773],['Jaén',-3.7845,37.7796],['Huelva',-6.9447,37.2614],['Cádiz',-6.2929,36.5271],['Almería',-2.4637,36.8340],['Madrid',-3.7038,40.4168]].map(c => '<option value="' + c[0] + '|' + c[1] + '|' + c[2] + '"' + (window.ceoBaseDe(driver).nombre === c[0] ? ' selected' : '') + '>' + c[0] + '</option>').join('') +
        '</select>' +
        '<label style="font-size:0.75rem;display:block;">✏️ Nombre de tu base:</label>' +
        '<div style="display:flex;gap:6px;margin-bottom:12px;"><input id="drv-base-nombre" type="text" value="' + ((state.baseJugador && state.baseJugador.nombreBase) || ('Base de ' + ((document.getElementById('input-username') || {}).value || 'Toni'))) + '" style="flex:1;padding:5px;background:#0f172a;color:white;border:1px solid #475569;border-radius:5px;">' +
        '<button id="btn-base-nombre" class="btn-success">Guardar</button></div>' +
        '<strong>🔁 Ruta Automática Continua</strong>' +
        '<div style="font-size:0.75rem;color:#94a3b8;margin:4px 0;">El conductor hará ida y vuelta cargando y descargando solo.</div>' +
        '<label style="font-size:0.75rem;display:block;margin-top:6px;">Punto A (Carga):</label>' +
        '<select id="drv-loop-a" style="width:100%;padding:5px;background:#0f172a;color:white;border:1px solid #475569;border-radius:5px;">' + optionsHtml + '</select>' +
        '<label style="font-size:0.75rem;display:block;margin-top:6px;">Punto B (Descarga):</label>' +
        '<select id="drv-loop-b" style="width:100%;padding:5px;background:#0f172a;color:white;border:1px solid #475569;border-radius:5px;">' + optionsHtml + '</select>' +
        '<button id="btn-toggle-loop" class="' + (driver.autoLoop ? 'btn-warning' : 'btn-success') + '" style="margin-top:8px;">' +
        (driver.autoLoop ? '⏹️ Detener Ruta Automática' : '▶️ Iniciar Ruta Automática') + '</button>';

    body.appendChild(loopBox);

    if (driver.loopA) document.getElementById('drv-loop-a').value = driver.loopA;
    if (driver.loopB) document.getElementById('drv-loop-b').value = driver.loopB;
    const _peq = window.ceoMejorRutaPequena ? window.ceoMejorRutaPequena(driver) : null;
    if (_peq && !driver.loopA) document.getElementById('drv-loop-a').value = _peq.a.id;
    if (_peq && !driver.loopB) document.getElementById('drv-loop-b').value = _peq.b.id;
    document.getElementById('btn-ruta-pequena').onclick = () => { if (window.ceoRutaPequena) window.ceoRutaPequena(driver); };
    document.getElementById('btn-base-nombre').onclick = () => {
        const nombreBase = document.getElementById('drv-base-nombre').value.trim();
        if (!nombreBase) return;
        if (!state.baseJugador) state.baseJugador = { nombre: 'Córdoba', coords: [-4.7945, 37.8565], gratis: true, vendible: false };
        state.baseJugador.nombreBase = nombreBase;
        if (window.ceoPintarBase) window.ceoPintarBase();
        if (window.rutavoySaveAll) window.rutavoySaveAll();
        window.showToast('🏠 Tu base ahora se llama: ' + nombreBase);
        window.openDriverInspector(driver);
    };
    document.getElementById('drv-base').onchange = (e) => {
        const parts = e.target.value.split('|');
        state.baseJugador = { nombre: parts[0], coords: [Number(parts[1]), Number(parts[2])], gratis: true, vendible: false };
        state.fleet.forEach(d => d.base = state.baseJugador);
        if (window.ceoPintarBase) window.ceoPintarBase();
        window.showToast('🏠 Base gratuita: ' + parts[0] + ' (nunca se puede vender)');
        if (window.rutavoySaveAll) window.rutavoySaveAll();
        window.openDriverInspector(driver);
    };

    document.getElementById('btn-toggle-loop').onclick = () => {
        if (!driver.autoLoop) {
            const nodeA0 = allDestinos.find(x => x.id === document.getElementById('drv-loop-a').value);
            const nodeB0 = allDestinos.find(x => x.id === document.getElementById('drv-loop-b').value);
            if (nodeA0 && nodeB0 && nodeA0.produce && nodeB0.necesita === nodeA0.produce) {
                const est0 = window.ceoEstimacionRuta(nodeA0, nodeB0);
                if (est0 && est0.beneficio <= 0) {
                    window.ceoAvisarNoRentable(driver, est0, nodeA0, nodeB0);
                    const alt = window.ceoMejorRutaPequena(driver);
                    if (alt) window.showToast('💡 Alternativa rentable: ' + alt.a.nombre + ' ➔ ' + alt.b.nombre + ' (+' + alt.est.beneficio.toLocaleString('es-ES') + ' R$). Pulsa ⚡ Ruta pequeña.');
                    if (!driver.cargo) window.ceoVolverABase(driver, 'ruta_no_rentable');
                    return;
                }
            }
        }
        driver.autoLoop = !driver.autoLoop;
        driver.loopContinuo = driver.autoLoop; // solo repite si Toni lo pide a mano aqui
        if (driver.autoLoop) {
            driver.ceoMision = null;
            driver.loopA = document.getElementById('drv-loop-a').value;
            driver.loopB = document.getElementById('drv-loop-b').value;
            const nodeA = allDestinos.find(x => x.id === driver.loopA);
            const nodeB = allDestinos.find(x => x.id === driver.loopB);
            const firstTarget = driver.cargo ? nodeB : nodeA;
            if (firstTarget) dispatchDriver(driver, firstTarget.coords, firstTarget.nombre, null);
            copilot.speak(copilot.userName + ', ' + driver.name + ' inicia ruta automática continua entre ' + nodeA.nombre + ' y ' + nodeB.nombre + '.', true);
        } else {
            copilot.speak(copilot.userName + ', ruta automática detenida para ' + driver.name + '.', true);
        }
        window.openDriverInspector(driver);
    };
};

// Vigilar misiones CEO y bucles: al terminar vuelve a base; nunca repetir perdiendo
setInterval(() => {
    const allDestinos = [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA, ...AREAS_SERVICIO];
    state.fleet.forEach(d => {
        if (d.coordsList && d.coordsList.length > 0) return;
        if (d.pauseTimer && d.pauseTimer > 0) return;
        // Misión ruta pequeña / vuelta a base
        if (d.ceoMision) {
            const m = d.ceoMision;
            if (m.fase === 'volver_base' || m.fase === 'volviendo') {
                const base = window.ceoBaseDe(d);
                if (window.getDistanceMeters(d.coords, base.coords) > 650) {
                    if (m.fase !== 'volviendo') { m.fase = 'volviendo'; dispatchDriver(d, base.coords, 'su base (' + base.nombre + ')', null); }
                } else if ((d.status || '').startsWith('En destino') || m.fase === 'volver_base') {
                    d.ceoMision = null; d.autoLoop = false;
                    d.status = '⏸️ Esperando órdenes en su base (' + base.nombre + ')';
                    window.showToast('🏠 ' + d.name + ' ha vuelto a su base (' + base.nombre + ') y espera órdenes.');
                    renderDriversPanel();
                    if (window.rutavoySaveAll) window.rutavoySaveAll();
                }
                return;
            }
            const nodeA = allDestinos.find(x => x.id === m.aId);
            const nodeB = allDestinos.find(x => x.id === m.bId);
            if (!nodeA || !nodeB) { window.ceoVolverABase(d, 'mision_invalida'); return; }
            if (d.cargo) {
                m.fase = 'ir_entregar';
                if (window.getDistanceMeters(d.coords, nodeB.coords) > 650) dispatchDriver(d, nodeB.coords, nodeB.nombre, null);
            } else if (m.fase === 'ir_entregar') {
                // Ya entregó: no repetir, volver a base
                window.ceoVolverABase(d, 'fin_ruta');
            } else if (window.getDistanceMeters(d.coords, nodeA.coords) > 650) {
                dispatchDriver(d, nodeA.coords, nodeA.nombre, null);
            }
            return;
        }
        if (!d.autoLoop) return;
        const nodeA = allDestinos.find(x => x.id === d.loopA);
        const nodeB = allDestinos.find(x => x.id === d.loopB);
        if (!nodeA || !nodeB) return;
        if (!d.cargo && !d.loopContinuo && (window.getDistanceMeters(d.coords, nodeB.coords) <= 650 || (d.status || '').startsWith('Descargado'))) {
            window.ceoVolverABase(d, 'fin_ruta'); // Pepe: entrega hecha, a su base de Cordoba, sin repetir
            return;
        }
        // Antes de repetir el bucle vacío hacia A, comprobar beneficio
        if (!d.cargo && nodeA.produce && nodeB.necesita === nodeA.produce &&
            window.getDistanceMeters(d.coords, nodeA.coords) > 650) {
            const est = window.ceoEstimacionRuta(nodeA, nodeB);
            if (est && est.beneficio <= 0) {
                d.autoLoop = false;
                window.ceoAvisarNoRentable(d, est, nodeA, nodeB);
                const alt = window.ceoMejorRutaPequena(d);
                if (alt) {
                    window.showToast('💡 Alternativa rentable para ' + d.name + ': ' + alt.a.nombre + ' ➔ ' + alt.b.nombre + ' (+' + alt.est.beneficio.toLocaleString('es-ES') + ' R$). La hace y luego vuelve a base.');
                    window.ceoRutaPequena(d);
                } else {
                    window.ceoVolverABase(d, 'ruta_no_rentable');
                }
                return;
            }
        }
        const nextNode = d.cargo ? nodeB : nodeA;
        if (window.getDistanceMeters(d.coords, nextNode.coords) > 650) {
            dispatchDriver(d, nextNode.coords, nextNode.nombre, null);
        }
    });
}, 2500);

// --- PERSISTENCIA DE RUTAS AUTOMÁTICAS EN BUCLE TRAS F5 O CIERRE ---
window.rutavoySaveAll = function() {
    try {
        const snapshot = {
            money: state.money,
            baseJugador: state.baseJugador,
            creditoInicial: state.creditoInicial,
            gameMinutes: state.gameMinutes,
            empresas: EMPRESAS_ANDALUCIA,
            refinerias: REFINERIAS_ESPANA.map(r => ({ id: r.id, comprada: r.comprada, stockGasoil: r.stockGasoil })),
            fleet: state.fleet.map(d => ({
                name: d.name, coords: d.coords, status: d.status,
                cargo: d.cargo, fuel: d.fuel, energy: d.energy, hunger: d.hunger,
                coordsList: d.coordsList, routeIdx: d.routeIdx,
                pendingAction: d.pendingAction, targetName: d.targetName,
                autoLoop: Boolean(d.autoLoop), loopA: d.loopA || null, loopB: d.loopB || null, base: window.ceoBaseDe(d), ultimoViaje: d.ultimoViaje || null, ceoMision: d.ceoMision || null, loopContinuo: Boolean(d.loopContinuo)
            }))
        };
        localStorage.setItem('rutavoy_ceo_empire_v1', JSON.stringify(snapshot));
    } catch (e) {}
};

// Restaurar configuración de bucle automático en los camiones al arrancar
try {
    const saved = JSON.parse(localStorage.getItem('rutavoy_ceo_empire_v1') || 'null');
    if (saved && Array.isArray(saved.fleet)) {
        saved.fleet.forEach((sd, i) => {
            if (state.fleet[i]) {
                state.fleet[i].autoLoop = Boolean(sd.autoLoop);
                state.fleet[i].loopA = sd.loopA || null;
                state.fleet[i].loopB = sd.loopB || null;
            }
        });
    }
} catch (e) {}

// --- VISUALIZACIÓN DE RUTA EN ROJO AL PINCHAR SOBRE UN CAMIÓN ---
let selectedDriverForRoute = null;

function ensureRedRouteLayer() {
    if (!map.getSource('driver-red-route')) {
        map.addSource('driver-red-route', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } }
        });
        map.addLayer({
            id: 'driver-red-route-line',
            type: 'line',
            source: 'driver-red-route',
            paint: { 'line-color': '#ef4444', 'line-width': 5, 'line-opacity': 0.9 }
        });
    }
}
map.on('load', ensureRedRouteLayer);
map.on('styledata', ensureRedRouteLayer);

function showDriverRedRoute(driver) {
    selectedDriverForRoute = driver;
    ensureRedRouteLayer();
    const coords = (driver && Array.isArray(driver.coordsList) && driver.coordsList.length > 1)
        ? driver.coordsList
        : [];
    if (map.getSource('driver-red-route')) {
        map.getSource('driver-red-route').setData({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: coords }
        });
    }
}

// Conectar la ruta roja al abrir la ficha de cualquier camión
const origOpenDriverInsp = window.openDriverInspector;
window.openDriverInspector = function(driver) {
    origOpenDriverInsp(driver);
    showDriverRedRoute(driver);
};

// Mantener la línea roja actualizada si el camión inicia una nueva ruta mientras está seleccionado
setInterval(() => {
    if (selectedDriverForRoute) {
        const panel = document.getElementById('company-inspector');
        if (panel && (panel.classList.contains('hidden') || panel.style.display === 'none')) {
            selectedDriverForRoute = null;
            showDriverRedRoute(null);
        } else {
            showDriverRedRoute(selectedDriverForRoute);
        }
    }
}, 1000);

// --- ALTERNAR RUTA ROJA AL PINCHAR EL MISMO CAMIÓN O CAMBIAR A OTRO ---
const baseOpenDriverInsp = window.openDriverInspector;
window.openDriverInspector = function(driver) {
    const panel = document.getElementById('company-inspector');
    const isPanelOpen = panel && !panel.classList.contains('hidden') && panel.style.display !== 'none';

    // Si volvemos a pinchar el mismo camión que ya estaba seleccionado, ocultamos ficha y ruta roja
    if (isPanelOpen && selectedDriverForRoute && selectedDriverForRoute.id === driver.id) {
        panel.classList.add('hidden');
        panel.style.display = 'none';
        selectedDriverForRoute = null;
        showDriverRedRoute(null);
        return;
    }

    // Si es otro camión, cambiamos directamente a su ficha y su ruta roja
    baseOpenDriverInsp(driver);
    showDriverRedRoute(driver);
};

// --- DESPACHO VISUAL EN 3 CLICS (CAMIÓN -> ORIGEN CARGA -> DESTINO DESCARGA) ---
window.visualDispatchState = { driver: null, originNode: null };

function findNodeAtLngLat(lngLat) {
    const clickPos = [lngLat.lng, lngLat.lat];
    const allNodes = [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA, ...AREAS_SERVICIO];
    let best = null;
    let minDist = 1800; // Radio de detección cómodo (1.8 km según zoom)
    allNodes.forEach(n => {
        const d = window.getDistanceMeters(clickPos, n.coords);
        if (d < minDist) { minDist = d; best = n; }
    });
    return best;
}

// Interceptar selección de camión para iniciar modo despacho rápido
const prevInspHook = window.openDriverInspector;
window.openDriverInspector = function(driver) {
    prevInspHook(driver);
    // Tocar el camion solo abre su ficha: nunca arma un cambio de ruta.
    // La ruta solo cambia con botones/ordenes expresas, no pinchando al lado.
    window.visualDispatchState = { driver: null, originNode: null };
};

// Capturar los clics en iconos del mapa cuando hay un camión seleccionado
document.getElementById('map').addEventListener('click', (ev) => {
    const vd = window.visualDispatchState;
    if (!vd.driver) return;

    const rect = ev.currentTarget.getBoundingClientRect();
    const lngLat = map.unproject([ev.clientX - rect.left, ev.clientY - rect.top]);
    const clickedNode = findNodeAtLngLat(lngLat);
    if (!clickedNode) return;

    ev.stopImmediatePropagation();

    if (!vd.originNode) {
        vd.originNode = clickedNode;
        window.showToast('📦 Origen fijado: ' + clickedNode.nombre + '. Ahora pincha el DESTINO');
        copilot.speak(copilot.userName + ', origen fijado en ' + clickedNode.nombre + '. Pincha ahora dónde descargamos.');
    } else {
        const drv = vd.driver;
        const orig = vd.originNode;
        const dest = clickedNode;
        window.visualDispatchState = { driver: null, originNode: null };

        drv.autoLoop = true;
        drv.loopA = orig.id;
        drv.loopB = dest.id;

        const firstStop = drv.cargo ? dest : orig;
        dispatchDriver(drv, firstStop.coords, firstStop.nombre, null).then(() => {
            showDriverRedRoute(drv);
            if (window.rutavoySaveAll) window.rutavoySaveAll();
        });

        window.showToast('🚛 ' + drv.name + ' en marcha: ' + orig.nombre + ' ➔ ' + dest.nombre);
        copilot.speak('Orden confirmada ' + copilot.userName + '. ' + drv.name + ' sale ahora hacia ' + firstStop.nombre + '.', true);
    }
}, true);

// --- EJECUTAR COMPRA AUTOMÁTICA DE EMPRESAS/REFINERÍAS POR VOZ (BUY_COMPANY) ---
window.buyPropertyById = function(targetId) {
    const allProps = [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA];
    const prop = allProps.find(x => x.id === targetId);
    if (!prop) return false;
    if (prop.comprada) {
        window.showToast('ℹ️ Ya eres propietario de ' + prop.nombre);
        return true;
    }
    if (state.money < prop.precioCompra) {
        window.showToast('❌ Saldo insuficiente (' + prop.precioCompra.toLocaleString('es-ES') + ' R$)');
        copilot.speak(copilot.userName + ', no tenemos saldo suficiente para comprar ' + prop.nombre + '. Cuesta ' + prop.precioCompra.toLocaleString('es-ES') + ' R dólares.', true);
        return false;
    }

    state.money -= prop.precioCompra;
    prop.comprada = true;

    // Iluminar su marcador cuadrado en el mapa como propiedad tuya
    document.querySelectorAll('.node-badge').forEach(badge => {
        if (badge.title === prop.nombre) badge.classList.add('owned');
    });

    renderLists();
    if (window.rutavoySaveAll) window.rutavoySaveAll();
    window.showToast('🏢 ¡Comprado: ' + prop.nombre + ' (-' + prop.precioCompra.toLocaleString('es-ES') + ' R$)!');
    return true;
};

// Interceptar las acciones de Gemini para ejecutar BUY_COMPANY automáticamente
const origGeminiAsk = gemini.ask.bind(gemini);
gemini.ask = async function(userMessage, gameSnapshot) {
    const res = await origGeminiAsk(userMessage, gameSnapshot);
    if (res && Array.isArray(res.actions)) {
        res.actions.forEach(act => {
            if (act.type === 'BUY_COMPANY' && act.targetId) {
                window.buyPropertyById(act.targetId);
            }
        });
    }
    return res;
};


// --- GUARDADO Y CARGA PERSISTENTE EN DISCO DURO (partida_guardada.json) ---
let diskLoaded = false;

window.rutavoySaveAll = function() {
    if (!diskLoaded) return; // Nunca sobreescribir antes de terminar de leer el archivo del disco
    try {
        const snapshot = {
            savedAt: Date.now(),
            money: state.money,
            baseJugador: state.baseJugador,
            creditoInicial: state.creditoInicial,
            gameMinutes: state.gameMinutes,
            empresas: EMPRESAS_ANDALUCIA,
            refinerias: REFINERIAS_ESPANA.map(r => ({ id: r.id, comprada: r.comprada, stockGasoil: r.stockGasoil })),
            fleet: state.fleet.map(d => ({
                name: d.name, coords: d.coords, status: d.status,
                cargo: d.cargo, fuel: d.fuel, energy: d.energy, hunger: d.hunger,
                coordsList: d.coordsList, routeIdx: d.routeIdx,
                pendingAction: d.pendingAction, targetName: d.targetName,
                autoLoop: Boolean(d.autoLoop), loopA: d.loopA || null, loopB: d.loopB || null, base: window.ceoBaseDe(d), ultimoViaje: d.ultimoViaje || null, ceoMision: d.ceoMision || null, loopContinuo: Boolean(d.loopContinuo)
            }))
        };
        localStorage.setItem('rutavoy_ceo_empire_v1', JSON.stringify(snapshot));
        fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snapshot) }).catch(() => {});
    } catch (e) {}
};

(async function loadFromDisk() {
    let data = null;
    try {
        const res = await fetch('/api/load');
        if (res.ok) data = await res.json();
    } catch (e) {}
    if (!data) {
        try { data = JSON.parse(localStorage.getItem('rutavoy_ceo_empire_v1') || 'null'); } catch (e) {}
    }

    if (data) {
        if (typeof data.money === 'number') state.money = data.money;
        if (data.baseJugador) state.baseJugador = data.baseJugador;
        if (typeof data.creditoInicial === 'number') state.creditoInicial = data.creditoInicial;
        if (typeof data.gameMinutes === 'number') state.gameMinutes = data.gameMinutes;

        if (Array.isArray(data.empresas)) {
            data.empresas.forEach(savedEmp => {
                const existing = EMPRESAS_ANDALUCIA.find(x => x.id === savedEmp.id);
                if (existing) {
                    Object.assign(existing, savedEmp);
                } else {
                    EMPRESAS_ANDALUCIA.push(savedEmp);
                    createSingleNodeMarker(savedEmp);
                }
            });
        }
        if (Array.isArray(data.refinerias)) {
            data.refinerias.forEach(sr => {
                const ref = REFINERIAS_ESPANA.find(x => x.id === sr.id);
                if (ref) Object.assign(ref, sr);
            });
        }
        if (Array.isArray(data.fleet) && state.fleet.length === 0) {
            data.fleet.forEach(sd => {
                hireNpcDriver(sd);
                const lastDrv = state.fleet[state.fleet.length - 1];
                if (lastDrv) {
                    lastDrv.coordsList = sd.coordsList || [];
                    lastDrv.routeIdx = sd.routeIdx || 0;
                    lastDrv.pendingAction = sd.pendingAction || null;
                    lastDrv.targetName = sd.targetName || '';
                    lastDrv.autoLoop = Boolean(sd.autoLoop);
                    lastDrv.loopA = sd.loopA || null;
                    lastDrv.loopB = sd.loopB || null;
                    if (sd.base) lastDrv.base = sd.base;
                    lastDrv.ultimoViaje = sd.ultimoViaje || null;
                    lastDrv.ceoMision = sd.ceoMision || null;
                    lastDrv.loopContinuo = Boolean(sd.loopContinuo);
                }
            });
        }
        renderLists();
        renderDriversPanel();
    }
    diskLoaded = true;
    window.rutavoySaveAll();
})();

document.getElementById('btn-reset-save').onclick = async () => {
    diskLoaded = false;
    localStorage.clear();
    await fetch('/api/save', { method: 'POST', body: 'null' }).catch(() => {});
    location.reload();
};

// --- EDITOR DE POSICIÓN DE NODOS (BOTÓN MOVER EN FICHA) ---
window.movingNodeTarget = null;

// Registrar referencia directa de marcador en cada empresa, refinería y gasolinera
const origMarkerAddTo = maplibregl.Marker.prototype.addTo;
maplibregl.Marker.prototype.addTo = function(m) {
    const res = origMarkerAddTo.call(this, m);
    const el = this.getElement();
    if (el && el.classList.contains('node-badge')) {
        const ll = this.getLngLat();
        const allNodes = [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA, ...AREAS_SERVICIO];
        const match = allNodes.find(n => Math.abs(n.coords[0] - ll.lng) < 0.0005 && Math.abs(n.coords[1] - ll.lat) < 0.0005);
        if (match) match._marker = this;
    }
    return res;
};

function injectMoveButton(nodeObj) {
    const body = document.getElementById('insp-body');
    if (!body || !nodeObj) return;
    const moveBtn = document.createElement('button');
    moveBtn.className = 'btn-warning';
    moveBtn.style.marginTop = '8px';
    moveBtn.textContent = '📍 MOVER ubicación en el mapa';
    moveBtn.onclick = () => {
        window.movingNodeTarget = nodeObj;
        map.getCanvas().style.cursor = 'crosshair';
        window.showToast('📍 Pincha en el mapa dónde quieres colocar: ' + nodeObj.nombre);
        copilot.speak('Pincha en el mapa la nueva ubicación para ' + nodeObj.nombre + '.', true);
    };
    body.appendChild(moveBtn);
}

// Envolver los 3 inspectores (Empresas, Refinerías y Gasolineras) para mostrar siempre el botón MOVER
const prevCompInsp = openCompanyInspector;
openCompanyInspector = function(emp) { prevCompInsp(emp); injectMoveButton(emp); };

const prevRefInsp = openRefineryInspector;
openRefineryInspector = function(ref) { prevRefInsp(ref); injectMoveButton(ref); };

const prevStInsp = openStationInspector;
openStationInspector = function(st) { prevStInsp(st); injectMoveButton(st); };

// Capturar el clic en el mapa cuando estamos moviendo una empresa
window.addEventListener('pointerdown', (ev) => {
    if (!window.movingNodeTarget) return;
    const mapBox = document.getElementById('map');
    const rect = mapBox.getBoundingClientRect();
    if (ev.clientY < rect.top) return;

    ev.preventDefault();
    ev.stopImmediatePropagation();

    const ll = map.unproject([ev.clientX - rect.left, ev.clientY - rect.top]);
    const target = window.movingNodeTarget;
    target.coords = [ll.lng, ll.lat];
    if (target._marker) target._marker.setLngLat(target.coords);

    window.movingNodeTarget = null;
    map.getCanvas().style.cursor = '';

    if (window.rutavoySaveAll) window.rutavoySaveAll();
    window.showToast('✅ ' + target.nombre + ' reubicada y guardada');
    copilot.speak(target.nombre + ' movida a su nueva ubicación.', true);
}, true);

// --- REPARACIÓN VISUAL INSTANTÁNEA AL MOVER EMPRESAS ---
// Mapear todos los marcadores existentes en el mapa con su objeto correspondiente
window.allMapMarkersList = window.allMapMarkersList || [];
const origSetLngLat = maplibregl.Marker.prototype.setLngLat;
maplibregl.Marker.prototype.setLngLat = function(lngLat) {
    if (!window.allMapMarkersList.includes(this)) window.allMapMarkersList.push(this);
    return origSetLngLat.call(this, lngLat);
};

// Reemplazar captura de movimiento para desplazar físicamente el marcador en el mapa
window.addEventListener('pointerdown', (ev) => {
    if (!window.movingNodeTarget) return;
    const mapBox = document.getElementById('map');
    const rect = mapBox.getBoundingClientRect();
    if (ev.clientY < rect.top) return;

    ev.preventDefault();
    ev.stopImmediatePropagation();

    const target = window.movingNodeTarget;
    const oldCoords = [...target.coords];
    const ll = map.unproject([ev.clientX - rect.left, ev.clientY - rect.top]);
    const newCoords = [ll.lng, ll.lat];
    target.coords = newCoords;

    // Buscar el marcador en el mapa por referencia directa o por coincidencia con su coordenada anterior
    let moved = false;
    if (target._marker) {
        target._marker.setLngLat(newCoords);
        moved = true;
    } else {
        for (const m of window.allMapMarkersList) {
            const mPos = m.getLngLat();
            if (Math.abs(mPos.lng - oldCoords[0]) < 0.001 && Math.abs(mPos.lat - oldCoords[1]) < 0.001) {
                target._marker = m;
                m.setLngLat(newCoords);
                moved = true;
                break;
            }
        }
    }

    // Si aún no estaba registrado, recargar estilo/marcador o crear uno nuevo en la nueva posición
    if (!moved) {
        location.reload();
    }

    window.movingNodeTarget = null;
    map.getCanvas().style.cursor = '';

    if (window.rutavoySaveAll) window.rutavoySaveAll();
    window.showToast('✅ ' + target.nombre + ' movida y guardada');
}, true);

// Sincronizar posición visual de todos los marcadores con las coordenadas guardadas en disco
setTimeout(() => {
    if (!window.rutavoyNodeMarkers) return;
    [...EMPRESAS_ANDALUCIA, ...REFINERIAS_ESPANA, ...AREAS_SERVICIO].forEach(item => {
        if (window.rutavoyNodeMarkers[item.id]) {
            window.rutavoyNodeMarkers[item.id].setLngLat(item.coords);
        }
    });
}, 800);

// --- REPINTADO LIMPIO E INSTANTÁNEO DE TODOS LOS ICONOS AL MOVER O CARGAR ---
window.repaintAllNodeBadges = function() {
    if (!window.rutavoyMap) return;
    // Eliminar todos los marcadores de empresas/refinerías/gasolineras actuales (sin tocar los camiones)
    document.querySelectorAll('.node-badge').forEach(el => {
        const wrapper = el.closest('.maplibregl-marker');
        if (wrapper) wrapper.remove();
        else el.remove();
    });

    // Repintar Empresas (incluidas fundadas y nuevas cadenas)
    EMPRESAS_ANDALUCIA.forEach(emp => {
        const info = emp.code ? { code: emp.code, cls: emp.cls } : getNodeSigla(emp);
        const el = document.createElement('div');
        el.className = 'node-badge ' + info.cls + (emp.comprada ? ' owned' : '');
        el.textContent = info.code;
        el.onclick = (e) => { e.stopPropagation(); openCompanyInspector(emp); };
        bindTooltip(el, () => '<h4>[' + info.code + '] ' + emp.nombre + '</h4><div class="tt-row"><span>📍 Zona:</span><b>' + emp.ciudad + '</b></div>');
        new maplibregl.Marker({ element: el }).setLngLat(emp.coords).addTo(window.rutavoyMap);
    });

    // Repintar Refinerías
    REFINERIAS_ESPANA.forEach(ref => {
        const el = document.createElement('div');
        el.className = 'node-badge cat-R' + (ref.comprada ? ' owned' : '');
        el.textContent = 'R';
        el.onclick = (e) => { e.stopPropagation(); openRefineryInspector(ref); };
        bindTooltip(el, () => '<h4>[R] ' + ref.nombre + '</h4><div class="tt-row"><span>📍 Polo:</span><b>' + ref.ciudad + '</b></div>');
        new maplibregl.Marker({ element: el }).setLngLat(ref.coords).addTo(window.rutavoyMap);
    });

    // Repintar Gasolineras
    AREAS_SERVICIO.forEach(st => {
        const el = document.createElement('div');
        el.className = 'node-badge cat-G';
        el.textContent = 'G';
        el.onclick = (e) => { e.stopPropagation(); openStationInspector(st); };
        bindTooltip(el, () => '<h4>[G] ' + st.nombre + '</h4><div class="tt-row"><span>📍 Zona:</span><b>' + st.ciudad + '</b></div>');
        new maplibregl.Marker({ element: el }).setLngLat(st.coords).addTo(window.rutavoyMap);
    });

    // Repintar Bases BQ
    if (typeof BASES_REMOLQUES !== 'undefined') {
        BASES_REMOLQUES.forEach(bq => {
            const el = document.createElement('div');
            el.className = 'node-badge cat-BQ' + (bq.comprada ? ' owned' : '');
            el.textContent = 'BQ';
            new maplibregl.Marker({ element: el }).setLngLat(bq.coords).addTo(window.rutavoyMap);
        });
    }
};

// Repintar al terminar de cargar desde disco
setTimeout(() => { window.repaintAllNodeBadges(); }, 900);

// --- ECONOMÍA VIVA CEO: empresas que fabrican, consumen, gastan e ingresan ---
(function economiaViva() {
    const CAP_STOCK = 240, CAP_MATERIA = 240;
    function hash(str) { let h = 0; for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) >>> 0; return h; }
    function initEco(emp) {
        if (emp.stock === undefined) emp.stock = emp.produce ? 90 : 0;
        if (emp.stockMateria === undefined) emp.stockMateria = emp.necesita ? 35 : 0;
        if (emp.stockProducto === undefined) emp.stockProducto = emp.produce ? (emp.stock || 40) : 0;
        if (!emp.eco || typeof emp.eco !== 'object') {
            const semilla = 0.8 + (hash(emp.id || emp.nombre) % 50) / 100; // 0.8-1.29, estable por empresa
            const base = emp.beneficioPasivoHora || 300;
            emp.eco = {
                prodHora: emp.produce ? Math.round(11 * semilla * 10) / 10 : 0,          // t/hora de juego
                consumoHora: emp.necesita ? Math.round(9 * semilla * 10) / 10 : 0,       // t/hora de juego
                precioVentaT: Math.round((emp.sellPrice ? emp.sellPrice / 24 : 260) * semilla),
                precioCompraT: Math.round((emp.buyCost ? emp.buyCost / 24 : 180) * semilla),
                gastoPersonalHora: Math.round(base * 0.55),
                gastoEnergiaHora: Math.round(base * 0.30),
                gastoMantenimientoHora: Math.round(base * 0.20),
                ingresosAcum: 0, gastosAcum: 0, balanceHora: 0, demanda: 0, estado: 'En marcha'
            };
        }
        return emp.eco;
    }
    function stockSalida(emp) { return emp.necesita && emp.produce ? (emp.stockProducto || 0) : (emp.stock || 0); }
    function demandaDe(emp) {
        if (!emp || !emp.necesita) return 0;
        const falta = Math.max(0, 90 - (emp.stockMateria || 0));
        return Math.min(100, Math.round(falta / 90 * 100));
    }
    window.ceoDemandaEmpresa = demandaDe;
    window.ceoDemandaMult = function (material) {
        let max = 0;
        EMPRESAS_ANDALUCIA.forEach(e => { if (e.necesita === material) max = Math.max(max, demandaDe(e)); });
        return 1 + max / 100 * 0.8; // hasta +80% de pago si un cliente está sin material
    };
    window.ceoRegistrarEntrega = function (emp, payout) {
        const eco = initEco(emp);
        eco.gastosAcum += payout || 0; // el cliente paga la entrega
        eco.demanda = demandaDe(emp);
    };

    function simular(horas, acreditarPropias) {
        if (!(horas > 0)) return 0;
        let netoPropias = 0;
        const resumen = { paradas: 0, llenas: 0, activas: 0 };
        EMPRESAS_ANDALUCIA.forEach(emp => {
            const eco = initEco(emp);
            // Parada natural: solo trabaja hasta quedarse sin insumo o llenar el almacen.
            let horasActivas = horas;
            if (emp.necesita && eco.consumoHora > 0) horasActivas = Math.min(horasActivas, (emp.stockMateria || 0) / eco.consumoHora);
            if (emp.produce && emp.necesita && eco.consumoHora > 0) horasActivas = Math.min(horasActivas, Math.max(0, CAP_STOCK - (emp.stockProducto || 0)) / (eco.consumoHora * 0.85));
            if (emp.produce && !emp.necesita && eco.prodHora > 0) horasActivas = Math.min(horasActivas, Math.max(0, CAP_STOCK - (emp.stock || 0)) / eco.prodHora);
            if (!emp.produce && !emp.necesita) horasActivas = Math.min(horasActivas, 24);
            horasActivas = Math.max(0, horasActivas);
            // Gastos completos solo mientras trabaja; parada, solo mantenimiento y maximo 24 h (sin deuda infinita).
            const horasParada = Math.min(Math.max(0, horas - horasActivas), 24);
            let ingresos = 0, gastos = (eco.gastoPersonalHora + eco.gastoEnergiaHora + eco.gastoMantenimientoHora) * horasActivas
                + eco.gastoMantenimientoHora * horasParada;
            // Consumo de insumo -> fabricación o venta al público
            if (emp.necesita && eco.consumoHora > 0) {
                const usa = Math.min(emp.stockMateria || 0, eco.consumoHora * horasActivas);
                emp.stockMateria = Math.max(0, (emp.stockMateria || 0) - usa);
                if (emp.produce) {
                    emp.stockProducto = Math.min(CAP_STOCK, (emp.stockProducto || 0) + usa * 0.85);
                } else {
                }
                eco.estado = usa <= 0.001 ? '⚠️ Parada: sin ' + emp.necesita : ((emp.stockMateria || 0) < 25 ? '⚠️ Poco ' + emp.necesita : 'En marcha');
            }
            // Producción propia (sin insumo: cantera, huerta, aserradero...)
            if (emp.produce && !emp.necesita && eco.prodHora > 0) {
                const fabrica = Math.min(Math.max(0, CAP_STOCK - (emp.stock || 0)), eco.prodHora * horasActivas);
                emp.stock = (emp.stock || 0) + fabrica;
                emp.stockProducto = emp.stock;
                eco.estado = (emp.stock || 0) >= CAP_STOCK - 1 ? '📦 Almacén lleno' : 'Fabricando';
            }
            // Venta local de una parte del stock (el resto espera a tus camiones)
            if (emp.produce) {
                const disponible = stockSalida(emp);
                const vende = Math.min(disponible * 0.35, eco.prodHora * 0.45 * horasActivas + disponible * 0.01 * horasActivas);
                if (vende > 0) {
                    if (emp.necesita) emp.stockProducto = Math.max(0, (emp.stockProducto || 0) - vende);
                    else { emp.stock = Math.max(0, (emp.stock || 0) - vende); emp.stockProducto = emp.stock; }
                }
            }
            if (emp.produce && emp.necesita && (emp.stockProducto || 0) >= CAP_STOCK - 1 && (emp.stockMateria || 0) > 0) eco.estado = '📦 Almacén lleno';
            const actividad = horasActivas <= 0.001 ? 0 : (eco.estado || '').startsWith('⚠️') ? 0.45 : 1;
            ingresos = (eco.gastoPersonalHora + eco.gastoEnergiaHora + eco.gastoMantenimientoHora) * horasActivas
                + (emp.beneficioPasivoHora || 300) * actividad * horasActivas;
            eco.ingresosAcum += ingresos;
            eco.gastosAcum += gastos;
            eco.balanceHora = horasActivas > 0.001 ? Math.round((ingresos - gastos) / horasActivas) : -eco.gastoMantenimientoHora;
            eco.demanda = demandaDe(emp);
            if ((eco.estado || '').startsWith('⚠️ Parada')) resumen.paradas++;
            else if ((eco.estado || '').startsWith('📦')) resumen.llenas++;
            else resumen.activas++;
            if (emp.comprada && acreditarPropias) netoPropias += (ingresos - gastos);
        });
        // Sin deuda infinita: el saldo nunca baja de cero por la simulacion offline.
        if (acreditarPropias && netoPropias < 0) netoPropias = Math.max(netoPropias, -Math.max(0, state.money));
        if (acreditarPropias && netoPropias) state.money += netoPropias;
        resumen.neto = netoPropias;
        window.ceoUltimoResumenEco = resumen;
        return netoPropias;
    }
    window.ceoSimularEconomia = simular;

    // Panel de demanda en la columna izquierda
    const hud = document.getElementById('hud-left');
    let panelDemanda = null;
    if (hud) {
        panelDemanda = document.createElement('div');
        panelDemanda.innerHTML = '<h3 style="margin-top:12px;">🔥 Demanda ahora</h3><div id="ceo-demanda-list"><p class="hint">Sin urgencias.</p></div>';
        hud.appendChild(panelDemanda);
    }
    const avisadas = {};
    function pintarDemanda(avisar) {
        const urgentes = EMPRESAS_ANDALUCIA.filter(e => e.necesita && demandaDe(e) >= 45)
            .sort((a, b) => demandaDe(b) - demandaDe(a)).slice(0, 5);
        const el = document.getElementById('ceo-demanda-list');
        if (el) {
            el.innerHTML = urgentes.length ? urgentes.map(e => {
                const prod = EMPRESAS_ANDALUCIA.filter(p => p.produce === e.necesita)
                    .sort((a, b) => window.getDistanceMeters(a.coords, e.coords) - window.getDistanceMeters(b.coords, e.coords))[0];
                const km = prod ? Math.round(window.getDistanceMeters(prod.coords, e.coords) / 1000) : 0;
                const pago = prod ? window.ceoEstimacionRuta(prod, e).ingreso : 0;
                return '<div class="comp-item" style="border-left-color:#ef4444" data-dem="' + e.id + '"><strong>⚠️ ' + e.nombre + ' necesita ' + e.necesita + '</strong>' +
                    '<div style="font-size:0.74rem;color:#fca5a5;">Stock ' + Math.floor(e.stockMateria || 0) + 't · demanda ' + demandaDe(e) + '%' +
                    (prod ? ' · desde ' + prod.nombre + ' (' + km + ' km) · ~' + pago.toLocaleString('es-ES') + ' R$' : '') + '</div></div>';
            }).join('') : '<p class="hint">Sin urgencias. Las empresas tienen material.</p>';
            el.querySelectorAll('[data-dem]').forEach(n => n.onclick = () => {
                const e = EMPRESAS_ANDALUCIA.find(x => x.id === n.dataset.dem);
                if (e) { map.flyTo({ center: e.coords, zoom: 11 }); openCompanyInspector(e); }
            });
        }
        if (avisar && urgentes.length) {
            const top = urgentes[0];
            const ahora = Date.now();
            if (!avisadas[top.id] || ahora - avisadas[top.id] > 180000) {
                avisadas[top.id] = ahora;
                window.showToast('🔥 ' + top.nombre + ' necesita ' + top.necesita + ' (demanda ' + demandaDe(top) + '%)');
                copilot.speak(copilot.userName + ', oportunidad: ' + top.nombre + ' necesita ' + top.necesita + '. Demanda al ' + demandaDe(top) + ' por ciento, paga mejor. Di ruta pequeña y mando un chófer.', true);
            }
        }
    }

    // Ficha de empresa con economía viva
    let empAbierta = null;
    function htmlEco(emp) {
        const eco = initEco(emp);
        const fila = (k, v) => '<div class="insp-row"><span>' + k + '</span><strong>' + v + '</strong></div>';
        let h = '<div class="card" style="margin-top:10px;border-left-color:#22c55e;"><strong>🏭 Economía viva</strong>';
        h += fila('Estado:', eco.estado || 'En marcha');
        if (emp.produce) h += fila('📦 Produce ' + emp.produce + ':', Math.floor(stockSalida(emp)) + 't en almacén · ' + eco.prodHora + 't/h');
        if (emp.necesita) h += fila('📥 Necesita ' + emp.necesita + ':', Math.floor(emp.stockMateria || 0) + 't · consume ' + eco.consumoHora + 't/h · demanda ' + demandaDe(emp) + '%');
        h += fila('💶 Precio venta / compra:', eco.precioVentaT.toLocaleString('es-ES') + ' / ' + eco.precioCompraT.toLocaleString('es-ES') + ' R$/t');
        h += fila('🧾 Gastos/h (personal+energía+mant.):', (eco.gastoPersonalHora + eco.gastoEnergiaHora + eco.gastoMantenimientoHora).toLocaleString('es-ES') + ' R$');
        h += fila('📈 Ingresos acum. / gastos acum.:', Math.round(eco.ingresosAcum).toLocaleString('es-ES') + ' / ' + Math.round(eco.gastosAcum).toLocaleString('es-ES') + ' R$');
        h += fila('⚖️ Balance:', (eco.balanceHora >= 0 ? '+' : '') + eco.balanceHora.toLocaleString('es-ES') + ' R$/h' + (emp.comprada ? ' (va a tu saldo)' : ''));
        if (emp.necesita && demandaDe(emp) >= 45) {
            const prod = EMPRESAS_ANDALUCIA.filter(p => p.produce === emp.necesita)
                .sort((a, b) => window.getDistanceMeters(a.coords, emp.coords) - window.getDistanceMeters(b.coords, emp.coords))[0];
            if (prod) {
                const km = Math.round(window.getDistanceMeters(prod.coords, emp.coords) / 1000);
                const pago = window.ceoEstimacionRuta(prod, emp).ingreso;
                h += '<p class="hint">🔥 Oportunidad: trae ' + emp.necesita + ' desde ' + prod.nombre + ' (' + km + ' km) y cobra ~' + pago.toLocaleString('es-ES') + ' R$.</p>';
            }
        }
        return h + '</div>';
    }
    const prevInspEco = openCompanyInspector;
    openCompanyInspector = function (emp) {
        prevInspEco(emp);
        empAbierta = emp;
        const body = document.getElementById('insp-body');
        if (!body) return;
        const box = document.createElement('div');
        box.id = 'ceo-eco-box';
        box.innerHTML = htmlEco(emp);
        body.appendChild(box);
    };

    EMPRESAS_ANDALUCIA.forEach(initEco);
    pintarDemanda(false);

    // Al volver: avanza TODO el tiempo pasado, sin tope. Las paradas naturales
    // (almacen lleno, sin insumo, camion en destino esperando ordenes) lo limitan.
    setTimeout(() => {
        try {
            const last = Number(localStorage.getItem('rutavoy_last_timestamp') || 0);
            if (last) {
                const horasReales = Math.max(0, (Date.now() - last) / 3600000);
                if (horasReales > 0.003) {
                    const neto = simular(horasReales * 6, true);
                    const eco = window.ceoUltimoResumenEco || {};
                    const cam = window.ceoVueltaCamiones || { entregas: 0, neto: 0, esperando: [] };
                    if (horasReales * 3600 >= 120) {
                        const tiempoFuera = horasReales >= 48 ? Math.round(horasReales / 24) + ' días'
                            : horasReales >= 1 ? (Math.round(horasReales * 10) / 10) + ' horas'
                            : Math.round(horasReales * 60) + ' minutos';
                        const netoTotal = neto + (cam.neto || 0);
                        const lineas = [
                            '⏱️ Fuera: ' + tiempoFuera + ' (sin tope, con paradas naturales)',
                            '🚛 Entregas completadas: ' + (cam.entregas || 0) +
                                (cam.esperando && cam.esperando.length ? ' · esperando órdenes: ' + cam.esperando.join(', ') : ''),
                            '🏭 Empresas: ' + (eco.activas || 0) + ' en marcha · ' + (eco.llenas || 0) + ' con almacén lleno · ' + (eco.paradas || 0) + ' paradas sin material',
                            '💶 Balance de tu ausencia: ' + (netoTotal >= 0 ? '+' : '') + Math.round(netoTotal).toLocaleString('es-ES') + ' R$'
                        ];
                        const caja = document.createElement('div');
                        caja.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:999999;width:min(560px,92vw);background:rgba(15,23,42,.97);color:#f8fafc;border:2px solid #38bdf8;border-radius:16px;padding:18px;font:14px/1.55 Segoe UI,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.8)';
                        caja.innerHTML = '<div style="font-weight:900;color:#7dd3fc;margin-bottom:6px">👋 Bienvenido de nuevo, jefe. Esto ha pasado mientras no estabas:</div>' +
                            lineas.map(l => '<div>' + l + '</div>').join('') +
                            '<button style="margin-top:12px;padding:9px 18px;border-radius:999px;border:0;background:#38bdf8;color:#082f49;font-weight:900;cursor:pointer">A trabajar</button>';
                        caja.querySelector('button').onclick = () => caja.remove();
                        document.body.appendChild(caja);
                        copilot.speak(copilot.userName + ', bienvenido de nuevo. Has estado fuera ' + tiempoFuera + '. ' +
                            ((cam.entregas || 0) > 0 ? 'Se han completado ' + cam.entregas + ' entregas y tus camiones esperan órdenes. ' : '') +
                            'Balance de tu ausencia: ' + Math.round(netoTotal).toLocaleString('es-ES') + ' R dólares.', true);
                    }
                    if (window.rutavoySaveAll) window.rutavoySaveAll();
                }
            }
        } catch (e) {}
        pintarDemanda(true);
    }, 1800);

    // Tick: 1 s real = 0,02 h de juego a 1x (a 50x, 1 h de juego por segundo)
    let tick = 0;
    setInterval(() => {
        simular(0.02 * (state.timeMult || 1), true);
        tick++;
        if (tick % 5 === 0) pintarDemanda(true);
        if (empAbierta) {
            const box = document.getElementById('ceo-eco-box');
            const panel = document.getElementById('company-inspector');
            if (box && panel && !panel.classList.contains('hidden')) box.innerHTML = htmlEco(empAbierta);
        }
    }, 1000);
})();


// --- BASE GRATUITA DEL JUGADOR + CRÉDITO INICIAL NO TRANSFERIBLE ---
(function baseYCredito() {
    const stats = document.querySelector('.stats-bar');
    if (stats && !document.getElementById('ceo-credito-chip')) {
        const chip = document.createElement('div');
        chip.className = 'stat'; chip.id = 'ceo-credito-chip';
        chip.textContent = '🎁 Crédito inicial 300.000 R$ · no transferible';
        stats.appendChild(chip);
    }
    let marcadorBase = null;
    window.ceoPintarBase = function() {
        if (!state.baseJugador) return;
        if (marcadorBase) marcadorBase.remove();
        const el = document.createElement('div');
        el.className = 'node-badge owned';
        el.textContent = '🏠';
        el.title = window.ceoNombreBase() + ' (gratis, nunca se puede vender)';
        el.onclick = (e) => { e.stopPropagation(); window.showToast('🏠 ' + window.ceoNombreBase() + ': gratuita y nunca se puede vender. Tus chóferes salen y vuelven aquí.'); };
        marcadorBase = new maplibregl.Marker({ element: el }).setLngLat(state.baseJugador.coords).addTo(map);
    };
    function fijarBase(nombre, coords, nombreBase) {
        state.baseJugador = { nombre, nombreBase: nombreBase || ('Base de ' + nombre), coords: [...coords], gratis: true, vendible: false };
        state.fleet.forEach(d => d.base = state.baseJugador);
        window.ceoPintarBase();
        if (window.rutavoySaveAll) window.rutavoySaveAll();
        window.showToast('🏠 ' + state.baseJugador.nombreBase + ' fijada en ' + nombre + '. Gratis y nunca se puede vender.');
        copilot.speak(copilot.userName + ', tu base gratuita queda en ' + nombre + '. Tus chóferes saldrán y volverán ahí. Y recuerda: tu crédito inicial de trescientos mil R dólares es de regalo para jugar, no se puede transferir a nadie.', true, true);
    }
    setTimeout(() => {
        if (state.baseJugador) { window.ceoPintarBase(); return; }
        const locs = (window.CEO_LOCALIDADES || [{ nombre: 'Córdoba', coords: [-4.779, 37.888], provincia: 'Córdoba', tipo: 'Ciudad' }])
            .slice().sort((a, b) => (b.poblacion || 0) - (a.poblacion || 0));
        const teniaPartida = state.fleet.length > 0 || !!localStorage.getItem('rutavoy_ceo_empire_v1');
        const caja = document.createElement('div');
        caja.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:999999;width:min(520px,94vw);background:rgba(15,23,42,.98);color:#f8fafc;border:2px solid #22c55e;border-radius:16px;padding:20px;font:15px/1.55 Segoe UI,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.85)';
        caja.innerHTML = '<div style="font-weight:900;color:#4ade80;font-size:1.1rem;margin-bottom:8px">🏠 Elige tu base gratuita</div>' +
            '<p style="margin:0 0 10px">Al empezar eliges tu base en una localidad. Es <b>gratis</b> y <b>nunca se puede vender</b>. Tus chóferes salen y vuelven a esa base.</p>' +
            '<p style="margin:0 0 12px">🎁 Empiezas con <b>Crédito inicial 300.000 R$ · no transferible</b>: capital de juego CEO, no se puede enviar a otros jugadores.</p>' +
            (teniaPartida ? '<p style="margin:0 0 12px;color:#fde68a">Ya tienes partida' + (state.fleet.length ? ' con ' + state.fleet.map(d => d.name).join(', ') : '') + ': puedes fijar <b>Córdoba</b> como base gratis sin borrar nada.</p>' : '') +
            '<label style="display:block;margin-bottom:6px">Localidad de tu base (cualquiera del mapa: ciudad, pueblo o aldea):</label>' +
            '<input id="ceo-base-buscar" type="text" placeholder="🔎 Buscar localidad... (ej. Zuheros, Baena, Madrid)" style="width:100%;padding:9px;background:#0f172a;color:white;border:1px solid #475569;border-radius:8px;margin-bottom:8px;box-sizing:border-box">' +
            '<select id="ceo-base-select" style="width:100%;padding:9px;background:#0f172a;color:white;border:1px solid #475569;border-radius:8px;margin-bottom:14px">' +
            locs.map(l => '<option value="' + l.nombre + '|' + l.coords[0] + '|' + l.coords[1] + '"' + (l.nombre === 'Córdoba' ? ' selected' : '') + '>' + l.nombre + ' (' + (l.provincia || '') + ' · ' + (l.tipo || '') + ')</option>').join('') +
            '</select>' +
            '<label style="display:block;margin-bottom:6px">Nombre de tu base:</label>' +
            '<input id="ceo-base-nombre" type="text" value="Base de ' + ((document.getElementById('input-username') || {}).value || 'Toni') + '" style="width:100%;padding:9px;background:#0f172a;color:white;border:1px solid #475569;border-radius:8px;margin-bottom:14px;box-sizing:border-box">' +
            '<button id="ceo-base-ok" style="padding:10px 20px;border-radius:999px;border:0;background:#22c55e;color:#052e16;font-weight:900;cursor:pointer">Fijar mi base gratis</button>';
        document.body.appendChild(caja);
        const selBase = caja.querySelector('#ceo-base-select');
        caja.querySelector('#ceo-base-buscar').oninput = (e) => {
            const q = e.target.value.trim().toLowerCase();
            const filtradas = q ? locs.filter(l => (l.nombre + ' ' + (l.provincia || '')).toLowerCase().includes(q)) : locs;
            selBase.innerHTML = filtradas.map(l => '<option value="' + l.nombre + '|' + l.coords[0] + '|' + l.coords[1] + '">' + l.nombre + ' (' + (l.provincia || '') + ' · ' + (l.tipo || '') + ')</option>').join('');
        };
        caja.querySelector('#ceo-base-ok').onclick = () => {
            const parts = caja.querySelector('#ceo-base-select').value.split('|');
            const nombreBase = caja.querySelector('#ceo-base-nombre').value.trim() || ('Base de ' + parts[0]);
            caja.remove();
            fijarBase(parts[0], [Number(parts[1]), Number(parts[2])], nombreBase);
        };
    }, 2600);
})();

// --- PERSISTENCIA CEO CANÓNICA (arreglo reseteo al cerrar/abrir) ---
// Causa del bug: las empresas llevan _marker (marcador MapLibre, objeto
// circular) y JSON.stringify(snapshot) lanzaba error en silencio dentro del
// try/catch, así que localStorage nunca se escribía y cada apertura empezaba
// de cero. Este guardado único sanea los objetos antes de serializar.
(function persistenciaCeo() {
    const KEY = 'rutavoy_ceo_empire_v1';
    // ¿Había partida local ANTES de que esta sesión guardara nada? Lo usa
    // ceo_extra.js para no pisar una partida buena de Supabase con el estado
    // por defecto recién creado.
    try { window._ceoPartidaLocalAlAbrir = !!localStorage.getItem(KEY); } catch (e) { window._ceoPartidaLocalAlAbrir = false; }
    function saneado(obj) {
        return JSON.parse(JSON.stringify(obj, (k, v) => (k === '_marker' || k === 'marker' || k === 'el' ? undefined : v)));
    }
    window.rutavoySaveAll = function() {
        if (window._ceoResetting) return;
        try {
            const snapshot = {
                version: 2,
                savedAt: Date.now(),
                money: state.money,
                baseJugador: state.baseJugador,
                creditoInicial: state.creditoInicial,
                gameMinutes: state.gameMinutes,
                timeMult: state.timeMult || 1,
                vozModo: (copilot && copilot.modoVoz) || localStorage.getItem('rt_ceo_voz_modo') || 'importante',
                empresas: saneado(EMPRESAS_ANDALUCIA),
                refinerias: saneado(REFINERIAS_ESPANA),
                areas: saneado(AREAS_SERVICIO),
                fleet: state.fleet.map(d => ({
                    name: d.name, coords: d.coords, status: d.status,
                    cargo: d.cargo, fuel: d.fuel, energy: d.energy, hunger: d.hunger,
                    coordsList: d.coordsList, routeIdx: d.routeIdx,
                    pendingAction: d.pendingAction, targetName: d.targetName,
                    autoLoop: Boolean(d.autoLoop), loopA: d.loopA || null, loopB: d.loopB || null,
                    base: window.ceoBaseDe(d), ultimoViaje: d.ultimoViaje || null,
                    ceoMision: d.ceoMision || null, loopContinuo: Boolean(d.loopContinuo)
                }))
            };
            localStorage.setItem(KEY, JSON.stringify(snapshot));
            localStorage.setItem('rutavoy_last_timestamp', String(Date.now()));
            window._ceoUltimoGuardado = snapshot.savedAt;
        } catch (e) { console.warn('CEO: no se pudo guardar la partida', e); }
    };
    // Restaurar velocidad y modo de voz guardados (el resto ya lo restaura
    // restoreEmpire/loadFromDisk al arrancar, antes de inicializar por defecto).
    try {
        const data = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (data) {
            if (data.timeMult) {
                state.timeMult = data.timeMult;
                document.querySelectorAll('.speed-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.mult) === Number(data.timeMult)));
            }
            if (Array.isArray(data.areas)) data.areas.forEach(sa => { const a = AREAS_SERVICIO.find(x => x.id === sa.id); if (a) Object.assign(a, sa); });
            if (Array.isArray(data.refinerias)) data.refinerias.forEach(sr => { const r = REFINERIAS_ESPANA.find(x => x.id === sr.id); if (r) Object.assign(r, sr); });
            if (data.vozModo && copilot) {
                copilot.modoVoz = data.vozModo;
                localStorage.setItem('rt_ceo_voz_modo', data.vozModo);
                const sel = document.getElementById('ceo-voz-modo');
                if (sel) sel.value = data.vozModo;
            }
        }
    } catch (e) {}
    // Guardar al cerrar/ocultar y periódicamente, no solo cada 3 s.
    window.addEventListener('beforeunload', () => window.rutavoySaveAll());
    window.addEventListener('pagehide', () => window.rutavoySaveAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) window.rutavoySaveAll(); });
    setInterval(() => window.rutavoySaveAll(), 5000);
    // El botón Reset no debe resucitar la partida al recargar.
    const btnReset = document.getElementById('btn-reset-save');
    if (btnReset) btnReset.addEventListener('click', () => { window._ceoResetting = true; }, true);
    // Primer guardado ya saneado (sin pisar: el estado en memoria ya viene
    // restaurado de localStorage si había partida).
    window.rutavoySaveAll();
})();
