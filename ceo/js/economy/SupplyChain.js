import * as THREE from 'three';

export class SupplyChain {
    constructor(scene, geo) {
        this.geo = geo;
        this.cargo = null;
        this.money = 12500;
        this.nodes = [
            { id: 'aserradero_cordoba', name: 'Aserradero Sierra Morena (Córdoba)', lat: 37.915, lon: -4.785, stock: 40, buyPrice: 400, color: 0xd97706 },
            { id: 'fabrica_muebles_sevilla', name: 'Fábrica de Tableros y Muebles (Alcalá)', lat: 37.345, lon: -5.845, inputStock: 0, outputStock: 10, buyPrice: 1200, sellPrice: 950, color: 0x0284c7 },
            { id: 'tienda_muebles_sevilla', name: 'Gran Almacén de Muebles (Sevilla)', lat: 37.392, lon: -5.975, demand: 50, sellPrice: 2400, color: 0x10b981 }
        ];
        this.buildWorldMarkers(scene);
    }
    buildWorldMarkers(scene) {
        this.nodes.forEach(node => {
            const pos = this.geo.latLonToWorld(node.lat, node.lon);
            const y = this.geo.getElevationAt(pos.x, pos.z);
            node.worldPos = new THREE.Vector3(pos.x, y, pos.z);
            const building = new THREE.Mesh(new THREE.BoxGeometry(28, 12, 42), new THREE.MeshStandardMaterial({ color: 0x475569 }));
            building.position.set(pos.x - 26, y + 6, pos.z);
            scene.add(building);

            const zone = new THREE.Mesh(new THREE.RingGeometry(8, 11, 32), new THREE.MeshBasicMaterial({ color: node.color, side: THREE.DoubleSide }));
            zone.rotation.x = -Math.PI / 2;
            zone.position.set(pos.x, y + 0.3, pos.z);
            scene.add(zone);
        });
    }
    update(dt, truckPos, truckSpeed, notifyCallback) {
        const factory = this.nodes[1];
        if (factory.inputStock >= 10) {
            factory.inputStock -= 10 * dt * 0.15;
            factory.outputStock += 10 * dt * 0.15;
        }
        if (Math.abs(truckSpeed) < 0.5) {
            for (const node of this.nodes) {
                if (truckPos.distanceTo(node.worldPos) < 12) this.handleDocking(node, notifyCallback);
            }
        }
    }
    handleDocking(node, notify) {
        if (node.id === 'aserradero_cordoba' && !this.cargo && node.stock >= 10 && this.money >= node.buyPrice) {
            node.stock -= 10; this.money -= node.buyPrice;
            this.cargo = { type: 'madera', amount: 10 };
            notify(`🪵 Cargadas 10t de Madera (-${node.buyPrice} €)`);
        } else if (node.id === 'fabrica_muebles_sevilla') {
            if (this.cargo && this.cargo.type === 'madera') {
                node.inputStock += this.cargo.amount; this.money += node.sellPrice; this.cargo = null;
                notify(`🏭 Madera entregada en fábrica (+${node.sellPrice} €)`);
            } else if (!this.cargo && node.outputStock >= 10 && this.money >= node.buyPrice) {
                node.outputStock -= 10; this.money -= node.buyPrice;
                this.cargo = { type: 'muebles', amount: 10 };
                notify(`🛋️ Cargados 10t de Muebles (-${node.buyPrice} €)`);
            }
        } else if (node.id === 'tienda_muebles_sevilla' && this.cargo && this.cargo.type === 'muebles') {
            this.money += node.sellPrice; this.cargo = null;
            notify(`💶 ¡Entrega completada! +${node.sellPrice} €`);
        }
    }
}
