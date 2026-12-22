export class GeoProjection {
    constructor() {
        this.originLat = 37.65;
        this.originLon = -5.35;
        this.scale = 13500;
    }
    latLonToWorld(lat, lon) {
        const x = (lon - this.originLon) * Math.cos(this.originLat * Math.PI / 180) * this.scale;
        const z = -(lat - this.originLat) * this.scale;
        return { x, z };
    }
    getElevationAt(x, z) {
        const northMountains = Math.max(0, (-z - 1200) * 0.18);
        const southEastMountains = Math.max(0, (x - 1500) * 0.08 + (z - 800) * 0.12);
        const rollingHills = Math.sin(x * 0.0015) * Math.cos(z * 0.0015) * 35;
        return Math.max(0, northMountains + southEastMountains + rollingHills);
    }
}
