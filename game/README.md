# Hierro Quest 3D

Videojuego arcade en WebGL / Three.js.
Recoge alimentos ricos en hierro, esquiva la chatarra y los barriles, y llega a 100 de hemoglobina en 80 s. Tienes 2 vidas.

## Cómo ejecutarlo
Los modelos .gltf/.glb **no cargan con doble clic** (file://). Usa un servidor local desde esta carpeta:

```
python -m http.server 8000      # Windows (o python3 en Linux/Mac)
# o bien:
npx http-server -p 8000
```
Abre http://localhost:8000. Requiere internet la primera vez (Three.js 0.180 se carga desde el CDN jsDelivr).
Para ver los FPS: http://localhost:8000/?fps

## Controles
WASD / flechas: mover · Shift: correr · Mouse (arrastrar): cámara · Esc: pausa · R: reiniciar · M: sonido · Enter: jugar

## Técnicas aplicadas
- **Árboles procedurales (L-system):** `src/LSystemTrees.js`, axioma F, regla F → F[+F][-F][&F][^F], tortuga 3D; los árboles decoran el borde del mercado.
- **Iluminación:** HemisphereLight + DirectionalLight con sombras (`SceneManager.js`).
- **ShaderMaterial:** anillos pulsantes bajo cada alimento, con `uTime` y `uColor` (`Spawner.js`).
- **Rasterización con el algoritmo del punto medio:** minimapa dibujado píxel a píxel con círculos y simetría de 8 puntos (`src/Minimap.js`).

## Estructura
```
index.html · css/hud.css
src/ config.js (todos los parámetros) · main.js · GameManager.js · SceneManager.js
     AssetManager.js · InputController.js · PlayerController.js
     Spawner.js · CollisionSystem.js · UIManager.js · LSystemTrees.js · Minimap.js
assets/ models/ textures/ audio/
```

## Ajustes rápidos (src/config.js)
- Personaje mira hacia atrás al caminar → `playerYawOffset: Math.PI`
- Dificultad (`levelStep`, `junkMax`, `barrelMaxCount`...), tiempos, vidas y velocidades → valores de `CFG`
- Colores del personaje → `playerColors` (el modelo original trae la piel casi negra)

## Créditos (todos CC0)
- Personaje y animaciones: Ultimate Animated Character Pack — Quaternius (quaternius.com)
- Alimentos y barril: Food Kit 2.0 — Kenney (kenney.nl/assets/food-kit)
- Textura del piso: Rocky Terrain 02 — Poly Haven (polyhaven.com)
- Sonidos (freesound.org): coin fall 3 — FenrirFangs · game over arcade — mountain_man ·
  v_win — mihacappy · male_hurt9 — micahlg · golpes con barra de metal — cynical2207
- Librería: Three.js (MIT)
