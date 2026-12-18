
import * as THREE from 'three';

// ============================================================
// BELOW — VERSION 0.2
// Industrial environment + procedural humanoid + animations
// Controls preserved: drag left half to move, tap right to jump.
// ============================================================

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080909);
scene.fog = new THREE.FogExp2(0x080909, 0.027);

const camera = new THREE.PerspectiveCamera(
  38, window.innerWidth / window.innerHeight, 0.1, 120
);

const clock = new THREE.Clock();
const solids = [];

const mat = (color, roughness = 0.85, metalness = 0.15) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

const concrete = mat(0x292a29, 0.98, 0.02);
const concreteDark = mat(0x151716, 0.96, 0.02);
const steel = mat(0x343838, 0.65, 0.55);
const steelDark = mat(0x171b1b, 0.72, 0.5);
const rust = mat(0x302a25, 0.9, 0.25);
const black = mat(0x080a0a, 0.9, 0.05);
const lightMat = new THREE.MeshBasicMaterial({ color: 0xb9c0bd });

// ============================================================
// GEOMETRY HELPERS
// ============================================================

function addBox(parent, w, h, d, x, y, z, material, cast = true) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d), material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radius, length, x, y, z, material, axis = 'x') {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 12),
    material
  );
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addBeam(parent, start, end, radius, material) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), 8),
    material
  );
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0), direction.normalize()
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// ============================================================
// INDUSTRIAL ENVIRONMENT
// ============================================================

const environment = new THREE.Group();
scene.add(environment);

// Main floor
addBox(environment, 110, 0.5, 12, 45, -0.25, 0, concrete);
solids.push({ a: -100, b: 110, c: -0.5, d: 0 });

// Rear wall
addBox(environment, 110, 16, 0.6, 45, 7.5, -4.5, concreteDark);

// Wall reinforcement panels
for (let i = 0; i < 18; i++) {
  const x = i * 6 - 2;
  addBox(environment, 0.22, 14, 0.25, x, 7, -4.12, steelDark);
}

// Large structural columns
for (let i = 0; i < 15; i++) {
  const x = i * 7 - 1;
  addBox(environment, 0.65, 12, 0.85, x, 6, -2.7, steelDark);
  addBox(environment, 1.5, 0.25, 1.2, x, 11.9, -2.7, steel);
  addBox(environment, 1.2, 0.2, 1.1, x, 0.15, -2.7, steel);
}

// Ceiling girders
for (let i = 0; i < 14; i++) {
  const x = i * 7;
  addBox(environment, 0.25, 0.35, 6, x, 11.6, -0.5, steel);
  addBox(environment, 7, 0.22, 0.25, x + 3.5, 12, -2.5, steelDark);
}

// Overhead pipes
addCylinder(environment, 0.18, 105, 45, 9.4, -2.9, steelDark);
addCylinder(environment, 0.11, 105, 45, 9.9, -3.4, rust);
addCylinder(environment, 0.08, 105, 45, 8.9, -3.1, steel);

for (let i = 0; i < 18; i++) {
  const x = i * 6 - 2;
  addCylinder(environment, 0.045, 2.2, x, 10.1, -3.4, steel);
}

// Cable trays
addBox(environment, 105, 0.12, 0.65, 45, 7.8, -3.4, steelDark);
addBox(environment, 105, 0.12, 0.65, 45, 7.4, -3.4, steelDark);

// Industrial tanks in the background
for (let i = 0; i < 4; i++) {
  const x = 10 + i * 24;
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 4.5, 20),
    steelDark
  );
  tank.position.set(x, 2.25, -3.5);
  tank.castShadow = true;
  environment.add(tank);

  addCylinder(environment, 1.15, 0.12, x, 4.5, -3.5, steelDark, 'y');
  addCylinder(environment, 1.15, 0.12, x, 0.1, -3.5, steelDark, 'y');

  addBox(environment, 2.6, 0.16, 1.5, x, 0.12, -2.7, steel);
  addCylinder(environment, 0.12, 2.5, x + 1.2, 1.2, -3.5, rust);
}

// Walkways and railings in the distance
for (let i = 0; i < 5; i++) {
  const x = 12 + i * 20;

  addBox(environment, 8, 0.2, 2, x, 4.2, -1.7, steelDark);
  addBox(environment, 8, 0.12, 0.12, x, 5.2, -2.5, steel);
  addBox(environment, 0.12, 1, 0.12, x - 4, 4.7, -2.5, steel);
  addBox(environment, 0.12, 1, 0.12, x + 4, 4.7, -2.5, steel);

  for (let j = 0; j < 5; j++) {
    addBox(environment, 0.12, 0.8, 0.12, x - 3.2 + j * 1.6, 4.7, -2.5, steel);
  }
}

// Floor details: maintenance strips and rails
for (let i = 0; i < 25; i++) {
  const x = i * 4;
  addBox(environment, 0.035, 0.015, 8, x, 0.012, 0, steelDark, false);
}

// A few large industrial machines in the distance
for (let i = 0; i < 5; i++) {
  const x = 18 + i * 17;
  addBox(environment, 3.2, 2.2, 2.5, x, 1.1, -2.1, steelDark);
  addBox(environment, 2.5, 0.22, 2.2, x, 2.3, -2.1, steel);
  addCylinder(environment, 0.48, 0.35, x, 1.2, -0.75, steelDark, 'z');
  addCylinder(environment, 0.3, 0.12, x, 1.2, -0.52, rust, 'z');
}

// Foreground machinery silhouettes
for (let i = 0; i < 6; i++) {
  const x = 8 + i * 15;
  addBox(environment, 2.2, 1.6, 0.8, x, 0.8, 2.2, black);
  addCylinder(environment, 0.52, 0.5, x, 0.9, 1.7, steelDark, 'z');
}

// ============================================================
// INDUSTRIAL LIGHTING
// ============================================================

scene.add(new THREE.AmbientLight(0x89908d, 0.25));

const mainLight = new THREE.DirectionalLight(0x9ca5a2, 1.15);
mainLight.position.set(-5, 10, 7);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(1024, 1024);
mainLight.shadow.camera.left = -18;
mainLight.shadow.camera.right = 18;
mainLight.shadow.camera.top = 15;
mainLight.shadow.camera.bottom = -10;
scene.add(mainLight);

const practicalLights = [];

for (let i = 0; i < 7; i++) {
  const x = 5 + i * 15;

  const lamp = addBox(
    environment, 1.2, 0.08, 0.35,
    x, 10.9, -1.5, lightMat, false
  );

  const light = new THREE.PointLight(0xc0c7c3, 26, 13, 2);
  light.position.set(x, 10.5, -1.2);
  scene.add(light);
  practicalLights.push(light);
}

// ============================================================
// CHARACTER — PROCEDURAL HUMANOID
// ============================================================

const character = new THREE.Group();
scene.add(character);

const body = new THREE.Group();
character.add(body);

const cloth = mat(0x101212, 0.95, 0.02);
const clothDark = mat(0x080a0a, 0.96, 0.02);
const skinShadow = mat(0x171918, 1, 0);
const boots = mat(0x050606, 0.85, 0.05);

function capsule(parent, radius, length, material, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, length, 4, 8),
    material
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, x, y, z, sx, sy, sz, material) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 10),
    material
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// Torso
capsule(body, 0.23, 0.48, cloth, 0, 1.05, 0);
sphere(body, 0, 1.31, 0, 0.27, 0.15, 0.16, cloth);
sphere(body, 0, 0.77, 0, 0.23, 0.13, 0.15, clothDark);

// Neck and head
capsule(body, 0.075, 0.12, skinShadow, 0, 1.48, 0);
sphere(body, 0, 1.68, 0, 0.145, 0.19, 0.14, clothDark);

// Hood / collar
sphere(body, 0, 1.69, -0.025, 0.16, 0.18, 0.145, cloth);

// Limb construction
function createLimb(parent, x, y, z, upperLength, lowerLength, radius, material, foot) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  parent.add(pivot);

  capsule(
    pivot, radius, upperLength - radius * 2,
    material, 0, -upperLength / 2, 0
  );

  sphere(
    pivot, 0, -upperLength, 0,
    radius * 1.05, radius * 1.05, radius * 1.05,
    skinShadow
  );

  const lower = new THREE.Group();
  lower.position.y = -upperLength;
  pivot.add(lower);

  capsule(
    lower, radius * 0.85,
    lowerLength - radius * 1.7,
    material, 0, -lowerLength / 2, 0
  );

  if (foot) {
    addBox(lower, 0.24, 0.12, 0.18, 0.04, -lowerLength + 0.06, 0.035, boots);
  }

  return { pivot, lower };
}

const leftArm = createLimb(body, 0.23, 1.28, 0.1, 0.39, 0.37, 0.075, cloth, false);
const rightArm = createLimb(body, -0.23, 1.28, -0.1, 0.39, 0.37, 0.075, clothDark, false);

const leftLeg = createLimb(body, 0.12, 0.69, 0.1, 0.36, 0.35, 0.095, cloth, true);
const rightLeg = createLimb(body, -0.12, 0.69, -0.1, 0.36, 0.35, 0.095, clothDark, true);

// Small clothing details
addBox(body, 0.38, 0.035, 0.28, 0, 0.98, 0, black);
addBox(body, 0.12, 0.22, 0.025, 0, 1.12, 0.19, steelDark);

// Character ground shadow
const characterShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.48, 24),
  new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0.6,
    depthWrite: false
  })
);
characterShadow.rotation.x = -Math.PI / 2;
characterShadow.position.set(0, 0.015, 0.5);
scene.add(characterShadow);

// ============================================================
// COLLISION PLATFORMS
// ============================================================

// Main floor is already in solids.
// Raised platforms for future exploration.
function platform(x, width, height) {
  addBox(
    environment, width, 0.3, 2.5,
    x, height - 0.15, 0,
    steelDark
  );
  solids.push({
    a: x - width / 2,
    b: x + width / 2,
    c: height - 0.3,
    d: height
  });
}

// Keep platforms away from the initial starting point.
platform(23, 5, 1.4);
platform(35, 4, 2.4);
platform(51, 6, 1.4);

// ============================================================
// TOUCH CONTROLS — SAME GESTURE SYSTEM
// ============================================================

let direction = 0;
let jumpBuffer = 0;
let coyoteTime = 0;
const pointers = new Map();

let px = 0;
let py = 0.02;
let vx = 0;
let vy = 0;
let grounded = false;

window.addEventListener('pointerdown', event => {
  const left = event.clientX < window.innerWidth / 2;

  pointers.set(event.pointerId, {
    left,
    startX: event.clientX
  });

  if (!left) jumpBuffer = 0.14;
});

window.addEventListener('pointermove', event => {
  const pointer = pointers.get(event.pointerId);

  if (pointer && pointer.left) {
    const dx = event.clientX - pointer.startX;
    direction = Math.abs(dx) < 8
      ? 0
      : THREE.MathUtils.clamp(dx / 40, -1, 1);
  }
});

function endPointer(event) {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;

  pointers.delete(event.pointerId);

  if (pointer.left) direction = 0;
  else if (vy > 3) vy *= 0.5;
}

window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);

// ============================================================
// PHYSICS
// ============================================================

const halfWidth = 0.25;
const characterHeight = 1.78;

function collides(s) {
  return (
    px + halfWidth > s.a &&
    px - halfWidth < s.b &&
    py + characterHeight > s.c &&
    py < s.d - 0.001
  );
}

function physics(delta) {
  const targetSpeed = direction * 2.7;

  vx += (targetSpeed - vx) *
    Math.min(1, (direction !== 0 ? 12 : 16) * delta);

  vy -= 22 * delta;

  px += vx * delta;

  for (const s of solids) {
    if (collides(s)) {
      if (vx > 0) px = s.a - halfWidth;
      else if (vx < 0) px = s.b + halfWidth;
      vx = 0;
    }
  }

  py += vy * delta;
  grounded = false;

  for (const s of solids) {
    if (collides(s)) {
      if (vy <= 0) {
        py = s.d;
        grounded = true;
      } else {
        py = s.c - characterHeight;
      }
      vy = 0;
    }
  }

  coyoteTime = grounded ? 0.11 : coyoteTime - delta;
  jumpBuffer -= delta;

  if (jumpBuffer > 0 && coyoteTime > 0) {
    vy = 9.2;
    jumpBuffer = 0;
    coyoteTime = 0;
    grounded = false;
  }

  if (py < -8) {
    px = 0;
    py = 0.02;
    vx = 0;
    vy = 0;
  }
}

// ============================================================
// ANIMATION SYSTEM
// ============================================================

let animationTime = 0;

function animateCharacter(delta) {
  animationTime += delta;

  const speed = Math.abs(vx);
  const moving = speed > 0.12;
  const runBlend = THREE.MathUtils.clamp((speed - 1.7) / 0.9, 0, 1);
  const moveBlend = THREE.MathUtils.clamp(speed / 2.7, 0, 1);
  const airborne = !grounded;

  const phase = animationTime * (5.5 + speed * 3);
  const stride = Math.sin(phase);
  const bounce = Math.abs(Math.cos(phase * 2));

  // Idle breathing and body movement
  const breathing = Math.sin(animationTime * 1.7) * 0.012;
  body.position.y = breathing +
    (moving && grounded ? bounce * 0.018 * moveBlend : 0);

  body.rotation.z = moving && grounded
    ? -Math.sign(vx) * 0.035 * moveBlend
    : Math.sin(animationTime * 0.8) * 0.008;

  // Jump pose
  if (airborne) {
    const rising = vy > 0;
    const blend = Math.min(1, delta * 10);

    leftLeg.pivot.rotation.z = THREE.MathUtils.lerp(
      leftLeg.pivot.rotation.z, rising ? -0.4 : 0.25, blend
    );

    rightLeg.pivot.rotation.z = THREE.MathUtils.lerp(
      rightLeg.pivot.rotation.z, rising ? 0.35 : -0.2, blend
    );

    leftLeg.lower.rotation.z = THREE.MathUtils.lerp(
      leftLeg.lower.rotation.z, -0.25, blend
    );

    rightLeg.lower.rotation.z = THREE.MathUtils.lerp(
      rightLeg.lower.rotation.z, -0.2, blend
    );

    leftArm.pivot.rotation.z = THREE.MathUtils.lerp(
      leftArm.pivot.rotation.z, 0.65, blend
    );

    rightArm.pivot.rotation.z = THREE.MathUtils.lerp(
      rightArm.pivot.rotation.z, -0.65, blend
    );

  } else {
    // Walking and running
    const swing = stride * 0.48 * moveBlend;
    const blend = Math.min(1, delta * 14);

    leftLeg.pivot.rotation.z = THREE.MathUtils.lerp(
      leftLeg.pivot.rotation.z, swing, blend
    );

    rightLeg.pivot.rotation.z = THREE.MathUtils.lerp(
      rightLeg.pivot.rotation.z, -swing, blend
    );

    leftLeg.lower.rotation.z = THREE.MathUtils.lerp(
      leftLeg.lower.rotation.z,
      Math.max(0, -stride) * 0.6 * moveBlend,
      blend
    );

    rightLeg.lower.rotation.z = THREE.MathUtils.lerp(
      rightLeg.lower.rotation.z,
      Math.max(0, stride) * 0.6 * moveBlend,
      blend
    );

    const armSwing = stride * (0.32 + runBlend * 0.18) * moveBlend;

    leftArm.pivot.rotation.z = THREE.MathUtils.lerp(
      leftArm.pivot.rotation.z, -armSwing - 0.04, blend
    );

    rightArm.pivot.rotation.z = THREE.MathUtils.lerp(
      rightArm.pivot.rotation.z, armSwing - 0.04, blend
    );

    leftArm.lower.rotation.z = THREE.MathUtils.lerp(
      leftArm.lower.rotation.z, -0.12 - runBlend * 0.2, blend
    );

    rightArm.lower.rotation.z = THREE.MathUtils.lerp(
      rightArm.lower.rotation.z, -0.12 - runBlend * 0.2, blend
    );
  }

  // Character facing direction
  const facing = vx < -0.08 ? -1 : 1;
  character.scale.x = THREE.MathUtils.lerp(
    character.scale.x, facing, Math.min(1, delta * 12)
  );

  // Ground shadow reacts to jumping
  characterShadow.position.x = px;
  characterShadow.material.opacity = grounded
    ? 0.6
    : Math.max(0.15, 0.6 - Math.abs(py) * 0.04);

  const shadowScale = grounded
    ? 1
    : Math.max(0.5, 1 - Math.abs(py) * 0.07);

  characterShadow.scale.setScalar(shadowScale);
}

// ============================================================
// CAMERA
// ============================================================

function updateCamera(delta) {
  const targetX = px + vx * 0.22;

  camera.position.x +=
    (targetX - camera.position.x) * Math.min(1, 3 * delta);

  camera.position.y = 2.5 + Math.min(0.4, py * 0.04);
  camera.position.z = 15;

  camera.lookAt(camera.position.x, 1.5, 0);
}

// ============================================================
// RESIZE
// ============================================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================
// MAIN LOOP
// ============================================================

const fpsDisplay = document.getElementById('s');
let frameCount = 0;
let fpsTime = 0;

renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.04);

  physics(delta);

  character.position.set(px, py, 0.5);

  animateCharacter(delta);
  updateCamera(delta);

  // Industrial lights follow the camera area.
  for (let i = 0; i < practicalLights.length; i++) {
    practicalLights[i].intensity =
      22 + Math.sin(clock.elapsedTime * 1.5 + i) * 2;
  }

  renderer.render(scene, camera);

  frameCount++;
  fpsTime += delta;

  if (fpsDisplay && fpsTime >= 1) {
    fpsDisplay.textContent = frameCount + ' FPS';
    frameCount = 0;
    fpsTime = 0;
  }
});

