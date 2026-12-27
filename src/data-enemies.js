/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — BESTIARY
   Every creature is built from the Quaternius packs already shipped with the
   game, retinted and scaled into regional families, plus hand-built bosses.
   ═══════════════════════════════════════════════════════════════════════════ */

const REGULAR = {
  imp: {
    asset: 'imp', scale: 0.95, radius: 0.55, height: 1.72, range: 1.9, speedMul: 1.5,
    moveClip: 'Sprint_Loop', idleClip: 'Idle_Loop', attackClip: 'Punch_Jab',
    windup: 0.36, recover: 0.46, cooldown: 1.05, attackPower: 1.0,
  },
  puglin: {
    asset: 'puglin', scale: 1.22, radius: 0.68, height: 1.3, range: 2.15, speedMul: 1.0,
    moveClip: 'Walk_Loop', idleClip: 'Idle_Loop', attackClip: 'Melee_Hook',
    windup: 0.48, recover: 0.55, cooldown: 1.4, attackPower: 1.0,
  },
  orc: {
    asset: 'orc', scale: 1.06, radius: 0.92, height: 2.0, range: 2.75, speedMul: 0.9,
    moveClip: 'Walk_Loop', idleClip: 'Idle_Loop', attackClip: 'OverhandThrow',
    windup: 0.7, recover: 0.8, cooldown: 1.85, attackPower: 1.0,
  },
};
const BOSS_BASE = {
  asset: 'orc', radius: 1.35, range: 3.4, speedMul: 0.78, boss: true,
  moveClip: 'Walk_Loop', idleClip: 'Idle_Loop', attackClip: 'Sword_Dash',
  windup: 0.82, recover: 0.78, cooldown: 2.1, attackPower: 1.0,
};

const mob = (id, base, o) => ({ id, ...REGULAR[base], ...o });
const boss = (id, o) => ({ id, ...BOSS_BASE, ...o });

export const ENEMIES = {
  /* ── Verdant Vale ── */
  shardling: mob('shardling', 'imp', {
    name: 'Shardling', level: 2, hp: 44, atk: 9, def: 2, res: 3, spd: 4.7,
    element: 'astral', weak: ['fire'], resist: ['astral'], xp: 24, gold: 9,
    tint: [0.78, 0.7, 1.3], glow: 0x8a6cff,
    blurb: 'A minor shard of the fallen star wearing an imp\'s shape. It hates open flame.',
  }),
  dust_puglin: mob('dust_puglin', 'puglin', {
    name: 'Dust Puglin', level: 4, hp: 86, atk: 12, def: 5, res: 3, spd: 3.5,
    element: 'earth', weak: ['wind'], resist: ['earth'], xp: 34, gold: 13,
    tint: [1.0, 0.86, 0.68],
    blurb: 'A roadside scavenger armed with a knotted stick. Bold in groups, bashful alone.',
  }),

  /* ── Whisperwood ── */
  gloom_imp: mob('gloom_imp', 'imp', {
    name: 'Gloom Imp', level: 6, hp: 84, atk: 15, def: 5, res: 5, spd: 5.0,
    element: 'astral', weak: ['fire'], resist: ['astral'], xp: 52, gold: 18,
    tint: [0.58, 0.92, 0.78], glow: 0x52c48c,
    blurb: 'Blight-touched imps that nest in hollow trunks. They flinch from fire.',
  }),
  thicket_puglin: mob('thicket_puglin', 'puglin', {
    name: 'Thicket Puglin', level: 6, hp: 136, atk: 17, def: 8, res: 5, spd: 3.6,
    element: 'earth', weak: ['fire'], resist: ['earth'], xp: 58, gold: 20,
    tint: [0.72, 1.0, 0.6],
    blurb: 'A moss-backed puglin that guards the old groves with a stubborn fury.',
  }),

  /* ── Lake of Echoes ── */
  reed_imp: mob('reed_imp', 'imp', {
    name: 'Reed Imp', level: 10, hp: 126, atk: 22, def: 8, res: 9, spd: 5.2,
    element: 'water', weak: ['ice'], resist: ['fire'], xp: 86, gold: 28,
    tint: [0.52, 0.88, 1.24], glow: 0x4cc6ff,
    blurb: 'It skims the shallows on webbed feet, giggling through the reeds.',
  }),
  fen_puglin: mob('fen_puglin', 'puglin', {
    name: 'Fen Puglin', level: 10, hp: 188, atk: 24, def: 12, res: 8, spd: 3.7,
    element: 'water', weak: ['ice'], resist: ['water'], xp: 96, gold: 30,
    tint: [0.62, 0.94, 0.94],
    blurb: 'A bog-dweller with lily pads for pauldrons and a very long memory.',
  }),

  /* ── Emberfall Badlands ── */
  ember_orc: mob('ember_orc', 'orc', {
    name: 'Ironbound Reaver', level: 15, hp: 300, atk: 32, def: 16, res: 10, spd: 3.0,
    element: 'fire', weak: ['ice'], resist: ['fire'], xp: 150, gold: 44,
    tint: [1.14, 0.7, 0.5],
    blurb: 'A soldier of the Ironbound warband. Loud, proud, and slow to turn.',
  }),
  cinder_puglin: mob('cinder_puglin', 'puglin', {
    name: 'Cinder Puglin', level: 14, hp: 224, atk: 29, def: 13, res: 10, spd: 4.0,
    element: 'fire', weak: ['ice'], resist: ['fire'], xp: 130, gold: 36,
    tint: [0.96, 0.6, 0.44],
    blurb: 'Ash-caked and quick. It throws handfuls of hot grit when it gets excited.',
  }),

  /* ── Frostspire Peaks ── */
  frost_imp: mob('frost_imp', 'imp', {
    name: 'Frost Imp', level: 20, hp: 224, atk: 38, def: 16, res: 18, spd: 5.4,
    element: 'ice', weak: ['fire'], resist: ['ice'], xp: 200, gold: 56,
    tint: [0.78, 0.96, 1.26], glow: 0x8fdcff,
    blurb: 'Ice-furred imps that ride the mountain wind down from the peaks.',
  }),
  frost_orc: mob('frost_orc', 'orc', {
    name: 'Rimebound Brute', level: 22, hp: 488, atk: 46, def: 24, res: 20, spd: 3.1,
    element: 'ice', weak: ['fire'], resist: ['ice'], xp: 270, gold: 72,
    tint: [0.74, 0.9, 1.16],
    blurb: 'An exile of the Ironbound who took the mountain\'s cold into his bones.',
  }),

  /* ── Starfall Strand ── */
  star_imp: mob('star_imp', 'imp', {
    name: 'Star-Eaten Imp', level: 27, hp: 332, atk: 52, def: 22, res: 25, spd: 5.7,
    element: 'astral', weak: ['light'], resist: ['astral'], xp: 330, gold: 90,
    tint: [1.08, 0.64, 1.24], glow: 0xc07cff,
    blurb: 'An imp that wandered too close to the wreck and swallowed a mote of Concord light.',
  }),
  void_puglin: mob('void_puglin', 'puglin', {
    name: 'Void Puglin', level: 28, hp: 528, atk: 56, def: 28, res: 24, spd: 4.2,
    element: 'astral', weak: ['light'], resist: ['astral'], xp: 350, gold: 95,
    tint: [0.7, 0.6, 1.0],
    blurb: 'Its shadow falls the wrong way. Light magic unravels it quickly.',
  }),
  sanctum_orc: mob('sanctum_orc', 'orc', {
    name: 'Sanctum Reaver', level: 30, hp: 768, atk: 64, def: 34, res: 30, spd: 3.3,
    element: 'astral', weak: ['light'], resist: ['astral', 'earth'], xp: 430, gold: 120,
    tint: [0.74, 0.72, 1.12],
    blurb: 'An Ironbound champion who swore himself to the thing inside the Spire.',
  }),

  /* ── Astral Spire ── */
  eclipse_orc: mob('eclipse_orc', 'orc', {
    name: 'Eclipse Sentinel', level: 34, hp: 920, atk: 74, def: 40, res: 36, spd: 3.5,
    element: 'astral', weak: ['light'], resist: ['astral', 'fire'], xp: 520, gold: 150,
    tint: [0.56, 0.5, 0.78],
    blurb: 'A sentinel of the Spire, hollowed out by the Eclipse and filled with its silence.',
  }),

  /* ── Bosses ── */
  blightwarden: boss('blightwarden', {
    name: 'The Blightwarden', title: 'Heart of the Rotting Grove', level: 8,
    scale: 1.74, hp: 1050, atk: 26, def: 12, res: 12, spd: 3.0, range: 3.5,
    element: 'earth', weak: ['fire'], resist: ['earth', 'water'], xp: 560, gold: 190,
    tint: [0.6, 0.95, 0.54], glow: 0x76d86a, abilities: ['slam', 'roots', 'adds'], adds: ['gloom_imp'],
    blurb: 'A grove-keeper of the old forest, bound in blight and turned against its own roots.',
  }),
  tidecaller: boss('tidecaller', {
    name: 'Tidecaller Maris', title: 'Voice of the Drowned Shrine', level: 14,
    scale: 1.62, hp: 1800, atk: 38, def: 18, res: 22, spd: 3.3, range: 3.5,
    element: 'water', weak: ['ice'], resist: ['water', 'fire'], xp: 1100, gold: 310,
    tint: [0.48, 0.88, 1.12], glow: 0x52c8ff, abilities: ['slam', 'wave', 'geysers', 'adds'], adds: ['reed_imp'],
    blurb: 'Once the shrine\'s guardian, now the lake\'s grief given a body.',
  }),
  warlord_karrg: boss('warlord_karrg', {
    name: 'Warlord Karrg', title: 'Ironbound Tyrant', level: 19,
    scale: 1.72, hp: 2650, atk: 52, def: 26, res: 22, spd: 3.5, range: 3.8,
    element: 'fire', weak: ['ice'], resist: ['fire', 'earth'], xp: 1800, gold: 430,
    tint: [1.06, 0.5, 0.34], glow: 0xff6a2e, abilities: ['slam', 'charge', 'wave', 'adds', 'enrage'], adds: ['ember_orc'],
    blurb: 'He burned the Puglin holds for sport. His axe has a name, and it is not a kind one.',
  }),
  frostbound_wyrm: boss('frostbound_wyrm', {
    name: 'Frostbound Wyrm', title: 'Terror Beneath the Ice', level: 25,
    scale: 2.02, hp: 3650, atk: 66, def: 34, res: 38, spd: 3.7, range: 4.2,
    element: 'ice', weak: ['fire'], resist: ['ice', 'water'], xp: 2700, gold: 620,
    tint: [0.7, 0.92, 1.28], glow: 0x9fe4ff, abilities: ['slam', 'breath', 'geysers', 'wave', 'adds'], adds: ['frost_imp'],
    blurb: 'The mountain\'s oldest prisoner. The Silver Bell was forged to keep it asleep.',
  }),
  ruin_sentinel: boss('ruin_sentinel', {
    name: 'Ruin Sentinel', title: 'Guardian of the Concord Core', level: 31,
    scale: 2.06, hp: 4900, atk: 82, def: 46, res: 40, spd: 3.1, range: 4.0,
    element: 'astral', weak: ['light'], resist: ['astral', 'earth', 'fire'], xp: 4000, gold: 880,
    tint: [0.68, 0.78, 0.88], glow: 0x7fe8ff, abilities: ['slam', 'beam', 'geysers', 'adds', 'enrage'], adds: ['star_imp'],
    blurb: 'The wreck\'s last watchman. It has not received an order in four hundred years.',
  }),
  veyra: boss('veyra', {
    name: 'Veyra, the Eclipse Regent', title: 'Sovereign of the Hollow Star', level: 37,
    scale: 1.96, hp: 7800, atk: 100, def: 52, res: 52, spd: 4.2, range: 4.0,
    element: 'astral', weak: ['light'], resist: ['astral', 'earth', 'fire', 'ice'], xp: 7000, gold: 1600,
    tint: [0.62, 0.48, 0.96], glow: 0xb286ff, phases: 2, abilities: ['slam', 'wave', 'beam', 'geysers', 'charge', 'adds', 'eclipse'], adds: ['sanctum_orc', 'star_imp'],
    blurb: 'The Concord\'s chief astrologer, who tried to wear the falling star as a crown. It wore her instead.',
  }),

  /* ── Dragon shrine trials ── */
  trial_guardian_1: boss('trial_guardian_1', {
    name: 'Verdant Trial Echo', title: 'Trial of the Root', level: 18,
    scale: 1.55, hp: 1550, atk: 48, def: 24, res: 22, spd: 3.4,
    element: 'earth', weak: ['fire'], resist: ['earth'], xp: 1300, gold: 380, countAs: 'trial_guardian',
    tint: [0.66, 1.0, 0.66], glow: 0x7fe08a, abilities: ['slam', 'roots', 'enrage'],
    blurb: 'A memory of the Verdant Wyrm, given shape by the shrine\'s old oath.',
  }),
  trial_guardian_2: boss('trial_guardian_2', {
    name: 'Ember Trial Echo', title: 'Trial of the Cinder', level: 22,
    scale: 1.6, hp: 2000, atk: 58, def: 28, res: 26, spd: 3.8,
    element: 'fire', weak: ['ice'], resist: ['fire'], xp: 1900, gold: 480, countAs: 'trial_guardian',
    tint: [1.12, 0.56, 0.36], glow: 0xff7a3c, abilities: ['slam', 'charge', 'geysers', 'enrage'],
    blurb: 'A memory of the Ember Wyrm, burning with borrowed fury.',
  }),
  trial_guardian_3: boss('trial_guardian_3', {
    name: 'Frost Trial Echo', title: 'Trial of the Still Winter', level: 26,
    scale: 1.66, hp: 2550, atk: 66, def: 32, res: 34, spd: 3.7,
    element: 'ice', weak: ['fire'], resist: ['ice'], xp: 2500, gold: 560, countAs: 'trial_guardian',
    tint: [0.72, 0.92, 1.24], glow: 0xb2ecff, abilities: ['slam', 'breath', 'wave', 'enrage'],
    blurb: 'A memory of the Frost Wyrm, patient as a glacier.',
  }),

  /* ── Epilogue rifts ── */
  rift_warden: boss('rift_warden', {
    name: 'Eclipse of the Grove', title: 'Rift Shadow', level: 36,
    scale: 1.9, hp: 5300, atk: 92, def: 48, res: 50, spd: 3.6,
    element: 'astral', weak: ['fire'], resist: ['astral', 'earth'], xp: 4800, gold: 1100,
    tint: [0.5, 0.42, 0.82], glow: 0x9a6cff, abilities: ['slam', 'roots', 'geysers', 'wave', 'enrage'], adds: ['gloom_imp'],
    blurb: 'The Blightwarden\'s shape, refilled with the Eclipse\'s hunger.',
  }),
  rift_tidecaller: boss('rift_tidecaller', {
    name: 'Eclipse of the Forge', title: 'Rift Shadow', level: 37,
    scale: 1.86, hp: 5700, atk: 98, def: 52, res: 52, spd: 3.8,
    element: 'astral', weak: ['ice'], resist: ['astral', 'fire'], xp: 5400, gold: 1200,
    tint: [0.52, 0.38, 0.74], glow: 0x9a6cff, abilities: ['slam', 'charge', 'geysers', 'wave', 'adds', 'enrage'], adds: ['ember_orc'],
    blurb: 'Karrg\'s fury, reforged in eclipse-fire.',
  }),
  rift_sentinel: boss('rift_sentinel', {
    name: 'Eclipse of the Core', title: 'Rift Shadow', level: 38,
    scale: 2.12, hp: 6300, atk: 104, def: 56, res: 56, spd: 3.3,
    element: 'astral', weak: ['light'], resist: ['astral', 'earth', 'fire', 'ice'], xp: 6200, gold: 1350,
    tint: [0.46, 0.4, 0.7], glow: 0x9a6cff, abilities: ['slam', 'beam', 'geysers', 'wave', 'adds', 'enrage'], adds: ['star_imp'],
    blurb: 'The Sentinel\'s armour, walking again with no master but the dark.',
  }),

  /* ── True final boss ── */
  ouroboros: boss('ouroboros', {
    name: 'Ouroboros, the Twin Sky', title: 'Devourer of the First Dawn', level: 45,
    scale: 2.26, hp: 12500, atk: 128, def: 62, res: 62, spd: 4.6, range: 4.4,
    element: 'astral', weak: ['light', 'fire'], resist: ['astral', 'earth', 'ice', 'water'], xp: 15000, gold: 4500,
    tint: [1.0, 0.8, 0.56], glow: 0xffcf7a, phases: 2, abilities: ['slam', 'wave', 'beam', 'geysers', 'charge', 'adds', 'eclipse', 'meteor'], adds: ['sanctum_orc'],
    blurb: 'The star that eats the dawn, and the dawn that eats the star. Every ending in the world wears its face.',
  }),
};

/* Where each named boss appears when a quest spawns it. */
export const BOSS_POS = {
  blightwarden: { x: -118, z: -46 },
  tidecaller: { x: -10, z: -106 },
  warlord_karrg: { x: 128, z: -58 },
  frostbound_wyrm: { x: 122, z: 128 },
  ruin_sentinel: { x: -132, z: 116 },
  veyra: { x: 0, z: -176 },
  trial_guardian_1: { x: -124, z: 24 },
  trial_guardian_2: { x: 132, z: -10 },
  trial_guardian_3: { x: 134, z: 92 },
  rift_warden: { x: -118, z: -46 },
  rift_tidecaller: { x: 128, z: -58 },
  rift_sentinel: { x: -132, z: 116 },
  ouroboros: { x: 0, z: -176 },
};

/* Overworld enemy groups: they roam, respawn on rest, and are visible from afar. */
export const SPAWNS = [
  // Verdant Vale
  { id: 'v1', enemy: 'shardling', count: 3, x: -54, z: 70, spread: 4 },
  { id: 'v2', enemy: 'shardling', count: 3, x: 36, z: 98, spread: 4 },
  { id: 'v3', enemy: 'shardling', count: 2, x: -16, z: 38, spread: 3 },
  { id: 'v4', enemy: 'dust_puglin', count: 3, x: 46, z: 56, spread: 4 },
  { id: 'v5', enemy: 'dust_puglin', count: 3, x: -46, z: 34, spread: 4 },
  // Whisperwood
  { id: 'w1', enemy: 'gloom_imp', count: 3, x: -72, z: -22, spread: 4 },
  { id: 'w2', enemy: 'gloom_imp', count: 3, x: -96, z: -62, spread: 4 },
  { id: 'w3', enemy: 'gloom_imp', count: 2, x: -134, z: -18, spread: 3 },
  { id: 'w4', enemy: 'thicket_puglin', count: 3, x: -88, z: 2, spread: 4 },
  { id: 'w5', enemy: 'thicket_puglin', count: 3, x: -136, z: -38, spread: 4 },
  { id: 'w6', enemy: 'thicket_puglin', count: 2, x: -112, z: -22, spread: 3 },
  // Lake of Echoes
  { id: 'm1', enemy: 'reed_imp', count: 3, x: -24, z: -74, spread: 4 },
  { id: 'm2', enemy: 'reed_imp', count: 3, x: 14, z: -68, spread: 4 },
  { id: 'm3', enemy: 'reed_imp', count: 2, x: -28, z: -100, spread: 3 },
  { id: 'm4', enemy: 'fen_puglin', count: 3, x: 10, z: -102, spread: 4 },
  { id: 'm5', enemy: 'fen_puglin', count: 2, x: -26, z: -114, spread: 3 },
  // Emberfall
  { id: 'e1', enemy: 'ember_orc', count: 2, x: 62, z: -52, spread: 4 },
  { id: 'e2', enemy: 'ember_orc', count: 3, x: 106, z: -24, spread: 4 },
  { id: 'e3', enemy: 'ember_orc', count: 2, x: 122, z: -42, spread: 3 },
  { id: 'e4', enemy: 'ember_orc', count: 2, x: 72, z: -16, spread: 3 },
  { id: 'e5', enemy: 'cinder_puglin', count: 3, x: 92, z: -66, spread: 4 },
  { id: 'e6', enemy: 'cinder_puglin', count: 3, x: 58, z: -26, spread: 4 },
  // Frostspire
  { id: 'f1', enemy: 'frost_imp', count: 3, x: 58, z: 100, spread: 4 },
  { id: 'f2', enemy: 'frost_imp', count: 3, x: 104, z: 70, spread: 4 },
  { id: 'f3', enemy: 'frost_imp', count: 2, x: 132, z: 102, spread: 3 },
  { id: 'f4', enemy: 'frost_orc', count: 2, x: 96, z: 112, spread: 4 },
  { id: 'f5', enemy: 'frost_orc', count: 2, x: 132, z: 80, spread: 3 },
  { id: 'f6', enemy: 'frost_orc', count: 2, x: 68, z: 68, spread: 3 },
  // Starfall Strand
  { id: 's1', enemy: 'star_imp', count: 3, x: -104, z: 78, spread: 4 },
  { id: 's2', enemy: 'star_imp', count: 3, x: -152, z: 96, spread: 4 },
  { id: 's3', enemy: 'star_imp', count: 2, x: -112, z: 128, spread: 3 },
  { id: 's4', enemy: 'void_puglin', count: 3, x: -126, z: 88, spread: 4 },
  { id: 's5', enemy: 'void_puglin', count: 3, x: -98, z: 114, spread: 4 },
  { id: 's6', enemy: 'sanctum_orc', count: 2, x: -148, z: 130, spread: 4 },
  // Astral Spire
  { id: 'p1', enemy: 'eclipse_orc', count: 2, x: -12, z: -156, spread: 4 },
  { id: 'p2', enemy: 'eclipse_orc', count: 2, x: 14, z: -164, spread: 4 },
  { id: 'p3', enemy: 'star_imp', count: 2, x: 12, z: -150, spread: 3 },
];

/* Map helpers shared by the minimap, world map and quest markers. */
export function scoreColor(level) {
  if (level >= 34) return '#ff6b6b';
  if (level >= 24) return '#ffb05c';
  if (level >= 12) return '#ffe07a';
  return '#9fe48c';
}
