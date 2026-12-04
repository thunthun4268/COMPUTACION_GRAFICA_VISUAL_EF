import { CFG, State } from './config.js';

export class GameManager {
  constructor({ assets, sceneMgr, player, spawner, collision, input, ui, minimap }) {
    Object.assign(this, { assets, sceneMgr, player, spawner, collision, input, ui, minimap });
    this.state = State.LOADING;
    this.hemo = 0;
    this.score = 0;
    this.lives = CFG.lives;
    this.timeLeft = CFG.time;
    this.streak = 0;
    this.invul = 0;
    this.level = 0;
    this.pendingScreen = null;
    this.pendingTimer = 0;
    this.best = this.loadBest();
    this.ui.setBest(this.best);
  }

  init() {
    this.input.onKey = (code) => this.onKey(code);
    this.ui.bind({
      start: () => this.start(),
      resume: () => this.resume(),
      menu: () => this.toMenu(),
    });
  }

  // 1. ESTADOS
  toMenu() {
    this.spawner.clear();
    this.player.reset();
    this.state = State.MENU;
    this.ui.showHud(false);
    this.ui.setBest(this.best);
    this.ui.show('menu');
  }

  start() {
    this.hemo = 0;
    this.score = 0;
    this.lives = CFG.lives;
    this.timeLeft = CFG.time;
    this.streak = 0;
    this.invul = 0;
    this.level = 0;
    this.ui.setLevel(1);
    this.pendingScreen = null;
    this.spawner.clear();
    this.player.reset();
    this.spawner.prime(this.player.pos);
    this.ui.setHemo(0);
    this.ui.setScore(0);
    this.ui.setLives(this.lives);
    this.ui.setCombo(1);
    this.ui.setTime(this.timeLeft);
    this.ui.showHud(true);
    this.ui.show(null);
    this.state = State.PLAYING;
  }

  pause() {
    if (this.state !== State.PLAYING) return;
    this.state = State.PAUSED;
    this.ui.show('pause');
  }

  resume() {
    if (this.state !== State.PAUSED) return;
    this.state = State.PLAYING;
    this.ui.show(null);
  }

  win() {
    this.state = State.WIN;
    const bonus = Math.floor(this.timeLeft) * CFG.winBonusPerSecond;
    this.score += bonus;
    if (this.score > this.best) { this.best = this.score; this.saveBest(); }
    this.ui.setScore(this.score);
    this.ui.setWinText(`Puntaje: ${this.score.toLocaleString('es-PE')} (bonus de tiempo +${bonus}). Mejor puntaje: ${this.best.toLocaleString('es-PE')}.`);
    this.assets.play('win');
    this.player.playEnding(true);
    this.pendingScreen = 'win';
    this.pendingTimer = 1.2;
  }

  lose(reason) {
    this.state = State.LOSE;
    if (this.score > this.best) { this.best = this.score; this.saveBest(); }
    this.ui.setLoseText(`${reason} Hemoglobina: ${this.hemo}/${CFG.goal}. Puntaje: ${this.score.toLocaleString('es-PE')}. Mejor: ${this.best.toLocaleString('es-PE')}.`);
    this.assets.play('lose');
    this.player.playEnding(false);
    this.pendingScreen = 'lose';
    this.pendingTimer = 1.2;
  }

  autoPause() { this.pause(); }

  // 2. TECLADO
  onKey(code) {
    const s = this.state;
    if (code === 'KeyM') {
      this.ui.toast(this.assets.toggleMute() ? 'Sonido: apagado' : 'Sonido: encendido');
    } else if (code === 'Enter') {
      if (s === State.MENU) this.start();
    } else if (code === 'Escape') {
      if (s === State.PLAYING) this.pause();
      else if (s === State.PAUSED) this.resume();
      else if (s === State.WIN || s === State.LOSE) this.toMenu();
    } else if (code === 'KeyR') {
      if (s === State.PLAYING || s === State.PAUSED || s === State.WIN || s === State.LOSE) this.start();
    }
  }

  // 3. BUCLE
  update(delta) {
    switch (this.state) {
      case State.MENU:
        // La cámara gira lentamente en el menú
        this.input.yaw += delta * 0.15;
        this.player.update(delta, null, false);
        break;
      case State.PLAYING:
        this.tickPlaying(delta);
        break;
      case State.WIN:
      case State.LOSE:
        this.player.update(delta, null, false);
        if (this.pendingScreen && (this.pendingTimer -= delta) <= 0) {
          this.ui.show(this.pendingScreen);
          this.pendingScreen = null;
        }
        break;
      default:
        // Pausado o cargando: no se actualiza nada
        break;
    }
    this.sceneMgr.updateCamera(this.player.pos, this.input.yaw, this.input.pitch, delta);
  }

  tickPlaying(delta) {
    this.timeLeft = Math.max(0, this.timeLeft - delta);
    this.invul = Math.max(0, this.invul - delta);
    this.player.invulnerable = this.invul;

    this.player.update(delta, this.input, true);
    const elapsed = CFG.time - this.timeLeft;
    this.spawner.update(delta, elapsed, this.player.pos);
    const lvl = this.spawner.levelFor(elapsed);
    if (lvl > this.level) {
      this.level = lvl;
      this.ui.setLevel(lvl + 1);
      this.ui.toast(`¡Nivel ${lvl + 1}! Más barriles y más chatarra`);
    }

    for (const ev of this.collision.check(this.player.pos, this.spawner.items, this.spawner.barrels)) {
      if (ev.type === 'item') this.onItem(ev.item);
      else this.damage('barrel');
    }

    this.ui.setTime(this.timeLeft);
    this.minimap?.draw(this.player.pos, this.spawner.items, this.spawner.barrels);
    if (this.hemo >= CFG.goal) this.win();
    else if (this.lives <= 0) this.lose('Te quedaste sin vidas.');
    else if (this.timeLeft <= 0) this.lose('Se acabó el tiempo.');
  }

  onItem(item) {
    if (item.type === 'good') {
      this.streak++;
      const mult = this.streak >= 3 ? 2 : 1;
      this.score += CFG.pointsPerFood * mult;
      this.hemo = Math.min(CFG.goal, this.hemo + CFG.hemoPerFood);
      this.spawner.kill(item);
      this.assets.play('pickup');
      this.ui.setHemo(this.hemo);
      this.ui.setScore(this.score);
      this.ui.setCombo(mult);
      if (mult > 1 && this.streak === 3) this.ui.toast('¡Combo x2!');
    } else if (this.invul <= 0) {
      this.spawner.kill(item);
      this.damage('junk');
    }
  }

  damage(source) {
    if (this.invul > 0) return;
    this.lives = Math.max(0, this.lives - 1);
    this.streak = 0;
    this.invul = CFG.invulnerable;
    this.player.playHit();
    this.assets.play('hurt');
    if (source === 'barrel') this.assets.play('barrel', 0.8);
    this.ui.setLives(this.lives);
    this.ui.setCombo(1);
    this.ui.toast(source === 'barrel' ? '¡Cuidado con los barriles!' : '¡Eso es comida chatarra!');
  }

  // 4. MEJOR PUNTAJE
  loadBest() {
    try { return Number(localStorage.getItem('hierroQuestBest')) || 0; } catch { return 0; }
  }
  saveBest() {
    try { localStorage.setItem('hierroQuestBest', String(this.best)); } catch {}
  }
}
