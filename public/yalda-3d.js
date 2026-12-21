import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('yalda-3d');
if (canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();

  // Realistic PBR environment reflections (makes glossy fruit skin & wet seeds look real)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 12);

  // Warm Yalda studio lighting
  scene.add(new THREE.AmbientLight(0xffe8cc, 0.75));

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
  keyLight.position.set(5, 8, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff3b5c, 1.1);
  rimLight.position.set(-6, -4, 4);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffbe55, 1.2, 24);
  fillLight.position.set(0, 2, 7);
  scene.add(fillLight);

  // Procedural high-res cross-section textures for realistic split fruit interiors
  function makePomegranateInsideTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const cx = 256, cy = 256;

    // Cream pith base
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    bg.addColorStop(0, '#f7e5c8');
    bg.addColorStop(0.75, '#edd1a8');
    bg.addColorStop(0.92, '#b02136');
    bg.addColorStop(1, '#7a0e1e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Draw clusters of glossy ruby arils inside pith chambers
    for (let i = 0; i < 160; i++) {
      const r = 18 + Math.random() * 195;
      const a = Math.random() * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const rad = 10 + Math.random() * 10;

      const g = ctx.createRadialGradient(x - rad * 0.3, y - rad * 0.3, 1, x, y, rad);
      g.addColorStop(0, '#ff6b81');
      g.addColorStop(0.35, '#c40f2e');
      g.addColorStop(1, '#5e0414');
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
    }

    // Pith membrane lines
    ctx.strokeStyle = 'rgba(248, 230, 200, 0.72)';
    ctx.lineWidth = 7;
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 215, cy + Math.sin(a) * 215);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWatermelonInsideTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const cx = 256, cy = 256;

    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 250);
    grad.addColorStop(0, '#eb2f49');
    grad.addColorStop(0.74, '#d6223b');
    grad.addColorStop(0.84, '#eef5dc');
    grad.addColorStop(0.93, '#c8e0b4');
    grad.addColorStop(1, '#1f6b3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle juicy flesh texture
    for (let i = 0; i < 400; i++) {
      const r = Math.random() * 190;
      const a = Math.random() * Math.PI * 2;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,140,150,0.16)' : 'rgba(150,10,30,0.14)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + Math.random() * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Embedded black seeds
    for (let i = 0; i < 24; i++) {
      const r = 55 + (i % 3) * 42 + Math.random() * 18;
      const a = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#1b1113';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const INSIDE_TEX = {
    pomegranate: makePomegranateInsideTexture(),
    watermelon: makeWatermelonInsideTexture(),
  };

  const MODEL_PATHS = {
    pomegranate: './models/pomegranate-opt.glb',
    watermelon: './models/watermelon-opt.glb',
  };

  const SLOTS = [
    { key: 'pomegranate', sx: -0.78, sy: 0.65, scale: 0.65, speedY: 0.65, speedX: 0.22, phase: 0.0 },
    { key: 'watermelon',  sx: 0.78,  sy: 0.65, scale: 0.68, speedY: -0.55, speedX: 0.16, phase: 1.2 },
    { key: 'watermelon',  sx: -0.80, sy: 0.0,  scale: 0.66, speedY: 0.5,  speedX: 0.18, phase: 2.1 },
    { key: 'pomegranate', sx: 0.80,  sy: 0.0,  scale: 0.65, speedY: -0.6, speedX: -0.2, phase: 3.4 },
    { key: 'pomegranate', sx: -0.77, sy: -0.64, scale: 0.64, speedY: 0.55, speedX: 0.14, phase: 4.2 },
    { key: 'watermelon',  sx: 0.77,  sy: -0.64, scale: 0.67, speedY: -0.6, speedX: 0.18, phase: 5.0 },
  ];

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./vendor/three/examples/jsm/libs/draco/gltf/');
  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  const loadedTemplates = {};
  const activeInstances = [];
  const brokenEffects = [];

  // Shared realistic 3D projectile geometries & PBR materials
  const arilGeom = new THREE.SphereGeometry(0.055, 16, 12);
  arilGeom.scale(0.85, 1.25, 0.85);
  const arilMat = new THREE.MeshPhysicalMaterial({
    color: 0xb50928,
    roughness: 0.12,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    ior: 1.48,
    emissive: 0x2a0208,
  });

  const chunkGeom = new THREE.DodecahedronGeometry(0.085, 1);
  chunkGeom.scale(1.15, 0.85, 0.9);
  const wmChunkMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2243e,
    roughness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    emissive: 0x280308,
  });

  const wmSeedGeom = new THREE.SphereGeometry(0.036, 12, 10);
  wmSeedGeom.scale(0.75, 1.45, 0.42);
  const wmSeedMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a1112,
    roughness: 0.25,
    clearcoat: 0.7,
  });

  const dropletGeom = new THREE.SphereGeometry(0.025, 10, 8);
  const dropletMat = new THREE.MeshPhysicalMaterial({
    color: 0xff3355,
    roughness: 0.05,
    transmission: 0.4,
    transparent: true,
    opacity: 0.85,
    clearcoat: 1.0,
  });

  function normalizeModel(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const normScale = 1.05 / maxDim;

    const wrapper = new THREE.Group();
    root.position.sub(center);
    wrapper.add(root);
    wrapper.scale.setScalar(normScale);
    return wrapper;
  }

  function cloneWithClipPlane(template, plane) {
    const clone = template.clone(true);
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const clonedMats = mats.map((m) => {
          const cm = m.clone();
          cm.clippingPlanes = [plane];
          cm.clipShadows = true;
          cm.side = THREE.DoubleSide;
          return cm;
        });
        child.material = Array.isArray(child.material) ? clonedMats : clonedMats[0];
      }
    });
    return clone;
  }

  function createInnerDisc(key, flip) {
    const geom = new THREE.CircleGeometry(0.45, 32);
    const mat = new THREE.MeshStandardMaterial({
      map: INSIDE_TEX[key],
      roughness: 0.35,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.rotation.y = flip ? -Math.PI / 2 : Math.PI / 2;
    return mesh;
  }

  function breakFruit(inst) {
    if (inst.broken) return;
    inst.broken = true;
    inst.respawnAt = performance.now() + 2600;
    inst.group.visible = false;

    const tpl = loadedTemplates[inst.slot.key];
    const origin = inst.group.position.clone();
    const scale = inst.group.scale.x;

    const leftPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const rightPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);

    const leftHalf = new THREE.Group();
    leftHalf.add(cloneWithClipPlane(tpl, leftPlane));
    leftHalf.add(createInnerDisc(inst.slot.key, false));
    leftHalf.position.copy(origin);
    leftHalf.rotation.copy(inst.group.rotation);
    leftHalf.scale.setScalar(scale);
    scene.add(leftHalf);

    const rightHalf = new THREE.Group();
    rightHalf.add(cloneWithClipPlane(tpl, rightPlane));
    rightHalf.add(createInnerDisc(inst.slot.key, true));
    rightHalf.position.copy(origin);
    rightHalf.rotation.copy(inst.group.rotation);
    rightHalf.scale.setScalar(scale);
    scene.add(rightHalf);

    // Realistic 3D projectiles (glossy 3D arils / juicy chunks + black seeds + droplets)
    const particles = [];
    const totalParticles = 28;

    for (let i = 0; i < totalParticles; i++) {
      let mesh;
      if (inst.slot.key === 'pomegranate') {
        mesh = i % 5 === 0
          ? new THREE.Mesh(dropletGeom, dropletMat)
          : new THREE.Mesh(arilGeom, arilMat);
      } else {
        if (i % 4 === 0) {
          mesh = new THREE.Mesh(wmSeedGeom, wmSeedMat);
        } else if (i % 6 === 0) {
          mesh = new THREE.Mesh(dropletGeom, dropletMat);
        } else {
          mesh = new THREE.Mesh(chunkGeom, wmChunkMat);
        }
      }

      mesh.position.copy(origin);
      const pScale = scale * (0.75 + Math.random() * 0.55);
      mesh.scale.setScalar(pScale);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI;
      const speed = 1.5 + Math.random() * 2.6;

      scene.add(mesh);
      particles.push({
        mesh,
        baseScale: pScale,
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy: Math.sin(phi) * speed + 1.5,
        vz: Math.sin(theta) * Math.cos(phi) * speed,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
        rz: (Math.random() - 0.5) * 9,
      });
    }

    brokenEffects.push({
      startedAt: performance.now(),
      halves: [
        { mesh: leftHalf, vx: -1.55, vy: 1.45, vz: 0.45, rx: 2.0, ry: -2.6, rz: 1.7 },
        { mesh: rightHalf, vx: 1.55, vy: 1.65, vz: -0.35, rx: -1.9, ry: 2.5, rz: -1.6 },
      ],
      particles,
      baseScale: scale,
    });
  }

  function updatePositions() {
    const vFov = (camera.fov * Math.PI) / 180;
    const visibleHeight = 2 * Math.tan(vFov / 2) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;
    const isMobile = window.innerWidth < 760;

    for (const inst of activeInstances) {
      const xFactor = isMobile ? (inst.slot.sx > 0 ? 0.80 : -0.80) : inst.slot.sx;
      const scaleFactor = isMobile ? inst.slot.scale * 0.56 : inst.slot.scale;
      inst.baseX = xFactor * (visibleWidth / 2);
      inst.baseY = inst.slot.sy * (visibleHeight / 2);
      inst.targetScale = scaleFactor;
      inst.group.position.set(inst.baseX, inst.baseY, 0);
      inst.group.scale.setScalar(scaleFactor);
    }
  }

  Promise.all(
    Object.entries(MODEL_PATHS).map(
      ([key, url]) =>
        new Promise((resolve) => {
          loader.load(
            url,
            (gltf) => {
              loadedTemplates[key] = normalizeModel(gltf.scene);
              resolve();
            },
            undefined,
            (err) => {
              console.warn(`Failed to load ${key}:`, err);
              resolve();
            }
          );
        })
    )
  ).then(() => {
    for (const slot of SLOTS) {
      const tpl = loadedTemplates[slot.key];
      if (!tpl) continue;
      const clone = tpl.clone(true);
      const group = new THREE.Group();
      group.add(clone);
      scene.add(group);
      activeInstances.push({
        group,
        slot,
        baseX: 0,
        baseY: 0,
        targetScale: slot.scale,
        broken: false,
        respawnAt: 0,
      });
    }
    updatePositions();
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function pickFruitAt(clientX, clientY) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const visibleGroups = activeInstances.filter((i) => !i.broken).map((i) => i.group);
    const hits = raycaster.intersectObjects(visibleGroups, true);
    if (hits.length === 0) return null;

    let obj = hits[0].object;
    while (obj && obj.parent !== scene) {
      obj = obj.parent;
    }
    return activeInstances.find((i) => i.group === obj) || null;
  }

  window.addEventListener('pointermove', (e) => {
    const hit = pickFruitAt(e.clientX, e.clientY);
    document.body.style.cursor = hit ? 'pointer' : '';
  });

  window.addEventListener('pointerdown', (e) => {
    const hit = pickFruitAt(e.clientX, e.clientY);
    if (hit) {
      breakFruit(hit);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    updatePositions();
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const now = performance.now();

    for (const inst of activeInstances) {
      if (inst.broken && now >= inst.respawnAt) {
        inst.broken = false;
        inst.group.visible = true;
        inst.group.scale.setScalar(0.01);
      }
      if (!inst.broken) {
        const { slot, group, baseY, targetScale } = inst;
        group.rotation.y = t * slot.speedY + slot.phase;
        group.rotation.x = Math.sin(t * 0.7 + slot.phase) * slot.speedX;
        group.position.y = baseY + Math.sin(t * 1.3 + slot.phase) * 0.18;
        const s = group.scale.x + (targetScale - group.scale.x) * Math.min(1, dt * 8);
        group.scale.setScalar(s);
      }
    }

    for (let i = brokenEffects.length - 1; i >= 0; i--) {
      const fx = brokenEffects[i];
      const age = (now - fx.startedAt) / 1000;
      const shrink = Math.max(0, 1 - Math.max(0, age - 1.15) * 1.2);

      for (const h of fx.halves) {
        h.vy -= 5.4 * dt;
        h.mesh.position.x += h.vx * dt;
        h.mesh.position.y += h.vy * dt;
        h.mesh.position.z += h.vz * dt;
        h.mesh.rotation.x += h.rx * dt;
        h.mesh.rotation.y += h.ry * dt;
        h.mesh.rotation.z += h.rz * dt;
        h.mesh.scale.setScalar(fx.baseScale * shrink);
      }

      for (const p of fx.particles) {
        p.vy -= 6.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
        p.mesh.scale.setScalar(p.baseScale * shrink);
      }

      if (age > 2.0) {
        for (const h of fx.halves) scene.remove(h.mesh);
        for (const p of fx.particles) scene.remove(p.mesh);
        brokenEffects.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  animate();
}
