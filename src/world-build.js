/* ═══════════════════════════════════════════════════════════════════════════
   OPEN WORLD BUILDER
   Terrain, roads, forests, settlements, shrines, camps, NPCs and every
   interactable across the 420 × 420 metre world.
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import {
  POI, NPCS, INTERACTABLES, GATHER_NODES, ITEMS, REGIONS, regionAt,
} from './data.js';
import {
  buildTerrain, buildRoads, buildWorldMapCanvas, groundAt, heightAt, WATER_LEVEL, LAKE, FLATS, isClearForScatter,
} from './world-terrain.js';

const TAU = Math.PI * 2;
const rnd = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ── Sprite name plates & glowing mists ─────────────────────────────────── */
function makeLabel(text, { color = '#ffe7bd', size = 15, bg = 'rgba(7,9,18,0.62)', border = 'rgba(233,178,92,0.35)', height = 1.15 } = {}) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = `600 ${size * 2}px Cinzel, Georgia, serif`;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 44;
  c.width = Math.max(64, w); c.height = 72;
  ctx.font = font;
  const g = ctx.createLinearGradient(0, 0, 0, 72);
  g.addColorStop(0, bg); g.addColorStop(1, 'rgba(7,9,18,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(4, 6, c.width - 8, 48, 12); ctx.fill();
  ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, 31);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  spr.scale.set((c.width / 72) * height, height, 1);
  return spr;
}

function makeGlowSprite(addFlame, color, scale) {
  return addFlame(new THREE.Vector3(0, 0, 0), scale, color, 0.6);
}

function addTintMat(color, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.08, emissive, emissiveIntensity });
}

/* ── Instanced vegetation scatter ───────────────────────────────────────── */
function instancedScatter(scene, template, items) {
  if (!items.length || !template) return 0;
  template.updateMatrixWorld(true);
  const meshes = [];
  template.traverse((o) => { if (o.isMesh && o.geometry) meshes.push(o); });
  let count = 0;
  const dummy = new THREE.Object3D();
  for (const mesh of meshes) {
    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = false;
    im.receiveShadow = true;
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.tiltX || 0, it.rot, it.tiltZ || 0);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    scene.add(im);
    count++;
  }
  return count;
}

/* ── Fires, braziers, crystals ──────────────────────────────────────────── */
function addCampfire(ctx, x, z, opts = {}) {
  const { scene, prop, med, nat, addFlame, addFireEmitter } = ctx;
  const g = new THREE.Group();
  const y = groundAt(x, z);
  g.position.set(x, y, z);
  scene.add(g);
  const s = opts.scale || 1;
  const stone = addTintMat(0x4a463e);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * s, 0), stone);
    rock.position.set(Math.cos(a) * 0.72 * s, 0.14 * s, Math.sin(a) * 0.72 * s);
    rock.scale.set(1, 0.75, 1);
    rock.castShadow = true;
    g.add(rock);
  }
  const wood = addTintMat(0x3a2416);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 1.05 * s, 6), wood);
    log.position.set(Math.cos(a) * 0.2 * s, 0.32 * s, Math.sin(a) * 0.2 * s);
    log.rotation.set(0.85, -a, 0.25);
    log.castShadow = true;
    g.add(log);
  }
  const flame = addFlame(new THREE.Vector3(x, y + 0.55 * s, z), 2.0 * s, opts.color || 0xff8a35, 0.86);
  addFireEmitter(x, y + 0.45 * s, z, { rate: 16, life: 0.8, rise: 1.9, spread: 0.3, drift: 0.35 });
  const light = new THREE.PointLight(opts.color || 0xff9440, 24 * s, 12 * s, 2);
  light.position.set(x, y + 1.3 * s, z);
  scene.add(light);
  return { g, flame, light };
}

function addCrystal(ctx, x, y, z, color, scale = 1) {
  const { scene, addFlame } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8, roughness: 0.25, metalness: 0.25, transparent: true, opacity: 0.92 });
  const geo = new THREE.OctahedronGeometry(0.55 * scale, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y + 1.6 * scale, z);
  m.scale.set(0.7, 1.55, 0.7);
  m.castShadow = false;
  scene.add(m);
  addFlame(new THREE.Vector3(x, y + 1.7 * scale, z), 1.7 * scale, color, 0.5);
  return m;
}

function addStone(ctx, x, z, w, h, d, mat, yOff = 0, rot = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, groundAt(x, z) + yOff + h / 2, z);
  m.rotation.y = rot;
  m.castShadow = true; m.receiveShadow = true;
  ctx.scene.add(m);
  return m;
}

function addPillar(ctx, x, z, h = 4, color = 0x6d6a66, broken = false) {
  const mat = addTintMat(color);
  const g = new THREE.Group();
  const y = groundAt(x, z);
  g.position.set(x, y, z);
  ctx.scene.add(g);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.45, 1.25), mat);
  base.position.y = 0.22; g.add(base);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, h, 8), mat);
  shaft.position.y = 0.45 + h / 2; g.add(shaft);
  if (!broken) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.32, 1.1), mat);
    cap.position.y = 0.45 + h + 0.16; g.add(cap);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/* ── Settlement pieces ──────────────────────────────────────────────────── */
function house(ctx, x, z, yaw, w, d, opts = {}) {
  const g = ctx.buildHouse({ x, z, yaw, w, d, twoStory: !!opts.twoStory, doorSlot: opts.doorSlot ?? 0, doorType: opts.doorType || 'Door_1_Flat', seed: opts.seed || 1, banners: !!opts.banners });
  ctx.obstacles.push({ x, z, r: Math.max(w, d) * 0.56 + 0.35 });
  return g;
}

function scatterProps(ctx, list) {
  const { scene, prop } = ctx;
  for (const [name, x, z, rot = 0, s = 1, yOff = 0] of list) {
    const p = prop(name);
    if (!p) continue;
    p.position.set(x, groundAt(x, z) + yOff, z);
    p.rotation.y = rot;
    p.scale.setScalar(s * (p.scale.x || 1));
    p.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(p);
  }
}

function buildDuskhollow(ctx) {
  const { scene, obstacles, buildStall, addFlame } = ctx;
  const cx = 0, cz = 78;
  obstacles.push({ x: cx, z: cz, r: 1.9 });
  addCampfire(ctx, cx, cz, { scale: 1.2, color: 0xffa040 });
  house(ctx, cx, 56.6, 0, 10, 8, { twoStory: true, doorSlot: 2, doorType: 'Door_1_Round', seed: 9, banners: true });
  const ring = [0.62, 1.15, 1.72, 2.38, 2.86, -2.86, -2.38, -1.72, -1.15, -0.62];
  ring.forEach((a, i) => {
    const r = 22.5 + (i % 3) * 1.3;
    const x = cx + Math.sin(a) * r, z = cz - Math.cos(a) * r;
    // Keep the north hall forecourt and the south gate road clear.
    if (Math.abs(a) < 0.3 || Math.abs(Math.abs(a) - Math.PI) < 0.28) return;
    const yaw = Math.atan2(cx - x, cz - z);
    house(ctx, x, z, yaw, i % 2 ? 8 : 6, 6, { seed: i + 2, doorSlot: i % 2, doorType: i % 2 ? 'Door_2_Flat' : 'Door_1_Flat', banners: i % 3 !== 1, twoStory: i === 2 });
    obstacles.push({ x, z, r: 3.8 });
  });
  // Market stalls around the plaza.
  [-0.42, 0.42, 1.45, -1.45, 2.35, -2.35].forEach((a, i) => {
    const r = 11.8;
    const x = cx + Math.sin(a) * r, z = cz - Math.cos(a) * r;
    buildStall({ x, z, yaw: -a + Math.PI, variant: i });
    obstacles.push({ x, z, r: 1.7 });
  });
  scatterProps(ctx, [
    ['Barrel', -18.8, 81.2, 0.4, 1.2], ['Crate_Wooden', -19.6, 79.9, 0.1, 1.2],
    ['WeaponStand', 15.2, 82.2, -0.5, 1.4], ['Anvil', 14.0, 79.2, 0.8, 1.2],
    ['Barrel', 19.4, 74.2, 1.2, 1.2], ['Crate_Wooden', 20.0, 75.4, 0.6, 1.2],
    ['Wagon', 0, 99.5, 1.5, 1.4], ['Bench', 4.4, 73.6, 1.3, 1.4], ['Bench', -4.4, 73.6, -1.3, 1.4],
    ['Bench', 6, 82.4, 2, 1.4], ['Barrel', -9.6, 86.4, 0.3, 1.1], ['Crate_Wooden', -10.6, 87.2, 0.2, 1.1],
    ['Lantern_Wall', 10.6, 74.6, 0, 1.0], ['Banner_1', 12, 66, 0.3, 1.2],
  ]);
  // Town gate at the south road.
  const gz = 103;
  for (const sx of [-4.4, 4.4]) {
    addPillar(ctx, sx, gz, 4.6, 0x77736c);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.5, 0.6), addTintMat(0x38281b));
    beam.position.set(0, groundAt(0, gz) + 5.05, gz);
    beam.castShadow = true; scene.add(beam);
    addFlame(new THREE.Vector3(sx, groundAt(sx, gz) + 5.6, gz), 1.2, 0xffb050, 0.7);
  }
}

function buildMistmere(ctx) {
  const { obstacles, buildStall } = ctx;
  const cx = -44, cz = -52;
  obstacles.push({ x: cx, z: cz, r: 1.5 });
  addCampfire(ctx, cx, cz, { scale: 0.95 });
  const spots = [
    [-53, -57, 0.7, 6, 6], [-34, -55, -0.8, 8, 6], [-55, -45, 1.9, 8, 6], [-33, -42, -2.3, 6, 6],
  ];
  spots.forEach(([x, z, yaw, w, d], i) => { house(ctx, x, z, yaw, w, d, { seed: 31 + i, doorSlot: i % 2, banners: i === 0 }); obstacles.push({ x, z, r: 3.6 }); });
  buildStall({ x: -48, z: -49.5, yaw: 2.2, variant: 2 });
  obstacles.push({ x: -48, z: -49.5, r: 1.6 });
  scatterProps(ctx, [
    ['Barrel', -40.4, -57.8, 0.5, 1.2], ['Crate_Wooden', -41.4, -57.2, 0.2, 1.2],
    ['Bench', -47.8, -55.6, 0.5, 1.3], ['Wagon', -36.5, -61.5, 0.9, 1.4],
    ['Barrel', -51.6, -48.2, 0.1, 1.2],
  ]);
  // A little pier on the lake side.
  const dockMat = addTintMat(0x5a4430);
  for (let i = 0; i < 7; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.0), dockMat);
    const px = -23.5, pz = -61 - i * 1.05;
    plank.position.set(px, groundAt(px, pz) + 0.6, pz);
    plank.castShadow = true; plank.receiveShadow = true;
    ctx.scene.add(plank);
  }
  // Pier sign post
  addFlame(new THREE.Vector3(-22.2, groundAt(-22.2, -63) + 2.0, -63), 0.9, 0xffc070, 0.6);
}

function buildCinderhold(ctx) {
  const { obstacles, buildStall, scene } = ctx;
  const cx = 84, cz = -40;
  obstacles.push({ x: cx, z: cz, r: 1.5 });
  addCampfire(ctx, cx, cz, { scale: 1.0, color: 0xff7a35 });
  const spots = [
    [74.5, -43.8, 1.1, 6, 6], [92.5, -45.2, -0.9, 8, 6], [92.6, -33.2, -2.2, 6, 6], [75.4, -32.4, 2.2, 8, 6],
  ];
  spots.forEach(([x, z, yaw, w, d], i) => { house(ctx, x, z, yaw, w, d, { seed: 51 + i, doorSlot: i % 2, banners: true }); obstacles.push({ x, z, r: 3.6 }); });
  buildStall({ x: 88.6, z: -35.6, yaw: -2.2, variant: 3 });
  obstacles.push({ x: 88.6, z: -35.6, r: 1.6 });
  scatterProps(ctx, [
    ['Anvil', 78.8, -45.8, 0.3, 1.3], ['WeaponStand', 77.2, -47.2, 0.7, 1.4],
    ['Barrel', 80.4, -46.2, 0.2, 1.2], ['Crate_Wooden', 81.4, -45.4, 0.5, 1.2],
  ]);
  // Black-oak palisade along the north side.
  for (let i = 0; i < 16; i++) {
    const a = -0.3 + (i / 15) * 2.5;
    const x = cx + Math.sin(a) * 27, z = cz - Math.cos(a) * 27;
    if (Math.abs(x - 84) < 6 && z > -40) continue;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 3.6, 6), addTintMat(0x2c2119));
    post.position.set(x, groundAt(x, z) + 1.7, z);
    post.rotation.z = (i % 2 ? 1 : -1) * 0.06;
    post.castShadow = true; scene.add(post);
  }
}

function buildHoarfrost(ctx) {
  const { obstacles } = ctx;
  const cx = 84, cz = 86;
  obstacles.push({ x: cx, z: cz, r: 1.5 });
  addCampfire(ctx, cx, cz, { scale: 1.0, color: 0xffa45a });
  const spots = [
    [74.5, 92.5, 1.0, 8, 6], [93.5, 93.2, -1.1, 8, 6], [95.2, 79.4, -2.0, 6, 6],
  ];
  spots.forEach(([x, z, yaw, w, d], i) => { house(ctx, x, z, yaw, w, d, { seed: 71 + i, doorSlot: i % 2, banners: i === 0 }); obstacles.push({ x, z, r: 3.6 }); });
  scatterProps(ctx, [
    ['Bench', 79.2, 91.6, 1.2, 1.3], ['Barrel', 88.8, 95.2, 0.4, 1.2], ['Crate_Wooden', 89.8, 94.4, 0.1, 1.2],
  ]);
}

function buildWayfarersRest(ctx) {
  const { obstacles } = ctx;
  const cx = -88, cz = 86;
  obstacles.push({ x: cx, z: cz, r: 1.5 });
  addCampfire(ctx, cx, cz, { scale: 0.95, color: 0xffa850 });
  const spots = [[-96.5, 91.5, 0.9, 8, 6], [-80.2, 92.8, -1.0, 6, 6]];
  spots.forEach(([x, z, yaw, w, d], i) => { house(ctx, x, z, yaw, w, d, { seed: 91 + i, doorSlot: i % 2, banners: false }); obstacles.push({ x, z, r: 3.6 }); });
  scatterProps(ctx, [
    ['Wagon', -92.4, 80.2, 0.4, 1.4], ['Barrel', -84.2, 80.4, 0.2, 1.2], ['Crate_Wooden', -85.2, 81.2, 0.6, 1.2],
    ['Scroll_1', -90.2, 82.2, 0.3, 1.6, 0.8],
  ]);
}

function buildWarcamp(ctx) {
  const { scene, obstacles } = ctx;
  const cx = 126, cz = -58;
  const wood = addTintMat(0x2b1e16);
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2428, roughness: 0.5, metalness: 0.7 });
  // Palisade ring with a gap toward Cinderhold (west).
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU;
    if (Math.abs(Math.atan2(Math.sin(a + Math.PI), Math.cos(a + Math.PI))) < 0.36) continue;
    const r = 15 + (i % 2) * 0.3;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 3.3, 6), wood);
    p.position.set(x, groundAt(x, z) + 1.55, z);
    p.castShadow = true; scene.add(p);
    obstacles.push({ x, z, r: 0.55 });
  }
  // War banners & tents.
  const tentMat = addTintMat(0x4a2622);
  [[134, -66], [136, -52], [122, -68]].forEach(([x, z], i) => {
    const tent = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3.7, 6), tentMat);
    tent.position.set(x, groundAt(x, z) + 1.8, z);
    tent.rotation.y = i * 0.9; tent.castShadow = true; scene.add(tent);
    obstacles.push({ x, z, r: 2.6 });
  });
  // The iron cage holding Brum.
  const cage = new THREE.Group();
  cage.position.set(118, groundAt(118, -53), -53);
  for (const [bx, bz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.7, 5), iron);
    bar.position.set(bx, 1.35, bz); cage.add(bar);
  }
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 5), iron);
    bar.position.set(i * 0.42, 1.35, 1.1); cage.add(bar);
    const barB = bar.clone(); barB.position.z = -1.1; cage.add(barB);
  }
  for (const y of [0.35, 2.62]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 2.5), iron);
    rim.position.y = y; cage.add(rim);
  }
  cage.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(cage);
  // A great war-drum fire in the centre.
  ctx.addFlame(new THREE.Vector3(cx, groundAt(cx, cz) + 1.2, cz), 2.4, 0xff5a2a, 0.7);
  ctx.addFireEmitter(cx, groundAt(cx, cz) + 0.5, cz, { rate: 16, color: [1.6, 0.45, 0.12] });
}

function buildSunkenShrine(ctx) {
  const { scene } = ctx;
  const x0 = -10, z0 = -106;
  const stone = addTintMat(0x59646c);
  const y = groundAt(x0, z0);
  // Raised dais + altar slab.
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.8, 0.5, 12), stone);
  dais.position.set(x0, y + 0.2, z0); dais.receiveShadow = true; scene.add(dais);
  const altar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.2), addTintMat(0x74828c, 0x1c5866, 0.9));
  altar.position.set(x0, y + 0.9, z0 - 1.2); altar.castShadow = true; scene.add(altar);
  // Ring of pillars.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    addPillar(ctx, x0 + Math.cos(a) * 6.5, z0 + Math.sin(a) * 6.5, 3.8 + (i % 3), 0x5d6a72, i % 3 === 1);
  }
  addCrystal(ctx, x0, y + 0.8, z0 - 1.2, 0x52c8ff, 1.1);
}

function buildFrostspirePeak(ctx) {
  const { scene } = ctx;
  const x0 = 122, z0 = 128;
  const y = groundAt(x0, z0);
  const stone = addTintMat(0x9aa6b2, 0x1a2634, 0.4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    addPillar(ctx, x0 + Math.cos(a) * 3.6, z0 + Math.sin(a) * 3.6, 6.5, 0xaab6c2);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 3.4, 4), addTintMat(0x475a70));
  roof.position.set(x0, y + 9.4, z0); roof.rotation.y = Math.PI / 4; roof.castShadow = true; scene.add(roof);
  // The Silver Bell.
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 1.5, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfd8e2, metalness: 0.9, roughness: 0.22, side: THREE.DoubleSide, emissive: 0x8fb8dd, emissiveIntensity: 0.4 }));
  bell.position.set(x0, y + 6.7, z0); bell.castShadow = true; scene.add(bell);
  addCrystal(ctx, x0 + 2, y + 0.6, z0 + 2.4, 0xaee8ff, 1.2);
  addPillar(ctx, x0, z0 - 4.6, 2.1, 0x8f9aa8);
  addPillar(ctx, x0, z0 + 4.6, 2.1, 0x8f9aa8);
}

function buildConcordCitadel(ctx) {
  const { scene } = ctx;
  const x0 = -132, z0 = 116;
  const y = groundAt(x0, z0);
  const stone = addTintMat(0x666b86, 0x282c50, 0.5);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 18, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x4b4f72, roughness: 0.55, metalness: 0.35, emissive: 0x30346a, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
  dome.position.set(x0, y - 0.1, z0); dome.scale.set(1, 0.72, 1); dome.castShadow = true; scene.add(dome);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    addPillar(ctx, x0 + Math.cos(a) * 10.5, z0 + Math.sin(a) * 10.5, 5.5 + (i % 2) * 2.2, 0x6f7494, i % 3 === 0);
  }
  // The Core — a suspended shard of old light.
  const core = addCrystal(ctx, x0, y + 5.4, z0, 0x9d7bff, 2.2);
  core.userData.spin = true;
  // Three pylons.
  for (const [px, pz] of [[-120, 104], [-147, 108], [-139, 134]]) {
    const py = groundAt(px, pz);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 6.4, 6), addTintMat(0x565b7c, 0x2c2a66, 0.7));
    ob.position.set(px, py + 3.2, pz); ob.castShadow = true; scene.add(ob);
    const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), new THREE.MeshStandardMaterial({ color: 0xc4a8ff, emissive: 0x8f66ff, emissiveIntensity: 1.4, roughness: 0.3 }));
    top.position.set(px, py + 6.9, pz); scene.add(top);
    ctx.addFlame(new THREE.Vector3(px, py + 6.9, pz), 1.7, 0x9a7bff, 0.5);
  }
  // Broken rubble.
  for (let i = 0; i < 10; i++) {
    const a = i * 1.7 + 0.3, r = 12 + (i % 3) * 2.4;
    const rx = x0 + Math.cos(a) * r, rz = z0 + Math.sin(a) * r;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.7 + (i % 3) * 0.4, 0), stone);
    rock.position.set(rx, groundAt(rx, rz) + 0.35, rz); rock.rotation.set(i, i * 2, i * 0.4); rock.castShadow = true; scene.add(rock);
  }
}

function buildAstralSpire(ctx) {
  const { scene, addFlame } = ctx;
  // The gate arch at the mountain pass.
  const gx = 0, gz = -142, gy = groundAt(gx, gz);
  const stone = addTintMat(0x4a4a68, 0x2a2456, 0.6);
  for (const sx of [-4.6, 4.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(2.1, 9.5, 2.1), stone);
    col.position.set(gx + sx, groundAt(gx + sx, gz) + 4.75, gz); col.castShadow = true; scene.add(col);
    addFlame(new THREE.Vector3(gx + sx, groundAt(gx + sx, gz) + 10.3, gz), 2.0, 0x9d7cff, 0.75);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.6, 2.4), stone);
  lintel.position.set(gx, gy + 10.0, gz); lintel.castShadow = true; scene.add(lintel);
  // The Spire itself: a needle of star-metal at the summit.
  const sx = 0, sz = -176, sy = groundAt(sx, sz);
  const spireMat = new THREE.MeshStandardMaterial({ color: 0x3d3a66, roughness: 0.35, metalness: 0.55, emissive: 0x2b1f5e, emissiveIntensity: 0.7 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 10.5, 6, 12), addTintMat(0x3c3a58));
  base.position.set(sx, sy + 3, sz); base.castShadow = true; base.receiveShadow = true; scene.add(base);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 6.2, 36, 8), spireMat);
  tower.position.set(sx, sy + 24, sz); tower.castShadow = true; scene.add(tower);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 8), spireMat);
  crown.position.set(sx, sy + 46.5, sz); scene.add(crown);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const r = 7;
    const ring = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, 1.2), stone);
    ring.position.set(sx + Math.cos(a) * r, sy + 12, sz + Math.sin(a) * r);
    ring.rotation.y = -a; ring.castShadow = true; scene.add(ring);
    addFlame(new THREE.Vector3(sx + Math.cos(a) * r, sy + 19, sz + Math.sin(a) * r), 2.2, 0xb48cff, 0.8);
  }
  // A beacon ring at the top.
  const topGlow = addFlame(new THREE.Vector3(sx, sy + 52, sz), 8.5, 0xc6a4ff, 0.9);
  topGlow.userData.beacon = true;
  // Floating debris shards around the spire.
  for (let i = 0; i < 10; i++) {
    const a = i * 0.8;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.9 + (i % 3) * 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x9c8cff, emissive: 0x6a54d8, emissiveIntensity: 1.0, roughness: 0.3, transparent: true, opacity: 0.85 }));
    shard.position.set(sx + Math.cos(a) * (13 + (i % 4) * 3), sy + 16 + (i % 5) * 5.5, sz + Math.sin(a) * (13 + (i % 4) * 3));
    shard.userData.float = { baseY: shard.position.y, phase: i * 1.3, spin: 0.2 + (i % 3) * 0.1 };
    scene.add(shard);
  }
}

/* ── Interactable & quest-object visuals ────────────────────────────────── */
function buildInteractable(ctx, def) {
  const { scene, prop, obstacles } = ctx;
  const g = new THREE.Group();
  const y = groundAt(def.x, def.z);
  g.position.set(def.x, y + 0.05, def.z);
  scene.add(g);
  let labelY = 2.2;
  const colorByKind = { shrine: 0xffd27d, waystone: 0x7fdcff, camp: 0xff9a45, chest: 0xffd27d, fish: 0x74d6ff, sign: 0xd7c3a2, quest: 0xc09bff };
  let flameColor = colorByKind[def.kind] || 0xffd27d;
  const glow = ctx.addFlame(new THREE.Vector3(0, 0, 0), 0.001, flameColor, 0.5);
  glow.position.set(def.x, y + 1.6, def.z);

  const wood = addTintMat(0x4a3420);
  const stone = addTintMat(0x6c6e78);

  if (def.kind === 'waystone') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.4, 8), stone); base.position.y = 0.2; g.add(base);
    const stoneM = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.0, 0.65), addTintMat(0x555a6c, 0x1c3346, 0.4));
    stoneM.position.y = 1.9; g.add(stoneM);
    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: 0x8fe6ff, emissive: 0x53c8ff, emissiveIntensity: 1.8 }));
    rune.position.y = 3.1; g.add(rune);
    g.userData.spin = rune;
    obstacles.push({ x: def.x, z: def.z, r: 1.0 });
    glow.position.y = y + 3.2; glow.scale.setScalar(1.8);
    labelY = 4.3;
  } else if (def.kind === 'camp') {
    // Campfire handled by addCampfire; marker just holds metadata.
    const fire = addCampfire(ctx, def.x, def.z, { scale: 1.0 });
    g.userData.fire = fire;
    glow.position.y = y + 2.0; glow.scale.setScalar(0.01);
    obstacles.push({ x: def.x, z: def.z, r: 1.1 });
    labelY = 2.4;
  } else if (def.kind === 'chest') {
    const chest = prop('Chest_Armature'); chest.scale.setScalar(1.5); chest.position.y = 0.08; g.add(chest);
    const lid = prop('Chest_Armature'); lid.visible = false; g.userData.openedModel = lid;
    g.userData.chest = chest;
    obstacles.push({ x: def.x, z: def.z, r: 0.9 });
    glow.position.y = y + 1.1; glow.scale.setScalar(1.3);
    labelY = 1.9;
  } else if (def.kind === 'fish') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 6), wood); post.position.set(0.6, 0.9, 0.2); g.add(post);
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd27d, emissive: 0xffb040, emissiveIntensity: 1.2 }));
    bob.position.set(-0.6, 0.25, 1.4); g.add(bob);
    g.userData.spin = bob;
    glow.position.y = y + 0.8; glow.scale.setScalar(1.4);
    labelY = 1.8;
  } else if (def.kind === 'sign') {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.7, 0.16), wood); post.position.y = 0.85; g.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 0.12), addTintMat(0x8a6a3e)); board.position.y = 1.6; board.rotation.x = -0.12; g.add(board);
    glow.position.y = y + 1.8; glow.scale.setScalar(0.01);
    labelY = 2.4;
  } else if (def.kind === 'shrine') {
    const aspect = ctx.ASPECTS[def.aspect];
    const col = aspect?.color || 0xffd27d;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4 + (i % 2) * 0.5, 0.5), stone);
      st.position.set(Math.cos(a) * 2.2, 0.7, Math.sin(a) * 2.2); st.rotation.y = -a; g.add(st);
    }
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.4, 8), addTintMat(0x5a5d70)); dais.position.y = 0.2; g.add(dais);
    addCrystal(ctx, def.x, y + 0.4, def.z, col, 1.15);
    g.userData.shrineColor = col;
    obstacles.push({ x: def.x, z: def.z, r: 1.6 });
    glow.position.y = y + 2.4; glow.scale.setScalar(2.2);
    labelY = 3.6;
  } else if (def.kind === 'quest') {
    const id = def.id;
    if (id.startsWith('blight')) {
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), new THREE.MeshStandardMaterial({ color: 0x3a1a4a, emissive: 0x7a1fa8, emissiveIntensity: 1.5, roughness: 0.4 }));
      orb.position.y = 1.7; g.add(orb); g.userData.spin = orb;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        const root = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 5), addTintMat(0x2a1a24));
        root.position.set(Math.cos(a) * 1.1, 1.0, Math.sin(a) * 1.1); root.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(root);
      }
      flameColor = 0xb44dff; glow.position.y = y + 1.8; glow.scale.setScalar(2.6);
      obstacles.push({ x: def.x, z: def.z, r: 1.2 });
    } else if (id.startsWith('beacon')) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.5, 0.82, 8), addTintMat(0x3d3a3c, 0x3a1a08, 0.5));
      bowl.position.y = 1.25; g.add(bowl);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 1.0, 6), addTintMat(0x343236)); stem.position.y = 0.5; g.add(stem);
      g.userData.beacon = ctx.addFlame(new THREE.Vector3(def.x, y + 2.1, def.z), 1.6, 0xff9a45, 0.0);
      flameColor = 0xff9a45; glow.position.y = y + 2.0; glow.scale.setScalar(0.01);
      obstacles.push({ x: def.x, z: def.z, r: 0.9 });
      labelY = 2.9;
    } else if (id.startsWith('altar') || id === 'ember_vault') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.8, 1.3), stone); slab.position.y = 0.55; g.add(slab);
      addCrystal(ctx, def.x, y + 0.95, def.z, id.includes('frigid') || id.includes('frost') ? 0xaee8ff : id.includes('astral') ? 0xc09bff : 0x62d6ff, 0.8);
      obstacles.push({ x: def.x, z: def.z, r: 1.3 });
      glow.position.y = y + 2.1; glow.scale.setScalar(1.8); labelY = 2.9;
    } else if (id.startsWith('pylon')) {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 5.4, 6), addTintMat(0x565b7c, 0x2c2a66, 0.6));
      ob.position.y = 2.7; g.add(ob);
      const top = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0xc4a8ff, emissive: 0x8f66ff, emissiveIntensity: 1.2 }));
      top.position.y = 5.9; g.add(top); g.userData.spin = top;
      flameColor = 0x9a7bff; glow.position.y = y + 6; glow.scale.setScalar(2.0);
      obstacles.push({ x: def.x, z: def.z, r: 1.0 }); labelY = 6.8;
    } else if (id.startsWith('rift')) {
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x4a1e88, emissive: 0xa45bff, emissiveIntensity: 2.0, roughness: 0.3 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.22, 8, 24), ringMat);
      ring.position.y = 2.6; g.add(ring); g.userData.spin = ring;
      const core = new THREE.Mesh(new THREE.CircleGeometry(1.8, 20), new THREE.MeshBasicMaterial({ color: 0x1c0838, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
      core.position.y = 2.6; g.add(core);
      flameColor = 0xb66bff; glow.position.y = y + 2.6; glow.scale.setScalar(3.4);
      labelY = 5.2;
    } else if (id.startsWith('trial')) {
      const stoneM = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.0, 0.8), addTintMat(0x5b5f74, 0x3c3560, 0.6));
      stoneM.position.y = 1.6; stoneM.rotation.y = (id.charCodeAt(id.length - 1) - 48) * 0.4; g.add(stoneM);
      flameColor = 0xffcf7a; glow.position.y = y + 3.2; glow.scale.setScalar(2.0);
      obstacles.push({ x: def.x, z: def.z, r: 1.0 }); labelY = 4.0;
    } else if (id === 'fairy_ring') {
      const capMat = new THREE.MeshStandardMaterial({ color: 0xd67adf, emissive: 0xb14bd0, emissiveIntensity: 1.0, roughness: 0.6 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.45, 5), addTintMat(0xd8d0c0));
        stem.position.set(Math.cos(a) * 3.4, 0.22, Math.sin(a) * 3.4); g.add(stem);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), capMat);
        cap.position.set(Math.cos(a) * 3.4, 0.56, Math.sin(a) * 3.4); cap.scale.y = 0.55; g.add(cap);
      }
      flameColor = 0xd67adf; glow.position.y = y + 1.2; glow.scale.setScalar(2.6);
    } else if (id === 'brum_cage') {
      // The cage itself is built by the warcamp; this is the quest trigger rune.
      glow.position.y = y + 1.4; glow.scale.setScalar(1.4); labelY = 2.4;
    } else if (id === 'silver_bell') {
      glow.position.y = y + 6.6; glow.scale.setScalar(3.2);
      flameColor = 0xcfe8ff; labelY = 7.8;
    } else if (id === 'spire_gate') {
      glow.position.y = y + 6.5; glow.scale.setScalar(3.6); flameColor = 0xa98aff; labelY = 7.6;
    }
    obstacles.push({ x: def.x, z: def.z, r: 0.7 });
  }

  // A floating diamond marks every interactable from afar.
  const markerMat = new THREE.MeshBasicMaterial({ color: flameColor, transparent: true, opacity: 0.85, toneMapped: false });
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), markerMat);
  marker.position.set(def.x, y + labelY + 0.5, def.z);
  marker.userData.baseY = marker.position.y;
  marker.userData.phase = Math.random() * TAU;
  scene.add(marker);
  g.userData.marker = marker;
  if (def.kind === 'camp' || def.kind === 'sign' || def.kind === 'fish') {
    if (def.kind !== 'camp') {
      const lbl = makeLabel(def.kind === 'fish' ? 'Fishing Spot' : def.label, { size: 12, height: 0.9, color: '#e9e1cf' });
      lbl.position.set(def.x, y + labelY + 1.25, def.z);
      scene.add(lbl);
      g.userData.label = lbl;
    }
  }
  return g;
}

function buildGatherNode(ctx, def) {
  const { scene } = ctx;
  const g = new THREE.Group();
  const y = groundAt(def.x, def.z);
  g.position.set(def.x, y, def.z);
  scene.add(g);
  const look = {
    moonpetal: 0xbfe8ff, ember_root: 0xff8a45, iron_ore: 0xb7b8c4, heartwood: 0xffd27d,
    frost_lotus: 0xaee8ff, star_shard: 0xc09bff, ancient_page: 0xffe9a8,
  }[def.item] || 0xffd27d;
  if (def.item === 'iron_ore') {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), addTintMat(0x50525e, 0x30323c, 0.3));
    r.position.y = 0.32; r.rotation.set(0.4, 0.8, 0.2); r.castShadow = true; g.add(r);
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), addTintMat(0x6a5236, 0x3a2210, 0.3));
    r2.position.set(0.45, 0.22, 0.2); g.add(r2);
  } else if (def.item === 'heartwood') {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 1.3, 7), addTintMat(0x5c3d22, 0x3a1f0c, 0.3));
    log.position.y = 0.36; log.rotation.z = Math.PI / 2 - 0.2; log.castShadow = true; g.add(log);
  } else if (def.item === 'ancient_page') {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.75), new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffd27d, emissiveIntensity: 1.0 }));
    s.position.y = 0.6; s.rotation.x = 0.4; g.add(s);
  } else if (def.item === 'star_shard') {
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0xc9a8ff, emissive: 0x8d5cff, emissiveIntensity: 1.8, roughness: 0.25 }));
    sh.position.y = 0.55; sh.scale.y = 1.6; g.add(sh);
  } else {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 5), addTintMat(0x3f6a3a));
    stem.position.y = 0.25; g.add(stem);
    const bloomMat = new THREE.MeshStandardMaterial({ color: look, emissive: look, emissiveIntensity: 0.9, roughness: 0.5 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), bloomMat);
      petal.position.set(Math.cos(a) * 0.16, 0.56, Math.sin(a) * 0.16); petal.scale.set(1, 0.5, 1); g.add(petal);
    }
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xffd27d, emissiveIntensity: 1.4 }));
    bud.position.y = 0.6; g.add(bud);
  }
  const glow = ctx.addFlame(new THREE.Vector3(0, 0, 0), 0.9, look, 0.42);
  glow.position.set(def.x, y + 0.7, def.z);
  g.userData.glow = glow;
  return g;
}

/* ── NPCs ───────────────────────────────────────────────────────────────── */
function buildNpc(ctx, def) {
  const { scene } = ctx;
  const kind = def.asset === 'Puglin' ? 'puglin' : 'hero';
  const tint = def.tint || [1, 1, 1];
  const { model, mats } = ctx.cloneCharacter(kind, (o, mat) => {
    mat.color.multiply(new THREE.Color(tint[0], tint[1], tint[2]));
  });
  const root = new THREE.Group();
  model.scale.setScalar(def.scale || 1);
  root.add(model);
  const y = groundAt(def.x, def.z);
  root.position.set(def.x, y, def.z);
  root.rotation.y = def.yaw ?? Math.PI;
  scene.add(root);
  const mixer = new THREE.AnimationMixer(model);
  const label = makeLabel(def.name, { size: 13, height: 0.95, color: '#ffedc9' });
  label.position.set(def.x, y + 2.25 * (def.scale || 1) + 0.4, def.z);
  scene.add(label);
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: def.questGiver ? 0xffd27d : 0x8fd8ff, transparent: true, opacity: 0.9, toneMapped: false }));
  marker.position.set(def.x, y + 2.75 * (def.scale || 1) + 0.4, def.z);
  marker.visible = false;
  scene.add(marker);
  return {
    def, root, model, mixer, mats, current: null, currentName: '', label, marker,
    visible: !def.hidden, x: def.x, z: def.z, y, baseYaw: def.yaw ?? Math.PI,
  };
}

/* ── Main builder ───────────────────────────────────────────────────────── */
export function buildOpenWorld(ctx) {
  const { scene, obstacles, nat } = ctx;
  const world = {
    npcs: new Map(), interactables: new Map(), nodes: new Map(),
    mapCanvas: null, water: null, terrain: null, floaters: [],
  };

  const terrain = buildTerrain(scene);
  world.water = terrain.water; world.terrain = terrain.terrain;
  buildRoads(scene, ctx.cobbleTex);
  world.mapCanvas = buildWorldMapCanvas();

  /* Vegetation & rocks — deterministic scatter across every biome. */
  const rand = rnd(20261227);
  const scatterSets = {
    'CommonTree_1': [], 'CommonTree_3': [], 'CommonTree_5': [],
    'Pine_1': [], 'Pine_2': [], 'Pine_3': [],
    'TwistedTree_1': [], 'TwistedTree_2': [], 'DeadTree_1': [],
    'Bush_Common': [], 'Bush_Common_Flowers': [], 'Flower_3_Group': [], 'Flower_4_Group': [],
    'Rock_Medium_1': [], 'Rock_Medium_2': [], 'Rock_Medium_3': [],
    'Mushroom_Common': [], 'Plant_1_Big': [], 'Fern_1': [],
  };
  const push = (name, x, z, s, rot, tilt = 0.05) => {
    scatterSets[name].push({ x, y: heightAt(x, z), z, s, rot, tiltX: (rand() - 0.5) * tilt, tiltZ: (rand() - 0.5) * tilt });
  };
  const regionOf = (x, z) => regionAt(x, z);
  // Dense forest / tree candidates
  for (let i = 0; i < 5200; i++) {
    const x = -198 + rand() * 396, z = -198 + rand() * 396;
    if (!isClearForScatter(x, z, 3.0)) continue;
    const reg = regionOf(x, z);
    const roll = rand();
    const h = heightAt(x, z);
    if (h < WATER_LEVEL + 0.9) continue;
    let placed = false;
    if (reg === 'whisperwood') {
      if (roll < 0.5) { push(['CommonTree_1', 'CommonTree_3', 'CommonTree_5', 'TwistedTree_1', 'TwistedTree_2'][i % 5], x, z, 1.0 + rand() * 0.75, rand() * TAU); placed = true; }
      else if (roll < 0.68) { push(['Bush_Common', 'Fern_1', 'Plant_1_Big', 'Mushroom_Common'][i % 4], x, z, 0.8 + rand() * 0.8, rand() * TAU); placed = true; }
    } else if (reg === 'vale' || reg === 'mere') {
      if (roll < 0.22) { push(['CommonTree_1', 'CommonTree_3', 'CommonTree_5'][i % 3], x, z, 0.85 + rand() * 0.7, rand() * TAU); placed = true; }
      else if (roll < 0.58) { push(['Bush_Common', 'Bush_Common_Flowers', 'Flower_3_Group', 'Flower_4_Group', 'Fern_1', 'Plant_1_Big'][i % 6], x, z, 0.7 + rand() * 0.8, rand() * TAU); placed = true; }
      if (!placed && roll > 0.93) { push(['TwistedTree_1', 'TwistedTree_2'][i % 2], x, z, 0.9 + rand() * 0.5, rand() * TAU); placed = true; }
    } else if (reg === 'frostspire') {
      if (roll < 0.42) { push(['Pine_1', 'Pine_2', 'Pine_3'][i % 3], x, z, 0.95 + rand() * 0.8, rand() * TAU, 0); placed = true; }
      else if (roll < 0.55) { push(['Bush_Common', 'Rock_Medium_1'][i % 2], x, z, 0.8 + rand() * 0.7, rand() * TAU); placed = true; }
    } else if (reg === 'emberfall') {
      if (roll < 0.2) { push(['DeadTree_1', 'DeadTree_1', 'TwistedTree_1'][i % 3], x, z, 0.85 + rand() * 0.65, rand() * TAU); placed = true; }
      else if (roll < 0.36) { push(['Bush_Common', 'Rock_Medium_2'][i % 2], x, z, 0.7 + rand() * 0.6, rand() * TAU); placed = true; }
    } else if (reg === 'starfall') {
      if (roll < 0.2) { push(['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_1'][i % 3], x, z, 0.9 + rand() * 0.7, rand() * TAU); placed = true; }
      else if (roll < 0.4) { push(['Bush_Common_Flowers', 'Flower_4_Group', 'Bush_Common'][i % 3], x, z, 0.75 + rand() * 0.7, rand() * TAU); placed = true; }
    } else if (reg === 'spire') {
      if (roll < 0.14) { push(['DeadTree_1', 'TwistedTree_2'][i % 2], x, z, 0.9 + rand() * 0.6, rand() * TAU); placed = true; }
    }
    if (!placed && rand() < 0.045) push(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'][i % 3], x, z, 0.8 + rand() * 1.5, rand() * TAU);
  }
  let scatterCount = 0;
  for (const [name, items] of Object.entries(scatterSets)) {
    const template = nat(name);
    if (items.length) scatterCount += instancedScatter(scene, template, items);
  }
  world.scatterCount = scatterCount;

  /* Settlements & landmarks. */
  buildDuskhollow(ctx);
  buildMistmere(ctx);
  buildCinderhold(ctx);
  buildHoarfrost(ctx);
  buildWayfarersRest(ctx);
  buildWarcamp(ctx);
  buildSunkenShrine(ctx);
  buildFrostspirePeak(ctx);
  buildConcordCitadel(ctx);
  buildAstralSpire(ctx);

  /* Coastal reeds & lake dressing. */
  for (let i = 0; i < 90; i++) {
    const a = rand() * TAU, r = LAKE.radius - 1 + rand() * 3;
    const x = LAKE.x + Math.cos(a) * r, z = LAKE.z + Math.sin(a) * r;
    if (heightAt(x, z) > WATER_LEVEL + 0.5 || heightAt(x, z) < WATER_LEVEL - 1.6) continue;
    const reed = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.5 + rand() * 1.1, 4), addTintMat(0x4f6a3c));
    reed.position.set(x, Math.max(WATER_LEVEL, heightAt(x, z)) + 0.7, z);
    reed.rotation.z = (rand() - 0.5) * 0.3;
    scene.add(reed);
  }

  /* Interactables. */
  for (const def of INTERACTABLES) {
    world.interactables.set(def.id, buildInteractable(ctx, def));
  }
  /* Gathering nodes. */
  for (const def of GATHER_NODES) {
    world.nodes.set(def.id, buildGatherNode(ctx, def));
  }
  /* NPCs. */
  for (const def of NPCS) {
    const npc = buildNpc(ctx, def);
    world.npcs.set(def.id, npc);
  }

  /* Floating crystals in the world (collectible sparkle + ambience). */
  world.floaters.push(...scene.children.filter((o) => o.userData && o.userData.float));
  return world;
}

export { makeLabel, addCampfire, addCrystal, house, scatterProps };
