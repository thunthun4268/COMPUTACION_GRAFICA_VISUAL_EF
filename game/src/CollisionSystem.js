import { CFG } from './config.js';

const dist2XZ = (a, b) => {
  const dx = a.x - b.x, dz = a.z - b.z;
  return dx * dx + dz * dz;
};

// Colisiones entre círculos en el plano XZ
export class CollisionSystem {
  check(playerPos, items, barrels) {
    const events = [];
    for (const it of items) {
      if (it.state !== 'alive') continue;
      const rr = CFG.rPlayer + it.r;
      if (dist2XZ(playerPos, it.root.position) < rr * rr) events.push({ type: 'item', item: it });
    }
    for (const b of barrels) {
      const rr = CFG.rPlayer + b.r;
      if (dist2XZ(playerPos, b.root.position) < rr * rr) events.push({ type: 'barrel', barrel: b });
    }
    return events;
  }
}
