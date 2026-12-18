
import * as THREE from 'three';

// BELOW — prototype character animation pass.
// Keeps the existing swipe controls, movement physics, level geometry and camera behavior.

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070707);
scene.fog = new THREE.FogExp2(0x070707, 0.06);
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);

const material = (color, roughness = 0.96) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
const solids = [];
const box = (w, h, d, x, y, z, color, solid) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (solid) solids.push({ a: x - w / 2, b: x + w / 2, c: y - h / 2, d: y + h / 2 });
  return mesh;
};

// Level blockout.
box(80, 1, 6, 20, -0.5, 0, 0x2a2a2a, true);
box(80, 12, 0.5, 20, 5, -3, 0x1c1c1c);
for (let i = 0; i < 14; i++) {
  const h = 1 + (i % 4) * 0.8;
  const solid = (i % 4) < 2;
  box(1 + (i % 3) * 0.4, h, 0.8, 4 + i * 3.1, h / 2, solid ? 0.5 : -1.4, 0x3a3a3a, solid);
}
for (let i = 0; i < 10; i++) box(0.5, 9, 0.5, 2 + i * 5, 4.5, -2.5, 0x111111);

// Procedural humanoid character.
const character = new THREE.Group();
scene.add(character);
const body = new THREE.Group();
character.add(body);

const darkCloth = material(0x090909);
const darkerCloth = material(0x050505);
const bootMat = material(0x020202);
const jointMat = material(0x080808);

function capsulePart(parent, radius, length, mat, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function spherePart(parent, rx, ry, rz, mat, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), mat);
  mesh.scale.set(rx, ry, rz);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function limb(parent, upperLength, lowerLength, radius, mat, z) {
  const pivot = new THREE.Group();
  parent.add(pivot);
  capsulePart(pivot, radius, upperLength - radius * 2, mat, 0, -upperLength / 2, z);
  spherePart(pivot, radius * 1.02, radius * 1.02, radius * 1.02, jointMat, 0, -upperLength, z);
  const lower = new THREE.Group();
  lower.position.y = -upperLength;
  pivot.add(lower);
  capsulePart(lower, radius * 0.88, lowerLength - radius * 1.7, mat, 0, -lowerLength / 2, 0);
  return { pivot, lower, upperLength, lowerLength, radius, z };
}

// Torso and head.
capsulePart(body, 0.235, 0.55, darkCloth, 0, 1.02, 0);
spherePart(body, 0.155, 0.19, 0.15, darkerCloth, 0.015, 1.56, 0);
spherePart(body, 0.29, 0.16, 0.17, darkCloth, 0, 1.29, 0);
spherePart(body, 0.22, 0.14, 0.145, darkerCloth, 0, 0.72, 0);

const leftArm = limb(body, 0.39, 0.36, 0.085, darkCloth, 0.13);
leftArm.pivot.position.set(0.22, 1.27, 0.13);

const rightArm = limb(body, 0.39, 0.36, 0.085, darkerCloth, -0.13);
rightArm.pivot.position.set(-0.22, 1.27, -0.13);

const leftLeg = limb(body, 0.34, 0.34, 0.105, darkCloth, 0.12);
leftLeg.pivot.position.set(0.115, 0.68, 0.12);

const rightLeg = limb(body, 0.34, 0.34, 0.105, darkerCloth, -0.12);
rightLeg.pivot.position.set(-0.115, 0.68, -0.12);

function addBoot(leg, z) {
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.12, 0.16), bootMat);
  boot.position.set(0.045, -leg.lowerLength + 0.06, z);
  boot.castShadow = true;
  leg.lower.add(boot);
}

addBoot(leftLeg, 0.02);
addBoot(rightLeg, -0.02);

// Contact shadow.
const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.38, 20),
  new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  })
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.set(0, 0.012, 0.45);
scene.add(shadow);

scene.add(new THREE.AmbientLight(0x888888, 0.35));

const spot = new THREE.SpotLight(0xdddddd, 400, 30, 0.55, 1, 2);
spot.castShadow = true;
spot.shadow.mapSize.set(512, 512);
scene.add(spot, spot.target);

const cone = new THREE.Mesh(
  new THREE.ConeGeometry(3, 8, 24, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0xffffff,
    opacity: 0.05,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  })
);
scene.add(cone);

// Controls.
let dir = 0, bufferJump = 0, coyote = 0;
const pointers = new Map();

window.addEventListener('pointerdown', event => {
  const left = event.clientX < window.innerWidth / 2;
  pointers.set(event.pointerId, { left, x0: event.clientX });
  if (!left) bufferJump = 0.12;
});

window.addEventListener('pointermove', event => {
  const pointer = pointers.get(event.pointerId);
  if (pointer && pointer.left) {
    const dx = event.clientX - pointer.x0;
    dir = Math.abs(dx) < 8 ? 0 : Math.max(-1, Math.min(1, dx / 40));
  }
});

const endPointer = event => {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;
  pointers.delete(event.pointerId);
  if (pointer.left) dir = 0;
  else if (velocityY > 3) velocityY *= 0.5;
};

window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// Physics.
const halfWidth = 0.3;
const totalHeight = 1.5;

let px = 0, py = 0.05, velocityX = 0, velocityY = 0, grounded = false;

const hit = solid =>
  px + halfWidth > solid.a &&
  px - halfWidth < solid.b &&
  py + totalHeight > solid.c &&
  py < solid.d - 0.001;

function step(delta) {
  const targetVelocity = dir * 2.6;
  velocityX += (targetVelocity - velocityX) *
    Math.min(1, (targetVelocity !== 0 ? 12 : 16) * delta);

  velocityY -= 22 * delta;
  px += velocityX * delta;

  for (const solid of solids) {
    if (hit(solid)) {
      if (velocityX > 0) px = solid.a - halfWidth;
      else if (velocityX < 0) px = solid.b + halfWidth;
      velocityX = 0;
    }
  }

  py += velocityY * delta;
  grounded = false;

  for (const solid of solids) {
    if (hit(solid)) {
      if (velocityY <= 0) {
        py = solid.d;
        grounded = true;
      } else {
        py = solid.c - totalHeight;
      }
      velocityY = 0;
    }
  }

  coyote = grounded ? 0.1 : coyote - delta;
  bufferJump -= delta;

  if (bufferJump > 0 && coyote > 0) {
    velocityY = 9.5;
    bufferJump = 0;
    coyote = 0;
    grounded = false;
  }

  if (py < -8) {
    px = 0;
    py = 0.05;
    velocityX = 0;
    velocityY = 0;
  }
}

// Animation system.
let animationTime = 0;
const lerp = THREE.MathUtils.lerp;

function animateCharacter(delta) {
  animationTime += delta;

  const horizontalSpeed = Math.abs(velocityX);
  const moving = horizontalSpeed > 0.12;
  const runBlend = THREE.MathUtils.clamp((horizontalSpeed - 1.65) / 0.9, 0, 1);
  const moveBlend = THREE.MathUtils.clamp(horizontalSpeed / 2.6, 0, 1);
  const airborne = !grounded;

  const cycleSpeed = 5.2 + horizontalSpeed * 3.1;
  const phase = animationTime * cycleSpeed;
  const stride = Math.sin(phase);
  const bounce = Math.abs(Math.cos(phase * 2));

  // Idle breathing.
  const idleBreath = Math.sin(animationTime * 1.7) * 0.012;
  body.position.y = idleBreath + (moving && grounded ? bounce * 0.018 * moveBlend : 0);

  body.rotation.z = moving && grounded
    ? -Math.sign(velocityX || 1) * 0.035 * moveBlend
    : Math.sin(animationTime * 0.8) * 0.008;

  body.scale.y = 0.86 * (1 + Math.sin(animationTime * 1.7) * 0.006);

  if (airborne) {
    const rising = velocityY > 0;

    leftLeg.pivot.rotation.z = lerp(leftLeg.pivot.rotation.z, rising ? -0.42 : 0.28, Math.min(1, delta * 10));
    rightLeg.pivot.rotation.z = lerp(rightLeg.pivot.rotation.z, rising ? 0.38 : -0.22, Math.min(1, delta * 10));

    leftLeg.lower.rotation.z = lerp(leftLeg.lower.rotation.z, -0.25, Math.min(1, delta * 8));
    rightLeg.lower.rotation.z = lerp(rightLeg.lower.rotation.z, -0.18, Math.min(1, delta * 8));

    leftArm.pivot.rotation.z = lerp(leftArm.pivot.rotation.z, 0.65, Math.min(1, delta * 8));
    rightArm.pivot.rotation.z = lerp(rightArm.pivot.rotation.z, -0.65, Math.min(1, delta * 8));

    leftArm.lower.rotation.z = lerp(leftArm.lower.rotation.z, -0.25, Math.min(1, delta * 8));
    rightArm.lower.rotation.z = lerp(rightArm.lower.rotation.z, 0.25, Math.min(1, delta * 8));
  } else {
    const legSwing = stride * 0.48 * moveBlend;

    leftLeg.pivot.rotation.z = lerp(leftLeg.pivot.rotation.z, legSwing, Math.min(1, delta * 14));
    rightLeg.pivot.rotation.z = lerp(rightLeg.pivot.rotation.z, -legSwing, Math.min(1, delta * 14));

    leftLeg.lower.rotation.z = lerp(leftLeg.lower.rotation.z, Math.max(0, -stride) * 0.65 * moveBlend, Math.min(1, delta * 12));
    rightLeg.lower.rotation.z = lerp(rightLeg.lower.rotation.z, Math.max(0, stride) * 0.65 * moveBlend, Math.min(1, delta * 12));

    const armSwing = stride * (0.32 + runBlend * 0.18) * moveBlend;

    leftArm.pivot.rotation.z = lerp(leftArm.pivot.rotation.z, -armSwing - 0.04, Math.min(1, delta * 12));
    rightArm.pivot.rotation.z = lerp(rightArm.pivot.rotation.z, armSwing - 0.04, Math.min(1, delta * 12));

    leftArm.lower.rotation.z = lerp(leftArm.lower.rotation.z, -0.12 - runBlend * 0.2, Math.min(1, delta * 12));
    rightArm.lower.rotation.z = lerp(rightArm.lower.rotation.z, -0.12 - runBlend * 0.2, Math.min(1, delta * 12));
  }

  // Facing direction and shadow.
  const facing = velocityX < -0.08 ? -1 : 1;
  character.scale.x = lerp(character.scale.x, facing, Math.min(1, delta * 12));

  body.rotation.x = 0;
  body.rotation.z += moving && grounded ? -runBlend * 0.025 : 0;

  shadow.position.x = px;
  shadow.material.opacity = grounded ? 0.58 : Math.max(0.18, 0.58 - Math.abs(py) * 0.025);
  shadow.scale.setScalar(grounded ? 1 : Math.max(0.55, 1 - Math.abs(py) * 0.06));
}

// Main loop.
const fps = document.getElementById('s');
const clock = new THREE.Clock();
let frameCount = 0, elapsed = 0;

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05);

  step(delta);
  character.position.set(px, py, 0.5);
  animateCharacter(delta);

  spot.position.set(px - 1, 8, 2);
  spot.target.position.set(px, 0, 0);
  cone.position.set(px - 0.5, 4, 1);

  camera.position.x +=
    (px + velocityX * 0.25 - camera.position.x) *
    Math.min(1, 3 * delta);

  camera.position.y = 2.2;
  camera.position.z = 12;
  camera.lookAt(camera.position.x, 1.2, 0);

  renderer.render(scene, camera);

  frameCount++;
  elapsed += delta;

  if (fps && elapsed >= 1) {
    fps.textContent = frameCount + ' fps';
    frameCount = 0;
    elapsed = 0;
  }
});
