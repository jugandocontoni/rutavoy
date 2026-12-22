import * as THREE from 'three';

export class VehiclePhysics {
    constructor(scene, geo) {
        this.geo = geo;
        this.speed = 0;
        this.maxSpeed = 28;
        this.acceleration = 11;
        this.braking = 22;
        this.friction = 3.5;
        this.fuel = 100;
        this.wear = 0;
        this.mesh = this.createTruckMesh();
        scene.add(this.mesh);
    }
    createTruckMesh() {
        const group = new THREE.Group();
        const trailer = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 9.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
        trailer.position.set(0, 2.1, 1.5);
        trailer.castShadow = true;
        group.add(trailer);

        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.8, 3.0), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
        cab.position.set(0, 1.9, -4.6);
        cab.castShadow = true;
        group.add(cab);

        const lightGeo = new THREE.BoxGeometry(0.4, 0.25, 0.1);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const leftLight = new THREE.Mesh(lightGeo, lightMat);
        leftLight.position.set(-0.9, 1.0, -6.12);
        const rightLight = leftLight.clone();
        rightLight.position.x = 0.9;
        group.add(leftLight, rightLight);
        return group;
    }
    update(dt, input) {
        if (this.fuel > 0) {
            if (input.forward) this.speed += this.acceleration * dt;
            if (input.backward) this.speed -= this.braking * dt;
        }
        if (!input.forward && !input.backward) {
            if (Math.abs(this.speed) < 0.2) this.speed = 0;
            else this.speed -= Math.sign(this.speed) * this.friction * dt;
        }
        this.speed = THREE.MathUtils.clamp(this.speed, -8, this.maxSpeed);
        if (Math.abs(this.speed) > 0.3) {
            const turnFactor = (input.left ? 1 : 0) - (input.right ? 1 : 0);
            const reverseSign = this.speed >= 0 ? 1 : -1;
            this.mesh.rotation.y += turnFactor * 1.6 * dt * reverseSign;
        }
        const forwardVec = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.mesh.rotation.y);
        this.mesh.position.addScaledVector(forwardVec, this.speed * dt);
        this.mesh.position.y = this.geo.getElevationAt(this.mesh.position.x, this.mesh.position.z);
        if (Math.abs(this.speed) > 0.5) {
            this.fuel = Math.max(0, this.fuel - Math.abs(this.speed) * 0.004 * dt);
            this.wear = Math.min(100, this.wear + Math.abs(this.speed) * 0.001 * dt);
        }
    }
    getKmh() { return Math.round(Math.abs(this.speed) * 3.4); }
}
