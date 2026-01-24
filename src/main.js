import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { createScene } from './scene/scene.js';

const container = document.querySelector('#scene-container');
const { scene, camera, renderer, resize } = createScene({ container });

const nailState = Array.from({ length: 20 }, (_, index) => ({
  index,
  polish: index % 2 === 0 ? '#ff8bb4' : '#8bd3ff',
  trimmed: false,
  sticker: false,
}));

const nailGroup = new THREE.Group();
scene.add(nailGroup);

const nails = [];
const stickers = new Map();
const nailGeometry = new THREE.CylinderGeometry(0.45, 0.55, 1.2, 32);

const stickerTexture = createStickerTexture();

function createStickerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#ffbf69';
  context.beginPath();
  context.arc(64, 64, 42, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#3d2c8d';
  context.font = 'bold 48px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('★', 64, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createNailMesh(state) {
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(state.polish),
    roughness: 0.35,
    metalness: 0.1,
  });

  const mesh = new THREE.Mesh(nailGeometry, material);
  mesh.userData.index = state.index;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function layoutNails() {
  const columns = 5;
  const spacing = 1.6;

  nailState.forEach((state, index) => {
    const mesh = createNailMesh(state);
    const row = Math.floor(index / columns);
    const column = index % columns;
    mesh.position.set(
      (column - (columns - 1) / 2) * spacing,
      0.6,
      (row - 1.5) * spacing
    );
    nailGroup.add(mesh);
    nails.push(mesh);
    updateNailVisual(state);
  });
}

function updateNailVisual(state) {
  const mesh = nails[state.index];
  if (!mesh) return;
  mesh.material.color.set(state.polish);

  const targetScale = state.trimmed ? 0.6 : 1;
  mesh.scale.y = targetScale;
  mesh.position.y = 0.6 * targetScale;

  const sticker = stickers.get(state.index);
  if (state.sticker && !sticker) {
    const stickerMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 32),
      new THREE.MeshBasicMaterial({ map: stickerTexture, transparent: true })
    );
    stickerMesh.rotation.x = -Math.PI / 2;
    stickerMesh.position.set(mesh.position.x, mesh.position.y + 0.62, mesh.position.z);
    stickers.set(state.index, stickerMesh);
    scene.add(stickerMesh);
  } else if (!state.sticker && sticker) {
    scene.remove(sticker);
    sticker.geometry.dispose();
    sticker.material.dispose();
    stickers.delete(state.index);
  } else if (sticker) {
    sticker.position.set(mesh.position.x, mesh.position.y + 0.62, mesh.position.z);
  }
}

layoutNails();

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function onPointerDown(event) {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const intersects = raycaster.intersectObjects(nails, false);
  if (!intersects.length) return;

  const target = intersects[0].object;
  const index = target.userData.index;
  const state = nailState[index];

  if (event.shiftKey) {
    state.sticker = !state.sticker;
  } else {
    state.trimmed = !state.trimmed;
  }

  updateNailVisual(state);
}

renderer.domElement.addEventListener('pointerdown', onPointerDown);

window.addEventListener('resize', resize);

function animate() {
  requestAnimationFrame(animate);
  nailGroup.rotation.y = Math.sin(Date.now() * 0.0002) * 0.1;
  renderer.render(scene, camera);
}

animate();
