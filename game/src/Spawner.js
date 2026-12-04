import * as THREE from 'three';
import { CFG } from './config.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export class Spawner {
  constructor(sceneMgr, assets) {
    this.sceneMgr = sceneMgr;
    this.assets = assets;
    this.items = [];
    this.barrels = [];
    this.timer = 0;
    this.t = 0;

    // Anillos con ShaderMaterial (verde = sano, rojo = chatarra)
    this.timeUniform = { value: 0 };
    this.ringGeo = new THREE.CircleGeometry(0.8, 32);
    this.ringGood = this.makeRingMaterial(0x3ddc84);
    this.ringJunk = this.makeRingMaterial(0xff4d4d);
  }

  makeRingMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: this.timeUniform, uColor: { value: new THREE.Color(color) } },
      vertexShader: `varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float pulse = 0.5 + 0.5 * sin(uTime * 4.0);
          float ring = smoothstep(0.62, 0.72, d) * (1.0 - smoothstep(0.86, 0.98, d));
          float glow = (1.0 - smoothstep(0.0, 0.75, d)) * 0.25;
          float a = (ring * (0.65 + 0.35 * pulse) + glow) * step(d, 1.0);
          gl_FragColor = vec4(uColor, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  levelFor(elapsed) {
    return Math.min(CFG.maxLevel, Math.floor(elapsed / CFG.levelStep));
  }

  // Posición aleatoria dentro de la arena y lejos del jugador
  randomPos(playerPos, minDist) {
    const lim = CFG.arena - 1.5;
    const p = new THREE.Vector3();
    for (let i = 0; i < 12; i++) {
      p.set(rand(-lim, lim), 0, rand(-lim, lim));
      if (p.distanceTo(playerPos) > minDist) break;
    }
    return p;
  }

  // Alimentos sanos iniciales
  prime(playerPos) {
    for (let i = 0; i < 4; i++) this.spawnItem(0, playerPos, true);
    this.timer = CFG.spawnStart;
  }

  update(delta, elapsed, playerPos) {
    this.t += delta;
    this.timeUniform.value = this.t;
    const level = this.levelFor(elapsed);

    // Alimentos
    this.timer -= delta;
    if (this.timer <= 0) {
      this.timer = Math.max(CFG.spawnMin, CFG.spawnStart - CFG.spawnDrop * level);
      if (this.items.length < CFG.maxObjects) this.spawnItem(level, playerPos, false);
    }
    for (const it of [...this.items]) this.updateItem(it, delta);

    // Barriles
    const wanted = Math.min(CFG.barrelMaxCount, CFG.barrelBaseCount + level);
    while (this.barrels.length < wanted) this.spawnBarrel(playerPos);
    const speed = Math.min(CFG.barrelMaxSpeed, CFG.barrelBaseSpeed * (1 + CFG.barrelSpeedGain * level));
    for (const b of this.barrels) this.updateBarrel(b, speed, delta, playerPos, level);
  }

  spawnItem(level, playerPos, forceGood) {
    const junkProb = Math.min(CFG.junkMax, CFG.junkStart + CFG.junkStep * level);
    const isJunk = !forceGood && Math.random() < junkProb;
    const name = pick(isJunk ? CFG.junkFoods : CFG.goodFoods);

    const root = new THREE.Group();
    const pos = this.randomPos(playerPos, 5);
    root.position.copy(pos);

    const mesh = this.assets.cloneModel(name);
    mesh.position.y = 0.5;
    root.add(mesh);

    const ring = new THREE.Mesh(this.ringGeo, isJunk ? this.ringJunk : this.ringGood);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    root.add(ring);

    this.sceneMgr.add(root);
    this.items.push({
      root, mesh, type: isJunk ? 'junk' : 'good', r: CFG.rItem,
      age: 0, life: Math.max(CFG.lifetimeMin, CFG.itemLifetime - CFG.lifetimeLoss * level), state: 'alive', dyingT: 0, phase: Math.random() * 6.28,
    });
  }

  updateItem(it, delta) {
    it.age += delta;
    it.mesh.rotation.y += 2 * delta;
    it.mesh.position.y = 0.5 + Math.sin(this.t * 3 + it.phase) * 0.15;

    if (it.state === 'dying') {
      it.dyingT += delta / 0.25;
      const s = (1 - it.dyingT) * (1 + it.dyingT * 1.2);
      it.root.scale.setScalar(Math.max(0, s));
      if (it.dyingT >= 1) this.removeItem(it);
      return;
    }
    // Desaparece solo tras un tiempo (se encoge el último segundo)
    const left = it.life - it.age;
    if (left < 1) it.root.scale.setScalar(Math.max(0, left));
    if (left <= 0) this.removeItem(it);
  }

  // Inicia la animación de desaparición
  kill(it) {
    it.state = 'dying';
  }

  removeItem(it) {
    this.sceneMgr.remove(it.root);
    this.items = this.items.filter((x) => x !== it);
  }

  spawnBarrel(playerPos) {
    const size = CFG.barrelSize;
    const root = new THREE.Group();
    // El pivote gira sobre su centro, no sobre la base
    const pivot = new THREE.Group();
    pivot.position.y = size / 2;
    const mesh = this.assets.cloneModel(CFG.barrelModel);
    mesh.position.y = -size / 2;
    pivot.add(mesh);
    root.add(pivot);
    root.position.copy(this.randomPos(playerPos, 9));

    const ang = Math.random() * Math.PI * 2;
    const dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
    this.sceneMgr.add(root);
    this.barrels.push({ root, pivot, dir, r: CFG.rBarrel });
  }

  updateBarrel(b, speed, delta, playerPos, level) {
    const p = b.root.position;
    // Desde el nivel 2 los barriles se curvan hacia el jugador
    if (level >= 2) {
      const tx = playerPos.x - p.x, tz = playerPos.z - p.z;
      const len = Math.hypot(tx, tz) || 1;
      const k = CFG.barrelHoming * (level - 1) * delta;
      b.dir.x += (tx / len) * k;
      b.dir.z += (tz / len) * k;
      b.dir.normalize();
    }
    p.addScaledVector(b.dir, speed * delta);
    const lim = CFG.arena - 0.5;
    if (p.x > lim) { p.x = lim; b.dir.x = -Math.abs(b.dir.x); }
    if (p.x < -lim) { p.x = -lim; b.dir.x = Math.abs(b.dir.x); }
    if (p.z > lim) { p.z = lim; b.dir.z = -Math.abs(b.dir.z); }
    if (p.z < -lim) { p.z = -lim; b.dir.z = Math.abs(b.dir.z); }
    // Rodar: eje perpendicular a la dirección de avance
    const axis = new THREE.Vector3(b.dir.z, 0, -b.dir.x);
    b.pivot.rotateOnWorldAxis(axis, (speed * delta) / (CFG.barrelSize / 2));
  }

  clear() {
    for (const it of this.items) this.sceneMgr.remove(it.root);
    for (const b of this.barrels) this.sceneMgr.remove(b.root);
    this.items = [];
    this.barrels = [];
    this.timer = 0;
  }
}
