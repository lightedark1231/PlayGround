/* ═══════════════════════════════════════════════════════════════════════════
   WORLD TERRAIN — analytic heightfield, biome colouring, roads and world map
   ═══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import {
  POI, LAKE, WATER_LEVEL, WORLD_SIZE, WORLD_HALF, REGIONS, REGION_BY_ID, regionAt, INTERACTABLES,
} from './data.js';

export const smoothstep = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* Flat shelves for settlements, shrines and arenas: [x, z, flatRadius, blend, targetY] */
export const FLATS = [
  [0, 78, 30, 15, 0], [-32, 100, 9, 8, 0.5],
  [-44, -52, 19, 9, 0.5], [-10, -106, 7.5, 6, -0.35],
  [-118, -46, 16, 10, 0.8], [-78, -10, 7, 6, 0.7],
  [84, -40, 17, 10, 1.3], [128, -58, 21, 11, 1.7],
  [84, 86, 19, 10, 2.4], [122, 128, 17, 12, 4.2],
  [-88, 86, 16, 10, 1.7], [-132, 116, 24, 14, 2.2],
  [0, -136, 11, 7, 2.4], [0, -176, 23, 14, 13.5],
  // Dragon shrines and trial stones
  [-130, 14, 6, 5, 1.0], [138, -16, 6, 5, 2.3], [-44, -116, 6, 5, 0.7], [140, 96, 6, 5, 4.4], [-154, 86, 6, 5, 3.3],
  [-124, 22, 5, 5, 1.2], [132, -10, 5, 5, 2.2], [134, 92, 5, 5, 4.2],
  [64, -12, 6, 6, 1.9], [-72, 2, 5, 5, 0.8],
];

/* Plank bridges that override terrain height when walked on. */
export const BRIDGES = [
  { ax: -14, az: -58, bx: -10, bz: -98, width: 4.8, ya: -0.55, yb: -0.35 },
  { ax: -10, az: -112, bx: -4, bz: -132, width: 4.8, ya: -0.35, yb: 2.1 },
];

export const ROADS = [
  // Duskhollow → Mistmere → causeway → Sunken Shrine → Spire Gate → Spire summit
  { pts: [[0, 50], [-4, 32], [-18, 14], [-34, -10], [-44, -38], [-38, -52], [-20, -58], [-14, -58]], width: 3.4 },
  { pts: [[-14, -58], [-10, -98], [-10, -112], [-4, -132], [0, -142], [-6, -150], [-9, -160], [0, -172]], width: 3.0 },
  // Duskhollow → Cinderhold → Warcamp
  { pts: [[14, 60], [34, 40], [48, 14], [60, -16], [72, -34], [84, -40], [102, -50], [116, -55], [128, -58]], width: 3.0 },
  // Crossroads → Whisperwood → Grove → Shrine / Starfall
  { pts: [[-34, -10], [-54, -12], [-78, -10], [-98, -28], [-112, -42], [-118, -46]], width: 2.7 },
  { pts: [[-34, -10], [-48, 12], [-62, 40], [-76, 66], [-88, 86], [-110, 104], [-132, 116]], width: 3.0 },
  // Duskhollow → Hoarfrost → Frostspire Peak
  { pts: [[18, 68], [42, 72], [64, 80], [84, 86], [104, 102], [122, 128]], width: 3.0 },
  // Cinderhold → Hoarfrost
  { pts: [[84, -40], [98, -8], [104, 24], [98, 56], [84, 86]], width: 2.7 },
  // Whisperwood shrine path
  { pts: [[-98, -28], [-112, -8], [-122, 4], [-130, 14]], width: 2.2 },
  // Ember shrine path
  { pts: [[84, -40], [104, -30], [124, -22], [138, -16]], width: 2.2 },
  // Starfall astral shrine path
  { pts: [[-88, 86], [-118, 82], [-140, 82], [-154, 86]], width: 2.2 },
];
const ROAD_FULL = [...ROADS];
const WATER_PTS = [[0, 0]];

// Build segment list for fast distance-to-road queries.
const ROAD_SEGS = [];
for (const road of ROAD_FULL) {
  for (let i = 0; i < road.pts.length - 1; i++) {
    ROAD_SEGS.push({ ax: road.pts[i][0], az: road.pts[i][1], bx: road.pts[i + 1][0], bz: road.pts[i + 1][1], hw: road.width * 0.5 });
  }
}
function segDist2(x, z, s) {
  const dx = s.bx - s.ax, dz = s.bz - s.az;
  const len2 = dx * dx + dz * dz || 1;
  let t = ((x - s.ax) * dx + (z - s.az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = s.ax + dx * t, pz = s.az + dz * t;
  return { d: Math.hypot(x - px, z - pz), t, px, pz };
}
export function distToRoad(x, z) {
  let best = Infinity, hw = 2;
  for (const s of ROAD_SEGS) {
    const r = segDist2(x, z, s);
    if (r.d - s.hw < best) { best = r.d - s.hw; hw = s.hw; }
  }
  return best;
}

const SPIRE_MOUNT = { x: 0, z: -176 };
export function heightAt(x, z) {
  let h = 0.75 * Math.sin(x * 0.033 + 1.2) * Math.cos(z * 0.029 - 0.4)
    + 0.42 * Math.sin(x * 0.071 + z * 0.043 + 2.1)
    + 0.22 * Math.cos(x * 0.11 - z * 0.09);
  const reg = regionAt(x, z);
  if (reg === 'emberfall') h += 0.55;
  else if (reg === 'frostspire') h += 0.8;
  else if (reg === 'starfall') h += 0.65;
  else if (reg === 'whisperwood') h += 0.25;

  // The Spire's mountain: a broad cone with a flattened summit shelf.
  const sd = Math.hypot(x - SPIRE_MOUNT.x, z - SPIRE_MOUNT.z);
  h += 15.2 * Math.exp(-(sd * sd) / (2 * 33 * 33));

  // Lake basin with the shrine island rising out of it.
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  const basin = 1 - smoothstep(LAKE.radius - 13, LAKE.radius + 1, ld);
  h -= 2.9 * basin;
  const isd = Math.hypot(x - POI.sunkenShrine.x, z - POI.sunkenShrine.z);
  h += 2.6 * Math.exp(-(isd * isd) / 260);

  // Border walls of mountain keep the playable world enclosed.
  const edge = Math.max(Math.abs(x), Math.abs(z));
  h += 17 * smoothstep(168, 206, edge) + 8 * smoothstep(188, 208, Math.hypot(x, z));

  for (const [fx, fz, fr, fb, fy] of FLATS) {
    const d = Math.hypot(x - fx, z - fz);
    if (d < fr + fb) {
      const k = 1 - smoothstep(fr, fr + fb, d);
      h = h + (fy - h) * k;
    }
  }
  return h;
}

/** Terrain height including walkable bridge decks. */
export function groundAt(x, z) {
  let h = heightAt(x, z);
  for (const b of BRIDGES) {
    const dx = b.bx - b.ax, dz = b.bz - b.az;
    const len2 = dx * dx + dz * dz;
    const t = ((x - b.ax) * dx + (z - b.az) * dz) / len2;
    if (t < -0.02 || t > 1.02) continue;
    const px = b.ax + dx * Math.max(0, Math.min(1, t)), pz = b.az + dz * Math.max(0, Math.min(1, t));
    const perp = Math.hypot(x - px, z - pz);
    if (perp < b.width * 0.5 + 0.35) {
      const deck = b.ya + (b.yb - b.ya) * Math.max(0, Math.min(1, t)) + 0.06;
      if (deck > h) h = deck;
    }
  }
  return h;
}

export function lakeDepthAt(x, z) {
  const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
  return Math.max(0, WATER_LEVEL - groundAt(x, z));
}

/* ── Terrain mesh + vertex colours ─────────────────────────────────────── */
const PALETTE = {
  vale: { base: [0.29, 0.46, 0.2], alt: [0.42, 0.55, 0.25], rock: [0.38, 0.38, 0.32] },
  whisperwood: { base: [0.15, 0.31, 0.18], alt: [0.22, 0.4, 0.19], rock: [0.26, 0.32, 0.25] },
  mere: { base: [0.22, 0.4, 0.32], alt: [0.36, 0.47, 0.31], rock: [0.34, 0.4, 0.36] },
  emberfall: { base: [0.46, 0.28, 0.2], alt: [0.6, 0.37, 0.22], rock: [0.3, 0.22, 0.2] },
  frostspire: { base: [0.74, 0.82, 0.9], alt: [0.86, 0.92, 0.97], rock: [0.38, 0.44, 0.54] },
  starfall: { base: [0.33, 0.3, 0.52], alt: [0.45, 0.44, 0.64], rock: [0.27, 0.27, 0.4] },
  spire: { base: [0.38, 0.35, 0.52], alt: [0.5, 0.48, 0.64], rock: [0.26, 0.25, 0.38] },
};
const REGION_COLORS = Object.fromEntries(REGIONS.map((r) => [r.id, new THREE.Color(r.color)]));
function regionWeights(x, z) {
  const w = {};
  let sum = 0;
  for (const r of REGIONS) {
    const dx = x - r.center[0], dz = z - r.center[1];
    let k = Math.exp(-(dx * dx + dz * dz) / (2 * 62 * 62));
    if (r.id === 'spire') k *= 1 + 2.4 * smoothstep(-118, -150, z) * (1 - smoothstep(62, 95, Math.abs(x)));
    w[r.id] = k;
    sum += k;
  }
  for (const id of Object.keys(w)) w[id] /= sum || 1;
  return w;
}

export function terrainColorAt(x, z, h, slope) {
  const w = regionWeights(x, z);
  const n1 = 0.5 + 0.5 * Math.sin(x * 0.12 + z * 0.07) * Math.cos(x * 0.05 - z * 0.11);
  const n2 = 0.5 + 0.5 * Math.sin(x * 0.31 - z * 0.19 + 2.0);
  let r = 0, g = 0, b = 0, rr = 0, rg = 0, rb = 0;
  for (const reg of REGIONS) {
    const p = PALETTE[reg.id];
    const wk = w[reg.id];
    const t = smoothstep(0.25, 0.8, n1);
    r += (p.base[0] + (p.alt[0] - p.base[0]) * t) * wk;
    g += (p.base[1] + (p.alt[1] - p.base[1]) * t) * wk;
    b += (p.base[2] + (p.alt[2] - p.base[2]) * t) * wk;
    rr += p.rock[0] * wk; rg += p.rock[1] * wk; rb += p.rock[2] * wk;
  }
  const rockMix = Math.max(smoothstep(0.75, 1.7, slope), smoothstep(1.6, 4.0, h) * 0.55);
  r = r + (rr - r) * rockMix; g = g + (rg - g) * rockMix; b = b + (rb - b) * rockMix;
  const shade = 0.9 + n2 * 0.18;
  r *= shade; g *= shade; b *= shade;
  // Warm/cool variation from region colours (keeps biome identity legible from above).
  let tr = 0, tg = 0, tb = 0;
  for (const reg of REGIONS) {
    const c = REGION_COLORS[reg.id];
    tr += c.r * w[reg.id]; tg += c.g * w[reg.id]; tb += c.b * w[reg.id];
  }
  r = r * 0.85 + tr * 0.15; g = g * 0.85 + tg * 0.15; b = b * 0.85 + tb * 0.15;
  if (h < WATER_LEVEL + 0.15) {
    const d = smoothstep(WATER_LEVEL + 0.15, WATER_LEVEL - 1.4, h);
    r = r * (1 - d) + 0.1 * d; g = g * (1 - d) + 0.26 * d; b = b * (1 - d) + 0.34 * d;
  }
  return [Math.max(0, Math.min(1, r)), Math.max(0, Math.min(1, g)), Math.max(0, Math.min(1, b))];
}

export function buildTerrain(scene) {
  const seg = 156;
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);
    const sx = (heightAt(x + 1.2, z) - heightAt(x - 1.2, z)) / 2.4;
    const sz = (heightAt(x, z + 1.2) - heightAt(x, z - 1.2)) / 2.4;
    const slope = Math.hypot(sx, sz);
    const [r, g, b] = terrainColorAt(x, z, y, slope);
    colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);

  // Lake surface — a gently shimmering disc tucked into the basin.
  const waterGeo = new THREE.CircleGeometry(LAKE.radius + 2, 72);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2b7c92, transparent: true, opacity: 0.82, roughness: 0.18, metalness: 0.45,
    emissive: 0x0d3644, emissiveIntensity: 0.6,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(LAKE.x, WATER_LEVEL, LAKE.z);
  water.receiveShadow = false;
  scene.add(water);
  return { terrain: mesh, water, waterMat };
}

/* ── Roads, plazas and bridges ─────────────────────────────────────────── */
export function buildRoads(scene, cobbleTex) {
  const group = new THREE.Group();
  group.name = 'roads';
  scene.add(group);

  for (const road of ROAD_FULL) {
    // Catmull-Rom-ish densification of each polyline.
    const pts = [];
    for (let i = 0; i < road.pts.length - 1; i++) {
      const a = road.pts[i], b = road.pts[i + 1];
      const c = road.pts[Math.max(0, i - 1)], d = road.pts[Math.min(road.pts.length - 1, i + 2)];
      const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2));
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * a[0]) + (-c[0] + b[0]) * t + (2 * c[0] - 5 * a[0] + 4 * b[0] - d[0]) * t2 + (-c[0] + 3 * a[0] - 3 * b[0] + d[0]) * t3);
        const z = 0.5 * ((2 * a[1]) + (-c[1] + b[1]) * t + (2 * c[1] - 5 * a[1] + 4 * b[1] - d[1]) * t2 + (-c[1] + 3 * a[1] - 3 * b[1] + d[1]) * t3);
        pts.push([x, z]);
      }
    }
    pts.push(road.pts[road.pts.length - 1]);
    const verts = [], cols = [], indices = [];
    const col = new THREE.Color();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      let tx = next[0] - prev[0], tz = next[1] - prev[1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = -tz, nz = tx;
      const hw = road.width * 0.5;
      for (const side of [-1, 1]) {
        const x = p[0] + nx * hw * side, z = p[1] + nz * hw * side;
        const y = groundAt(x, z) + 0.075;
        verts.push(x, y, z);
        const [r, g, b] = terrainColorAt(x, z, heightAt(x, z), 0);
        col.setRGB(r * 0.55 + 0.44, g * 0.55 + 0.4, b * 0.55 + 0.3);
        cols.push(col.r, col.g, col.b);
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Cobbled town plazas.
  const plazas = [
    { x: 0, z: 78, r: 15.5, cobble: true },
    { x: -44, z: -52, r: 9.5, cobble: false },
    { x: 84, z: -40, r: 9.5, cobble: true },
    { x: 84, z: 86, r: 9.5, cobble: false },
    { x: -88, z: 86, r: 8.5, cobble: false },
  ];
  for (const p of plazas) {
    const geo = new THREE.CircleGeometry(p.r, 40);
    geo.rotateX(-Math.PI / 2);
    let mat;
    if (p.cobble && cobbleTex) {
      const tex = cobbleTex.clone();
      tex.needsUpdate = true;
      tex.repeat.set(p.r / 3.2, p.r / 3.2);
      mat = new THREE.MeshStandardMaterial({ map: tex, color: 0xb8ae9e, roughness: 0.95 });
    } else {
      mat = new THREE.MeshStandardMaterial({ color: 0x7c6a55, roughness: 1 });
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(p.x, groundAt(p.x, p.z) + 0.065, p.z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Wooden bridges.
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x6b5137, roughness: 0.92 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.95 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x9c8a68, roughness: 0.9 });
  for (const b of BRIDGES) {
    const dx = b.bx - b.ax, dz = b.bz - b.az;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const bridge = new THREE.Group();
    const steps = Math.ceil(len / 1.6);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = b.ax + dx * t, z = b.az + dz * t;
      const y = b.ya + (b.yb - b.ya) * t + 0.02;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.16, 1.42), plankMat);
      plank.position.set(x, y, z);
      plank.rotation.y = yaw;
      const slope = Math.atan2(b.yb - b.ya, len);
      plank.rotation.x = -slope;
      plank.castShadow = true; plank.receiveShadow = true;
      bridge.add(plank);
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.18), beamMat);
          const px = x + Math.cos(yaw) * side * (b.width * 0.5 - 0.12);
          const pz = z - Math.sin(yaw) * side * (b.width * 0.5 - 0.12);
          post.position.set(px, y + 0.5, pz);
          post.castShadow = true;
          bridge.add(post);
        }
      }
    }
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, len), ropeMat);
      rail.position.set(b.ax + dx * 0.5 + Math.cos(yaw) * side * (b.width * 0.5 - 0.1), (b.ya + b.yb) * 0.5 + 1.0, b.az + dz * 0.5 - Math.sin(yaw) * side * (b.width * 0.5 - 0.1));
      rail.rotation.y = yaw;
      rail.rotation.x = -Math.atan2(b.yb - b.ya, len);
      bridge.add(rail);
    }
    group.add(bridge);
  }
  return group;
}

/* ── World map canvas ──────────────────────────────────────────────────── */
export function buildWorldMapCanvas() {
  const size = 256;
  const hi = 640;
  const low = document.createElement('canvas');
  low.width = low.height = size;
  const lctx = low.getContext('2d');
  const img = lctx.createImageData(size, size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const x = (px / (size - 1) - 0.5) * WORLD_SIZE;
      const z = (py / (size - 1) - 0.5) * WORLD_SIZE;
      const h = heightAt(x, z);
      const sx = (heightAt(x + 2, z) - heightAt(x - 2, z)) / 4;
      const sz = (heightAt(x, z + 2) - heightAt(x, z - 2)) / 4;
      const slope = Math.hypot(sx, sz);
      let [r, g, b] = terrainColorAt(x, z, h, slope);
      if (h < WATER_LEVEL) { r = 0.13; g = 0.35; b = 0.45; }
      // hillshade from north-west
      const light = Math.max(0.55, Math.min(1.25, 1 + (-sx - sz) * 0.28));
      const i = (py * size + px) * 4;
      img.data[i] = Math.min(255, r * light * 255);
      img.data[i + 1] = Math.min(255, g * light * 255);
      img.data[i + 2] = Math.min(255, b * light * 255);
      img.data[i + 3] = 255;
    }
  }
  lctx.putImageData(img, 0, 0);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = hi;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(low, 0, 0, hi, hi);
  const toPx = (x, z) => [((x + WORLD_HALF) / WORLD_SIZE) * hi, ((z + WORLD_HALF) / WORLD_SIZE) * hi];
  // Roads
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const road of ROAD_FULL) {
    ctx.beginPath();
    road.pts.forEach((p, i) => { const [px, py] = toPx(p[0], p[1]); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.strokeStyle = 'rgba(60, 42, 26, 0.55)';
    ctx.lineWidth = Math.max(3, road.width * 1.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 200, 150, 0.82)';
    ctx.lineWidth = Math.max(1.6, road.width * 0.8);
    ctx.stroke();
  }
  // Bridges
  for (const b of BRIDGES) {
    const [ax, ay] = toPx(b.ax, b.az), [bx, by] = toPx(b.bx, b.bz);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
    ctx.strokeStyle = '#d8b47a'; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = '#5d4128'; ctx.lineWidth = 2; ctx.stroke();
  }
  // Settlements & points of interest
  for (const [id, p] of Object.entries(POI)) {
    if (!p.name) continue;
    const [px, py] = toPx(p.x, p.z);
    const isTown = ['duskhollow', 'mistmere', 'cinderhold', 'hoarfrost', 'wayfarer'].includes(id);
    ctx.beginPath();
    ctx.arc(px, py, isTown ? 6.5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isTown ? '#ffe6ad' : 'rgba(245, 228, 196, 0.8)';
    ctx.fill();
    if (isTown) {
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#3b2816'; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#3b2816'; ctx.fill();
    }
  }
  // Shrines
  for (const it of INTERACTABLES) {
    if (it.kind === 'shrine') {
      const [px, py] = toPx(it.x, it.z);
      ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd27d'; ctx.fillRect(-3.5, -3.5, 7, 7); ctx.restore();
    }
  }
  return canvas;
}

/** True if a decoration can be placed at x,z without blocking roads, water or set pieces. */
export function isClearForScatter(x, z, margin = 2.4) {
  if (Math.abs(x) > 198 || Math.abs(z) > 198) return false;
  const h = heightAt(x, z);
  if (h < WATER_LEVEL + 0.55) return false;
  for (const [fx, fz, fr, fb] of FLATS) {
    if (Math.hypot(x - fx, z - fz) < fr + Math.min(3, fb)) return false;
  }
  if (distToRoad(x, z) < margin) return false;
  // keep the bridges clear
  for (const b of BRIDGES) {
    const dx = b.bx - b.ax, dz = b.bz - b.az;
    const t = Math.max(0, Math.min(1, ((x - b.ax) * dx + (z - b.az) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(x - (b.ax + dx * t), z - (b.az + dz * t)) < 4.2) return false;
  }
  return true;
}
