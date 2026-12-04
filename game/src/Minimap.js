import { CFG } from './config.js';

// Algoritmo del punto medio
export function calcularCirculo(r) {
  let x = 0;
  let y = r;
  // Parámetro de decisión
  let p = 1 - r;
  const puntos = [];
  while (x <= y) {
    puntos.push({ x, y });
    x++;
    if (p < 0) {
      // Elegimos el píxel Este
      p = p + 2 * x + 1;
    } else {
      // Elegimos el píxel Sureste
      y--;
      p = p + 2 * (x - y) + 1;
    }
  }
  return puntos;
}

// Simetría de 8 puntos
export function simetricos(x, y) {
  return [[x, y], [y, x], [-x, y], [-y, x], [x, -y], [y, -x], [-x, -y], [-y, -x]];
}

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.n = canvas.width;
    this.img = this.ctx.createImageData(this.n, this.n);
    this.buf = new Uint32Array(this.img.data.buffer);
    // Píxeles por unidad del mundo
    this.scale = this.n / ((CFG.arena + 1) * 2);
    // Colores en formato ABGR (little endian)
    this.BG = 0xc82b2117;
    this.GOOD = 0xff84dc3d;
    this.JUNK = 0xff4d4dff;
    this.BARREL = 0xff2d9be8;
    this.PLAYER = 0xffffffff;
    // Círculos precalculados
    this.circ = { 2: calcularCirculo(2), 5: calcularCirculo(5) };
  }

  px(x, y, color) {
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return;
    this.buf[y * this.n + x] = color;
  }

  circle(cx, cy, r, color) {
    for (const p of this.circ[r]) {
      for (const [dx, dy] of simetricos(p.x, p.y)) this.px(cx + dx, cy + dy, color);
    }
  }

  fillCircle(cx, cy, r, color) {
    for (let k = 1; k <= r; k++) {
      for (const p of calcularCirculo(k)) {
        for (const [dx, dy] of simetricos(p.x, p.y)) this.px(cx + dx, cy + dy, color);
      }
    }
    this.px(cx, cy, color);
  }

  toPx(v) { return Math.round(this.n / 2 + v * this.scale); }

  draw(playerPos, items, barrels) {
    this.buf.fill(this.BG);
    for (const it of items) {
      if (it.state !== 'alive') continue;
      this.circle(this.toPx(it.root.position.x), this.toPx(it.root.position.z), 2, it.type === 'good' ? this.GOOD : this.JUNK);
    }
    for (const b of barrels) {
      this.circle(this.toPx(b.root.position.x), this.toPx(b.root.position.z), 5, this.BARREL);
    }
    this.fillCircle(this.toPx(playerPos.x), this.toPx(playerPos.z), 4, this.PLAYER);
    this.ctx.putImageData(this.img, 0, 0);
  }
}
