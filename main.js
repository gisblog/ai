import * as THREE from "https://cdn.skypack.dev/three@0.155.0";
import { OrbitControls } from "https://cdn.skypack.dev/three@0.155.0/examples/jsm/controls/OrbitControls.js";

const app = document.querySelector("#app");

const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 3.5, 10);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 6;
controls.maxDistance = 18;

const pastelGradients = [
  ["#ffd9ec", "#f6b7ff"],
  ["#ffefd1", "#ffd1f2"],
  ["#d9fff2", "#b9d2ff"],
  ["#f5ffd9", "#ffc8e5"],
  ["#ffe5f1", "#d7f5ff"],
];

const createGradientTexture = (colorStops) => {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, colorStops[0]);
  gradient.addColorStop(1, colorStops[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
};

const nailMaterials = pastelGradients.map((colors) => {
  const gradientMap = createGradientTexture(colors);
  return new THREE.MeshPhysicalMaterial({
    map: gradientMap,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    reflectivity: 0.6,
    sheen: 1.0,
    sheenColor: new THREE.Color("#fff5ff"),
  });
});

const nailGroup = new THREE.Group();
scene.add(nailGroup);

const nailGeometry = new THREE.CapsuleGeometry(0.6, 1.6, 12, 24);

nailMaterials.forEach((material, index) => {
  const nail = new THREE.Mesh(nailGeometry, material);
  nail.castShadow = true;
  nail.position.set((index - 2) * 1.6, 0.6, 0);
  nail.rotation.z = THREE.MathUtils.degToRad(10 * (index - 2));
  nailGroup.add(nail);
});

const ambientLight = new THREE.AmbientLight("#f7eaff", 0.6);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight("#ffffff", 1.2);
keyLight.position.set(4, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.radius = 6;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight("#ffd7f4", 0.9);
rimLight.position.set(-6, 4, -4);
scene.add(rimLight);

const fillLight = new THREE.PointLight("#d1f0ff", 0.5, 20);
fillLight.position.set(0, 5, 6);
scene.add(fillLight);

const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 12),
  new THREE.ShadowMaterial({ opacity: 0.22 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -0.8;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);

const skyTexture = createGradientTexture(["#f7ddff", "#d7f7ff"]);
const skySphere = new THREE.Mesh(
  new THREE.SphereGeometry(40, 64, 64),
  new THREE.MeshBasicMaterial({
    map: skyTexture,
    side: THREE.BackSide,
  })
);
scene.add(skySphere);

const room = new THREE.Mesh(
  new THREE.BoxGeometry(30, 16, 30),
  new THREE.MeshStandardMaterial({
    color: "#fef6ff",
    roughness: 0.9,
    metalness: 0.05,
    side: THREE.BackSide,
  })
);
room.position.y = 4;
scene.add(room);

const resize = () => {
  const { innerWidth, innerHeight } = window;
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};

window.addEventListener("resize", resize);

const clock = new THREE.Clock();

const animate = () => {
  const elapsed = clock.getElapsedTime();
  nailGroup.rotation.y = Math.sin(elapsed * 0.3) * 0.2;
  nailGroup.position.y = Math.sin(elapsed * 0.6) * 0.05;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
};

animate();
