import * as THREE from 'three';
import { CFG } from './config.js';
import { addTrees } from './LSystemTrees.js';

export class SceneManager {
  constructor(container, assets) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9fd3f2');
    this.scene.fog = new THREE.Fog('#9fd3f2', 35, 80);

    this.camera = new THREE.PerspectiveCamera(CFG.camera.fov, window.innerWidth / window.innerHeight, 0.1, 200);
    this.camera.position.set(0, 6, 10);
    this._desired = new THREE.Vector3();

    this.addLights();
    this.addFloor(assets.floorTexture);
    this.addWalls();
    this.addStalls();
    // Árboles procedurales (L-system)
    addTrees(this.scene);

    window.addEventListener('resize', () => this.onResize());
  }

  addLights() {
    this.scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x6a8f5a, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(12, 22, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = -28; s.right = 28; s.top = 28; s.bottom = -28; s.near = 1; s.far = 70;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
  }

  addFloor(tex) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  addWalls() {
    const mat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.9 });
    // Posición de los muros
    const a = CFG.arena + 1.5;
    const len = a * 2 + 2;
    const defs = [[0, -a, len, 1], [0, a, len, 1], [-a, 0, 1, len], [a, 0, 1, len]];
    for (const [x, z, w, d] of defs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), mat);
      wall.position.set(x, 0.6, z);
      wall.castShadow = wall.receiveShadow = true;
      this.scene.add(wall);
    }
  }

  // Puestos de mercado decorativos fuera de la arena
  addStalls() {
    const colors = [0xd64545, 0x2e8b57, 0xe0a030, 0x3b6fd0];
    const out = CFG.arena + 5;
    for (let i = 0; i < 8; i++) {
      const side = i % 4;
      const t = -14 + (i >> 2) * 14 + (i % 2) * 6;
      const pos = [[t, out], [t, -out], [out, t], [-out, t]][side];
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 2.2), new THREE.MeshStandardMaterial({ color: 0xc9a46b }));
      base.position.y = 0.8;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 2.8),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length] }));
      roof.position.y = 3;
      for (const dx of [-1.9, 1.9]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 6), new THREE.MeshStandardMaterial({ color: 0x555555 }));
        pole.position.set(dx, 1.5, 0.9);
        g.add(pole);
      }
      g.add(base, roof);
      g.position.set(pos[0], 0, pos[1]);
      g.rotation.y = side < 2 ? 0 : Math.PI / 2;
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      this.scene.add(g);
    }
  }

  add(obj) { this.scene.add(obj); }
  remove(obj) { this.scene.remove(obj); }

  updateCamera(target, yaw, pitch, delta) {
    const D = CFG.camera.distance;
    this._desired.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * D,
      target.y + Math.sin(pitch) * D + 1,
      target.z + Math.cos(yaw) * Math.cos(pitch) * D
    );
    this.camera.position.lerp(this._desired, 1 - Math.exp(-CFG.camera.lerp * delta));
    this.camera.lookAt(target.x, target.y + 1.2, target.z);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
