import * as THREE from 'three';
import { CFG } from './config.js';

const lerpAngle = (a, b, t) => {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
};

export class PlayerController {
  constructor(assets, sceneMgr) {
    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.invulnerable = 0;
    this.lockAnim = false;
    this.current = null;
    this.t = 0;

    this.group = new THREE.Group();
    this.group.add(assets.player.root);
    sceneMgr.add(this.group);

    this.mixer = new THREE.AnimationMixer(assets.player.scene);
    this.actions = {};
    for (const clip of assets.player.animations) this.actions[clip.name] = this.mixer.clipAction(clip);

    const A = CFG.anim;
    for (const n of [A.hit, A.win, A.lose]) {
      const a = this.actions[n];
      if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    }
    this.mixer.addEventListener('finished', (e) => {
      if (e.action === this.actions[A.hit]) this.lockAnim = false;
    });

    this.fade(A.idle, 0);
  }

  fade(name, dur = 0.2) {
    const next = this.actions[name];
    if (!next || this.current === name) return;
    const prev = this.actions[this.current];
    next.reset();
    if (dur > 0) next.fadeIn(dur);
    next.play();
    if (prev) prev.fadeOut(dur || 0.01);
    this.current = name;
  }

  update(delta, input, canMove) {
    this.t += delta;
    let moving = false;

    if (canMove && input) {
      const dir = input.moveVector();
      if (dir.lengthSq() > 0) {
        dir.normalize();
        const sp = CFG.speed * (input.sprint ? CFG.sprint : 1);
        this.pos.addScaledVector(dir, sp * delta);
        const lim = CFG.arena;
        this.pos.x = THREE.MathUtils.clamp(this.pos.x, -lim, lim);
        this.pos.z = THREE.MathUtils.clamp(this.pos.z, -lim, lim);
        const target = Math.atan2(dir.x, dir.z) + CFG.playerYawOffset;
        this.yaw = lerpAngle(this.yaw, target, Math.min(1, CFG.turnSpeed * delta));
        moving = true;
      }
      const run = this.actions[CFG.anim.run];
      if (run) run.timeScale = input.sprint ? 1.3 : 1;
    }

    if (!this.lockAnim) this.fade(moving ? CFG.anim.run : CFG.anim.idle);

    this.group.position.copy(this.pos);
    this.group.rotation.y = this.yaw;
    // Parpadeo mientras es invulnerable
    this.group.visible = this.invulnerable > 0 ? Math.floor(this.t * 12) % 2 === 0 : true;
    this.mixer.update(delta);
  }

  playHit() {
    const a = this.actions[CFG.anim.hit];
    if (!a) return;
    this.lockAnim = true;
    if (this.current === CFG.anim.hit) { a.reset().play(); return; }
    this.fade(CFG.anim.hit, 0.1);
  }

  playEnding(win) {
    this.lockAnim = true;
    this.invulnerable = 0;
    this.fade(win ? CFG.anim.win : CFG.anim.lose, 0.2);
  }

  reset() {
    this.pos.set(0, 0, 0);
    this.yaw = 0;
    this.invulnerable = 0;
    this.lockAnim = false;
    this.group.visible = true;
    this.current = null;
    for (const a of Object.values(this.actions)) a.stop();
    this.fade(CFG.anim.idle, 0);
  }
}
