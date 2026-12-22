import { NUEVAS_CADENAS } from './cadenas_espana.js';

export function initProductionAndChains(ctx) {
    const { state, map, empresas, refinerias, areas, copilot, renderLists, renderDriversPanel } = ctx;

    // 1. Configurar recetas en fábricas existentes (Almazara Jaén y Fábrica Muebles Alcalá)
    const almazara = empresas.find(e => e.id === 'almazara_jaen');
    if (almazara) {
        almazara.necesita = 'Aceituna a Granel';
        almazara.produce = 'Aceite de Oliva Virgen';
        if (almazara.stockMateria === undefined) almazara.stockMateria = 30;
        if (almazara.stockProducto === undefined) almazara.stockProducto = 40;
    }

    // 2. Añadir las nuevas empresas al mapa con sus iconos cuadrados y tooltips
    NUEVAS_CADENAS.forEach(item => {
        if (!empresas.find(x => x.id === item.id)) {
            empresas.push(item);
        }
        const el = document.createElement('div');
        el.className = 'node-badge ' + item.cls + (item.comprada ? ' owned' : '');
        el.textContent = item.code;
        el.onclick = (e) => {
            e.stopPropagation();
            const panel = document.getElementById('company-inspector');
            panel.classList.remove('hidden');
            panel.style.display = 'block';
            document.getElementById('insp-name').textContent = '[' + item.code + '] ' + item.nombre;
            document.getElementById('insp-body').innerHTML =
                '<div class="insp-row"><span>📍 Ubicación:</span><strong>' + item.ciudad + '</strong></div>' +
                (item.necesita ? '<div class="insp-row"><span>📥 Necesita:</span><strong>' + item.necesita + ' (' + Math.floor(item.stockMateria || 0) + 't)</strong></div>' : '') +
                (item.produce ? '<div class="insp-row"><span>📦 Produce:</span><strong>' + item.produce + ' (' + Math.floor(item.stockProducto ?? item.stock ?? 0) + 't)</strong></div>' : '') +
                '<div class="insp-row"><span>💼 Valor compra:</span><strong>' + item.precioCompra.toLocaleString('es-ES') + ' R$</strong></div>' +
                (!item.comprada ? '<button class="btn-success" id="btn-buy-chain-node">🏢 Comprar (' + item.precioCompra.toLocaleString('es-ES') + ' R$)</button>' : '<div class="card" style="border-left-color:#22c55e;">✅ Tu propiedad</div>');

            const buyBtn = document.getElementById('btn-buy-chain-node');
            if (buyBtn) buyBtn.onclick = () => {
                if (state.money >= item.precioCompra) {
                    state.money -= item.precioCompra;
                    item.comprada = true;
                    el.classList.add('owned');
                    copilot.speak(copilot.userName + ', has adquirido ' + item.nombre + '.', true);
                    el.click();
                } else window.showToast('❌ Saldo insuficiente');
            };
        };

        const tt = document.getElementById('map-tooltip');
        el.addEventListener('mouseenter', () => {
            if (!tt) return;
            tt.innerHTML = '<h4>[' + item.code + '] ' + item.nombre + '</h4>' +
                '<div class="tt-row"><span>📍 Zona:</span><b>' + item.ciudad + '</b></div>' +
                (item.necesita ? '<div class="tt-row"><span>📥 Necesita:</span><b style="color:#fbbf24">' + item.necesita + ' (' + Math.floor(item.stockMateria || 0) + 't)</b></div>' : '') +
                (item.produce ? '<div class="tt-row"><span>📦 Produce:</span><b style="color:#4ade80">' + item.produce + ' (' + Math.floor(item.stockProducto ?? item.stock ?? 0) + 't)</b></div>' : '');
            tt.classList.remove('hidden');
        });
        el.addEventListener('mousemove', (e) => { if (tt) { tt.style.left = (e.clientX + 14) + 'px'; tt.style.top = (e.clientY + 14) + 'px'; } });
        el.addEventListener('mouseleave', () => { if (tt) tt.classList.add('hidden'); });

        new maplibregl.Marker({ element: el }).setLngLat(item.coords).addTo(map);
    });
    if (renderLists) renderLists();

    // 3. Producción/consumo: ver economia viva en app.js (stocks, gastos, ingresos, demanda)

    // 4. Auto-carga y Auto-descarga inteligente al llegar cualquier conductor a un nodo
    setInterval(() => {
        state.fleet.forEach(d => {
            if (d.coordsList && d.coordsList.length > 0) return; // Sigue en ruta
            if (!d.status || !d.status.startsWith('En destino')) return;
            if (d.ceoMision && (d.ceoMision.fase === 'volver_base' || d.ceoMision.fase === 'volviendo')) return; // en base no carga solo
            if (d.lastAutoHandledCoords && d.lastAutoHandledCoords[0] === d.coords[0] && d.lastAutoHandledCoords[1] === d.coords[1]) return;

            d.lastAutoHandledCoords = [...d.coords];

            // Buscar qué empresa o refinería está en ese punto (< 600m)
            const nearEmp = empresas.find(e => window.getDistanceMeters(d.coords, e.coords) < 600);
            const nearRef = refinerias.find(r => window.getDistanceMeters(d.coords, r.coords) < 600);
            const nearGas = areas.find(s => window.getDistanceMeters(d.coords, s.coords) < 600);

            // Caso A: Lleva carga y llega a un comprador compatible (o a una empresa comprada/fundada como El Yiyo)
            if (d.cargo && nearEmp) {
                const cType = d.cargo.tipo.toLowerCase();
                const needs = (nearEmp.necesita || '').toLowerCase();
                const isMatch = (needs && (cType.includes(needs) || cType.includes('madera') && needs.includes('madera') || cType.includes('mueble') && needs.includes('mueble') || cType.includes('piedra') && needs.includes('piedra') || cType.includes('cemento') && needs.includes('cemento') || cType.includes('aceituna') && needs.includes('aceituna') || cType.includes('aceite') && needs.includes('aceite'))) || nearEmp.comprada;

                if (isMatch) {
                    const kmRuta = (d.cargo.origenCoords) ? window.getDistanceMeters(d.cargo.origenCoords, nearEmp.coords) / 1000 : 0;
                    const payout = window.ceoPagoEntrega ? window.ceoPagoEntrega(d.cargo, kmRuta, nearEmp) : 6900;
                    const gastos = window.ceoGastosViaje ? window.ceoGastosViaje(kmRuta) : 0;
                    const costeCarga = d.cargo.costeCarga || 4200;
                    state.money += payout - gastos;
                    d.ultimoViaje = { origen: d.cargo.origenNombre || 'Origen', destino: nearEmp.nombre, km: kmRuta, ingreso: payout, costeCarga, gastos, beneficio: payout - costeCarga - gastos };
                    if (d.ceoMision && d.ceoMision.fase === 'ir_entregar') d.ceoMision.fase = 'volver_base';
                    nearEmp.stockMateria = (nearEmp.stockMateria || 0) + 24; if (window.ceoRegistrarEntrega) window.ceoRegistrarEntrega(nearEmp, payout);
                    d.cargo = null;
                    d.status = 'Descargado en ' + nearEmp.nombre;
                    copilot.speak(copilot.userName + ', soy ' + d.name + '. He descargado en ' + nearEmp.nombre + ': ingreso ' + payout.toLocaleString('es-ES') + ', gastos ' + gastos.toLocaleString('es-ES') + ', beneficio ' + d.ultimoViaje.beneficio.toLocaleString('es-ES') + ' R dólares.' + (d.ceoMision ? ' Vuelvo a mi base de ' + window.ceoBaseDe(d).nombre + '.' : ''), true);
                    renderDriversPanel();
                    return;
                }
            }

            if (d.cargo && nearGas && d.cargo.tipo.toLowerCase().includes('gasóleo')) {
                state.money += 26880;
                nearGas.stockLitros = (nearGas.stockLitros || 0) + 24000;
                d.cargo = null;
                d.status = 'Cisterna descargada en ' + nearGas.nombre;
                copilot.speak(copilot.userName + ', soy ' + d.name + '. Gasóleo descargado en ' + nearGas.nombre + ', cobrados 26 mil 880 R dólares.', true);
                renderDriversPanel();
                return;
            }

            // Caso B: Llega vacío a una fábrica o productor -> Carga producto listo automáticamente
            if (!d.cargo && nearEmp && nearEmp.produce) {
                const prod = nearEmp.produce;
                const avail = nearEmp.necesita ? (nearEmp.stockProducto || 0) : (nearEmp.stock ?? 50);
                if (avail >= 15) {
                    const cost = nearEmp.buyCost || (prod.includes('Mueble') ? 5800 : prod.includes('Aceite') ? 5400 : 4200);
                    if (state.money >= cost) {
                        state.money -= cost;
                        if (nearEmp.necesita) nearEmp.stockProducto -= 24;
                        else nearEmp.stock = Math.max(0, (nearEmp.stock || 50) - 24);
                        d.cargo = { tipo: prod + ' (24t)', material: prod, pagoKm: nearEmp.pagoKm || 24, pagoKmBase: nearEmp.pagoKm || 24, costeCarga: cost, origenCoords: [...nearEmp.coords], origenNombre: nearEmp.nombre };
                        d.status = 'Cargado de ' + prod + ' en ' + nearEmp.nombre;
                        copilot.speak(copilot.userName + ', soy ' + d.name + '. He cargado 24 toneladas de ' + prod + ' en ' + nearEmp.nombre + '. Dime dónde lo llevo.', true);
                        renderDriversPanel();
                        return;
                    }
                }
            }

            if (!d.cargo && nearRef) {
                if (state.money >= 22080) {
                    state.money -= 22080;
                    d.cargo = { tipo: 'Gasóleo A (24.000L)' };
                    d.status = 'Cargado de Gasóleo en ' + nearRef.nombre;
                    copilot.speak(copilot.userName + ', soy ' + d.name + '. Cisterna llena de gasóleo en ' + nearRef.nombre + '. Dime a qué gasolinera voy.', true);
                    renderDriversPanel();
                }
            }
        });
    }, 1500);
}
