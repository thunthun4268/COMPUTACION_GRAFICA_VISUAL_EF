import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CFG } from './config.js';

export class AssetManager {
  constructor(onProgress) {
    this.manager = new THREE.LoadingManager();
    this.manager.onProgress = (_url, loaded, total) => onProgress?.(total ? loaded / total : 0);
    this.gltfLoader = new GLTFLoader(this.manager);
    this.textureLoader = new THREE.TextureLoader(this.manager);

    this.models = {};
    this.player = null;
    this.floorTexture = null;
    this.sounds = {};
    this.muted = false;
  }

  async loadAll() {
    const names = [...CFG.goodFoods, ...CFG.junkFoods, CFG.barrelModel];
    const [playerGltf, floor, ...foods] = await Promise.all([
      this.gltfLoader.loadAsync(CFG.playerModel),
      this.textureLoader.loadAsync(CFG.floorTexture),
      ...names.map((n) => this.gltfLoader.loadAsync(`assets/models/${n}.glb`)),
    ]);

    this.floorTexture = floor;

    names.forEach((n, i) => {
      const size = n === CFG.barrelModel ? CFG.barrelSize : CFG.foodSize;
      this.models[n] = this.normalize(foods[i].scene, size);
    });

    playerGltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        const hex = CFG.playerColors[m.name];
        if (hex && m.color) m.color.set(hex);
      }
    });
    this.player = {
      root: this.normalize(playerGltf.scene, CFG.playerHeight),
      scene: playerGltf.scene,
      animations: playerGltf.animations,
    };

    for (const [name, url] of Object.entries(CFG.sounds)) {
      const a = new Audio(url);
      a.preload = 'auto';
      this.sounds[name] = a;
    }
  }

  // Escala el objeto, lo centra en XZ y apoya su base en y = 0
  normalize(obj, size) {
    const box = new THREE.Box3().setFromObject(obj);
    const dim = box.getSize(new THREE.Vector3());
    const max = Math.max(dim.x, dim.y, dim.z) || 1;
    obj.scale.multiplyScalar(size / max);
    box.setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    obj.position.x -= c.x;
    obj.position.z -= c.z;
    obj.position.y -= box.min.y;
    const g = new THREE.Group();
    g.add(obj);
    return g;
  }

  // Clon con sombras activadas
  cloneModel(name) {
    const m = this.models[name].clone(true);
    m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return m;
  }

  play(name, volume = 0.6) {
    if (this.muted) return;
    const base = this.sounds[name];
    if (!base) return;
    const a = base.cloneNode();
    a.volume = volume;
    a.play().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
