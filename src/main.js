import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import './style.css';

/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE — THE HOLLOW VIGIL
   A cinematic third-person action game built on Quaternius assets.
   ═══════════════════════════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const ARENA_RADIUS = 22.6;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
const fmtScore = (n) => Math.round(n).toLocaleString('en-US');
const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const angleDelta = (from, to) => {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
const rotateToward = (from, to, maxStep) => from + clamp(angleDelta(from, to), -maxStep, maxStep);
const seededRandom = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const ui = {
  app: $('app'),
  canvas: $('scene'),
  loading: $('loading-screen'),
  loadFill: $('load-fill'),
  loadLabel: $('load-label'),
  loadPct: $('load-pct'),
  start: $('start-screen'),
  playBtn: $('play-btn'),
  soundBtn: $('sound-toggle-start'),
  soundLabel: $('start-sound-label'),
  hud: $('hud'),
  waveNum: $('wave-num'),
  waveName: $('wave-name'),
  waveFill: $('wave-fill'),
  enemyCount: $('enemy-count'),
  waveTimer: $('wave-timer'),
  score: $('score'),
  comboBadge: $('combo-badge'),
  comboCount: $('combo-count'),
  pauseBtn: $('pause-btn'),
  bossBar: $('boss-bar'),
  bossFill: $('boss-fill'),
  bossChip: $('boss-chip'),
  hpText: $('hp-text'),
  hpFill: $('hp-fill'),
  hpBar: document.querySelector('.hp-bar'),
  resolveFill: $('resolve-fill'),
  resolveText: $('resolve-text'),
  resolveBar: document.querySelector('.resolve-bar'),
  abilityBar: $('ability-bar'),
  abNova: $('ab-nova'),
  abHeal: $('ab-heal'),
  abDodge: $('ab-dodge'),
  cdNova: $('cd-nova'),
  cdHeal: $('cd-heal'),
  cdDodge: $('cd-dodge'),
  flaskCount: $('flask-count'),
  hint: $('hint-line'),
  worldUi: $('world-ui'),
  banner: $('banner'),
  bannerEyebrow: $('banner-eyebrow'),
  bannerTitle: $('banner-title'),
  bannerSub: $('banner-sub'),
  toast: $('toast'),
  upgrade: $('upgrade-screen'),
  upgradeCopy: $('upgrade-copy'),
  upgradeCards: $('upgrade-cards'),
  pause: $('pause-screen'),
  resumeBtn: $('resume-btn'),
  restartBtn: $('restart-btn'),
  quitBtn: $('quit-btn'),
  end: $('end-screen'),
  endKicker: $('end-kicker'),
  endTitle: $('end-title'),
  endCopy: $('end-copy'),
  statWaves: $('stat-waves'),
  statKills: $('stat-kills'),
  statCombo: $('stat-combo'),
  statScore: $('stat-score'),
  statTime: $('stat-time'),
  highscoreNote: $('highscore-note'),
  highscore: $('end-highscore'),
  againBtn: $('again-btn'),
  titleBtn: $('title-btn'),
  touch: $('touch-controls'),
  dpad: $('dpad'),
  touchFlaskCount: $('touch-flask-count'),
  apkMeta: $('apk-meta'),
  apkDownload: $('apk-download'),
  hurtFlash: $('hurt-flash'),
  healFlash: $('heal-flash'),
};

const IS_TOUCH_HARDWARE = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

/* ─────────────────────────────── AUDIO ─────────────────────────────── */
class SoundEngine {
  constructor() {
    this.enabled = localStorage.getItem('duskblade-sound') !== 'off';
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.ambientStarted = false;
  }
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.62 : 0;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 2);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.2;
      }
      if (!this.ambientStarted) {
        this.ambientStarted = true;
        this.startAmbience();
      }
    } catch (err) {
      console.warn('Audio unavailable', err);
    }
  }
  startAmbience() {
    const ctx = this.ctx;
    const bed = ctx.createGain();
    bed.gain.value = 0.13;
    bed.connect(this.master);
    [55, 82.41, 110, 164.81, 220.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 3 ? 'triangle' : 'sine';
      o.frequency.value = f * (1 + (i % 2 ? 0.002 : -0.001));
      const og = ctx.createGain();
      og.gain.value = [0.4, 0.16, 0.11, 0.035, 0.018][i];
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + i * 0.033;
      const lg = ctx.createGain();
      lg.gain.value = og.gain.value * 0.38;
      lfo.connect(lg);
      lg.connect(og.gain);
      o.connect(og);
      og.connect(bed);
      o.start();
      lfo.start();
    });
    const wind = ctx.createBufferSource();
    wind.buffer = this.noiseBuf;
    wind.loop = true;
    const wf = ctx.createBiquadFilter();
    wf.type = 'bandpass';
    wf.frequency.value = 430;
    wf.Q.value = 0.65;
    const wg = ctx.createGain();
    wg.gain.value = 0.07;
    const wlfo = ctx.createOscillator();
    wlfo.frequency.value = 0.085;
    const wlg = ctx.createGain();
    wlg.gain.value = 0.03;
    wlfo.connect(wlg);
    wlg.connect(wg.gain);
    wind.connect(wf);
    wf.connect(wg);
    wg.connect(this.master);
    wind.start();
    wlfo.start();
    this.ambientBed = bed;
  }
  setEnabled(on) {
    this.enabled = on;
    localStorage.setItem('duskblade-sound', on ? 'on' : 'off');
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(on ? 0.62 : 0, this.ctx.currentTime, 0.06);
    }
    ui.soundBtn.classList.toggle('muted', !on);
    ui.soundBtn.setAttribute('aria-pressed', String(on));
    ui.soundLabel.textContent = on ? 'Sound on' : 'Sound off';
  }
  ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }
  tone(f0, f1, dur, type = 'sine', vol = 0.2, delay = 0, attack = 0.008) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(1, f0), t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.04);
  }
  noise(dur, vol = 0.15, type = 'bandpass', f0 = 1000, f1 = 400, q = 1, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + 0.05);
  }
  swing(step = 0) {
    const base = [780, 900, 620][step] || 800;
    this.noise(0.17, 0.17, 'bandpass', base, base * 0.28, 1.4);
    this.tone(260 - step * 20, 120, 0.1, 'triangle', 0.06);
  }
  heavySwing() {
    this.noise(0.34, 0.24, 'bandpass', 520, 130, 1.1);
    this.tone(150, 62, 0.28, 'sawtooth', 0.09);
  }
  hit(crit = false) {
    this.noise(0.13, 0.28, 'lowpass', 1100, 180, 0.8);
    this.tone(155, 55, 0.16, 'sine', 0.34);
    this.tone(crit ? 880 : 540, crit ? 440 : 260, 0.07, 'square', crit ? 0.11 : 0.06);
    if (crit) this.tone(1320, 660, 0.22, 'triangle', 0.1, 0.02);
  }
  dodge() {
    this.noise(0.24, 0.14, 'bandpass', 420, 1500, 0.9);
    this.tone(180, 90, 0.12, 'sine', 0.05);
  }
  nova() {
    this.tone(95, 34, 0.9, 'sine', 0.5);
    this.noise(0.95, 0.3, 'lowpass', 2600, 120, 0.7);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, f * 1.02, 0.7, 'triangle', 0.085, 0.03 + i * 0.045));
  }
  heal() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, f * 1.01, 0.4, 'sine', 0.11, i * 0.07));
  }
  hurt() {
    this.tone(190, 82, 0.22, 'sawtooth', 0.15);
    this.noise(0.16, 0.16, 'lowpass', 700, 150, 0.8);
  }
  enemyDie() {
    this.noise(0.28, 0.18, 'bandpass', 520, 110, 0.8);
    this.tone(160, 48, 0.32, 'sawtooth', 0.1);
  }
  bossRoar() {
    this.tone(88, 42, 1.1, 'sawtooth', 0.24, 0, 0.05);
    this.tone(132, 58, 0.95, 'sawtooth', 0.15, 0.06, 0.05);
    this.noise(1.15, 0.26, 'lowpass', 620, 110, 0.9, 0.02);
  }
  waveStart(danger = false) {
    if (danger) {
      this.tone(73.4, 69, 1.5, 'sawtooth', 0.18, 0, 0.08);
      this.tone(110, 104, 1.4, 'triangle', 0.12, 0.12, 0.08);
      this.noise(1.2, 0.14, 'lowpass', 420, 140, 0.8, 0.05);
    } else {
      [146.8, 220, 293.7, 440].forEach((f, i) => this.tone(f, f, 1.15, 'triangle', 0.1, i * 0.13, 0.02));
      this.tone(73.4, 73.4, 1.4, 'sine', 0.15, 0, 0.05);
    }
  }
  upgrade() {
    [440, 554.4, 659.3, 880].forEach((f, i) => this.tone(f, f, 0.35, 'triangle', 0.1, i * 0.075));
  }
  uiClick() {
    this.tone(640, 480, 0.06, 'triangle', 0.08);
  }
  victory() {
    [293.7, 370, 440, 587.3, 740, 880].forEach((f, i) => this.tone(f, f, 0.9, 'triangle', 0.105, i * 0.14, 0.02));
    [73.4, 110, 146.8].forEach((f, i) => this.tone(f, f, 2.2, 'sine', 0.11, i * 0.08, 0.1));
  }
  defeat() {
    [293.7, 246.9, 196, 146.8, 110].forEach((f, i) => this.tone(f, f * 0.97, 1.0, 'sawtooth', 0.07, i * 0.2, 0.03));
    this.tone(55, 36, 2.0, 'sine', 0.2, 0, 0.1);
  }
}
const sound = new SoundEngine();
sound.setEnabled(sound.enabled);

/* ─────────────────────────────── RENDERER ─────────────────────────────── */
const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_TOUCH_HARDWARE ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a15);
scene.fog = new THREE.FogExp2(0x0b1022, 0.0115);
const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 360);
camera.position.set(8, 6, 17);

/* ─────────────────────────────── SKY ─────────────────────────────── */
const skyUniforms = { uTime: { value: 0 } };
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(220, 40, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vDir;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zenith = vec3(0.012, 0.022, 0.075);
        vec3 mid = vec3(0.055, 0.085, 0.21);
        vec3 horizon = vec3(0.42, 0.2, 0.14);
        vec3 col = mix(horizon, mid, smoothstep(-0.02, 0.2, h));
        col = mix(col, zenith, smoothstep(0.12, 0.72, h));
        vec3 sunDir = normalize(vec3(-0.28, 0.07, -1.0));
        float sd = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.4, 0.14) * pow(sd, 9.0) * 0.72;
        col += vec3(1.0, 0.66, 0.32) * pow(sd, 65.0) * 0.6;
        vec3 mDir = normalize(vec3(0.48, 0.4, 0.7));
        float md = max(dot(d, mDir), 0.0);
        col += vec3(0.52, 0.66, 1.0) * (smoothstep(0.99952, 0.99978, md) * 1.0 + pow(md, 220.0) * 0.3 + pow(md, 12.0) * 0.07);
        vec3 q = floor(d * 240.0);
        float n = hash(q);
        float star = step(0.9962, n) * smoothstep(0.06, 0.28, h);
        float tw = 0.62 + 0.38 * sin(uTime * 1.7 + n * 120.0);
        col += vec3(0.78, 0.86, 1.0) * star * tw * 1.25;
        float band = sin(d.x * 5.0 + uTime * 0.012) * 0.5 + 0.5;
        col += vec3(0.11, 0.075, 0.13) * smoothstep(0.3, 0.02, abs(h - 0.055)) * band * 0.8;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
);
sky.renderOrder = -10;
scene.add(sky);

/* ─────────────────────────────── LIGHTS ─────────────────────────────── */
const hemi = new THREE.HemisphereLight(0x7f95dc, 0x2c1a12, 1.45);
scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xa9c0ff, 2.35);
moonLight.position.set(17, 27, 13);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(IS_TOUCH_HARDWARE ? 1024 : 2048, IS_TOUCH_HARDWARE ? 1024 : 2048);
moonLight.shadow.camera.left = -31;
moonLight.shadow.camera.right = 31;
moonLight.shadow.camera.top = 31;
moonLight.shadow.camera.bottom = -31;
moonLight.shadow.camera.near = 2;
moonLight.shadow.camera.far = 85;
moonLight.shadow.bias = -0.0005;
moonLight.shadow.normalBias = 0.035;
scene.add(moonLight);
scene.add(moonLight.target);
const sunGlow = new THREE.DirectionalLight(0xff8b4d, 0.72);
sunGlow.position.set(-16, 9, -28);
scene.add(sunGlow);

/* ─────────────────────────────── TEXTURES ─────────────────────────────── */
function makeCobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const rng = seededRandom(912);
  x.fillStyle = '#191b22';
  x.fillRect(0, 0, 512, 512);
  const rows = 8, cols = 8, cw = 512 / cols, ch = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw * 0.5;
    for (let cI = -1; cI < cols + 1; cI++) {
      const px = cI * cw + off + cw * 0.5;
      const py = r * ch + ch * 0.5;
      const baseL = 27 + rng() * 15;
      const hue = 212 + rng() * 24;
      const sat = 9 + rng() * 12;
      for (const gx of [px - 512, px, px + 512]) {
        x.save();
        x.translate(gx, py);
        x.rotate((rng() - 0.5) * 0.12);
        const w = cw - 6, h = ch - 6;
        const r = 6;
        x.beginPath();
        x.roundRect(-w / 2, -h / 2, w, h, r);
        const grd = x.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        grd.addColorStop(0, `hsl(${hue} ${sat}% ${baseL + 8}%)`);
        grd.addColorStop(0.55, `hsl(${hue} ${sat}% ${baseL}%)`);
        grd.addColorStop(1, `hsl(${hue} ${sat}% ${baseL - 9}%)`);
        x.fillStyle = grd;
        x.fill();
        x.lineWidth = 2;
        x.strokeStyle = 'rgba(6,8,14,0.72)';
        x.stroke();
        x.beginPath();
        x.moveTo(-w / 2 + 5, -h / 2 + 4);
        x.lineTo(w / 2 - 6, -h / 2 + 4);
        x.strokeStyle = 'rgba(210,220,255,0.10)';
        x.lineWidth = 1.5;
        x.stroke();
        for (let k = 0; k < 5; k++) {
          x.fillStyle = `rgba(${rng() > 0.5 ? '220,225,245' : '5,6,10'},${0.04 + rng() * 0.07})`;
          x.beginPath();
          x.arc((rng() - 0.5) * w * 0.7, (rng() - 0.5) * h * 0.65, 1 + rng() * 4, 0, TAU);
          x.fill();
        }
        x.restore();
      }
    }
  }
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(8,9,14,${0.15 + rng() * 0.2})`;
    x.lineWidth = 0.8 + rng();
    let px = rng() * 512, py = rng() * 512;
    x.beginPath();
    x.moveTo(px, py);
    for (let k = 0; k < 3; k++) {
      px += (rng() - 0.5) * 36;
      py += (rng() - 0.3) * 30;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return t;
}

function makeGrassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const rng = seededRandom(4471);
  x.fillStyle = '#18251c';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const g = 26 + rng() * 30;
    x.fillStyle = `rgba(${12 + rng() * 18},${g + 12},${16 + rng() * 14},${0.25 + rng() * 0.4})`;
    x.beginPath();
    x.ellipse(rng() * 256, rng() * 256, 1 + rng() * 4, 1 + rng() * 3, rng() * TAU, 0, TAU);
    x.fill();
  }
  for (let i = 0; i < 600; i++) {
    const px = rng() * 256, py = rng() * 256;
    x.strokeStyle = `rgba(${44 + rng() * 30},${72 + rng() * 38},${38 + rng() * 20},${0.18 + rng() * 0.25})`;
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (rng() - 0.5) * 6, py - 3 - rng() * 6);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(32, 32);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return t;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = makeGlowTexture();

/* ─────────────────────────────── GROUND ─────────────────────────────── */
const grassMat = new THREE.MeshStandardMaterial({ map: makeGrassTexture(), color: 0x86958e, roughness: 1, metalness: 0 });
const grass = new THREE.Mesh(new THREE.CircleGeometry(150, 64), grassMat);
grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.04;
grass.receiveShadow = true;
scene.add(grass);

const cobbleTex = makeCobbleTexture();
cobbleTex.repeat.set(8, 8);
const plazaMat = new THREE.MeshStandardMaterial({ map: cobbleTex, bumpMap: cobbleTex, bumpScale: 0.35, color: 0xc9cfe2, roughness: 0.94, metalness: 0.02 });
const plaza = new THREE.Mesh(new THREE.CircleGeometry(24.6, 72), plazaMat);
plaza.rotation.x = -Math.PI / 2;
plaza.position.y = 0.01;
plaza.receiveShadow = true;
scene.add(plaza);

const plazaRim = new THREE.Mesh(
  new THREE.RingGeometry(24.4, 25.1, 72),
  new THREE.MeshStandardMaterial({ color: 0x343641, roughness: 0.96 })
);
plazaRim.rotation.x = -Math.PI / 2;
plazaRim.position.y = 0.025;
plazaRim.receiveShadow = true;
scene.add(plazaRim);

// A flagstone approach leading south toward the square.
for (let i = 0; i < 5; i++) {
  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(3.4 - i * 0.18, 28),
    new THREE.MeshStandardMaterial({ map: cobbleTex, color: 0xb9c0d4, roughness: 0.96 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.005, 26 + i * 3.2);
  pad.receiveShadow = true;
  scene.add(pad);
}

/* ─────────────────────────────── PARTICLES ─────────────────────────────── */
class ParticlePool {
  constructor(capacity, size) {
    this.capacity = capacity;
    this.cursor = 0;
    this.pos = new Float32Array(capacity * 3);
    this.col = new Float32Array(capacity * 3);
    for (let i = 0; i < capacity; i++) this.pos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const mat = new THREE.PointsMaterial({
      size,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.parts = Array.from({ length: capacity }, () => ({
      life: 0, max: 1, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, drag: 0.98,
      c0: [1, 1, 1], c1: [0, 0, 0], damp: 1,
    }));
  }
  spawn(pos, vel, color, life, opts = {}) {
    const p = this.parts[this.cursor];
    this.cursor = (this.cursor + 1) % this.capacity;
    p.life = p.max = life;
    p.vx = vel.x; p.vy = vel.y; p.vz = vel.z;
    p.ax = opts.ax || 0; p.ay = opts.ay || 0; p.az = opts.az || 0;
    p.drag = opts.drag ?? 0.98;
    p.c0 = color;
    p.c1 = opts.endColor || [0, 0, 0];
    const i = this.cursor === 0 ? this.capacity - 1 : this.cursor - 1;
    this.pos[i * 3] = pos.x;
    this.pos[i * 3 + 1] = pos.y;
    this.pos[i * 3 + 2] = pos.z;
    this.col[i * 3] = color[0];
    this.col[i * 3 + 1] = color[1];
    this.col[i * 3 + 2] = color[2];
    return p;
  }
  update(dt) {
    if (dt <= 0) return;
    const pos = this.pos, col = this.col;
    for (let i = 0; i < this.capacity; i++) {
      const p = this.parts[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        pos[i * 3 + 1] = -999;
        col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0;
        continue;
      }
      const d = Math.pow(p.drag, dt * 60);
      p.vx = p.vx * d + p.ax * dt;
      p.vy = p.vy * d + p.ay * dt;
      p.vz = p.vz * d + p.az * dt;
      pos[i * 3] += p.vx * dt;
      pos[i * 3 + 1] += p.vy * dt;
      pos[i * 3 + 2] += p.vz * dt;
      const k = 1 - p.life / p.max;
      const fade = Math.pow(1 - k, 1.25);
      col[i * 3] = lerp(p.c0[0], p.c1[0], k) * fade;
      col[i * 3 + 1] = lerp(p.c0[1], p.c1[1], k) * fade;
      col[i * 3 + 2] = lerp(p.c0[2], p.c1[2], k) * fade;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
const combatFx = new ParticlePool(620, 0.36);
const fireFx = new ParticlePool(520, 0.5);
const C_EMBER = [1.6, 0.55, 0.12], C_GOLD = [1.8, 1.15, 0.45], C_WHITE = [2.0, 1.8, 1.4];
const C_RED = [1.7, 0.22, 0.12], C_PURPLE = [0.85, 0.3, 1.6], C_GREEN = [0.35, 1.4, 0.45], C_DARKFIRE = [1.2, 0.12, 0.06];

/* ─────────────────────────────── ASSET LOADING ─────────────────────────────── */
const ASSET_FILES = ['medieval', 'nature', 'props', 'hero', 'Imp', 'Puglin', 'orc', 'ual1', 'ual2'];
const assets = {};
const animClips = {};
const loadLabels = [
  'Raising the timber frames…', 'Coaxing the old forest…', 'Setting the watchfires…',
  'Waking the ranger…', 'Calling the imps…', 'Rousing the puglins…', 'Waking the orcs…',
  'Teaching steel to sing…', 'Binding the Hollow King…',
];
function loadAssets() {
  const loader = new GLTFLoader();
  let loaded = 0;
  ui.loadFill.style.width = '3%';
  const update = () => {
    loaded++;
    const pct = Math.round((loaded / ASSET_FILES.length) * 100);
    ui.loadFill.style.width = pct + '%';
    ui.loadPct.textContent = pct + '%';
    ui.loadLabel.textContent = loadLabels[Math.min(loaded, loadLabels.length - 1)];
  };
  return Promise.all(
    ASSET_FILES.map((name) => new Promise((resolve, reject) => {
      loader.load(`./assets/${name}.glb`, (gltf) => {
        assets[name] = gltf;
        if (name === 'ual1' || name === 'ual2') {
          gltf.animations.forEach((clip) => { animClips[clip.name] = clip; });
        }
        update();
        resolve();
      }, undefined, (err) => reject(new Error(`Failed to load ${name}.glb: ${err?.message || err}`)));
    }))
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   WORLD BUILDING
   ═══════════════════════════════════════════════════════════════════════════ */
const W = {
  medieval: {}, nature: {}, props: {},
  fireEmitters: [], flameSprites: [], fireLights: [], fogs: [],
  worldTime: 0, emberAcc: 0,
};
const obstacles = [{ x: 0, z: 0, r: 2.25 }];
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3e3d47, roughness: 0.95, metalness: 0.02 });
const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x23242d, roughness: 0.92 });
const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c1d25, roughness: 0.55, metalness: 0.7 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x2d1c11, roughness: 0.9 });
const warmGlowMat = new THREE.MeshBasicMaterial({ color: 0xffb15a });
const fireGeoCache = new THREE.SphereGeometry(1, 8, 6);

function indexTemplates() {
  assets.medieval.scene.children.forEach((c, i) => {
    if (c.name && !W.medieval[c.name]) W.medieval[c.name] = c;
    if (!c.name) c.name = `medieval_${i}`;
  });
  assets.medieval.scene.traverse((o) => {
    if (o.isMesh && o.name && !W.medieval[o.name]) W.medieval[o.name] = o;
  });
  assets.nature.scene.children.forEach((c, i) => {
    if (c.name && !W.nature[c.name]) W.nature[c.name] = c;
    if (!c.name) c.name = `nature_${i}`;
  });
  assets.nature.scene.traverse((o) => {
    if (o.isMesh && o.name && !W.nature[o.name]) W.nature[o.name] = o;
  });
  assets.props.scene.children.forEach((c, i) => {
    if (c.name && !W.props[c.name]) W.props[c.name] = c;
    if (!c.name) c.name = `prop_${i}`;
  });
  // Make the village windows glow with hearth-light.
  const seen = new Set();
  assets.medieval.scene.traverse((o) => {
    if (o.isMesh && o.material && !seen.has(o.material.uuid)) {
      seen.add(o.material.uuid);
      const m = o.material;
      if (/WindowGlass/i.test(m.name || '')) {
        m.color = new THREE.Color(0x2a1a10);
        m.emissive = new THREE.Color(0xff8f3c);
        m.emissiveIntensity = 1.9;
        m.roughness = 0.35;
        m.metalness = 0.1;
      }
      m.envMapIntensity = 0.4;
    }
  });
}

function med(name) {
  const src = W.medieval[name];
  if (!src) { console.warn('Missing medieval piece:', name); return new THREE.Group(); }
  return src.clone(true);
}
function nat(name) {
  const src = W.nature[name];
  if (!src) { console.warn('Missing nature piece:', name); return new THREE.Group(); }
  return src.clone(true);
}
function prop(name) {
  const src = W.props[name];
  if (!src) { console.warn('Missing prop piece:', name); return new THREE.Group(); }
  return src.clone(true);
}
function setShadows(obj, cast, receive) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
}
function addFlame(pos, scale = 1, color = 0xff7d2e, opacity = 0.72) {
  const mat = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const sp = new THREE.Sprite(mat);
  sp.position.copy(pos);
  sp.scale.setScalar(1.25 * scale);
  sp.userData = { baseScale: 1.25 * scale, phase: W.flameSprites.length * 1.7, baseOpacity: opacity };
  scene.add(sp);
  W.flameSprites.push(sp);
  return sp;
}
function addFireEmitter(x, y, z, opts = {}) {
  W.fireEmitters.push({
    x, y, z,
    rate: opts.rate ?? 16,
    acc: Math.random(),
    color: opts.color || C_EMBER,
    endColor: opts.endColor || [0.55, 0.05, 0.01],
    life: opts.life ?? 0.75,
    rise: opts.rise ?? 1.7,
    spread: opts.spread ?? 0.28,
    drift: opts.drift ?? 0.35,
    size: opts.size ?? 0.5,
    upAccel: opts.upAccel ?? 0.8,
  });
}

function buildCentralFire() {
  const g = new THREE.Group();
  scene.add(g);
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.22, 10), stoneMat);
  dais.position.y = 0.11;
  dais.receiveShadow = true;
  g.add(dais);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.16, 10), darkStoneMat);
  inner.position.y = 0.28;
  g.add(inner);
  // ring of rough stones
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    const rock = nat(i % 2 ? 'Rock_Medium_2' : 'Rock_Medium_1');
    const s = 0.2 + (i % 3) * 0.035;
    rock.scale.setScalar(s);
    rock.position.set(Math.cos(a) * 1.12, 0.26, Math.sin(a) * 1.12);
    rock.rotation.y = a * 2.3;
    setShadows(rock, false, true);
    g.add(rock);
  }
  // charred logs
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 1.7, 6), woodMat);
    log.position.set(Math.cos(a) * 0.38, 0.62, Math.sin(a) * 0.38);
    log.rotation.set(0, -a, 1.0 + (i % 2) * 0.12);
    log.castShadow = true;
    g.add(log);
  }
  for (let i = 0; i < 4; i++) {
    const coal = new THREE.Mesh(fireGeoCache, new THREE.MeshBasicMaterial({ color: 0xff7b24, toneMapped: false }));
    coal.scale.setScalar(0.28 + i * 0.035);
    coal.position.set(Math.cos(i * 1.7) * 0.3, 0.44, Math.sin(i * 1.7) * 0.3);
    g.add(coal);
    W.fogs.push({ mesh: coal, base: coal.scale.x, phase: i * 1.3 });
  }
  addFlame(new THREE.Vector3(0, 1.15, 0), 3.5, 0xff7d2a, 0.78);
  addFlame(new THREE.Vector3(0, 0.9, 0), 2.2, 0xffc35c, 0.7);
  addFireEmitter(0, 0.65, 0, { rate: 34, life: 0.95, rise: 2.1, spread: 0.42, drift: 0.5 });
  addFireEmitter(0, 0.8, 0, { rate: 15, color: C_GOLD, endColor: [0.7, 0.12, 0.02], life: 0.65, rise: 2.6, spread: 0.25, drift: 0.3 });
  addFireEmitter(0, 1.0, 0, { rate: 5, color: [1.6, 0.75, 0.25], endColor: [0.5, 0.08, 0.02], life: 2.4, rise: 3.2, spread: 0.35, drift: 0.9, upAccel: 0.4 });
  const light = new THREE.PointLight(0xff8136, 190, 38, 1.9);
  light.position.set(0, 2.4, 0);
  scene.add(light);
  W.fireLights.push({ light, base: 190, phase: 0.3 });
}

function buildBrazier(angle, radius = 8.6) {
  const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.7, 0.22, 8), stoneMat);
  base.position.y = 0.98;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.95, 8), darkStoneMat);
  shaft.position.y = 0.45;
  shaft.castShadow = true;
  g.add(shaft);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.32, 0.34, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x1b1c24, roughness: 0.5, metalness: 0.72, side: THREE.DoubleSide }));
  bowl.position.y = 1.25;
  bowl.castShadow = true;
  g.add(bowl);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 6, 16), ironMat);
  rim.position.y = 1.42;
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const coals = new THREE.Mesh(fireGeoCache, new THREE.MeshBasicMaterial({ color: 0xff7a24, toneMapped: false }));
  coals.scale.set(0.42, 0.13, 0.42);
  coals.position.y = 1.3;
  g.add(coals);
  addFlame(new THREE.Vector3(x, 1.75, z), 1.8, 0xff8230, 0.72);
  addFireEmitter(x, 1.42, z, { rate: 15, life: 0.7, rise: 1.5, spread: 0.24, drift: 0.28 });
  const light = new THREE.PointLight(0xff7d32, 58, 19, 2);
  light.position.set(x, 2.05, z);
  scene.add(light);
  W.fireLights.push({ light, base: 58, phase: angle * 3.1 });
  obstacles.push({ x, z, r: 0.72 });
}

function buildHouse({ angle, radius, w, d, twoStory = false, doorSlot = 0, doorType = 'Door_1_Flat', seed = 1, banners = true }) {
  const rng = seededRandom(seed * 7717 + 13);
  const g = new THREE.Group();
  const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
  g.position.set(x, 0, z);
  g.rotation.y = -angle;
  scene.add(g);

  const wallH = 3.12;
  const stories = twoStory ? 2 : 1;
  const topY = wallH * stories;
  const frontSegs = w / 2;
  const sideSegs = d / 2;
  const frontPieces = ['Wall_Plaster_Window_Wide_Flat', 'Wall_Plaster_WoodGrid', 'Wall_Plaster_Straight', 'Wall_Plaster_Window_Thin_Round'];
  const sidePieces = ['Wall_Plaster_Window_Wide_Round', 'Wall_Plaster_WoodGrid', 'Wall_Plaster_Straight', 'Wall_Plaster_Straight'];

  // stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.38, d + 0.45), stoneMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  g.add(plinth);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), new THREE.MeshStandardMaterial({ color: 0x2a2019, roughness: 1 }));
  floor.position.y = 0.26;
  floor.receiveShadow = true;
  g.add(floor);

  for (let s = 0; s < stories; s++) {
    const by = s * wallH;
    for (let i = 0; i < frontSegs; i++) {
      const px = -w / 2 + 1 + i * 2;
      // front (+z)
      let name = frontPieces[(i + s + seed) % frontPieces.length];
      const isDoor = s === 0 && doorSlot === i;
      if (isDoor) name = 'Wall_Plaster_Door_Flat';
      if (s === 0 && !isDoor && i === doorSlot + 1) name = 'Wall_Plaster_Window_Wide_Flat';
      const fw = med(name);
      fw.position.set(px, by, d / 2);
      fw.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
      g.add(fw);
      if (isDoor) {
        const door = med(doorType);
        door.position.set(px - 1, 0, d / 2 + 0.055);
        g.add(door);
      }
      // back (-z)
      const bn = s === 1 || rng() > 0.35 ? frontPieces[(i + seed + s + 2) % frontPieces.length] : 'Wall_Plaster_Straight';
      const bw = med(bn);
      bw.position.set(px, by, -d / 2);
      bw.rotation.y = Math.PI;
      bw.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
      g.add(bw);
    }
    for (let j = 0; j < sideSegs; j++) {
      const pz = -d / 2 + 1 + j * 2;
      const ls = med(sidePieces[(j + s + seed) % sidePieces.length]);
      ls.position.set(-w / 2, by, pz);
      ls.rotation.y = -Math.PI / 2;
      ls.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
      g.add(ls);
      const rs = med(sidePieces[(j + s + seed + 1) % sidePieces.length]);
      rs.position.set(w / 2, by, pz);
      rs.rotation.y = Math.PI / 2;
      rs.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
      g.add(rs);
    }
    // timber corner posts and sill beams
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, wallH, 0.22), woodMat);
      post.position.set(sx * (w / 2), by + wallH / 2, sz * (d / 2));
      post.castShadow = true;
      g.add(post);
    }
    for (const sy of [by + 0.11, by + wallH - 0.11]) {
      const beamF = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.22, 0.2), woodMat);
      beamF.position.set(0, sy, d / 2 + 0.02);
      g.add(beamF);
      const beamB = beamF.clone();
      beamB.position.z = -d / 2 - 0.02;
      g.add(beamB);
      for (const sx of [-1, 1]) {
        const beamS = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, d + 0.25), woodMat);
        beamS.position.set(sx * (w / 2 + 0.02), sy, 0);
        g.add(beamS);
      }
    }
    // diagonal timber braces on the upper corners of the facade
    if (s === 0) {
      for (const sx of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), woodMat);
        brace.position.set(sx * (w / 2 - 0.58), by + 1.62, d / 2 + 0.04);
        brace.rotation.z = sx * -0.62;
        g.add(brace);
      }
    }
  }

  // roof
  const roofName = w <= 6 ? 'Roof_RoundTiles_6x6' : 'Roof_RoundTiles_8x8';
  const roof = med(roofName);
  const roofBaseX = w <= 6 ? 7.92 : 9.92;
  const roofBaseZ = w <= 6 ? 7.58 : 9.72;
  roof.position.set(0, topY + 0.02, 0);
  roof.scale.set((w + 1.3) / roofBaseX, 0.85, (d + 1.3) / roofBaseZ);
  roof.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  g.add(roof);
  const chimney = med('Prop_Chimney');
  chimney.position.set(w * 0.24, topY + 2.6, -d * 0.16);
  chimney.scale.setScalar(1.15);
  g.add(chimney);
  // rising chimney smoke
  const smokeWorld = new THREE.Vector3(w * 0.24, topY + 6.05, -d * 0.16).applyAxisAngle(new THREE.Vector3(0, 1, 0), -angle).add(g.position);
  W.fireEmitters.push({
    x: smokeWorld.x, y: smokeWorld.y, z: smokeWorld.z, rate: 1.6, acc: rng(), color: [0.22, 0.2, 0.24], endColor: [0.05, 0.06, 0.08],
    life: 4.2, rise: 0.95, spread: 0.25, drift: 0.7, size: 0.7, upAccel: 0.1, smoke: true,
  });

  // wall torches + banners on the front
  const torchXs = [-w / 2 + 0.55, w / 2 - 0.55];
  torchXs.forEach((tx, i) => {
    const torch = prop('Torch_Metal');
    torch.position.set(tx, 2.65, d / 2 + 0.06);
    torch.scale.setScalar(1.35);
    g.add(torch);
    g.updateMatrixWorld(true);
    const fp = new THREE.Vector3(tx, 3.2, d / 2 + 0.52).applyMatrix4(g.matrixWorld);
    addFlame(fp, 1.05, 0xff8a38, 0.75);
    if (!twoStory && i === 0) addFireEmitter(fp.x, fp.y, fp.z, { rate: 6, life: 0.55, rise: 1.0, spread: 0.12, drift: 0.18 });
  });
  if (banners) {
    const bannerPositions = twoStory ? [-w / 2 + 1.3, w / 2 - 1.3] : [w / 2 - 1.25];
    bannerPositions.forEach((bx, i) => {
      const bn = prop(i % 2 ? 'Banner_2' : 'Banner_1');
      bn.position.set(bx, twoStory ? 4.75 : 2.38, d / 2 + 0.14);
      bn.scale.setScalar(twoStory ? 0.95 : 0.82);
      g.add(bn);
    });
  }
  // vines on some facades
  if (seed % 3 === 0) {
    const vine = med('Prop_Vine5');
    vine.position.set(-w / 2 + 0.3, 2.55, d / 2 + 0.08);
    vine.scale.setScalar(0.95);
    g.add(vine);
  }
  // warm doorway glow sprite
  const doorX = -w / 2 + 1 + doorSlot * 2;
  addFlame(new THREE.Vector3(doorX, 1.45, d / 2 + 0.4).applyMatrix4(g.matrixWorld), 1.8, 0xffa24c, 0.24);
  return g;
}

function buildMainHall() {
  const g = buildHouse({ angle: 0, radius: 36.2, w: 10, d: 8, twoStory: true, doorSlot: 2, doorType: 'Door_1_Round', seed: 9, banners: true });
  // flanking stone steps
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(4.4 - i * 0.5, 0.17, 1.25 - i * 0.2), stoneMat);
    step.position.set(0, 0.42 - i * 0.17, 4.45 + i * 0.5);
    step.receiveShadow = true;
    g.add(step);
  }
  // second-story corner lanterns
  for (const sx of [-1, 1]) {
    const lamp = prop('Lantern_Wall');
    lamp.position.set(sx * (5 + 0.18), 4.65, 2.2);
    lamp.rotation.y = sx * -Math.PI / 2;
    lamp.scale.setScalar(1.0);
    g.add(lamp);
  }
  return g;
}

function buildStall(angle, radius, variant = 0) {
  const g = new THREE.Group();
  const x = Math.sin(angle) * radius, z = -Math.cos(angle) * radius;
  g.position.set(x, 0, z);
  g.rotation.y = -angle;
  scene.add(g);
  const stall = prop('Stall_Empty');
  stall.scale.setScalar(1.35);
  stall.position.y = 0;
  g.add(stall);
  const cart = prop('Stall_Cart_Empty');
  cart.scale.setScalar(1.25);
  cart.position.set(1.55, 0, 0.25);
  cart.rotation.y = -0.25;
  g.add(cart);
  // awning posts + cloth
  for (const sx of [-1.25, 1.25]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.75, 6), woodMat);
    post.position.set(sx, 1.37, 0.5);
    post.castShadow = true;
    g.add(post);
  }
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.06, 1.65),
    new THREE.MeshStandardMaterial({ color: variant % 2 ? 0x5a2420 : 0x24314a, roughness: 0.95 })
  );
  cloth.position.set(0, 2.22, 0.05);
  cloth.rotation.x = 0.17;
  cloth.castShadow = true;
  g.add(cloth);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.065, 0.32), new THREE.MeshStandardMaterial({ color: 0xb4894d, roughness: 0.9 }));
  stripe.position.set(0, 2.235, 0.05);
  stripe.rotation.x = 0.17;
  g.add(stripe);
  // goods on the counter
  const goods = ['Potion_1', 'Pouch_Large', 'Scroll_1', 'Coin_Pile', 'Pot_1', 'CandleStick'];
  for (let i = 0; i < 4 + (variant % 2); i++) {
    const it = prop(goods[(i + variant * 2) % goods.length]);
    it.position.set(-0.95 + i * 0.52, 1.34, 0.15 + ((i * 37) % 3) * 0.08);
    const base = it.scale.x || 1;
    it.scale.setScalar(base * (it.name === 'Pouch_Large' || it.name === 'Potion_1' ? 2.2 : 1.3));
    it.rotation.y = i * 1.3;
    g.add(it);
  }
  // lanterns hanging from the awning
  for (const sx of [-1.02, 1.02]) {
    const lan = prop('Lantern_Wall');
    lan.position.set(sx, 1.72, 0.56);
    lan.scale.setScalar(0.7);
    g.add(lan);
    g.updateMatrixWorld(true);
    const wp = new THREE.Vector3(sx, 1.42, 1.14).applyMatrix4(g.matrixWorld);
    addFlame(wp, 0.7, 0xffb04a, 0.68);
  }
  // clutter around the stall
  const barrel = prop('Barrel');
  barrel.position.set(-1.6, 0, -0.1);
  barrel.rotation.y = angle * 3;
  g.add(barrel);
  const crate = prop('Crate_Wooden');
  crate.position.set(-2.05, 0, 0.65);
  crate.rotation.y = 0.4;
  g.add(crate);
  setShadows(g, true, true);
  return g;
}

function buildSquareAndWorld() {
  indexTemplates();
  buildCentralFire();
  [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4].forEach((a) => buildBrazier(a, 8.7));

  buildMainHall();
  const houseSpots = [
    { angle: 0.67, radius: 36.5, w: 8, d: 6, seed: 2 },
    { angle: -0.67, radius: 36.0, w: 8, d: 6, seed: 5 },
    { angle: 1.34, radius: 35.5, w: 6, d: 6, seed: 3 },
    { angle: -1.34, radius: 35.8, w: 8, d: 6, seed: 7 },
    { angle: 2.0, radius: 35.0, w: 8, d: 6, seed: 4 },
    { angle: -2.0, radius: 35.2, w: 6, d: 6, seed: 8 },
    { angle: 2.66, radius: 35.0, w: 6, d: 6, seed: 6 },
    { angle: -2.66, radius: 35.0, w: 8, d: 6, seed: 11 },
    { angle: Math.PI, radius: 36.5, w: 8, d: 6, seed: 13 },
  ];
  houseSpots.forEach((h, i) => buildHouse({ ...h, doorSlot: i % 2, doorType: i % 2 ? 'Door_2_Flat' : 'Door_1_Flat', banners: i % 3 !== 2 }));

  // Market stalls ring the edge of the square.
  [-0.34, 0.99, 1.68, -1.67, -0.99, 2.35, -2.33].forEach((a, i) => buildStall(a, 21.9, i));

  // Loose props at the perimeter for lived-in detail.
  const perimeter = [
    ['Barrel', -0.17, 19.5, 0.8], ['Crate_Wooden', -0.2, 19.0, 0.1], ['WeaponStand', 0.16, 19.75, -0.3],
    ['Anvil', -0.15, 18.8, 2.2], ['Whetstone', -0.12, 19.2, -0.5], ['Table_Large', 0.3, 19.8, 0.2],
    ['Cauldron', 2.9, 19.6, 0.3], ['Barrel', 2.93, 19.1, 1.2], ['Chair_1', 2.86, 20.1, 0.8],
    ['Crate_Wooden', -2.9, 19.9, 0.6], ['Barrel', -2.86, 20.4, 0.2], ['Bucket_Wooden_1', -2.92, 19.4, 0],
    ['Banner_1', 1.7, 20.9, 0.1], ['Banner_2', -1.7, 20.9, -0.4],
  ];
  perimeter.forEach(([name, angle, r, rot]) => {
    const o = prop(name);
    o.position.set(Math.sin(angle) * r, name.startsWith('Banner') ? 2.4 : 0, -Math.cos(angle) * r);
    o.rotation.y = -angle + rot;
    if (name === 'Banner_1' || name === 'Banner_2') o.scale.setScalar(1.15);
    setShadows(o, true, true);
    scene.add(o);
  });
  // Banner poles for the freestanding banners
  [1.7, -1.7].forEach((a) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.6, 7), woodMat);
    pole.position.set(Math.sin(a) * 20.9, 1.8, -Math.cos(a) * 20.9);
    pole.rotation.z = 0.05;
    pole.castShadow = true;
    scene.add(pole);
  });

  // ── nature: forest ring, scattered shrubs, rocks, flowers ──
  const rng = seededRandom(20261227);
  const trees = ['Pine_1', 'Pine_2', 'Pine_3', 'CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5', 'Pine_1', 'Pine_2', 'CommonTree_2', 'CommonTree_4'];
  for (let i = 0; i < 62; i++) {
    const a = (i / 62) * TAU + (rng() - 0.5) * 0.09;
    const r = 46 + rng() * 28;
    const t = nat(trees[i % trees.length]);
    const s = 1.15 + rng() * 0.75;
    t.position.set(Math.sin(a) * r, -0.02, -Math.cos(a) * r);
    t.scale.setScalar(s);
    t.rotation.y = rng() * TAU;
    setShadows(t, false, false);
    scene.add(t);
  }
  const twisted = [-0.38, 0.42, 1.08, -1.14, 2.4, -2.45, Math.PI];
  twisted.forEach((a, i) => {
    const t = nat(['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3'][i % 3]);
    const r = 45 + (i % 3) * 4;
    t.position.set(Math.sin(a) * r, -0.05, -Math.cos(a) * r);
    t.scale.setScalar(0.85 + (i % 2) * 0.18);
    t.rotation.y = a + 0.7;
    setShadows(t, false, false);
    scene.add(t);
  });

  // inner ring: low foliage and rocks between plaza rim and houses
  const low = ['Bush_Common', 'Bush_Common_Flowers', 'Fern_1', 'Grass_Wispy_Tall', 'Grass_Common_Tall', 'Flower_3_Group', 'Plant_1_Big', 'Clover_2', 'Plant_1'];
  for (let i = 0; i < 74; i++) {
    const a = rng() * TAU;
    const r = 25.0 + rng() * 6.6;
    const name = low[(rng() * low.length) | 0];
    const o = nat(name);
    const s = 0.7 + rng() * 0.65;
    o.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    o.scale.setScalar(s);
    o.rotation.y = rng() * TAU;
    setShadows(o, false, false);
    scene.add(o);
  }
  for (let i = 0; i < 16; i++) {
    const a = rng() * TAU;
    const r = 25.3 + rng() * 5.2;
    const o = nat('Rock_Medium_' + (1 + ((rng() * 3) | 0)));
    o.position.set(Math.sin(a) * r, -0.03, -Math.cos(a) * r);
    o.scale.setScalar(0.35 + rng() * 0.5);
    o.rotation.y = rng() * TAU;
    setShadows(o, true, true);
    scene.add(o);
  }
  // grass tufts creeping over the plaza rim
  for (let i = 0; i < 28; i++) {
    const a = rng() * TAU;
    const r = 23.4 + rng() * 1.5;
    const o = nat(rng() > 0.5 ? 'Grass_Common_Short' : 'Grass_Wispy_Short');
    o.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
    o.scale.setScalar(0.55 + rng() * 0.45);
    o.rotation.y = rng() * TAU;
    scene.add(o);
  }
  // stepping stones outside the southern approach
  for (let i = 0; i < 11; i++) {
    const o = nat('RockPath_Round_Small_' + (1 + (i % 3)));
    o.position.set((rng() - 0.5) * 4.2, 0.01, 31 + i * 1.9 + rng());
    o.rotation.y = rng() * TAU;
    o.scale.setScalar(1.2 + rng() * 0.5);
    scene.add(o);
  }
  // distant shrine lights along the approach
  for (const sx of [-4.2, 4.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.4, 7), woodMat);
    post.position.set(sx, 1.2, 28.5);
    scene.add(post);
    const flamePos = new THREE.Vector3(sx, 2.65, 28.5);
    addFlame(flamePos, 1.4, 0xffa24c, 0.7);
    addFireEmitter(flamePos.x, flamePos.y, flamePos.z, { rate: 8, life: 0.6, rise: 1.0, spread: 0.1, drift: 0.15 });
  }
}

/* ─────────────────────────────── WORLD FX ─────────────────────────────── */
const effects = [];
const floaters = [];
let bannerTimer = 0, toastTimer = 0;

function spawnArc(pos, yaw, range, arc, color = 0xffb04d, dur = 0.26, height = 1.12, reverse = false) {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y + height, pos.z);
  group.rotation.y = yaw;
  const mk = (inner, outer, col, opacity) => {
    const geo = new THREE.RingGeometry(inner, outer, 30, 1, -arc / 2, arc);
    geo.rotateX(-Math.PI / 2);
    geo.rotateY(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    return mat;
  };
  const mats = [mk(0.28, 1, color, 0.85), mk(0.74, 1, 0xfff0cf, 0.9)];
  group.scale.set(range * 0.72, 1, range * 0.72);
  scene.add(group);
  effects.push({ type: 'arc', group, mats, t: 0, dur, range, dir: reverse ? -1 : 1, baseYaw: yaw });
}
function spawnRing(pos, radius, color = 0xffc66e, dur = 0.55, thickness = 0.14, y = 0.08) {
  const geo = new THREE.RingGeometry(1 - thickness, 1, 56);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos.x, y, pos.z);
  mesh.scale.setScalar(radius * 0.1);
  scene.add(mesh);
  effects.push({ type: 'ring', mesh, mat, t: 0, dur, radius });
}
function spawnTelegraph(x, z, radius, dur, color = 0xff4d2e) {
  const group = new THREE.Group();
  group.position.set(x, 0.07, z);
  group.scale.setScalar(radius);
  const discGeo = new THREE.CircleGeometry(1, 48);
  discGeo.rotateX(-Math.PI / 2);
  const discMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const disc = new THREE.Mesh(discGeo, discMat);
  group.add(disc);
  const ringGeo = new THREE.RingGeometry(0.93, 1, 56);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  group.add(ring);
  const innerGeo = new THREE.RingGeometry(0.42, 0.47, 40);
  innerGeo.rotateX(-Math.PI / 2);
  const inner = new THREE.Mesh(innerGeo, ringMat);
  group.add(inner);
  scene.add(group);
  effects.push({ type: 'telegraph', group, mats: [discMat, ringMat], t: 0, dur, radius });
  return group;
}
function spawnPortal(x, z, dur = 0.95, color = 0x8f45ff) {
  const group = new THREE.Group();
  group.position.set(x, 0.06, z);
  const discGeo = new THREE.CircleGeometry(1, 36);
  discGeo.rotateX(-Math.PI / 2);
  const discMat = new THREE.MeshBasicMaterial({ color: 0x12061f, transparent: true, opacity: 0.82, depthWrite: false });
  const disc = new THREE.Mesh(discGeo, discMat);
  group.add(disc);
  const ringGeo = new THREE.RingGeometry(0.72, 1, 40);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.02;
  group.add(ring);
  const ring2 = new THREE.Mesh(ringGeo, ringMat.clone());
  ring2.material.color.set(0xff5a8a);
  ring2.scale.setScalar(0.62);
  ring2.position.y = 0.03;
  group.add(ring2);
  // swirling spikes
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 5), ringMat);
    const a = (i / 6) * TAU;
    spike.position.set(Math.cos(a) * 0.95, 0.35, Math.sin(a) * 0.95);
    spike.rotation.z = Math.cos(a) * 0.3;
    spike.rotation.x = Math.sin(a) * 0.3;
    group.add(spike);
  }
  group.scale.setScalar(0.1);
  scene.add(group);
  effects.push({ type: 'portal', group, mats: [discMat, ringMat, ring2.material], t: 0, dur, rings: [ring, ring2] });
}
function spawnBurst(pos, count, color, speed = 5, opts = {}) {
  const c = new THREE.Color().setRGB(color[0], color[1], color[2]);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const el = Math.random() * Math.PI * 0.7 - 0.1;
    const sp = speed * (0.35 + Math.random() * 0.8);
    const v = new THREE.Vector3(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + (opts.up || 1.2), Math.sin(a) * Math.cos(el) * sp);
    combatFx.spawn(
      new THREE.Vector3(pos.x + rand(-0.2, 0.2), pos.y + rand(-0.2, 0.3), pos.z + rand(-0.2, 0.2)),
      v, opts.colors ? pick(opts.colors) : color,
      (opts.life || 0.55) * (0.55 + Math.random() * 0.8),
      { ay: opts.ay ?? -8, drag: opts.drag ?? 0.965, endColor: opts.endColor || [0.35, 0.05, 0.01] }
    );
  }
}
function clearEffects() {
  for (const e of effects) {
    scene.remove(e.group || e.mesh);
    if (e.group) e.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== undefined) { if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose()); else o.material.dispose(); } });
    if (e.mesh) { e.mesh.geometry.dispose(); e.mat.dispose(); }
  }
  effects.length = 0;
}
function updateEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t += dt;
    const k = clamp(e.t / e.dur, 0, 1);
    if (e.type === 'arc') {
      const s = e.range * lerp(0.72, 1.08, easeOut(k));
      e.group.scale.set(s, 1, s);
      e.group.rotation.y = e.baseYaw + (e.dir * (k - 0.5) * 0.8);
      const op = Math.pow(1 - k, 1.5);
      e.mats[0].opacity = 0.85 * op;
      e.mats[1].opacity = 0.9 * op;
    } else if (e.type === 'ring') {
      e.mesh.scale.setScalar(e.radius * lerp(0.12, 1, easeOut(k)));
      e.mat.opacity = Math.pow(1 - k, 1.2) * 0.95;
    } else if (e.type === 'telegraph') {
      const pulse = 0.5 + 0.5 * Math.sin(e.t * 18);
      e.mats[0].opacity = 0.12 + 0.1 * pulse + k * 0.1;
      e.mats[1].opacity = 0.65 + 0.3 * pulse;
      e.group.rotation.y += dt * 0.35;
    } else if (e.type === 'portal') {
      const grow = easeOut(clamp(k / 0.35, 0, 1));
      const fade = k > 0.72 ? 1 - (k - 0.72) / 0.28 : 1;
      e.group.scale.setScalar((0.15 + 0.85 * grow) * 1.75 * (0.65 + 0.35 * fade));
      e.group.rotation.y += dt * (2.6 + k * 5);
      e.mats[0].opacity = 0.8 * fade;
      e.mats[1].opacity = 0.95 * fade;
      e.mats[2].opacity = 0.85 * fade;
      if (Math.random() < dt * 26) {
        const p = e.group.position;
        combatFx.spawn(
          new THREE.Vector3(p.x + rand(-1.2, 1.2), 0.1, p.z + rand(-1.2, 1.2)),
          new THREE.Vector3(rand(-0.4, 0.4), rand(1.6, 3.6), rand(-0.4, 0.4)),
          pick([C_PURPLE, [1.2, 0.25, 0.5], [0.5, 0.2, 1.2]]), rand(0.5, 1.0), { ay: 1.2, drag: 0.96, endColor: [0.1, 0.0, 0.15] }
        );
      }
    }
    if (e.t >= e.dur) {
      if (e.group) {
        scene.remove(e.group);
        e.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
        e.mats.forEach((m) => m.dispose());
      } else if (e.mesh) {
        scene.remove(e.mesh);
        e.mesh.geometry.dispose();
        e.mat.dispose();
      }
      effects.splice(i, 1);
    }
  }
}

function projectToScreen(x, y, z) {
  _v3.set(x, y, z).project(camera);
  return { x: (_v3.x * 0.5 + 0.5) * window.innerWidth, y: (-_v3.y * 0.5 + 0.5) * window.innerHeight, vis: _v3.z > -1 && _v3.z < 1 && Math.abs(_v3.x) < 1.25 && Math.abs(_v3.y) < 1.3 };
}
const _v3 = new THREE.Vector3(), _v3b = new THREE.Vector3();

function floatText(pos, text, cls = '') {
  const el = document.createElement('div');
  el.className = 'dmg ' + cls;
  el.textContent = text;
  ui.worldUi.appendChild(el);
  floaters.push({
    el, x: pos.x + rand(-0.35, 0.35), y: pos.y + rand(0.1, 0.35), z: pos.z + rand(-0.2, 0.2),
    t: 0, dur: 0.9, dx: rand(-26, 26), lift: cls.includes('crit') ? 82 : 60,
  });
  if (floaters.length > 38) {
    const old = floaters.shift();
    old.el.remove();
  }
}
function updateFloaters(dt) {
  const w = window.innerWidth, h = window.innerHeight;
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t += dt;
    const k = f.t / f.dur;
    if (k >= 1) { f.el.remove(); floaters.splice(i, 1); continue; }
    _v3.set(f.x, f.y, f.z).project(camera);
    const sx = (_v3.x * 0.5 + 0.5) * w, sy = (-_v3.y * 0.5 + 0.5) * h;
    const pop = k < 0.14 ? lerp(1.35, 1, k / 0.14) : 1;
    f.el.style.transform = `translate3d(${(sx + f.dx * easeOut(k)).toFixed(1)}px, ${(sy - f.lift * easeOut(k)).toFixed(1)}px, 0) scale(${pop.toFixed(2)})`;
    f.el.style.opacity = String(1 - Math.pow(k, 2.2));
  }
}
function clearFloaters() {
  floaters.forEach((f) => f.el.remove());
  floaters.length = 0;
}

function showBanner(eyebrow, title, sub, type = '') {
  ui.bannerEyebrow.textContent = eyebrow;
  ui.bannerTitle.textContent = title;
  ui.bannerSub.textContent = sub;
  ui.banner.className = 'banner ' + type;
  void ui.banner.offsetWidth;
  ui.banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => ui.banner.classList.remove('show'), 3200);
}
function showToast(text, dur = 2200) {
  ui.toast.textContent = text;
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), dur);
}

/* ═══════════════════════════════════════════════════════════════════════════
   CHARACTERS & ANIMATION
   ═══════════════════════════════════════════════════════════════════════════ */
const CHARACTER_ASSET = { hero: 'hero', imp: 'Imp', puglin: 'Puglin', orc: 'orc', boss: 'orc' };
function cloneCharacter(kind, materialTweak) {
  const source = assets[CHARACTER_ASSET[kind] || kind].scene;
  const model = cloneSkeleton(source);
  const mats = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    if (Array.isArray(o.material)) {
      o.material = o.material.map((m) => m.clone());
      o.material.forEach((m) => mats.push(m));
    } else if (o.material) {
      o.material = o.material.clone();
      mats.push(o.material);
    }
    if (materialTweak) materialTweak(o, o.material);
  });
  return { model, mats };
}

function playAction(actor, name, opts = {}) {
  const clip = animClips[name];
  if (!clip) { console.warn('Missing animation clip', name); return null; }
  const loop = opts.loop !== false;
  const fade = opts.fade ?? 0.16;
  const timeScale = opts.timeScale ?? 1;
  const force = opts.force ?? false;
  if (!force && actor.currentName === name && loop && actor.current) {
    actor.current.timeScale = timeScale;
    return actor.current;
  }
  const next = actor.mixer.clipAction(clip);
  next.reset();
  next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  next.clampWhenFinished = !loop;
  next.timeScale = timeScale;
  next.enabled = true;
  next.setEffectiveTimeScale(timeScale);
  next.setEffectiveWeight(1);
  next.play();
  if (actor.current && actor.current !== next && fade > 0) {
    next.crossFadeFrom(actor.current, fade, true);
  }
  actor.current = next;
  actor.currentName = name;
  return next;
}

function updateMatFlash(e, dt) {
  if (e.flash <= 0) return;
  e.flash = Math.max(0, e.flash - dt * 6.5);
  for (const b of e.matBases) {
    b.m.emissive.copy(b.e).lerp(FLASH_COLOR, e.flash);
    b.m.emissiveIntensity = lerp(b.i, 3.4, e.flash);
  }
}
const FLASH_COLOR = new THREE.Color(0xffe3c2);

/* ═══════════════════════════════════════════════════════════════════════════
   GAME DATA
   ═══════════════════════════════════════════════════════════════════════════ */
const ENEMY_TYPES = {
  imp: {
    label: 'IMP', hp: 42, speed: 5.0, damage: 7, range: 1.75, windup: 0.34, recover: 0.44, cooldown: 0.9,
    radius: 0.55, height: 1.75, scale: 1.0, moveClip: 'Sprint_Loop', moveSpeed: 1.45, idleClip: 'Idle_Loop',
    attackClip: 'Punch_Jab', attackClipDur: 0.87, score: 55, resolve: 16, staggerResist: false, weapon: null,
    tint: null,
  },
  puglin: {
    label: 'PUGLIN', hp: 78, speed: 3.35, damage: 11, range: 2.05, windup: 0.5, recover: 0.55, cooldown: 1.2,
    radius: 0.68, height: 1.25, scale: 1.22, moveClip: 'Walk_Loop', moveSpeed: 1.8, idleClip: 'Idle_Loop',
    attackClip: 'Melee_Hook', attackClipDur: 0.47, score: 95, resolve: 22, staggerResist: false, weapon: null,
    tint: null,
  },
  orc: {
    label: 'ORC REAVER', hp: 165, speed: 2.5, damage: 18, range: 2.7, windup: 0.72, recover: 0.8, cooldown: 1.65,
    radius: 0.92, height: 1.98, scale: 1.05, moveClip: 'Walk_Loop', moveSpeed: 1.55, idleClip: 'Idle_Loop',
    attackClip: 'OverhandThrow', attackClipDur: 1.33, score: 180, resolve: 34, staggerResist: true, weapon: 'axe',
    tint: null,
  },
  boss: {
    label: 'GROM, THE HOLLOW KING', hp: 1150, speed: 2.15, damage: 26, range: 3.7, windup: 0.9, recover: 0.8, cooldown: 2.2,
    radius: 1.42, height: 3.45, scale: 1.62, moveClip: 'Walk_Loop', moveSpeed: 1.35, idleClip: 'Idle_Loop',
    attackClip: 'Sword_Dash', attackClipDur: 1.57, score: 2500, resolve: 80, staggerResist: true, weapon: 'bossAxe',
    tint: 'boss',
  },
};

const WAVES = [
  {
    num: 'WAVE I', name: 'ASH ON THE WIND', sub: 'They come with the embers.',
    spawns: [['imp', 0.1], ['imp', 0.6], ['puglin', 1.1], ['imp', 1.65], ['imp', 2.1], ['puglin', 2.65]],
  },
  {
    num: 'WAVE II', name: 'THE PACK DESCENDS', sub: 'Teeth in the dark. Steel in the light.',
    spawns: [['imp', 0.1], ['imp', 0.5], ['puglin', 0.9], ['imp', 1.4], ['puglin', 1.8], ['orc', 2.3], ['imp', 2.8], ['puglin', 3.2], ['orc', 3.8]],
  },
  {
    num: 'WAVE III', name: 'RITE OF THE HOLLOW', sub: 'The roots remember every name.',
    spawns: [['puglin', 0.1], ['imp', 0.45], ['imp', 0.8], ['puglin', 1.15], ['orc', 1.55], ['imp', 2.0], ['puglin', 2.35], ['orc', 2.75], ['imp', 3.1], ['puglin', 3.55]],
  },
  {
    num: 'WAVE IV', name: 'THE LAST LIGHT', sub: 'Hold the fire. Hold the line.',
    spawns: [['imp', 0.1], ['puglin', 0.45], ['imp', 0.85], ['orc', 1.2], ['puglin', 1.6], ['imp', 1.95], ['puglin', 2.35], ['orc', 2.75, true], ['imp', 3.2], ['puglin', 3.55], ['orc', 4.0]],
  },
  {
    num: 'WAVE V', name: 'THE HOLLOW KING', sub: 'Sovereign of the Hidden Root.', danger: true,
    spawns: [['boss', 1.0]],
  },
];

const BOONS = [
  { id: 'emberEdge', name: 'Ember Edge', rarity: 'rare', max: 4, desc: '+20% light attack damage.', icon: '<path d="M5 19 19 5M13 5h6v6M8 11l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'wolfsblood', name: 'Wolfsblood', rarity: 'rare', max: 3, desc: '+20 maximum health and restore 20 health.', icon: '<path d="M12 20s-7-4.2-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.8-7 10-7 10Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'secondWind', name: 'Second Wind', rarity: 'epic', max: 2, desc: '+1 Ember Flask capacity and refill one flask.', icon: '<path d="M10 3h4v3l3 5v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-7l3-5V3ZM7 13h10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'sunforge', name: 'Sunforge', rarity: 'epic', max: 3, desc: '+30% Sunburst damage and +15% blast radius.', icon: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
  { id: 'quickstep', name: 'Quickstep', rarity: 'rare', max: 3, desc: '-22% evade cooldown. Evading through foes deals 18 damage.', icon: '<path d="M4 12c3-5 8-7 14-6l-3-3h6v6l-3-2c-5-1-8 1-10 5M20 12c-3 5-8 7-14 6l3 3H3v-6l3 2c5 1 8-1 10-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'leech', name: 'Thirsting Edge', rarity: 'epic', max: 3, desc: 'Light attacks restore 2 health on hit.', icon: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'rendingFury', name: 'Rending Fury', rarity: 'legendary', max: 3, desc: '+25% Heavy Rend damage and a wider arc.', icon: '<path d="M4 20 18 4M11 3h8v8M4 20l4-1M4 20l1-4M8 12l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'fleetfoot', name: 'Fleetfoot', rarity: 'rare', max: 3, desc: '+9% movement speed.', icon: '<path d="M5 18h8l3-6 3-2-1-4-4 3-2-4-2 5-5 4v4Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'aegis', name: 'Vigil Aegis', rarity: 'epic', max: 3, desc: '-14% damage taken and +15 maximum health.', icon: '<path d="M12 3 19 6v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'wildfire', name: 'Wildfire', rarity: 'legendary', max: 3, desc: 'Attacks ignite foes for 5 damage per second over 3 seconds.', icon: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4 0-6 1-9Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'comboMaster', name: 'Tempo of Blades', rarity: 'epic', max: 3, desc: 'Each combo hit adds +5% damage, up to +30%.', icon: '<path d="M4 12h4l2-5 4 10 2-5h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'emberHarvest', name: 'Ember Harvest', rarity: 'rare', max: 3, desc: '+25% Resolve gained. Kills restore 5 health.', icon: '<path d="M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
];

/* ═══════════════════════════════════════════════════════════════════════════
   RUN STATE
   ═══════════════════════════════════════════════════════════════════════════ */
let state = 'loading';
let pausedFrom = 'playing';
let touchMode = IS_TOUCH_HARDWARE;
let pointerLocked = false;
let intentionalUnlock = false;
let lastPauseAt = 0;
let runToken = 0;
let audioStarted = false;

let waveIndex = 0;
let waveElapsed = 0;
let waveTotal = 0;
let waveKilled = 0;
let spawnQueue = [];
let enemies = [];
let schedules = [];
let boons = {};
let boonChoices = [];
let player = null;
let playerStats = null;
const run = { score: 0, kills: 0, combo: 0, bestCombo: 0, time: 0 };
let comboTimer = 0;
let hitstop = 0;
let shakeTrauma = 0;
let titleT = 0;
let upgradeFlash = 0;

function getBaseStats() {
  const b = (k) => boons[k] || 0;
  return {
    maxHp: 100 + 20 * b('wolfsblood') + 15 * b('aegis'),
    speed: 6.2 * (1 + 0.09 * b('fleetfoot')),
    lightMult: 1 + 0.2 * b('emberEdge'),
    heavyMult: 1 + 0.25 * b('rendingFury'),
    novaMult: 1 + 0.3 * b('sunforge'),
    novaRadius: 7.0 * (1 + 0.15 * b('sunforge')),
    flaskMax: 3 + b('secondWind'),
    healAmount: 45,
    dodgeCd: 0.95 * (1 - 0.22 * b('quickstep')),
    dodgeDmg: 18 * b('quickstep'),
    damageMult: 1 - Math.min(0.45, 0.14 * b('aegis')),
    healOnHit: 2 * b('leech'),
    healOnKill: 5 * b('emberHarvest'),
    burnDps: 5 * b('wildfire'),
    comboMaster: b('comboMaster'),
    resolveMult: 1 + 0.25 * b('emberHarvest'),
    heavyArc: 2.15 + 0.14 * b('rendingFury'),
    heavyRange: 4.7 + 0.12 * b('rendingFury'),
  };
}

function setupPlayer() {
  const { model, mats } = cloneCharacter('hero');
  const root = new THREE.Group();
  root.add(model);
  scene.add(root);
  const mixer = new THREE.AnimationMixer(model);
  // The ranger's blade, carried in the right hand.
  const hand = model.getObjectByName('hand_r');
  if (hand) {
    const sword = prop('Sword_Bronze');
    sword.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.material = o.material.clone();
        o.material.color = new THREE.Color(0xc9d0e6);
        o.material.metalness = 0.75;
        o.material.roughness = 0.32;
      }
    });
    sword.scale.setScalar(0.84);
    sword.position.set(0, 0.03, 0);
    sword.rotation.set(0, 0, 0.0);
    hand.add(sword);
  }
  const matBases = mats.map((m) => ({ m, e: m.emissive.clone(), i: m.emissiveIntensity }));
  player = {
    root, model, mixer, mats, matBases, current: null, currentName: '',
    yaw: Math.PI, hp: 100, resolve: 42, flasks: 3, action: null, pending: null,
    invuln: 0, dodgeCd: 0, healCd: 0, heavyCd: 0, dead: false, hurtT: 0, flash: 0,
    moveX: 0, moveZ: 0, lastFloor: null, speedNow: 0, moving: false, deathT: 0,
    dodgeHitIds: new Set(), novaReadyNotified: false,
  };
}

function removeEnemyObject(e) {
  if (e.el) { e.el.remove(); e.el = null; }
  if (e.nameEl) { e.nameEl.remove(); e.nameEl = null; }
  scene.remove(e.root);
  e.root.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { if (m && m.dispose) m.dispose(); });
    }
  });
}
function clearEnemies() {
  enemies.forEach((e) => removeEnemyObject(e));
  enemies = [];
}
function clearSchedules() { schedules = []; }
function schedule(delay, fn) {
  schedules.push({ t: delay, fn, token: runToken });
}
function updateSchedules(dt) {
  if (!schedules.length) return;
  const due = [];
  for (const s of schedules) {
    s.t -= dt;
    if (s.t <= 0) due.push(s);
  }
  schedules = schedules.filter((s) => s.t > 0);
  for (const s of due) if (s.token === runToken) s.fn();
}

function resetRun() {
  runToken++;
  clearSchedules();
  clearEnemies();
  clearEffects();
  clearFloaters();
  spawnQueue = [];
  boons = {};
  boonChoices = [];
  waveIndex = 0;
  waveElapsed = 0;
  waveTotal = 0;
  waveKilled = 0;
  comboTimer = 0;
  hitstop = 0;
  shakeTrauma = 0;
  upgradeFlash = 0;
  run.score = 0; run.kills = 0; run.combo = 0; run.bestCombo = 0; run.time = 0;
  playerStats = getBaseStats();
  player.hp = playerStats.maxHp;
  player.resolve = 42;
  player.flasks = playerStats.flaskMax;
  player.root.position.set(0, 0, 8.8);
  player.root.rotation.y = Math.PI;
  player.model.position.set(0, 0, 0);
  player.model.scale.setScalar(1);
  player.yaw = Math.PI;
  player.action = null;
  player.pending = null;
  player.dead = false;
  player.invuln = 0;
  player.dodgeCd = 0;
  player.healCd = 0;
  player.heavyCd = 0;
  player.hurtT = 0;
  player.flash = 0;
  player.deathT = 0;
  player.moving = false;
  player.root.visible = true;
  playAction(player, 'Idle_Loop', { fade: 0, force: true });
  clearInputState();
  ui.end.classList.add('hidden');
  ui.end.classList.remove('victory', 'defeat');
  ui.upgrade.classList.add('hidden');
  ui.pause.classList.add('hidden');
  ui.bossBar.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.hint.classList.remove('fade');
  ui.touch.classList.toggle('hidden', !touchMode);
  ui.hurtFlash.classList.remove('on');
  ui.healFlash.classList.remove('on');
  snapCamera();
  startWave(0);
  updateTouchModeVisuals();
}

function startWave(index) {
  waveIndex = index;
  const wave = WAVES[index];
  waveElapsed = 0;
  waveTotal = wave.spawns.length;
  waveKilled = 0;
  spawnQueue = wave.spawns.map(([kind, at, elite]) => ({
    kind, at, elite: !!elite,
    fixed: kind === 'boss' ? { x: 0, z: -11.5 } : null,
  }));
  spawnQueue.sort((a, b) => a.at - b.at);
  ui.waveNum.textContent = wave.num;
  ui.waveName.textContent = wave.name;
  ui.waveFill.style.width = '0%';
  ui.bossBar.classList.add('hidden');
  showBanner(wave.num, wave.name, wave.sub, wave.danger ? 'danger' : '');
  sound.waveStart(!!wave.danger);
  state = 'playing';
}

function healPlayer(amount, silent = false) {
  if (player.dead) return;
  const before = player.hp;
  player.hp = Math.min(playerStats.maxHp, player.hp + amount);
  const gained = Math.round(player.hp - before);
  if (gained > 0 && !silent) {
    floatText(new THREE.Vector3(player.root.position.x, 1.85, player.root.position.z), '+' + gained, 'heal');
    flashScreen('heal');
  }
}
function flashScreen(kind) {
  const el = kind === 'hurt' ? ui.hurtFlash : ui.healFlash;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), 160);
}

function generateBoonChoices() {
  const pool = BOONS.filter((b) => (boons[b.id] || 0) < b.max);
  // Fisher–Yates
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  boonChoices = pool.slice(0, 3);
}
function renderUpgradeCards() {
  ui.upgradeCards.innerHTML = '';
  boonChoices.forEach((b, i) => {
    const cur = boons[b.id] || 0;
    const pips = Array.from({ length: b.max }, (_, k) => `<span class="stack-pip${k < cur + 1 ? '' : ' off'}"></span>`).join('');
    const btn = document.createElement('button');
    btn.className = 'card';
    btn.dataset.rarity = b.rarity;
    btn.dataset.index = String(i);
    btn.innerHTML = `
      <div class="card-top">
        <span class="card-icon"><svg viewBox="0 0 24 24">${b.icon}</svg></span>
        <span class="card-num">${i + 1}</span>
      </div>
      <div class="card-rarity">${b.rarity} boon</div>
      <div class="card-name">${b.name}</div>
      <div class="card-desc">${b.desc}</div>
      <div class="card-stacks">${pips}<span style="margin-left:4px">Stack ${cur + 1} / ${b.max}</span></div>`;
    btn.addEventListener('click', () => chooseBoon(i));
    ui.upgradeCards.appendChild(btn);
  });
}
function showUpgrade() {
  if (state !== 'transition' && state !== 'playing') return;
  state = 'upgrade';
  releasePointer();
  generateBoonChoices();
  const wave = WAVES[waveIndex];
  ui.upgradeCopy.textContent = `${wave.num} is scattered. The fire catches its breath — claim a boon before the next wave breaks.`;
  renderUpgradeCards();
  ui.upgrade.classList.remove('hidden');
  sound.upgrade();
  setTimeout(() => { if (state === 'upgrade') ui.upgradeCards.querySelector('.card')?.focus({ preventScroll: true }); }, 120);
}
function chooseBoon(index) {
  if (state !== 'upgrade') return;
  const b = boonChoices[index];
  if (!b) return;
  const beforeMax = playerStats.maxHp;
  boons[b.id] = (boons[b.id] || 0) + 1;
  playerStats = getBaseStats();
  if (playerStats.maxHp > beforeMax) player.hp = Math.min(playerStats.maxHp, player.hp + (playerStats.maxHp - beforeMax));
  if (b.id === 'secondWind') player.flasks = Math.min(playerStats.flaskMax, player.flasks + 1);
  player.hp = Math.min(playerStats.maxHp, player.hp + 12);
  ui.upgrade.classList.add('hidden');
  sound.uiClick();
  showToast(`${b.name} — boon claimed`);
  const next = waveIndex + 1;
  state = 'intermission';
  requestPointer();
  schedule(0.65, () => {
    if (state === 'intermission') startWave(next);
  });
}

function onWaveCleared() {
  if (state !== 'playing') return;
  if (waveIndex >= WAVES.length - 1) return;
  state = 'transition';
  healPlayer(playerStats.maxHp * 0.12, true);
  player.flasks = Math.min(playerStats.flaskMax, player.flasks + 1);
  floatText(new THREE.Vector3(player.root.position.x, 2.0, player.root.position.z), 'WAVE CLEARED', 'dodge');
  sound.upgrade();
  schedule(1.15, () => { if (state === 'transition') showUpgrade(); });
}

/* ═══════════════════════════════════════════════════════════════════════════
   PLAYER ACTIONS & COMBAT
   ═══════════════════════════════════════════════════════════════════════════ */
const LIGHT_CHAIN = [
  { clip: 'Sword_Regular_A', dur: 0.37, hit: 0.13, range: 3.15, arc: 2.25, dmg: 1.0, kb: 3.2, lunge: 2.3, hitstop: 0.036 },
  { clip: 'Sword_Regular_B', dur: 0.44, hit: 0.16, range: 3.25, arc: 2.45, dmg: 1.12, kb: 3.7, lunge: 2.6, hitstop: 0.042 },
  { clip: 'Sword_Regular_C', dur: 0.74, hit: 0.28, range: 3.8, arc: 3.4, dmg: 1.7, kb: 8.5, lunge: 3.3, hitstop: 0.07 },
];
const keys = new Set();
const dpad = { active: false, id: null, x: 0, y: 0 };

function acquireAim(maxDist, maxAngle) {
  const p = player;
  let best = null, bestScore = Infinity;
  for (const e of enemies) {
    if (!e.alive || e.state === 'spawning') continue;
    const dx = e.root.position.x - p.root.position.x;
    const dz = e.root.position.z - p.root.position.z;
    const dist = Math.hypot(dx, dz) - e.radius;
    if (dist > maxDist) continue;
    const diff = Math.abs(angleDelta(p.yaw, Math.atan2(dx, dz)));
    if (diff > maxAngle) continue;
    const score = dist + diff * 1.6;
    if (score < bestScore) { bestScore = score; best = { dx, dz, dist }; }
  }
  if (best) {
    p.yaw = Math.atan2(best.dx, best.dz);
    p.root.rotation.y = p.yaw;
    return true;
  }
  return false;
}

function startLight(step) {
  const p = player;
  if (!p || p.dead) return;
  const c = LIGHT_CHAIN[step];
  acquireAim(c.range + 2.0, 1.75);
  p.action = {
    type: 'attack', step, cfg: c, t: 0, hitDone: false, queued: false, queuedHeavy: false,
    dirX: Math.sin(p.yaw), dirZ: Math.cos(p.yaw),
  };
  playAction(p, c.clip, { loop: false, fade: 0.07, timeScale: animClips[c.clip].duration / c.dur, force: true });
  sound.swing(step);
}
function startHeavy() {
  const p = player;
  if (!p || p.dead) return;
  const c = {
    clip: 'Sword_Dash', dur: 0.98, hit: 0.34, range: playerStats.heavyRange, arc: playerStats.heavyArc,
    dmg: 1, kb: 11.5, lunge: 4.4, hitstop: 0.075,
  };
  acquireAim(c.range + 2.6, 2.1);
  p.action = { type: 'heavy', cfg: c, t: 0, hitDone: false, queued: false, queuedHeavy: false, dirX: Math.sin(p.yaw), dirZ: Math.cos(p.yaw) };
  playAction(p, 'Sword_Dash', { loop: false, fade: 0.1, timeScale: animClips.Sword_Dash.duration / c.dur, force: true });
  sound.heavySwing();
  spawnBurst(new THREE.Vector3(p.root.position.x + p.action.dirX * 0.8, 1.0, p.root.position.z + p.action.dirZ * 0.8), 5, C_GOLD, 2.2, { life: 0.35, ay: 0.5 });
}
function startDodge() {
  const p = player;
  if (!p || p.dead) return;
  if (p.dodgeCd > 0) { denied('dodge'); return; }
  const mv = getMoveVector();
  const camDir = cameraRelative(mv.x, mv.y);
  let dx = camDir.x, dz = camDir.z;
  if (mv.len < 0.15) { dx = Math.sin(p.yaw); dz = Math.cos(p.yaw); }
  else { const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
  p.yaw = Math.atan2(dx, dz);
  p.root.rotation.y = p.yaw;
  p.action = { type: 'dodge', t: 0, dur: 0.47, dirX: dx, dirZ: dz, queued: false, dustAcc: 0 };
  p.dodgeCd = playerStats.dodgeCd + 0.47;
  p.invuln = Math.max(p.invuln, 0.38);
  p.pending = null;
  p.dodgeHitIds.clear();
  playAction(p, 'Roll', { loop: false, fade: 0.06, timeScale: animClips.Roll.duration / 0.47, force: true });
  sound.dodge();
  spawnBurst(new THREE.Vector3(p.root.position.x, 0.45, p.root.position.z), 5, [0.75, 0.82, 1.0], 1.6, { life: 0.4, ay: -1.5, endColor: [0.05, 0.08, 0.16] });
}
function startNova() {
  const p = player;
  if (!p || p.dead) return;
  if (p.resolve < 50) { denied('nova'); showToast('Sunburst needs 50 Resolve — strike foes to gather it'); return; }
  p.resolve -= 50;
  p.novaReadyNotified = false;
  p.action = { type: 'nova', t: 0, dur: 0.68, fired: false, queued: false };
  p.invuln = Math.max(p.invuln, 0.52);
  playAction(p, 'Spell_Simple_Shoot', { loop: false, fade: 0.08, timeScale: animClips.Spell_Simple_Shoot.duration / 0.68, force: true });
}
function fireNova() {
  const p = player;
  const pos = new THREE.Vector3(p.root.position.x, 0, p.root.position.z);
  const radius = playerStats.novaRadius;
  spawnRing(pos, radius, 0xffd27a, 0.62, 0.12);
  spawnRing(pos, radius * 0.72, 0x9bdcff, 0.48, 0.16);
  spawnRing(pos, radius * 1.18, 0xfff0c9, 0.82, 0.05);
  for (let i = 0; i < 38; i++) {
    const a = Math.random() * TAU;
    const sp = rand(4, 12);
    combatFx.spawn(
      new THREE.Vector3(pos.x + Math.cos(a) * rand(.2, 1), rand(.4, 1.8), pos.z + Math.sin(a) * rand(.2, 1)),
      new THREE.Vector3(Math.cos(a) * sp, rand(1, 5), Math.sin(a) * sp),
      Math.random() > 0.4 ? C_GOLD : C_WHITE, rand(0.45, 0.9), { ay: -3, drag: 0.95, endColor: [0.4, 0.08, 0.01] }
    );
  }
  sound.nova();
  shakeTrauma = Math.min(1, shakeTrauma + 0.6);
  flashScreen('heal');
  hitstop = Math.max(hitstop, 0.05);
  const dmg = Math.round(60 * playerStats.novaMult);
  for (const e of enemies) {
    if (!e.alive || e.state === 'spawning') continue;
    const dx = e.root.position.x - pos.x, dz = e.root.position.z - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > radius + e.radius) continue;
    damageEnemy(e, dmg + Math.round(rand(-3, 4)), { type: 'nova', dx, dz, kb: 12, heavy: true, fromX: pos.x, fromZ: pos.z, crit: false, noLeech: true });
  }
}
function startHeal() {
  const p = player;
  if (!p || p.dead) return;
  if (p.healCd > 0) return;
  if (p.flasks <= 0) { denied('heal'); showToast('No ember flasks remain'); return; }
  p.action = { type: 'heal', t: 0, dur: 0.72, used: false, queued: false };
  p.healCd = 1.05;
  playAction(p, 'Consume', { loop: false, fade: 0.08, timeScale: animClips.Consume.duration / 0.72, force: true });
}
function denied(action) {
  const map = { nova: ui.abNova, heal: ui.abHeal, dodge: ui.abDodge };
  const el = map[action];
  if (el) { el.classList.remove('denied'); void el.offsetWidth; el.classList.add('denied'); }
  sound.uiClick();
}

function getMoveVector() {
  let x = 0, y = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (dpad.active) { x += dpad.x; y += dpad.y; }
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  return { x, y, len: Math.min(1, len) };
}
function cameraRelative(ix, iy) {
  const f = cam.yaw;
  const fx = -Math.sin(f), fz = -Math.cos(f);
  const rx = Math.cos(f), rz = -Math.sin(f);
  return { x: fx * iy + rx * ix, z: fz * iy + rz * ix };
}

function handleAction(type) {
  if (state !== 'playing' || !player || player.dead) return;
  const p = player;
  if (type === 'dodge') {
    if (p.action?.type === 'dodge') return;
    if (p.dodgeCd > 0) { denied('dodge'); return; }
    if (p.action && (p.action.type === 'nova' || p.action.type === 'heal' || p.action.type === 'hurt')) return;
    if (p.action?.type === 'attack' && p.action.t < p.action.cfg.dur * 0.16) return;
    if (p.action?.type === 'heavy' && p.action.t < 0.22) return;
    startDodge();
    return;
  }
  if (!p.action) {
    if (type === 'attack') startLight(0);
    else if (type === 'heavy') startHeavy();
    else if (type === 'nova') startNova();
    else if (type === 'heal') startHeal();
    return;
  }
  const a = p.action;
  if (type === 'attack') {
    if (a.type === 'attack') {
      if (!a.queued && a.t > a.cfg.dur * 0.2) a.queued = true;
    } else if (a.type === 'dodge' && a.t > a.dur * 0.5) {
      p.pending = 'attack';
    } else if (a.type === 'heal' && a.t > a.dur * 0.55) {
      p.pending = 'attack';
    } else if (a.type === 'nova' && a.t > a.dur * 0.7) {
      p.pending = 'attack';
    }
  } else if (type === 'heavy') {
    if (a.type === 'attack' && !a.queued && a.t > a.cfg.dur * 0.3) {
      a.queued = true;
      a.queuedHeavy = true;
    } else if (a.type === 'dodge' && a.t > a.dur * 0.5) {
      p.pending = 'heavy';
    } else if (a.type === 'heal' && a.t > a.dur * 0.55) {
      p.pending = 'heavy';
    }
  } else if (type === 'nova' || type === 'heal') {
    if ((a.type === 'attack' || a.type === 'heavy') && a.t > a.cfg.dur * 0.55) {
      p.pending = type;
    } else if (a.type === 'dodge' && a.t > a.dur * 0.55) {
      p.pending = type;
    }
  }
}

function runPending(action) {
  if (!action) return false;
  if (action === 'attack') { startLight(0); return true; }
  if (action === 'heavy') { startHeavy(); return true; }
  if (action === 'nova') { startNova(); return true; }
  if (action === 'heal') { startHeal(); return true; }
  return false;
}

function finishPlayerAction(follow) {
  const p = player;
  const pending = p.pending;
  p.pending = null;
  p.action = null;
  if (follow === 'heavy') { startHeavy(); return; }
  if (follow === 'light1') { startLight(1); return; }
  if (follow === 'light2') { startLight(2); return; }
  if (follow === 'light0') { startLight(0); return; }
  if (runPending(pending)) return;
  playAction(p, 'Idle_Loop', { fade: 0.18 });
}

function updatePlayerAction(dt) {
  const p = player;
  const a = p.action;
  a.t += dt;
  if (a.type === 'attack' || a.type === 'heavy') {
    const c = a.cfg;
    const lungeT = a.type === 'heavy' ? c.hit * 0.95 : c.hit * 0.9;
    if (a.t < lungeT) {
      const sp = (c.lunge / lungeT) * (1 - 0.45 * (a.t / lungeT));
      p.root.position.x += a.dirX * sp * dt;
      p.root.position.z += a.dirZ * sp * dt;
    }
    if (!a.hitDone && a.t >= c.hit) {
      a.hitDone = true;
      performPlayerHit(a);
    }
    if (a.t >= c.dur) {
      let follow = null;
      if (a.queued) {
        follow = a.queuedHeavy ? 'heavy' : a.step < 2 ? (a.step === 0 ? 'light1' : 'light2') : 'light0';
      }
      finishPlayerAction(follow);
    }
  } else if (a.type === 'dodge') {
    const k = a.t / a.dur;
    const sp = 15.2 * (1 - 0.55 * k);
    p.root.position.x += a.dirX * sp * dt;
    p.root.position.z += a.dirZ * sp * dt;
    a.dustAcc += dt;
    if (a.dustAcc > 0.045) {
      a.dustAcc = 0;
      combatFx.spawn(
        new THREE.Vector3(p.root.position.x, 0.22, p.root.position.z),
        new THREE.Vector3(rand(-0.5, 0.5), rand(0.2, 0.9), rand(-0.5, 0.5)),
        [0.5, 0.58, 0.8], 0.4, { ay: -0.5, drag: 0.94, endColor: [0.05, 0.06, 0.1] }
      );
    }
    if (playerStats.dodgeDmg > 0) {
      for (const e of enemies) {
        if (!e.alive || e.state === 'spawning' || p.dodgeHitIds.has(e.id)) continue;
        const dx = e.root.position.x - p.root.position.x, dz = e.root.position.z - p.root.position.z;
        if (Math.hypot(dx, dz) < 1.55 + e.radius) {
          p.dodgeHitIds.add(e.id);
          damageEnemy(e, Math.round(playerStats.dodgeDmg), { type: 'dodge', dx, dz, kb: 3.5, heavy: false, fromX: p.root.position.x, fromZ: p.root.position.z, crit: false, noCombo: true });
        }
      }
    }
    if (a.t >= a.dur) finishPlayerAction(null);
  } else if (a.type === 'nova') {
    if (!a.fired && a.t >= 0.17) {
      a.fired = true;
      fireNova();
    }
    if (a.t >= a.dur) finishPlayerAction(null);
  } else if (a.type === 'heal') {
    if (!a.used && a.t >= 0.32) {
      a.used = true;
      p.flasks--;
      healPlayer(playerStats.healAmount);
      sound.heal();
      for (let i = 0; i < 18; i++) {
        const ang = Math.random() * TAU;
        const r = rand(0.3, 1.2);
        combatFx.spawn(
          new THREE.Vector3(p.root.position.x + Math.cos(ang) * r, rand(0.2, 1.7), p.root.position.z + Math.sin(ang) * r),
          new THREE.Vector3(0, rand(1.2, 2.8), 0), C_GREEN, rand(0.5, 0.9), { ay: 0.5, drag: 0.94, endColor: [0.05, 0.3, 0.08] }
        );
      }
    }
    if (a.t >= a.dur) finishPlayerAction(null);
  } else if (a.type === 'hurt') {
    const k = Math.max(0, 1 - a.t / a.dur);
    p.root.position.x += a.velX * k * dt;
    p.root.position.z += a.velZ * k * dt;
    if (a.t >= a.dur) finishPlayerAction(null);
  }
}

function updatePlayer(dt) {
  const p = player;
  if (!p) return;
  p.invuln = Math.max(0, p.invuln - dt);
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.healCd = Math.max(0, p.healCd - dt);
  p.heavyCd = Math.max(0, p.heavyCd - dt);
  if (p.dead) {
    p.deathT += dt;
    return;
  }
  if (p.action) {
    updatePlayerAction(dt);
  } else if (state === 'playing') {
    const mv = getMoveVector();
    const world = cameraRelative(mv.x, mv.y);
    const wl = Math.hypot(world.x, world.z);
    if (mv.len > 0.08 && wl > 0.01) {
      const dx = world.x / wl, dz = world.z / wl;
      const targetYaw = Math.atan2(dx, dz);
      p.yaw += angleDelta(p.yaw, targetYaw) * (1 - Math.exp(-17 * dt));
      p.root.rotation.y = p.yaw;
      const sp = playerStats.speed * (0.55 + 0.45 * Math.min(1, mv.len));
      p.root.position.x += dx * sp * dt;
      p.root.position.z += dz * sp * dt;
      p.moving = true;
      playAction(p, 'Sprint_Loop', { fade: 0.16, timeScale: 1.12 });
    } else {
      p.moving = false;
      playAction(p, 'Idle_Loop', { fade: 0.2, timeScale: 1 });
    }
  } else {
    p.moving = false;
    playAction(p, 'Idle_Loop', { fade: 0.2, timeScale: 1 });
  }
  // Resolve ready cue
  if (p.resolve >= 50 && !p.novaReadyNotified) {
    p.novaReadyNotified = true;
    if (state === 'playing') { showToast('Resolve brims over — press Q for Sunburst'); sound.tone(880, 1320, 0.3, 'triangle', 0.08); }
  }
  if (p.resolve < 50) p.novaReadyNotified = false;
}

function performPlayerHit(a) {
  const p = player;
  const c = a.cfg;
  const heavy = a.type === 'heavy';
  spawnArc(p.root.position, p.yaw, c.range, c.arc, heavy ? 0xffb347 : 0xffd27a, heavy ? 0.34 : 0.25, heavy ? 1.2 : 1.06, a.step === 1);
  let hits = 0, anyCrit = false;
  for (const e of enemies) {
    if (!e.alive || e.state === 'spawning') continue;
    const dx = e.root.position.x - p.root.position.x;
    const dz = e.root.position.z - p.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > c.range + e.radius * 0.85 || dist < 0.001) continue;
    const diff = Math.abs(angleDelta(p.yaw, Math.atan2(dx, dz)));
    const slack = c.arc / 2 + Math.min(0.38, (e.radius * 1.2) / Math.max(0.9, dist));
    if (diff > slack) continue;
    let base = (heavy ? 55 * playerStats.heavyMult : 22 * playerStats.lightMult) * c.dmg;
    base *= 1 + Math.min(0.3, 0.05 * run.combo * playerStats.comboMaster);
    const crit = Math.random() < 0.1;
    if (crit) base *= 1.6;
    const dmg = Math.max(1, Math.round(base * rand(0.95, 1.05)));
    damageEnemy(e, dmg, { crit, type: heavy ? 'heavy' : 'light', dx, dz, kb: c.kb, heavy, fromX: p.root.position.x, fromZ: p.root.position.z });
    hits++;
    if (crit) anyCrit = true;
    if (!heavy && playerStats.healOnHit > 0) {
      p.hp = Math.min(playerStats.maxHp, p.hp + playerStats.healOnHit);
    }
  }
  if (hits > 0) {
    hitstop = Math.max(hitstop, anyCrit || heavy ? 0.068 : 0.038);
    shakeTrauma = Math.min(1, shakeTrauma + (heavy ? 0.36 : 0.18));
  }
}

function damagePlayer(amount, sourceX, sourceZ, sourceKind = 'melee') {
  const p = player;
  if (!p || p.dead || state !== 'playing') return false;
  if (p.invuln > 0) {
    if (p.action?.type === 'dodge') {
      floatText(new THREE.Vector3(p.root.position.x, 1.9, p.root.position.z), 'EVADED', 'dodge');
      sound.tone(880, 1100, 0.1, 'triangle', 0.05);
    }
    return false;
  }
  const dmg = Math.max(1, Math.round(amount * playerStats.damageMult));
  p.hp = Math.max(0, p.hp - dmg);
  p.invuln = Math.max(p.invuln, 0.45);
  p.resolve = Math.min(100, p.resolve + dmg * 0.7 * playerStats.resolveMult);
  run.combo = 0;
  comboTimer = 0;
  let dx = p.root.position.x - sourceX, dz = p.root.position.z - sourceZ;
  const dl = Math.hypot(dx, dz) || 1;
  dx /= dl; dz /= dl;
  p.yaw = Math.atan2(-dx, -dz);
  p.root.rotation.y = p.yaw;
  floatText(new THREE.Vector3(p.root.position.x, 1.85, p.root.position.z), dmg, 'player');
  flashScreen('hurt');
  shakeTrauma = Math.min(1, shakeTrauma + 0.5);
  sound.hurt();
  spawnBurst(new THREE.Vector3(p.root.position.x, 1.2, p.root.position.z), 8, C_RED, 4.2, { life: 0.45, ay: -5 });
  if (p.hp <= 0) { killPlayer(); return true; }
  p.pending = null;
  if (p.action?.type === 'hurt') return true;
  const kb = sourceKind === 'boss' ? 12 : 7;
  p.action = { type: 'hurt', t: 0, dur: 0.3, velX: dx * kb, velZ: dz * kb };
  playAction(p, 'Hit_Knockback', { loop: false, fade: 0.06, timeScale: animClips.Hit_Knockback.duration / 0.3, force: true });
  return true;
}

function killPlayer() {
  const p = player;
  if (p.dead) return;
  p.dead = true;
  p.hp = 0;
  p.action = null;
  p.pending = null;
  state = 'dead';
  releasePointer();
  playAction(p, 'Death01', { loop: false, fade: 0.08, timeScale: 1.15, force: true });
  shakeTrauma = 0.8;
  sound.defeat();
  schedule(1.55, () => finishRun(false));
}

/* ═══════════════════════════════════════════════════════════════════════════
   ENEMIES
   ═══════════════════════════════════════════════════════════════════════════ */
let enemyId = 0;
const BOSS_COLOR = new THREE.Color(0xff3a18);

function pickSpawnPoint() {
  const px = player.root.position.x, pz = player.root.position.z;
  let best = { x: 0, z: -18 }, bestScore = -Infinity;
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * TAU;
    const r = 17.4 + Math.random() * 2.2;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    let blocked = false;
    for (const ob of obstacles) {
      if (Math.hypot(x - ob.x, z - ob.z) < ob.r + 1.3) { blocked = true; break; }
    }
    if (blocked) continue;
    const d = Math.hypot(x - px, z - pz);
    const score = Math.min(d, 12) + Math.random() * 2;
    if (score > bestScore) { bestScore = score; best = { x, z }; }
  }
  return new THREE.Vector3(best.x, 0, best.z);
}

function attachWeapon(model, kind) {
  const hand = model.getObjectByName('hand_r');
  if (!hand) return null;
  let weapon;
  if (kind === 'bossAxe') {
    weapon = prop('Axe_Bronze');
    weapon.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.material = o.material.clone();
        o.material.color.setHex(0x3a2628);
        o.material.emissive = new THREE.Color(0xff2a10);
        o.material.emissiveIntensity = 0.55;
        o.material.metalness = 0.8;
        o.material.roughness = 0.35;
      }
    });
    weapon.scale.setScalar(1.65);
  } else {
    weapon = prop('Axe_Bronze');
    weapon.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); } });
    weapon.scale.setScalar(1.42);
  }
  weapon.position.set(0, 0.02, 0.03);
  weapon.rotation.set(0, 0, Math.PI / 2);
  hand.add(weapon);
  const extras = [];
  weapon.traverse((o) => { if (o.isMesh && o.material) extras.push(o.material); });
  return extras;
}

function spawnEnemy(kind, elite = false, fixedPos = null, silentBar = false) {
  const cfg = ENEMY_TYPES[kind];
  const isBoss = kind === 'boss';
  const pos = fixedPos || pickSpawnPoint();
  const tint = elite || cfg.tint;
  const { model, mats } = cloneCharacter(kind, (o, mat) => {
    if (cfg.tint === 'boss') {
      if (/Eyes/i.test(o.name) || /Eyes/i.test(mat.name || '')) {
        mat.color.setHex(0x351008);
        mat.emissive = new THREE.Color(0xff2a0c);
        mat.emissiveIntensity = 4.2;
      } else if (/Orc_Male_Body/i.test(o.name)) {
        mat.color.multiplyScalar(0.58);
        mat.color.lerp(new THREE.Color(0x3c1c2c), 0.35);
        mat.roughness = 0.72;
      } else {
        mat.color.multiplyScalar(0.72);
      }
    } else if (elite) {
      mat.color.multiplyScalar(0.82);
      mat.color.lerp(new THREE.Color(0x9a6a32), 0.16);
    }
  });
  if (cfg.weapon) {
    const extras = attachWeapon(model, cfg.weapon);
    if (extras) extras.forEach((m) => mats.push(m));
  }
  const baseScale = cfg.scale * (elite ? 1.2 : 1);
  model.scale.setScalar(baseScale);
  const root = new THREE.Group();
  root.add(model);
  root.position.set(pos.x, 0, pos.z);
  const yaw = Math.atan2(player.root.position.x - pos.x, player.root.position.z - pos.z);
  root.rotation.y = yaw;
  root.scale.setScalar(0.04);
  scene.add(root);
  const mixer = new THREE.AnimationMixer(model);
  let aura = null;
  if (isBoss) {
    const auraMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff3416, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    aura = new THREE.Sprite(auraMat);
    aura.position.set(0, 1.22, 0);
    aura.scale.set(3.4, 3.4, 1);
    model.add(aura);
    const light = new THREE.PointLight(0xff3a18, 55, 13, 2);
    light.position.set(0, 1.4, 0);
    model.add(light);
  }
  const e = {
    id: ++enemyId, kind, cfg, label: elite ? 'ORC REAVER' : cfg.label, elite, isBoss,
    root, model, mixer, mats, current: null, currentName: '', matBases: mats.map((m) => ({ m, e: m.emissive.clone(), i: m.emissiveIntensity })),
    alive: true, hp: Math.round(cfg.hp * (elite ? 1.55 : 1)), maxHp: Math.round(cfg.hp * (elite ? 1.55 : 1)),
    damage: cfg.damage * (elite ? 1.18 : 1), speed: cfg.speed * (elite ? 1.06 : 1),
    radius: cfg.radius * (elite ? 1.14 : 1), height: cfg.height * (elite ? 1.14 : 1), baseScale,
    state: 'spawning', spawnT: 0, spawnDur: isBoss ? 1.85 : 0.95, yaw, cooldown: rand(0.3, 0.9),
    attackT: 0, attackDur: 0, attackHitDone: false, windup: cfg.windup, recover: cfg.recover,
    stagger: 0, staggerCd: 0, flash: 0, burnTime: 0, burnDps: 0, burnTick: 0, deadT: 0,
    knockX: 0, knockZ: 0, el: null, nameEl: null, aura,
    // boss fields
    enraged: false, summoned1: false, summoned2: false, slamCd: 2.2, chargeCd: 4.2, summonCd: 5.5,
    chargeDirX: 0, chargeDirZ: 0, chargeSpeed: 19, slamRadius: 4.8, recoverT: 0, recoverDur: 0.6,
    summonKinds: null, summonDone: false,
  };
  if (!isBoss) {
    const bar = document.createElement('div');
    bar.className = 'mob-bar' + (elite ? ' elite' : '');
    bar.innerHTML = '<div class="mob-fill"></div>';
    ui.worldUi.appendChild(bar);
    e.el = bar;
    e.fillEl = bar.firstElementChild;
    if (elite) {
      const nameEl = document.createElement('div');
      nameEl.className = 'mob-name';
      nameEl.textContent = e.label;
      ui.worldUi.appendChild(nameEl);
      e.nameEl = nameEl;
    }
  } else {
    ui.bossBar.classList.remove('hidden');
    ui.bossFill.style.width = '100%';
    if (aura) aura.userData.base = 3.4;
  }
  playAction(e, cfg.idleClip, { fade: 0, force: true, timeScale: 1 });
  enemies.push(e);
  spawnPortal(pos.x, pos.z, e.spawnDur, isBoss ? 0xff3a1e : 0x8f45ff);
  if (isBoss) sound.bossRoar();
  return e;
}

function updateWaveSpawns(dt) {
  if (state !== 'playing') return;
  waveElapsed += dt;
  while (spawnQueue.length && spawnQueue[0].at <= waveElapsed) {
    const s = spawnQueue.shift();
    spawnEnemy(s.kind, !!s.elite, s.fixed || null);
  }
}

function damageEnemy(e, dmg, opts = {}) {
  if (!e.alive || e.state === 'spawning') return;
  const crit = !!opts.crit;
  const heavy = !!opts.heavy;
  e.hp -= dmg;
  e.flash = 1;
  if (!opts.noCombo) {
    run.combo++;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    comboTimer = 3.1;
  }
  run.score += Math.round(dmg * (0.75 + Math.min(30, run.combo) * 0.055));
  const gain = dmg * 0.45 * playerStats.resolveMult * (e.isBoss ? 0.82 : 1);
  player.resolve = Math.min(100, player.resolve + gain);
  if (playerStats.burnDps > 0 && !opts.noBurn) {
    e.burnTime = 3.0;
    e.burnDps = playerStats.burnDps;
  }
  // knockback
  let dx = opts.dx || 0, dz = opts.dz || 0;
  const dl = Math.hypot(dx, dz);
  if (dl > 0.001) {
    const scale = e.isBoss ? 0.07 : e.elite ? 0.45 : 1;
    e.knockX += (dx / dl) * (opts.kb || 0) * scale;
    e.knockZ += (dz / dl) * (opts.kb || 0) * scale;
  }
  const fpos = new THREE.Vector3(e.root.position.x, e.root.position.y + Math.max(1.2, e.height * 0.72), e.root.position.z);
  floatText(fpos, String(dmg), crit ? 'crit' : '');
  const burstPos = new THREE.Vector3(e.root.position.x, e.root.position.y + e.height * 0.56, e.root.position.z);
  const colors = heavy ? [C_GOLD, C_WHITE, C_EMBER] : [C_GOLD, C_EMBER, C_WHITE];
  spawnBurst(burstPos, crit ? 12 : heavy ? 10 : 6, C_GOLD, crit ? 6 : 4.2, { life: 0.45, colors, ay: -7 });
  sound.hit(crit || heavy);
  if (e.hp <= 0) {
    killEnemy(e, opts);
    return;
  }
  if (!e.isBoss && e.state !== 'stagger') {
    if (heavy || e.staggerCd <= 0) {
      e.state = 'stagger';
      e.stagger = heavy ? 0.5 : 0.3;
      e.staggerCd = heavy ? 1.0 : 0.85;
      e.currentName = '';
      playAction(e, 'Hit_Knockback', { loop: false, fade: 0.05, timeScale: animClips.Hit_Knockback.duration / e.stagger, force: true });
      if (e.attackHitDone === false) e.attackT = 0;
    }
  }
}

function tickBurn(e, dt) {
  if (!e.alive || e.state === 'spawning' || e.burnTime <= 0) return;
  e.burnTime -= dt;
  e.burnTick += dt;
  if (e.burnTick >= 0.5) {
    e.burnTick -= 0.5;
    const dmg = Math.max(1, Math.round(e.burnDps * 0.5));
    e.hp -= dmg;
    e.flash = Math.max(e.flash, 0.35);
    run.score += dmg;
    floatText(new THREE.Vector3(e.root.position.x, e.root.position.y + e.height * 0.8, e.root.position.z), String(dmg), 'small');
    combatFx.spawn(
      new THREE.Vector3(e.root.position.x + rand(-0.3, 0.3), e.root.position.y + e.height * rand(0.3, 0.8), e.root.position.z + rand(-0.3, 0.3)),
      new THREE.Vector3(rand(-0.5, 0.5), rand(1.5, 3), rand(-0.5, 0.5)), C_EMBER, 0.5, { ay: 1.2, drag: 0.96, endColor: [0.4, 0.05, 0.01] }
    );
    if (e.hp <= 0) { e.hp = 0; killEnemy(e, { burn: true, dx: 0, dz: 0 }); }
  }
}

function killEnemy(e, opts = {}) {
  if (!e.alive) return;
  e.alive = false;
  e.hp = 0;
  e.state = 'dead';
  e.deadT = 0;
  e.stagger = 0;
  e.burnTime = 0;
  e.currentName = '';
  if (!opts.silent) {
    run.kills++;
    waveKilled++;
    run.score += Math.round(e.cfg.score * (e.elite ? 1.6 : 1));
    if (playerStats.healOnKill > 0 && !player.dead) player.hp = Math.min(playerStats.maxHp, player.hp + playerStats.healOnKill);
    floatText(new THREE.Vector3(e.root.position.x, e.root.position.y + e.height + 0.25, e.root.position.z), '+' + Math.round(e.cfg.score * (e.elite ? 1.6 : 1)), 'dodge');
  }
  playAction(e, 'Death01', { loop: false, fade: opts.silent ? 0.12 : 0.08, timeScale: e.isBoss ? 0.8 : 1.65, force: true });
  if (!opts.silent) sound.enemyDie();
  if (e.el) e.el.style.display = 'none';
  if (e.nameEl) e.nameEl.style.display = 'none';
  const cpos = new THREE.Vector3(e.root.position.x, e.root.position.y + e.height * 0.55, e.root.position.z);
  if (e.isBoss) {
    spawnBurst(cpos, 48, C_PURPLE, 9, { life: 1.0, colors: [C_PURPLE, C_RED, C_GOLD, C_WHITE], ay: -4 });
    onBossDefeated(e);
  } else {
    spawnBurst(cpos, e.elite ? 20 : 11, C_EMBER, 4.2, { life: 0.8, colors: [C_EMBER, C_PURPLE, C_GOLD], ay: -5 });
  }
}

function startEnemyAttack(e) {
  e.state = 'attack';
  e.attackT = 0;
  e.attackHitDone = false;
  e.attackDur = e.windup + e.recover;
  e.cooldown = e.cfg.cooldown;
  e.currentName = '';
  const clip = animClips[e.cfg.attackClip];
  playAction(e, e.cfg.attackClip, { loop: false, fade: 0.08, timeScale: clip.duration / e.attackDur, force: true });
}

function resolveEnemyMelee(e) {
  const px = player.root.position.x - e.root.position.x;
  const pz = player.root.position.z - e.root.position.z;
  const dist = Math.hypot(px, pz);
  const diff = Math.abs(angleDelta(e.yaw, Math.atan2(px, pz)));
  spawnArc(e.root.position, e.yaw, e.cfg.range * 0.9, 1.9, 0xff5f45, 0.2, 0.9);
  sound.noise(0.14, 0.08, 'bandpass', 420, 190, 1.2);
  if (dist <= e.cfg.range * 1.32 + 0.35 && diff < 1.1) {
    damagePlayer(e.damage, e.root.position.x, e.root.position.z);
  }
}

function updateEnemy(e, dt) {
  if (e.state === 'dead') {
    e.deadT += dt;
    e.knockX = damp(e.knockX, 0, 7, dt);
    e.knockZ = damp(e.knockZ, 0, 7, dt);
    e.root.position.x += e.knockX * dt;
    e.root.position.z += e.knockZ * dt;
    if (e.deadT > 0.9) {
      const k = clamp((e.deadT - 0.9) / 0.8, 0, 1);
      e.model.position.y = -k * 1.9;
      e.model.scale.setScalar(e.baseScale * (1 - 0.42 * k));
    }
    e.mixer.update(dt);
    return e.deadT < 1.85;
  }
  if (e.flash > 0) updateMatFlash(e, dt);
  // knockback
  e.knockX = damp(e.knockX, 0, 7.5, dt);
  e.knockZ = damp(e.knockZ, 0, 7.5, dt);
  e.root.position.x += e.knockX * dt;
  e.root.position.z += e.knockZ * dt;

  if (e.state === 'spawning') {
    e.spawnT += dt;
    const k = clamp(e.spawnT / e.spawnDur, 0, 1);
    e.root.scale.setScalar(0.04 + 0.96 * easeOut(k));
    e.root.position.y = -1.3 * (1 - easeOut(k));
    const ty = Math.atan2(player.root.position.x - e.root.position.x, player.root.position.z - e.root.position.z);
    e.yaw = ty;
    e.root.rotation.y = e.yaw;
    if (k >= 1) {
      e.root.position.y = 0;
      e.root.scale.setScalar(1);
      e.state = 'chase';
      e.cooldown = 0.55;
    }
    e.mixer.update(dt);
    return true;
  }

  tickBurn(e, dt);
  if (!e.alive) { e.mixer.update(dt); return true; }

  if (state !== 'playing') {
    if (e.currentName !== e.cfg.idleClip) {
      e.mixer.update(dt);
      if (e.isBoss) updateBossVisuals(e, dt);
      return true;
    }
    e.mixer.update(dt);
    return true;
  }

  e.staggerCd = Math.max(0, e.staggerCd - dt);
  if (e.isBoss) {
    updateBossAI(e, dt);
    e.mixer.update(dt);
    return true;
  }

  if (e.stagger > 0) {
    e.stagger -= dt;
    if (e.stagger <= 0) {
      e.state = 'chase';
      e.cooldown = Math.max(e.cooldown, 0.35);
      e.currentName = '';
      playAction(e, e.cfg.idleClip, { fade: 0.15, force: true });
    }
    e.mixer.update(dt);
    return true;
  }

  const dx = player.root.position.x - e.root.position.x;
  const dz = player.root.position.z - e.root.position.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const targetYaw = Math.atan2(dx, dz);

  if (e.state === 'chase') {
    e.cooldown = Math.max(0, e.cooldown - dt);
    if (dist <= e.cfg.range && e.cooldown <= 0 && !player.dead) {
      e.yaw = targetYaw;
      e.root.rotation.y = e.yaw;
      startEnemyAttack(e);
    } else {
      const stopAt = e.cfg.range * 0.8;
      let moved = false;
      if (dist > stopAt) {
        const step = e.speed * dt;
        e.root.position.x += (dx / dist) * step;
        e.root.position.z += (dz / dist) * step;
        moved = true;
      }
      e.yaw = rotateToward(e.yaw, targetYaw, (moved ? 6.5 : 3.6) * dt);
      e.root.rotation.y = e.yaw;
      if (moved) {
        playAction(e, e.cfg.moveClip, { fade: 0.18, timeScale: e.cfg.moveSpeed * (e.elite ? 1.08 : 1) });
      } else {
        playAction(e, e.cfg.idleClip, { fade: 0.2, timeScale: 1 });
      }
    }
  } else if (e.state === 'attack') {
    e.attackT += dt;
    if (e.attackT < e.windup * 0.68) {
      e.yaw = rotateToward(e.yaw, targetYaw, 4.4 * dt);
      e.root.rotation.y = e.yaw;
    }
    if (!e.attackHitDone && e.attackT >= e.windup) {
      e.attackHitDone = true;
      resolveEnemyMelee(e);
    }
    if (e.attackT >= e.attackDur) {
      e.state = 'chase';
      e.cooldown = e.cfg.cooldown * rand(0.85, 1.15);
      e.currentName = '';
    }
  }
  e.mixer.update(dt);
  return true;
}

/* ─────────────────────────────── BOSS AI ─────────────────────────────── */
function updateBossVisuals(e, dt) {
  if (e.aura) {
    const base = 3.4;
    const pulse = 1 + Math.sin(W.worldTime * 4.2) * 0.08;
    e.aura.scale.set(base * pulse, base * pulse, 1);
    e.aura.material.opacity = (e.enraged ? 0.55 : 0.36) + Math.sin(W.worldTime * 5.7) * 0.06;
    if (e.enraged) e.aura.material.color.setHex(0xff260e);
  }
  if (Math.random() < dt * (e.enraged ? 34 : 20)) {
    const p = e.root.position;
    const ang = Math.random() * TAU;
    combatFx.spawn(
      new THREE.Vector3(p.x + Math.cos(ang) * rand(0.4, 1.4), rand(0.2, 1.2), p.z + Math.sin(ang) * rand(0.4, 1.4)),
      new THREE.Vector3(rand(-0.3, 0.3), rand(1.0, 2.4), rand(-0.3, 0.3)),
      e.enraged ? C_RED : C_PURPLE, rand(0.6, 1.1), { ay: 0.8, drag: 0.96, endColor: [0.1, 0.0, 0.05] }
    );
  }
}

function startBossSlam(e) {
  e.state = 'bossSlam';
  e.attackT = 0;
  e.attackHitDone = false;
  e.slamDur = e.enraged ? 0.78 : 0.96;
  e.slamX = e.root.position.x;
  e.slamZ = e.root.position.z;
  e.slamRadius = e.enraged ? 5.3 : 4.8;
  e.currentName = '';
  spawnTelegraph(e.slamX, e.slamZ, e.slamRadius, e.slamDur + 0.14, 0xff4a24);
  playAction(e, 'OverhandThrow', { loop: false, fade: 0.12, timeScale: animClips.OverhandThrow.duration / (e.slamDur + 0.58), force: true });
  sound.tone(92, 58, e.slamDur, 'sawtooth', 0.12, 0, 0.08);
}
function resolveBossSlam(e) {
  const pos = { x: e.slamX, z: e.slamZ };
  const R = e.slamRadius;
  spawnRing(pos, R, 0xff6a32, 0.55, 0.14);
  spawnRing(pos, R * 0.66, 0xffd27a, 0.42, 0.2);
  spawnRing(pos, R * 1.14, 0xffb357, 0.72, 0.05);
  const cpos = new THREE.Vector3(pos.x, 0.5, pos.z);
  spawnBurst(cpos, 36, C_EMBER, 8.5, { life: 0.8, colors: [C_EMBER, C_GOLD, [0.45, 0.38, 0.38]], ay: -5, up: 2.4 });
  shakeTrauma = Math.min(1, shakeTrauma + 0.72);
  sound.tone(84, 36, 0.6, 'sine', 0.42);
  sound.noise(0.5, 0.26, 'lowpass', 1400, 120, 0.8);
  const dx = player.root.position.x - pos.x, dz = player.root.position.z - pos.z;
  if (Math.hypot(dx, dz) <= R + 0.35) damagePlayer(e.damage * 1.08, pos.x, pos.z, 'boss');
}
function startBossCharge(e) {
  const dx = player.root.position.x - e.root.position.x, dz = player.root.position.z - e.root.position.z;
  const l = Math.hypot(dx, dz) || 1;
  e.chargeDirX = dx / l;
  e.chargeDirZ = dz / l;
  e.chargeYaw = Math.atan2(e.chargeDirX, e.chargeDirZ);
  e.yaw = e.chargeYaw;
  e.root.rotation.y = e.yaw;
  e.state = 'bossChargeWindup';
  e.attackT = 0;
  e.attackHitDone = false;
  e.chargeWindup = e.enraged ? 0.5 : 0.62;
  e.chargeDur = e.enraged ? 0.56 : 0.58;
  e.chargeSpeed = e.enraged ? 23 : 19;
  e.currentName = '';
  for (let k = 1; k <= 3; k++) {
    const tx = e.root.position.x + e.chargeDirX * k * 3.15;
    const tz = e.root.position.z + e.chargeDirZ * k * 3.15;
    spawnTelegraph(tx, tz, 1.65, e.chargeWindup + 0.03, 0xff5a2e);
  }
  playAction(e, 'Sword_Dash', { loop: false, fade: 0.1, timeScale: animClips.Sword_Dash.duration / (e.chargeWindup + e.chargeDur + 0.1), force: true });
  sound.tone(110, 54, e.chargeWindup, 'sawtooth', 0.16, 0, 0.06);
}
function startBossSummon(e, kinds) {
  e.state = 'bossSummon';
  e.attackT = 0;
  e.summonDur = 1.25;
  e.summonKinds = kinds;
  e.summonDone = false;
  e.slamCd = Math.max(e.slamCd, 1.2);
  e.currentName = '';
  playAction(e, 'OverhandThrow', { loop: false, fade: 0.14, timeScale: animClips.OverhandThrow.duration / 1.7, force: true });
  spawnRing({ x: e.root.position.x, z: e.root.position.z }, 6.4, 0x9b4dff, 0.9, 0.08);
  sound.bossRoar();
  shakeTrauma = Math.min(1, shakeTrauma + 0.35);
  showToast('GROM CALLS THE HOLLOW COURT', 2400);
}
function queueBossAdds(e) {
  const kinds = e.summonKinds || [];
  kinds.forEach((kind, i) => {
    const a = Math.atan2(e.root.position.x, -e.root.position.z) + (i - (kinds.length - 1) / 2) * 0.55 + rand(-0.15, 0.15);
    const r = 12.5 + i * 1.2;
    let x = e.root.position.x + Math.cos(a) * (4.2 + i * 1.1);
    let z = e.root.position.z + Math.sin(a) * (4.2 + i * 1.1);
    const rr = Math.hypot(x, z);
    if (rr > 17.5) { x = (x / rr) * 17.5; z = (z / rr) * 17.5; }
    // nudge away from obstacles
    for (const ob of obstacles) {
      const ddx = x - ob.x, ddz = z - ob.z, dd = Math.hypot(ddx, ddz);
      if (dd < ob.r + 1.6) { const f = (ob.r + 1.6) / Math.max(0.1, dd); x = ob.x + ddx * f; z = ob.z + ddz * f; }
    }
    waveTotal++;
    spawnQueue.push({ kind, elite: false, at: waveElapsed + 0.05 + i * 0.3, fixed: { x, z } });
  });
  spawnQueue.sort((a, b) => a.at - b.at);
}
function endBossRecover(e, recoverT, kind) {
  e.state = 'bossRecover';
  e.attackT = 0;
  e.recoverT = recoverT;
  e.recoverDur = recoverT;
  e.recoverKind = kind;
  e.currentName = '';
  playAction(e, 'Idle_Loop', { fade: 0.25, force: true, timeScale: 1.15 });
}

function updateBossAI(e, dt) {
  updateBossVisuals(e, dt);
  const frac = e.hp / e.maxHp;
  const dx = player.root.position.x - e.root.position.x;
  const dz = player.root.position.z - e.root.position.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const targetYaw = Math.atan2(dx, dz);

  if (e.state === 'bossCharge') {
    e.attackT += dt;
    const sp = e.chargeSpeed;
    e.root.position.x += e.chargeDirX * sp * dt;
    e.root.position.z += e.chargeDirZ * sp * dt;
    e.yaw = e.chargeYaw;
    e.root.rotation.y = e.yaw;
    if (Math.random() < dt * 70) {
      combatFx.spawn(
        new THREE.Vector3(e.root.position.x + rand(-0.8, 0.8), rand(0.2, 1.6), e.root.position.z + rand(-0.8, 0.8)),
        new THREE.Vector3(rand(-0.6, 0.6), rand(0.8, 2.2), rand(-0.6, 0.6)), Math.random() > 0.5 ? C_EMBER : C_RED, rand(0.45, 0.8), { ay: 1, drag: 0.95, endColor: [0.1, 0, 0] }
      );
    }
    if (!e.attackHitDone && Math.hypot(player.root.position.x - e.root.position.x, player.root.position.z - e.root.position.z) < e.radius + 0.95) {
      e.attackHitDone = true;
      damagePlayer(e.damage, e.root.position.x - e.chargeDirX * 2, e.root.position.z - e.chargeDirZ * 2, 'boss');
    }
    const rad = Math.hypot(e.root.position.x, e.root.position.z);
    let blocked = rad > ARENA_RADIUS - 1.0 || e.attackT >= e.chargeDur;
    if (!blocked) {
      for (const ob of obstacles) {
        if (Math.hypot(e.root.position.x - ob.x, e.root.position.z - ob.z) < ob.r + e.radius * 0.45) { blocked = true; break; }
      }
    }
    if (blocked) {
      e.chargeCd = e.enraged ? 3.1 : 4.8;
      endBossRecover(e, e.enraged ? 0.55 : 0.72, 'charge');
      shakeTrauma = Math.min(1, shakeTrauma + 0.22);
      spawnRing({ x: e.root.position.x, z: e.root.position.z }, 2.6, 0xffc16a, 0.35, 0.14);
    }
    return;
  }

  if (e.state === 'bossChargeWindup') {
    e.attackT += dt;
    if (e.attackT >= e.chargeWindup) {
      e.state = 'bossCharge';
      e.attackT = 0;
      e.attackHitDone = false;
      sound.bossRoar();
      shakeTrauma = Math.min(1, shakeTrauma + 0.25);
    }
    return;
  }

  if (e.state === 'bossSlam') {
    e.attackT += dt;
    e.yaw = rotateToward(e.yaw, targetYaw, 1.6 * dt);
    e.root.rotation.y = e.yaw;
    if (!e.attackHitDone && e.attackT >= e.slamDur) {
      e.attackHitDone = true;
      resolveBossSlam(e);
    }
    if (e.attackT >= e.slamDur + 0.06) {
      e.slamCd = e.enraged ? 1.7 : 2.55;
      endBossRecover(e, e.enraged ? 0.48 : 0.64, 'slam');
    }
    return;
  }

  if (e.state === 'bossSummon') {
    e.attackT += dt;
    if (!e.summonDone && e.attackT >= 0.42) {
      e.summonDone = true;
      queueBossAdds(e);
    }
    if (e.attackT >= e.summonDur) {
      e.summonCd = 8;
      endBossRecover(e, 0.5, 'summon');
    }
    return;
  }

  if (e.state === 'bossRecover') {
    e.attackT += dt;
    e.yaw = rotateToward(e.yaw, targetYaw, 2.4 * dt);
    e.root.rotation.y = e.yaw;
    if (e.attackT >= e.recoverDur) {
      e.state = 'chase';
      e.cooldown = 2.25;
      e.currentName = '';
      playAction(e, 'Idle_Loop', { fade: 0.2, force: true });
    }
    return;
  }

  // chase / neutral
  e.cooldown = Math.max(0, e.cooldown - dt);
  e.slamCd -= dt;
  e.chargeCd -= dt;
  e.summonCd -= dt;

  if (!e.enraged && frac < 0.3) {
    e.enraged = true;
    e.speed *= 1.28;
    showToast('THE HOLLOW KING RAGES', 2400);
    sound.bossRoar();
    shakeTrauma = Math.min(1, shakeTrauma + 0.45);
    spawnRing({ x: e.root.position.x, z: e.root.position.z }, 7.5, 0xff3a1e, 0.7, 0.08);
  }
  if (!e.summoned1 && frac <= 0.7) { e.summoned1 = true; startBossSummon(e, ['imp', 'imp', 'puglin']); return; }
  if (!e.summoned2 && frac <= 0.38) { e.summoned2 = true; startBossSummon(e, ['imp', 'orc', 'puglin']); return; }

  if (e.chargeCd <= 0 && dist > 8.2 && e.cooldown <= 0) { startBossCharge(e); return; }
  if (e.slamCd <= 0 && dist < 5.4 && e.cooldown <= 0) { startBossSlam(e); return; }

  let moved = false;
  const stopAt = 3.5;
  if (dist > stopAt) {
    const step = e.speed * dt;
    e.root.position.x += (dx / dist) * step;
    e.root.position.z += (dz / dist) * step;
    moved = true;
  } else if (dist < 2.5 && dist > 0.01) {
    const step = e.speed * 0.45 * dt;
    e.root.position.x -= (dx / dist) * step;
    e.root.position.z -= (dz / dist) * step;
  }
  e.yaw = rotateToward(e.yaw, targetYaw, (moved ? 3.8 : 2.8) * dt);
  e.root.rotation.y = e.yaw;
  if (moved) {
    // boss idles with heavy breathing while closing distance
    if (e.currentName !== e.cfg.moveClip) e.playWalk = true;
    playAction(e, e.cfg.moveClip, { fade: 0.25, timeScale: e.enraged ? 1.7 : 1.25 });
  } else {
    playAction(e, e.cfg.idleClip, { fade: 0.25, timeScale: 1 });
  }
}

function updateBossBar() {
  let boss = null;
  for (const e of enemies) if (e.isBoss && e.alive) { boss = e; break; }
  if (!boss) return;
  const pct = clamp(boss.hp / boss.maxHp, 0, 1) * 100;
  ui.bossFill.style.width = pct + '%';
  ui.bossChip.style.width = (Math.ceil(pct / 25) * 25) + '%';
}

function separateAndResolve() {
  const active = enemies.filter((e) => e.alive && e.state !== 'spawning');
  // enemy–enemy spacing
  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    if (a.state === 'bossCharge') continue;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      if (b.state === 'bossCharge') continue;
      let dx = b.root.position.x - a.root.position.x, dz = b.root.position.z - a.root.position.z;
      let d = Math.hypot(dx, dz);
      const min = (a.radius + b.radius) * 0.82;
      if (d < min) {
        if (d < 0.001) { dx = rand(-1, 1); dz = rand(-1, 1); d = Math.hypot(dx, dz) || 1; }
        const push = (min - d) * 0.5;
        const nx = dx / d, nz = dz / d;
        if (a.isBoss) { b.root.position.x += nx * push * 2; b.root.position.z += nz * push * 2; }
        else if (b.isBoss) { a.root.position.x -= nx * push * 2; a.root.position.z -= nz * push * 2; }
        else {
          a.root.position.x -= nx * push; a.root.position.z -= nz * push;
          b.root.position.x += nx * push; b.root.position.z += nz * push;
        }
      }
    }
  }
  // player–enemy spacing
  if (player && !player.dead) {
    for (const e of active) {
      if (e.state === 'bossCharge') continue;
      const dx = player.root.position.x - e.root.position.x;
      const dz = player.root.position.z - e.root.position.z;
      const d = Math.hypot(dx, dz);
      const min = e.radius + 0.42;
      if (d < min && d > 0.001) {
        const push = min - d;
        if (e.isBoss) {
          player.root.position.x += (dx / d) * push;
          player.root.position.z += (dz / d) * push;
        } else {
          player.root.position.x += (dx / d) * push * 0.72;
          player.root.position.z += (dz / d) * push * 0.72;
          e.root.position.x -= (dx / d) * push * 0.28;
          e.root.position.z -= (dz / d) * push * 0.28;
        }
      }
    }
    resolveAgainstWorld(player.root.position, 0.42);
  }
  for (const e of active) {
    resolveAgainstWorld(e.root.position, e.radius * (e.isBoss ? 0.7 : 0.9));
  }
}

function resolveAgainstWorld(pos, radius) {
  for (const ob of obstacles) {
    const dx = pos.x - ob.x, dz = pos.z - ob.z;
    const d = Math.hypot(dx, dz);
    const min = ob.r + radius;
    if (d < min && d > 0.0001) {
      const push = min - d;
      pos.x += (dx / d) * push;
      pos.z += (dz / d) * push;
    } else if (d <= 0.0001) {
      pos.x += min;
    }
  }
  const maxR = ARENA_RADIUS - radius * 0.3;
  const r = Math.hypot(pos.x, pos.z);
  if (r > maxR) {
    pos.x = (pos.x / r) * maxR;
    pos.z = (pos.z / r) * maxR;
  }
}

function updateEnemyBars() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const e of enemies) {
    if (e.isBoss) continue;
    if (!e.el) continue;
    if (!e.alive || e.state === 'spawning') {
      if (e.el.style.display !== 'none') { e.el.style.display = 'none'; if (e.nameEl) e.nameEl.style.display = 'none'; }
      continue;
    }
    _v3.set(e.root.position.x, e.root.position.y + e.height + 0.34, e.root.position.z).project(camera);
    const vis = _v3.z > -1 && _v3.z < 1 && Math.abs(_v3.x) < 1.15 && Math.abs(_v3.y) < 1.2;
    if (!vis) {
      if (e.el.style.display !== 'none') e.el.style.display = 'none';
      if (e.nameEl && e.nameEl.style.display !== 'none') e.nameEl.style.display = 'none';
      continue;
    }
    const sx = (_v3.x * 0.5 + 0.5) * w, sy = (-_v3.y * 0.5 + 0.5) * h;
    e.el.style.display = 'block';
    e.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    e.fillEl.style.width = (clamp(e.hp / e.maxHp, 0, 1) * 100).toFixed(1) + '%';
    if (e.nameEl) {
      e.nameEl.style.display = 'block';
      e.nameEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${(sy - 14).toFixed(1)}px)`;
    }
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   RUN END & SIMULATION
   ═══════════════════════════════════════════════════════════════════════════ */
function onBossDefeated(e) {
  if (state === 'victory' || state === 'ended') return;
  state = 'victory';
  spawnQueue = [];
  ui.bossFill.style.width = '0%';
  ui.bossChip.style.width = '0%';
  const pos = { x: e.root.position.x, z: e.root.position.z };
  spawnRing(pos, 12, 0xffc66e, 0.95, 0.06);
  spawnRing(pos, 9, 0xa66bff, 0.75, 0.1);
  shakeTrauma = 1;
  hitstop = Math.max(hitstop, 0.13);
  flashScreen('heal');
  releasePointer();
  sound.tone(140, 48, 1.3, 'sawtooth', 0.24, 0, 0.05);
  schedule(0.45, () => {
    for (const a of enemies) if (a !== e && a.alive) killEnemy(a, { silent: true });
  });
  schedule(0.7, () => {
    sound.victory();
    showBanner('THE LONG NIGHT ENDS', 'GROM HAS FALLEN', 'Dawn stirs over Duskhollow.', 'gold');
    spawnRing({ x: 0, z: 0 }, 16, 0xffe0a0, 1.3, 0.035);
    flashScreen('heal');
  });
  schedule(2.9, () => finishRun(true));
}

function finishRun(win) {
  if (state === 'ended') return;
  runToken++;
  clearSchedules();
  clearInputState();
  state = 'ended';
  releasePointer();
  ui.touch.classList.add('hidden');
  const prevBest = Number(localStorage.getItem('duskblade-highscore') || 0) || 0;
  const isHigh = run.score > prevBest;
  const best = isHigh ? run.score : prevBest;
  if (isHigh) {
    try { localStorage.setItem('duskblade-highscore', String(Math.round(run.score))); } catch (err) { /* ignore */ }
  }
  const wavesCleared = win ? WAVES.length : waveIndex;
  ui.end.classList.remove('hidden');
  ui.end.classList.toggle('victory', win);
  ui.end.classList.toggle('defeat', !win);
  ui.endTitle.className = 'modal-title end-title ' + (win ? 'victory' : 'defeat');
  if (win) {
    ui.endKicker.textContent = 'THE VIGIL HOLDS · DAWN BREAKS';
    ui.endTitle.textContent = 'DAWN BREAKS';
    ui.endCopy.textContent = 'The Hollow King falls. For the first time in an age, Duskhollow hears its bell ring — and the last lights of the village burn on.';
  } else {
    ui.endKicker.textContent = 'THE VIGIL IS BROKEN';
    ui.endTitle.textContent = 'THE LIGHT FADES';
    ui.endCopy.textContent = 'The square falls silent beneath the roots. Yet embers remember every blade that stood against the dark. Rise, and hold the vigil once more.';
  }
  ui.statWaves.textContent = `${wavesCleared} / ${WAVES.length}`;
  ui.statKills.textContent = fmtScore(run.kills);
  ui.statCombo.textContent = fmtScore(run.bestCombo);
  ui.statScore.textContent = fmtScore(run.score);
  ui.statTime.textContent = fmtTime(run.time);
  ui.highscoreNote.classList.toggle('hidden', !isHigh);
  ui.highscore.textContent = `Best: ${fmtScore(best)}`;
  setTimeout(() => { if (state === 'ended') ui.againBtn.focus({ preventScroll: true }); }, 180);
}

function updateSimulation(dt) {
  if (!player) return;
  run.time += dt;
  comboTimer -= dt;
  if (comboTimer <= 0) run.combo = 0;
  updateSchedules(dt);
  updatePlayer(dt);
  if (state === 'playing') updateWaveSpawns(dt);
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const keep = updateEnemy(e, dt);
    if (!keep) {
      removeEnemyObject(e);
      enemies.splice(i, 1);
    }
  }
  if (state === 'playing' || state === 'transition' || state === 'intermission' || state === 'victory') {
    separateAndResolve();
  }
  updateEffects(dt);
  combatFx.update(dt);
  if (player.mixer) player.mixer.update(dt);
  updateBossBar();
  if (state === 'playing' && spawnQueue.length === 0 && enemies.every((e) => !e.alive)) {
    onWaveCleared();
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   HUD
   ═══════════════════════════════════════════════════════════════════════════ */
const touchBtns = {
  nova: document.querySelector('.ps-face[data-action="nova"]'),
  heal: document.querySelector('.ps-l1'),
  dodge: document.querySelector('.ps-face[data-action="dodge"]'),
  heavy: document.querySelector('.ps-face[data-action="heavy"]'),
  attack: document.querySelector('.ps-face[data-action="attack"]'),
  pause: document.querySelector('.ps-r1'),
};
const hudCache = { combo: -1, score: '', timer: '', waveFill: -1, enemies: '', hp: '', flask: -1 };
function setText(el, key, value) {
  if (hudCache[key] === value) return;
  hudCache[key] = value;
  el.textContent = value;
}
function renderHud() {
  if (!player) return;
  const p = player;
  const hpPct = clamp(p.hp / playerStats.maxHp, 0, 1) * 100;
  ui.hpFill.style.width = hpPct.toFixed(1) + '%';
  ui.hpBar.classList.toggle('low', p.hp / playerStats.maxHp < 0.3 && p.hp > 0);
  setText(ui.hpText, 'hp', `${Math.ceil(p.hp)} / ${playerStats.maxHp}`);
  ui.resolveFill.style.width = clamp(p.resolve, 0, 100).toFixed(1) + '%';
  ui.resolveBar.classList.toggle('full', p.resolve >= 50);
  ui.resolveText.classList.toggle('full', p.resolve >= 50);
  ui.resolveText.textContent = p.resolve >= 50 ? 'SUNBURST READY' : `RESOLVE ${Math.floor(p.resolve)} / 50`;
  setText(ui.score, 'score', fmtScore(run.score));
  setText(ui.waveTimer, 'timer', fmtTime(run.time));
  const fill = waveTotal > 0 ? (waveKilled / waveTotal) * 100 : 0;
  if (hudCache.waveFill !== fill) {
    hudCache.waveFill = fill;
    ui.waveFill.style.width = clamp(fill, 0, 100).toFixed(1) + '%';
  }
  const remaining = spawnQueue.length + enemies.filter((e) => e.alive).length;
  const countLabel = remaining === 1 ? '1 FOE REMAINS' : `${remaining} FOES REMAIN`;
  setText(ui.enemyCount, 'enemies', countLabel);
  if (run.combo >= 2) {
    ui.comboBadge.classList.remove('hidden');
    if (hudCache.combo !== run.combo) {
      hudCache.combo = run.combo;
      ui.comboCount.textContent = String(run.combo);
      ui.comboBadge.style.animation = 'none';
      void ui.comboBadge.offsetWidth;
      ui.comboBadge.style.animation = '';
    }
  } else {
    ui.comboBadge.classList.add('hidden');
    hudCache.combo = -1;
  }
  // abilities
  const novaReady = p.resolve >= 50;
  ui.abNova.classList.toggle('ready', novaReady);
  ui.abNova.classList.toggle('cooling', !novaReady);
  ui.cdNova.textContent = novaReady ? '' : `${Math.floor(p.resolve)}%`;
  ui.abNova.style.setProperty('--cd', novaReady ? '0%' : `${clamp((50 - p.resolve) / 50, 0, 1) * 100}%`);
  const dodgeCd = p.dodgeCd;
  ui.abDodge.classList.toggle('cooling', dodgeCd > 0);
  ui.abDodge.style.setProperty('--cd', dodgeCd > 0 ? `${clamp(dodgeCd / (playerStats.dodgeCd + 0.47), 0, 1) * 100}%` : '0%');
  ui.cdDodge.textContent = dodgeCd > 0 ? dodgeCd.toFixed(1) : '';
  const healLocked = p.flasks <= 0;
  const healCd = p.healCd > 0;
  ui.abHeal.classList.toggle('depleted', healLocked);
  ui.abHeal.classList.toggle('cooling', healCd);
  ui.abHeal.style.setProperty('--cd', healCd ? `${clamp(p.healCd / 1.05, 0, 1) * 100}%` : '0%');
  ui.cdHeal.textContent = healCd ? p.healCd.toFixed(1) : '';
  if (hudCache.flask !== p.flasks) {
    hudCache.flask = p.flasks;
    ui.flaskCount.textContent = String(p.flasks);
    if (ui.touchFlaskCount) ui.touchFlaskCount.textContent = String(p.flasks);
  }
  if (waveIndex === 0 && run.time > 11) ui.hint.classList.add('fade');
  // touch pad: PS-style face buttons + L1 flask shoulder
  if (touchBtns.nova) {
    touchBtns.nova.classList.toggle('ready', novaReady);
    touchBtns.nova.classList.toggle('cooling', !novaReady);
    touchBtns.dodge.classList.toggle('cooling', dodgeCd > 0);
    touchBtns.dodge.classList.toggle('depleted', dodgeCd > 0);
    touchBtns.heal.classList.toggle('depleted', healLocked);
    touchBtns.heal.classList.toggle('cooling', healCd);
  }
}

/* ═══════════════════════════════════════════════════════════════════════════
   CAMERA & AMBIENT
   ═══════════════════════════════════════════════════════════════════════════ */
const cam = {
  yaw: 0, pitch: 0.34, dist: 9.7,
  pos: new THREE.Vector3(8, 6, 17), look: new THREE.Vector3(0, 1.5, 0), snap: true,
};
const _camTarget = new THREE.Vector3(), _camDesired = new THREE.Vector3(), _camFwd = new THREE.Vector3(), _camRight = new THREE.Vector3(), _camUp = new THREE.Vector3(0, 1, 0);

function snapCamera() {
  cam.yaw = 0;
  cam.pitch = 0.34;
  cam.dist = 9.7;
  cam.snap = true;
  shakeTrauma = 0;
}
function updateCameraGameplay(dt) {
  if (!player) return;
  const p = player.root.position;
  _camTarget.set(p.x, 1.55, p.z);
  const horiz = Math.cos(cam.pitch) * cam.dist;
  _camDesired.set(
    _camTarget.x + Math.sin(cam.yaw) * horiz,
    _camTarget.y + Math.sin(cam.pitch) * cam.dist + 0.4,
    _camTarget.z + Math.cos(cam.yaw) * horiz
  );
  if (cam.snap) {
    cam.pos.copy(_camDesired);
    cam.look.copy(_camTarget);
    cam.snap = false;
  } else {
    const kp = 1 - Math.exp(-9.5 * dt), kl = 1 - Math.exp(-13 * dt);
    cam.pos.lerp(_camDesired, kp);
    cam.look.lerp(_camTarget, kl);
  }
  shakeTrauma = Math.max(0, shakeTrauma - dt * 1.65);
  const sh = shakeTrauma * shakeTrauma;
  const sx = (Math.random() - 0.5) * 0.55 * sh, sy = (Math.random() - 0.5) * 0.45 * sh, sz = (Math.random() - 0.5) * 0.3 * sh;
  camera.position.set(cam.pos.x + sx, cam.pos.y + sy, cam.pos.z + sz);
  camera.lookAt(cam.look.x + sx * 0.4, cam.look.y + sy * 0.4, cam.look.z);
  const targetFov = 56 + shakeTrauma * 2.5;
  if (Math.abs(camera.fov - targetFov) > 0.02) {
    camera.fov = damp(camera.fov, targetFov, 9, dt);
    camera.updateProjectionMatrix();
  }
}
function updateTitleCamera(dt) {
  titleT += dt;
  const angle = 0.72 + titleT * 0.038;
  const radius = 17.8;
  camera.position.set(Math.sin(angle) * radius, 5.2 + Math.sin(titleT * 0.2) * 0.35, Math.cos(angle) * radius);
  _camTarget.set(0, 2.35, 0);
  _camFwd.subVectors(_camTarget, camera.position).normalize();
  _camRight.crossVectors(_camFwd, _camUp).normalize();
  const shift = window.innerWidth > 820 ? 4.6 : window.innerWidth > 560 ? 1.8 : 0.7;
  _camDesired.copy(_camTarget).addScaledVector(_camRight, -shift);
  camera.lookAt(_camDesired);
  if (Math.abs(camera.fov - 52) > 0.05) {
    camera.fov = damp(camera.fov, 52, 3, dt);
    camera.updateProjectionMatrix();
  }
}

function spawnFireParticle(em) {
  const p = new THREE.Vector3(
    em.x + rand(-em.spread, em.spread),
    em.y + rand(-0.05, 0.15),
    em.z + rand(-em.spread, em.spread)
  );
  if (em.smoke) {
    fireFx.points.material.size = 0.5;
    fireFx.spawn(p, new THREE.Vector3(rand(-em.drift, em.drift), em.rise * rand(0.6, 1.25), rand(-em.drift, em.drift) * 0.5), em.color, em.life * rand(0.75, 1.25), { ay: em.upAccel, drag: 0.985, endColor: em.endColor });
  } else {
    fireFx.spawn(p, new THREE.Vector3(rand(-em.drift, em.drift), em.rise * rand(0.65, 1.3), rand(-em.drift, em.drift)), em.color, em.life * rand(0.7, 1.3), { ay: em.upAccel, drag: 0.955, endColor: em.endColor });
  }
}
function updateAmbient(dt) {
  W.worldTime += dt;
  skyUniforms.uTime.value = W.worldTime;
  sky.position.copy(camera.position);
  const t = W.worldTime;
  for (const s of W.flameSprites) {
    const ud = s.userData;
    const f = 1 + Math.sin(t * 11 + ud.phase) * 0.07 + Math.sin(t * 23.7 + ud.phase * 2.1) * 0.045;
    s.scale.setScalar(ud.baseScale * f);
    s.material.opacity = ud.baseOpacity * (0.86 + 0.14 * Math.sin(t * 17 + ud.phase));
  }
  for (const l of W.fireLights) {
    l.light.intensity = l.base * (0.84 + 0.1 * Math.sin(t * 9.5 + l.phase) + 0.06 * Math.sin(t * 21.3 + l.phase * 2.4));
  }
  for (const f of W.fogs) {
    const s = f.base * (1 + 0.1 * Math.sin(t * 6.5 + f.phase));
    f.mesh.scale.set(s, s * 0.6, s);
  }
  for (const em of W.fireEmitters) {
    em.acc += dt * em.rate;
    let guard = 0;
    while (em.acc >= 1 && guard < 8) {
      em.acc -= 1;
      spawnFireParticle(em);
      guard++;
    }
  }
  // ambient embers drifting through the square
  W.emberAcc += dt * 15;
  while (W.emberAcc >= 1) {
    W.emberAcc -= 1;
    const a = Math.random() * TAU;
    const r = rand(3, 24);
    fireFx.spawn(
      new THREE.Vector3(Math.sin(a) * r, rand(0.2, 5.5), Math.cos(a) * r),
      new THREE.Vector3(rand(-0.25, 0.25), rand(0.25, 0.75), rand(-0.25, 0.25)),
      Math.random() > 0.3 ? [1.5, 0.62, 0.2] : [1.4, 0.9, 0.45], rand(3.5, 7.5), { ay: 0.05, drag: 0.998, endColor: [0.02, 0.0, 0.0] }
    );
  }
  fireFx.update(dt);
}

/* ═══════════════════════════════════════════════════════════════════════════
   INPUT
   ═══════════════════════════════════════════════════════════════════════════ */
const dragMouse = { active: false, x: 0, y: 0 };
const lookDrag = { id: null, x: 0, y: 0 };
let lastTouchAt = -9999;
const inGameStates = () => state === 'playing' || state === 'transition' || state === 'intermission' || state === 'dead' || state === 'victory';

function clearInputState() {
  keys.clear();
  resetDpad();
  dragMouse.active = false;
  lookDrag.id = null;
  document.querySelectorAll('.ps-face.pressed, .ps-shoulder.pressed').forEach((b) => b.classList.remove('pressed'));
}
function updateTouchModeVisuals() {
  ui.app.classList.toggle('touch-mode', touchMode);
  if (!touchMode) ui.touch.classList.add('hidden');
  else if (inGameStates()) ui.touch.classList.remove('hidden');
}
function enableTouchMode() {
  if (touchMode) return;
  touchMode = true;
  if (pointerLocked) releasePointer();
  updateTouchModeVisuals();
  if (inGameStates()) ui.touch.classList.remove('hidden');
}
function highlightDpad() {
  if (!ui.dpad) return;
  ui.dpad.querySelectorAll('.dpad-btn').forEach((b) => {
    const dir = b.dataset.dir;
    const on = (dir === 'up' && dpad.y > 0.3) || (dir === 'down' && dpad.y < -0.3) || (dir === 'left' && dpad.x < -0.3) || (dir === 'right' && dpad.x > 0.3);
    b.classList.toggle('active', on);
  });
}
function updateDpadFromEvent(e) {
  const rect = ui.dpad.getBoundingClientRect();
  const dx = e.clientX - (rect.left + rect.width / 2);
  const dy = e.clientY - (rect.top + rect.height / 2);
  const len = Math.hypot(dx, dy);
  if (len < rect.width * 0.085) { dpad.x = 0; dpad.y = 0; highlightDpad(); return; }
  // Snap to eight digital directions so any D-pad press moves at full speed.
  const octant = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4));
  const angle = octant * (Math.PI / 4);
  dpad.x = Math.abs(Math.cos(angle)) < 0.01 ? 0 : Math.cos(angle);
  dpad.y = Math.abs(Math.sin(angle)) < 0.01 ? 0 : Math.sin(angle);
  highlightDpad();
}
function resetDpad() {
  dpad.active = false; dpad.id = null; dpad.x = 0; dpad.y = 0;
  highlightDpad();
}
function enableLookOnCanvas(e) {
  if (e.pointerType !== 'touch' || state !== 'playing') return;
  if (!touchMode) enableTouchMode();
  if (lookDrag.id !== null) return;
  lookDrag.id = e.pointerId;
  lookDrag.x = e.clientX;
  lookDrag.y = e.clientY;
  try { ui.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
}
ui.canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') { lastTouchAt = performance.now(); enableLookOnCanvas(e); }
});
ui.dpad.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  if (!touchMode) enableTouchMode();
  if (state !== 'playing') return;
  if (dpad.active) return;
  dpad.active = true;
  dpad.id = e.pointerId;
  try { ui.dpad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  updateDpadFromEvent(e);
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') lastTouchAt = performance.now();
  if (dpad.active && e.pointerId === dpad.id) {
    e.preventDefault();
    updateDpadFromEvent(e);
  }
  if (lookDrag.id === e.pointerId) {
    const dx = e.clientX - lookDrag.x, dy = e.clientY - lookDrag.y;
    lookDrag.x = e.clientX; lookDrag.y = e.clientY;
    if (state === 'playing') {
      cam.yaw -= dx * 0.0062;
      cam.pitch = clamp(cam.pitch + dy * 0.0052, 0.08, 1.06);
    }
  }
}, { passive: false });
function endTouchPointer(e) {
  if (dpad.active && e.pointerId === dpad.id) resetDpad();
  if (lookDrag.id === e.pointerId) lookDrag.id = null;
}
window.addEventListener('pointerup', endTouchPointer);
window.addEventListener('pointercancel', endTouchPointer);
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    lastTouchAt = performance.now();
    if (!touchMode) enableTouchMode();
  }
}, true);

ui.touch.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('.ps-face, .ps-shoulder');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  lastTouchAt = performance.now();
  if (!touchMode) enableTouchMode();
  btn.classList.add('pressed');
  const action = btn.dataset.action;
  if (action === 'pause') { togglePause(); }
  else handleAction(action);
});
const clearPressed = () => document.querySelectorAll('.ps-face.pressed, .ps-shoulder.pressed').forEach((b) => b.classList.remove('pressed'));
window.addEventListener('pointerup', clearPressed);
window.addEventListener('pointercancel', clearPressed);
ui.abilityBar.addEventListener('click', (e) => {
  const btn = e.target.closest('.ability');
  if (!btn) return;
  handleAction(btn.dataset.action);
});

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'Tab') return;
  if (e.repeat) {
    if (state === 'playing' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    return;
  }
  if (state === 'title') {
    if (code === 'Enter' || code === 'Space') { e.preventDefault(); startFromTitle(); }
    return;
  }
  if (state === 'upgrade') {
    if (code === 'Digit1' || code === 'Numpad1') { e.preventDefault(); chooseBoon(0); }
    else if (code === 'Digit2' || code === 'Numpad2') { e.preventDefault(); chooseBoon(1); }
    else if (code === 'Digit3' || code === 'Numpad3') { e.preventDefault(); chooseBoon(2); }
    return;
  }
  if (state === 'paused') {
    if (code === 'Escape' || code === 'KeyP') {
      if (performance.now() - lastPauseAt > 160) { e.preventDefault(); togglePause(); }
    }
    return;
  }
  if (state === 'ended') {
    if (code === 'Enter') { e.preventDefault(); beginAgain(); }
    return;
  }
  if (state === 'playing') {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) e.preventDefault();
    if (code === 'Escape' || code === 'KeyP') {
      togglePause();
      return;
    }
    if (code === 'Space') { handleAction('dodge'); return; }
    if (code === 'KeyQ') { handleAction('nova'); return; }
    if (code === 'KeyE') { handleAction('heal'); return; }
    keys.add(code);
  }
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); });

ui.canvas.addEventListener('mousedown', (e) => {
  if (state !== 'playing') return;
  if (performance.now() - lastTouchAt < 700) return;
  if (e.button === 0) {
    if (!pointerLocked) { dragMouse.active = true; dragMouse.x = e.clientX; dragMouse.y = e.clientY; }
    handleAction('attack');
  } else if (e.button === 2) {
    if (!pointerLocked) { dragMouse.active = true; dragMouse.x = e.clientX; dragMouse.y = e.clientY; }
    handleAction('heavy');
  } else if (e.button === 1) {
    e.preventDefault();
    dragMouse.active = true; dragMouse.x = e.clientX; dragMouse.y = e.clientY;
  }
});
window.addEventListener('mousemove', (e) => {
  if (state !== 'playing') return;
  if (pointerLocked) {
    cam.yaw -= (e.movementX || 0) * 0.0023;
    cam.pitch = clamp(cam.pitch + (e.movementY || 0) * 0.0021, 0.08, 1.06);
  } else if (dragMouse.active) {
    const dx = e.clientX - dragMouse.x, dy = e.clientY - dragMouse.y;
    dragMouse.x = e.clientX; dragMouse.y = e.clientY;
    cam.yaw -= dx * 0.0042;
    cam.pitch = clamp(cam.pitch + dy * 0.0038, 0.08, 1.06);
  }
});
window.addEventListener('mouseup', () => { dragMouse.active = false; });
ui.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
ui.canvas.addEventListener('wheel', (e) => {
  if (state !== 'playing') return;
  e.preventDefault();
  cam.dist = clamp(cam.dist + e.deltaY * 0.0045, 6.2, 13.2);
}, { passive: false });

/* ─────────────────────────────── POINTER LOCK ─────────────────────────────── */
function requestPointer() {
  if (touchMode || state === 'ended' || state === 'paused' || state === 'upgrade' || state === 'title') return;
  if (document.pointerLockElement === ui.canvas) return;
  try {
    const p = ui.canvas.requestPointerLock();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (err) { /* pointer lock unavailable: drag-look fallback remains */ }
}
function releasePointer() {
  if (document.pointerLockElement === ui.canvas) {
    intentionalUnlock = true;
    try { document.exitPointerLock(); } catch (err) { /* ignore */ }
  }
}
document.addEventListener('pointerlockchange', () => {
  const wasLocked = pointerLocked;
  pointerLocked = document.pointerLockElement === ui.canvas;
  if (!pointerLocked && wasLocked && state === 'playing' && !intentionalUnlock) {
    togglePause();
  }
  intentionalUnlock = false;
});
document.addEventListener('pointerlockerror', () => { pointerLocked = false; });

/* ─────────────────────────────── FLOW ─────────────────────────────── */
function placeHeroAtTitle() {
  player.root.position.set(2.6, 0, 6.9);
  player.yaw = Math.atan2(-2.6, -6.9);
  player.root.rotation.y = player.yaw;
  player.root.scale.setScalar(1);
  player.model.position.set(0, 0, 0);
  player.model.scale.setScalar(1);
  player.root.visible = true;
  player.dead = false;
  player.action = null;
  player.pending = null;
  player.hp = playerStats?.maxHp || 100;
  playAction(player, 'Idle_Loop', { fade: 0, force: true });
}

function startFromTitle() {
  if (state !== 'title') return;
  audioStarted = true;
  sound.init();
  sound.uiClick();
  ui.start.classList.add('exiting');
  ui.start.style.pointerEvents = 'none';
  resetRun();
  // Title overlay lingers for a beat while the camera dives into the square.
  setTimeout(() => {
    ui.start.classList.add('hidden');
    ui.start.classList.remove('exiting');
    ui.start.style.pointerEvents = '';
  }, 520);
  requestPointer();
}
function beginAgain() {
  if (state !== 'ended') return;
  sound.init();
  sound.uiClick();
  resetRun();
  requestPointer();
}
function restartFromPause() {
  if (state !== 'paused') return;
  sound.init();
  sound.uiClick();
  resetRun();
  requestPointer();
}
function togglePause() {
  if (state === 'playing') {
    state = 'paused';
    lastPauseAt = performance.now();
    releasePointer();
    clearInputState();
    ui.pause.classList.remove('hidden');
    sound.uiClick();
  } else if (state === 'paused') {
    if (performance.now() - lastPauseAt < 140) return;
    state = 'playing';
    ui.pause.classList.add('hidden');
    requestPointer();
    sound.uiClick();
  }
}
function returnToTitle() {
  runToken++;
  clearSchedules();
  clearEnemies();
  clearEffects();
  clearFloaters();
  spawnQueue = [];
  clearInputState();
  releasePointer();
  state = 'title';
  titleT = 0;
  comboTimer = 0;
  hitstop = 0;
  shakeTrauma = 0;
  if (player.mixer) player.mixer.stopAllAction();
  player.current = null; player.currentName = '';
  placeHeroAtTitle();
  ui.hud.classList.add('hidden');
  ui.pause.classList.add('hidden');
  ui.upgrade.classList.add('hidden');
  ui.end.classList.add('hidden');
  ui.bossBar.classList.add('hidden');
  ui.touch.classList.add('hidden');
  ui.banner.classList.remove('show');
  ui.toast.classList.remove('show');
  ui.start.classList.remove('hidden', 'exiting');
  ui.start.style.pointerEvents = '';
  snapCamera();
}

window.addEventListener('blur', () => {
  if (state === 'playing' && !touchMode) togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') togglePause();
});
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

ui.playBtn.addEventListener('click', startFromTitle);
ui.soundBtn.addEventListener('click', () => {
  sound.init();
  sound.setEnabled(!sound.enabled);
  sound.uiClick();
});
ui.pauseBtn.addEventListener('click', () => { if (state === 'playing') togglePause(); });
ui.resumeBtn.addEventListener('click', () => togglePause());
ui.restartBtn.addEventListener('click', restartFromPause);
ui.quitBtn.addEventListener('click', returnToTitle);
ui.againBtn.addEventListener('click', beginAgain);
ui.titleBtn.addEventListener('click', returnToTitle);

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN LOOP & BOOT
   ═══════════════════════════════════════════════════════════════════════════ */
let lastFrame = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const realDt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;
  if (state === 'loading') return;

  if (state === 'title') {
    updateTitleCamera(realDt);
    updateAmbient(realDt);
    if (player && player.mixer) player.mixer.update(realDt);
    renderer.render(scene, camera);
    return;
  }
  if (state === 'paused' || state === 'upgrade' || state === 'ended') {
    renderer.render(scene, camera);
    return;
  }

  updateAmbient(realDt);
  let dt = realDt;
  if (hitstop > 0) {
    hitstop -= realDt;
    dt = 0;
  }
  // Substep long frames so combat and timers stay real-time down to ~10 fps.
  const steps = dt > 0 ? Math.max(1, Math.ceil(dt / 0.034)) : 1;
  for (let i = 0; i < steps; i++) updateSimulation(dt / steps);
  updateCameraGameplay(realDt);
  updateFloaters(realDt);
  updateEnemyBars();
  renderHud();
  renderer.render(scene, camera);
}

async function boot() {
  sound.setEnabled(sound.enabled);
  if (IS_TOUCH_HARDWARE) {
    touchMode = true;
    updateTouchModeVisuals();
  }
  try {
    await loadAssets();
  } catch (err) {
    console.error(err);
    ui.loadLabel.textContent = 'The vale could not be summoned. Refresh to try again.';
    ui.loadPct.textContent = '!';
    return;
  }
  ui.loadLabel.textContent = 'The vale awakens…';
  ui.loadFill.style.width = '100%';
  ui.loadPct.textContent = '100%';
  try {
    indexTemplates();
    buildSquareAndWorld();
    setupPlayer();
    playerStats = getBaseStats();
    player.hp = playerStats.maxHp;
    placeHeroAtTitle();
  } catch (err) {
    console.error(err);
    ui.loadLabel.textContent = 'The vale could not be summoned. Refresh to try again.';
    ui.loadPct.textContent = '!';
    return;
  }
  lastFrame = performance.now();
  requestAnimationFrame(frame);
  setTimeout(() => {
    ui.loading.style.opacity = '0';
    ui.loading.style.pointerEvents = 'none';
    ui.start.classList.remove('hidden');
    state = 'title';
    titleT = 0;
    lastFrame = performance.now();
    setTimeout(() => ui.loading.classList.add('hidden'), 950);
  }, 360);
}

/* ═══════════════════════════════════════════════════════════════════════════
   QA / AUTOMATION HOOK
   Read-only run introspection plus a few deterministic helpers used by the
   automated browser playtest. Harmless in normal play.
   ═══════════════════════════════════════════════════════════════════════════ */
window.__duskblade = {
  get state() { return state; },
  get waveIndex() { return waveIndex; },
  get waveCount() { return WAVES.length; },
  get waveName() { return WAVES[waveIndex]?.name || ''; },
  get waveKilled() { return waveKilled; },
  get waveTotal() { return waveTotal; },
  get spawnPending() { return spawnQueue.length; },
  get enemies() {
    return enemies.map((e) => ({
      kind: e.kind, elite: !!e.elite, isBoss: !!e.isBoss, hp: Math.round(e.hp), maxHp: Math.round(e.maxHp),
      state: e.state, alive: !!e.alive, x: +e.root.position.x.toFixed(2), z: +e.root.position.z.toFixed(2),
    }));
  },
  get enemiesAlive() { return enemies.filter((e) => e.alive && e.state !== 'dead').length; },
  get player() {
    if (!player) return null;
    return {
      hp: Math.round(player.hp * 10) / 10, maxHp: playerStats?.maxHp, resolve: Math.round(player.resolve),
      flasks: player.flasks, x: +player.root.position.x.toFixed(2), z: +player.root.position.z.toFixed(2),
      yaw: +player.yaw.toFixed(2), action: player.action?.name || null, dead: !!player.dead,
      invuln: +player.invuln.toFixed(2), dodgeCd: +player.dodgeCd.toFixed(2), heavyCd: +player.heavyCd.toFixed(2),
      healCd: +player.healCd.toFixed(2), moving: !!player.moving,
    };
  },
  get run() { return { ...run }; },
  get boons() { return { ...boons }; },
  get boonChoices() { return boonChoices.map((b) => b.id); },
  get touchMode() { return touchMode; },
  get dpad() { return { active: dpad.active, x: dpad.x, y: dpad.y }; },
  get pointerLocked() { return pointerLocked; },
  get camera() { return { yaw: +cam.yaw.toFixed(2), pitch: +cam.pitch.toFixed(2), dist: +cam.dist.toFixed(2) }; },
  get renderInfo() {
    return {
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frame: renderer.info.render.frame,
      programs: renderer.info.programs ? renderer.info.programs.length : 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
      size: renderer.getSize(new THREE.Vector2()).toArray(), pixelRatio: renderer.getPixelRatio(),
      contextLost: renderer.getContext().isContextLost(),
      renderer: (() => { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; })(),
    };
  },
  get sceneStats() {
    let meshes = 0, skinned = 0, lights = 0, shadowCasters = 0;
    scene.traverse((o) => { if (o.isMesh) { meshes++; if (o.isSkinnedMesh) skinned++; if (o.castShadow) shadowCasters++; } if (o.isLight) lights++; });
    return { meshes, skinned, lights, shadowCasters, children: scene.children.length };
  },
  // Deterministic helpers for automated playtests.
  startFromTitle,
  chooseBoon,
  handleAction,
  togglePause,
  beginAgain,
  returnToTitle,
  damageEnemy,
  damagePlayer,
  killAll() {
    let n = 0;
    for (const e of [...enemies]) {
      if (e.alive && e.state !== 'spawning') { damageEnemy(e, 999999, { noCombo: true }); n++; }
    }
    return n;
  },
  clearSpawns() { spawnQueue = []; },
  heal() { if (player) { player.hp = playerStats.maxHp; player.resolve = 100; } },
  advance(seconds, step = 1 / 30) {
    const n = Math.max(1, Math.min(4000, Math.round(seconds / step)));
    for (let i = 0; i < n; i++) {
      if (state === 'paused' || state === 'upgrade' || state === 'ended' || state === 'title') break;
      updateSimulation(step);
    }
    updateEnemyBars();
    renderHud();
    return state;
  },
  teleport(x, z) {
    if (!player) return;
    player.root.position.set(x, 0, z);
    player.lastFloor = null;
    snapCamera();
  },
};

// Populate the APK download label from the build manifest (public/downloads/apk.json).
fetch('./downloads/apk.json', { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : null))
  .then((info) => { if (info && info.sizeLabel && ui.apkMeta) ui.apkMeta.textContent = `Android · ${info.sizeLabel}`; })
  .catch(() => {});

boot();
