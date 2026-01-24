import * as THREE from 'three';
import { UI_STATES } from './uiStates';

const DEFAULT_TRIM_DURATION = 0.4;
const DEFAULT_POLISH_DURATION = 0.6;
const DEFAULT_STICKER_DURATION = 0.35;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export class SceneController {
  constructor({ scene, camera, renderer, nails = [], stickerLayer = null }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.nails = nails;
    this.stickerLayer = stickerLayer || new THREE.Group();
    this.scene.add(this.stickerLayer);

    this.clock = new THREE.Clock();
    this.uiState = UI_STATES.MENU;
    this.isPaused = true;
    this.animationSpeed = 1;
    this.renderLoopHandle = null;

    this.trimAnimations = new Map();
    this.polishAnimations = new Map();
    this.stickerAnimations = new Set();
  }

  start() {
    if (this.renderLoopHandle) {
      return;
    }
    this.isPaused = this.uiState === UI_STATES.MENU || this.uiState === UI_STATES.RESULTS;
    this.clock.start();
    const loop = () => {
      this.renderLoopHandle = requestAnimationFrame(loop);
      const delta = this.clock.getDelta() * this.animationSpeed;
      if (!this.isPaused) {
        this.updateAnimations(delta);
      }
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    if (this.renderLoopHandle) {
      cancelAnimationFrame(this.renderLoopHandle);
      this.renderLoopHandle = null;
    }
  }

  setUiState(state) {
    this.uiState = state;
    const shouldPause = state === UI_STATES.MENU || state === UI_STATES.RESULTS;
    this.isPaused = shouldPause;
    this.animationSpeed = state === UI_STATES.DECORATE ? 1 : 0.85;

    if (this.isPaused) {
      this.clock.getDelta();
    }
  }

  triggerTrim(nailId, targetScale = 0.85, duration = DEFAULT_TRIM_DURATION) {
    const nail = this.nails.find((mesh) => mesh.name === nailId || mesh.userData.id === nailId);
    if (!nail) {
      return;
    }
    const initialScale = nail.scale.clone();
    const target = new THREE.Vector3(initialScale.x, initialScale.y, initialScale.z * targetScale);
    this.trimAnimations.set(nail.uuid, {
      mesh: nail,
      initialScale,
      targetScale: target,
      duration,
      elapsed: 0,
    });
  }

  applyPolish(nailId, { color, roughness = 0.35, metalness = 0.1 }, duration = DEFAULT_POLISH_DURATION) {
    const nail = this.nails.find((mesh) => mesh.name === nailId || mesh.userData.id === nailId);
    if (!nail || !nail.material) {
      return;
    }
    const material = nail.material;
    material.transparent = true;
    const fromColor = material.color.clone();
    const toColor = new THREE.Color(color);
    const fromRoughness = material.roughness ?? 1;
    const fromMetalness = material.metalness ?? 0;
    this.polishAnimations.set(nail.uuid, {
      mesh: nail,
      material,
      fromColor,
      toColor,
      fromRoughness,
      toRoughness: roughness,
      fromMetalness,
      toMetalness: metalness,
      duration,
      elapsed: 0,
    });
  }

  placeSticker({ nailId, texture, size = 0.22, position = new THREE.Vector3(0, 0, 0.02) }) {
    const nail = this.nails.find((mesh) => mesh.name === nailId || mesh.userData.id === nailId);
    if (!nail) {
      return;
    }
    const stickerMaterial = texture
      ? new THREE.SpriteMaterial({ map: texture, transparent: true })
      : new THREE.SpriteMaterial({ color: 0xffffff });
    const sticker = new THREE.Sprite(stickerMaterial);
    sticker.scale.setScalar(0.001);
    sticker.position.copy(position);
    nail.add(sticker);

    this.stickerAnimations.add({
      sprite: sticker,
      duration: DEFAULT_STICKER_DURATION,
      elapsed: 0,
      targetScale: size,
    });
  }

  updateAnimations(delta) {
    if (delta <= 0) {
      return;
    }

    for (const [key, anim] of this.trimAnimations) {
      anim.elapsed += delta;
      const progress = Math.min(anim.elapsed / anim.duration, 1);
      const eased = easeOutCubic(progress);
      anim.mesh.scale.lerpVectors(anim.initialScale, anim.targetScale, eased);
      if (progress >= 1) {
        this.trimAnimations.delete(key);
      }
    }

    for (const [key, anim] of this.polishAnimations) {
      anim.elapsed += delta;
      const progress = Math.min(anim.elapsed / anim.duration, 1);
      const eased = easeOutCubic(progress);
      anim.material.color.copy(anim.fromColor).lerp(anim.toColor, eased);
      anim.material.roughness = THREE.MathUtils.lerp(anim.fromRoughness, anim.toRoughness, eased);
      anim.material.metalness = THREE.MathUtils.lerp(anim.fromMetalness, anim.toMetalness, eased);
      anim.material.needsUpdate = true;
      if (progress >= 1) {
        this.polishAnimations.delete(key);
      }
    }

    for (const anim of Array.from(this.stickerAnimations)) {
      anim.elapsed += delta;
      const progress = Math.min(anim.elapsed / anim.duration, 1);
      const eased = easeOutCubic(progress);
      const scale = anim.targetScale * eased;
      anim.sprite.scale.setScalar(scale);
      anim.sprite.material.opacity = THREE.MathUtils.lerp(0, 1, eased);
      if (progress >= 1) {
        this.stickerAnimations.delete(anim);
      }
    }
  }
}
