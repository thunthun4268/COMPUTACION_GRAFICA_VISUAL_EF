import * as THREE from 'three';
import { AssetManager } from './AssetManager.js';
import { SceneManager } from './SceneManager.js';
import { InputController } from './InputController.js';
import { PlayerController } from './PlayerController.js';
import { Spawner } from './Spawner.js';
import { CollisionSystem } from './CollisionSystem.js';
import { UIManager } from './UIManager.js';
import { GameManager } from './GameManager.js';
import { Minimap } from './Minimap.js';

const ui = new UIManager();
const assets = new AssetManager((p) => ui.setLoading(p));

try {
  await assets.loadAll();
} catch (err) {
  console.error(err);
  ui.setLoadingError('No se pudieron cargar los recursos. Abre el juego desde un servidor local (http://localhost:8000), no con doble clic en index.html.');
  throw err;
}

const sceneMgr = new SceneManager(document.getElementById('game'), assets);
const input = new InputController(sceneMgr.renderer.domElement);
const player = new PlayerController(assets, sceneMgr);
const spawner = new Spawner(sceneMgr, assets);
const collision = new CollisionSystem();
const minimap = new Minimap(document.getElementById('minimap'));
const game = new GameManager({ assets, sceneMgr, player, spawner, collision, input, ui, minimap });

game.init();
game.toMenu();
window.addEventListener('blur', () => game.autoPause());

// Contador de FPS opcional
let fpsEl = null;
if (new URLSearchParams(location.search).has('fps')) {
  fpsEl = document.createElement('div');
  fpsEl.style.cssText = 'position:fixed;right:8px;bottom:8px;background:#000a;color:#0f0;font:12px monospace;padding:4px 8px;border-radius:6px;z-index:9';
  document.body.appendChild(fpsEl);
}
let frames = 0, acc = 0;

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  game.update(dt);
  sceneMgr.render();
  if (fpsEl) {
    frames++; acc += dt;
    if (acc >= 0.5) { fpsEl.textContent = `${Math.round(frames / acc)} FPS`; frames = 0; acc = 0; }
  }
}
loop();
