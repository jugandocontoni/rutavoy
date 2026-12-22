window.addEventListener('DOMContentLoaded', () => {
    let isBuilding = false;
    const btn = document.getElementById('btn-build-mode');
    const modal = document.getElementById('modal-build');
    const mapBox = document.getElementById('map');

    const toggleBuild = (active) => {
        isBuilding = active;
        if (window.rutavoyState) window.rutavoyState.buildMode = active;
        btn.classList.toggle('active', active);
        btn.textContent = active ? '📍 Pincha una parcela...' : '🏗️ Fundar Empresa';
        mapBox.style.cursor = active ? 'crosshair' : '';
        const canvas = mapBox.querySelector('canvas');
        if (canvas) canvas.style.cursor = active ? 'crosshair' : '';
    };

    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggleBuild(!isBuilding);
    }, true);

    mapBox.addEventListener('pointerdown', (ev) => {
        if (!isBuilding) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();

        let coords = [-4.78, 37.88];
        if (window.rutavoyMap) {
            const rect = mapBox.getBoundingClientRect();
            const ll = window.rutavoyMap.unproject([ev.clientX - rect.left, ev.clientY - rect.top]);
            coords = [ll.lng, ll.lat];
        }
        window.pendingParcelCoords = coords;
        if (window.rutavoyState) window.rutavoyState.pendingBuildCoords = coords;

        document.getElementById('build-coords-label').textContent = 'Parcela GPS: ' + coords[1].toFixed(5) + ', ' + coords[0].toFixed(5);
        modal.classList.remove('hidden');
        modal.style.display = 'flex';
        modal.style.zIndex = '9999';
        setTimeout(() => document.getElementById('build-name')?.focus(), 50);
    }, true);

    document.getElementById('btn-cancel-build').onclick = () => {
        modal.classList.add('hidden');
        modal.style.display = 'none';
        toggleBuild(false);
    };

    document.getElementById('btn-confirm-build').onclick = () => {
        const coords = window.pendingParcelCoords || [-4.78, 37.88];
        const name = document.getElementById('build-name').value.trim() || 'Empresa Rutavoy';
        const type = document.getElementById('build-type').value;
        const presets = {
            aserradero: { cost: 25000, sector: 'Madera', produce: 'Tablones de Madera', passive: 210 },
            fabrica: { cost: 50000, sector: 'Industria del Mueble', produce: 'Muebles Terminados', necesita: 'Tablones de Madera', passive: 450 },
            tienda: { cost: 35000, sector: 'Tienda Muebles', necesita: 'Muebles Terminados', passive: 330 },
            almazara: { cost: 40000, sector: 'Almazara / Aceite', produce: 'Aceite de Oliva Virgen', passive: 380 }
        };
        const cfg = presets[type] || presets.fabrica;
        if (window.rutavoyState && window.rutavoyState.money < cfg.cost) {
            return alert('Saldo insuficiente (' + cfg.cost.toLocaleString('es-ES') + ' R$)');
        }
        if (window.rutavoyState) window.rutavoyState.money -= cfg.cost;

        const emp = { id: 'emp_' + Date.now(), nombre: name, ciudad: 'Parcela Propia', sector: cfg.sector, coords, precioCompra: cfg.cost, comprada: true, produce: cfg.produce || null, necesita: cfg.necesita || null, stock: 50, stockMateria: 20, stockProducto: 10, beneficioPasivoHora: cfg.passive };
        if (window.rutavoyEmpresas) window.rutavoyEmpresas.push(emp);
        if (window.rutavoyCreateNode) window.rutavoyCreateNode(emp);
        if (window.rutavoyRenderLists) window.rutavoyRenderLists();

        modal.classList.add('hidden');
        modal.style.display = 'none';
        document.getElementById('build-name').value = '';
        toggleBuild(false);
        if (window.rutavoySpeak) window.rutavoySpeak('Empresa ' + name + ' construida en la parcela.');
    };
});
