import { CFG } from './config.js';

const $ = (id) => document.getElementById(id);

export class UIManager {
  constructor() {
    this.screens = ['loading', 'menu', 'pause', 'win', 'lose'];
    this.toastTimer = null;
  }

  bind(handlers) {
    $('btn-play').onclick = handlers.start;
    $('btn-resume').onclick = handlers.resume;
    $('btn-restart-pause').onclick = handlers.start;
    $('btn-restart-win').onclick = handlers.start;
    $('btn-restart-lose').onclick = handlers.start;
    $('btn-menu-win').onclick = handlers.menu;
    $('btn-menu-lose').onclick = handlers.menu;
  }

  // Muestra una pantalla (o ninguna con null)
  show(name) {
    for (const s of this.screens) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
  showHud(visible) { $('hud').classList.toggle('hidden', !visible); }

  setLoading(p) { $('loading-text').textContent = `Cargando recursos… ${Math.round(p * 100)} %`; }
  setLoadingError(msg) { $('loading-text').textContent = msg; }

  setHemo(v) {
    const r = Math.min(1, v / CFG.goal);
    $('hemo-text').textContent = `${v} / ${CFG.goal}`;
    const f = $('hemo-fill');
    f.style.width = `${r * 100}%`;
    f.style.background = `hsl(${Math.round(r * 120)}, 70%, 50%)`;
  }
  setTime(s) {
    const t = Math.max(0, Math.ceil(s));
    $('time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    $('time-panel').classList.toggle('low', t <= 15);
  }
  setScore(v) { $('score').textContent = v.toLocaleString('es-PE'); }
  setLives(n) { $('lives').textContent = Array.from({ length: CFG.lives }, (_, i) => (i < n ? '♥' : '♡')).join(' '); }
  setLevel(n) { $('level').textContent = n; }
  setCombo(mult) { $('combo').textContent = mult > 1 ? `COMBO x${mult}` : ''; }
  setBest(v) { $('best-menu').textContent = v.toLocaleString('es-PE'); }
  setWinText(t) { $('win-text').textContent = t; }
  setLoseText(t) { $('lose-text').textContent = t; }

  toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 1100);
  }
}
