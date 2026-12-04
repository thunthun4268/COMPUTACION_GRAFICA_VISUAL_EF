import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// L-system: axioma F, regla F -> F[+F][-F][&F][^F]
const AXIOM = 'F';
const RULES = { F: 'F[+F][-F][&F][^F]' };

export function generateLSystem(iterations) {
  let sentence = AXIOM;
  for (let i = 0; i < iterations; i++) {
    sentence = [...sentence].map((s) => RULES[s] ?? s).join('');
  }
  return sentence;
}

const UP = new THREE.Vector3(0, 1, 0);

// Geometría del árbol (ramas y hojas)
export function buildTreeGeometry({ iterations = 3, angleDeg = 25, length = 1.5, radius = 0.16, leafSize = 0.28 } = {}) {
  const instructions = generateLSystem(iterations);
  const angle = THREE.MathUtils.degToRad(angleDeg);

  let position = new THREE.Vector3();
  let rotation = new THREE.Quaternion();
  let scale = 1;
  const stack = [];
  const branches = [];
  const leaves = [];

  const turn = (axis, rad) => rotation.multiply(new THREE.Quaternion().setFromAxisAngle(axis, rad));

  for (const symbol of instructions) {
    switch (symbol) {
      case 'F': {
        const dir = UP.clone().applyQuaternion(rotation);
        const next = position.clone().addScaledVector(dir, length * scale);
        const r = Math.max(0.02, radius * scale);
        const geo = new THREE.CylinderGeometry(r * 0.65, r, position.distanceTo(next), 7);
        const m = new THREE.Matrix4().compose(
          position.clone().add(next).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(UP, dir),
          new THREE.Vector3(1, 1, 1)
        );
        geo.applyMatrix4(m);
        branches.push(geo);
        position.copy(next);
        break;
      }
      case '+': turn(new THREE.Vector3(0, 0, 1), angle); break;
      case '-': turn(new THREE.Vector3(0, 0, 1), -angle); break;
      case '&': turn(new THREE.Vector3(1, 0, 0), angle); break;
      case '^': turn(new THREE.Vector3(1, 0, 0), -angle); break;
      case '[':
        stack.push({ position: position.clone(), rotation: rotation.clone(), scale });
        scale *= 0.73;
        break;
      case ']': {
        if (scale < 0.55) {
          const geo = new THREE.SphereGeometry(leafSize, 6, 5);
          geo.applyMatrix4(new THREE.Matrix4().makeTranslation(position.x, position.y, position.z));
          leaves.push(geo);
        }
        const prev = stack.pop();
        if (prev) ({ position, rotation, scale } = prev);
        break;
      }
      default: break;
    }
  }

  const wood = mergeGeometries(branches);
  const foliage = mergeGeometries(leaves);
  branches.forEach((g) => g.dispose());
  leaves.forEach((g) => g.dispose());
  return { wood, foliage, symbols: instructions.length, branchCount: branches.length };
}

// Colocar los árboles alrededor de la arena
export function addTrees(scene, count = 14) {
  const { wood, foliage } = buildTreeGeometry();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x846041, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x42835b, roughness: 0.9 });

  for (let k = 0; k < count; k++) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(wood, woodMat);
    const crown = new THREE.Mesh(foliage, leafMat);
    trunk.castShadow = crown.castShadow = true;
    g.add(trunk, crown);
    const ang = (k / count) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 33 + (k % 3) * 3.5;
    g.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
    g.rotation.y = Math.random() * Math.PI * 2;
    g.scale.setScalar(0.85 + Math.random() * 0.5);
    scene.add(g);
  }
}
