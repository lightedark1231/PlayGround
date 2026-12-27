/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — WORLD ATLAS
   Coordinates use x = east, z = south. The village of Duskhollow sits south of
   centre; the Astral Spire waits at the frozen north.
   ═══════════════════════════════════════════════════════════════════════════ */

export const WORLD_SIZE = 420;
export const WORLD_HALF = 210;
export const WATER_LEVEL = -1.2;
export const LAKE = { x: -8, z: -90, radius: 39 };

export const REGIONS = [
  {
    id: 'vale', name: 'Verdant Vale', short: 'The Vale', center: [0, 62], radius: 90, levels: 'Lv 1–6',
    color: '#7fae62', accent: '#ffd27d', music: 'moor', weather: 'pollen',
    desc: 'Rolling meadows and warm hearths around the village of Duskhollow. Every story in the Vale begins with the bell.',
  },
  {
    id: 'whisperwood', name: 'Whisperwood', short: 'Whisperwood', center: [-105, -28], radius: 80, levels: 'Lv 4–10',
    color: '#3f7a56', accent: '#8fe7a8', music: 'forest', weather: 'fireflies',
    desc: 'An ancient forest where the trees remember the first dragons. Blight now creeps between the roots.',
  },
  {
    id: 'mere', name: 'Lake of Echoes', short: 'The Mere', center: [-8, -88], radius: 78, levels: 'Lv 8–14',
    color: '#3a8296', accent: '#8fe7ff', music: 'lake', weather: 'mist',
    desc: 'A mirror-still mere hiding a sunken shrine. At dusk, the water hums with forgotten names.',
  },
  {
    id: 'emberfall', name: 'Emberfall Badlands', short: 'Emberfall', center: [102, -42], radius: 80, levels: 'Lv 13–20',
    color: '#b7613d', accent: '#ff9a55', music: 'ember', weather: 'embers',
    desc: 'Scorched mesas and iron-rich crags. The Ironbound warband rules here from a palisade of black oak.',
  },
  {
    id: 'frostspire', name: 'Frostspire Peaks', short: 'Frostspire', center: [106, 102], radius: 80, levels: 'Lv 19–27',
    color: '#8db8d8', accent: '#d8f2ff', music: 'frost', weather: 'snow',
    desc: 'Snowbound ridges crowned by a bell older than the Concord. Something enormous sleeps beneath the ice.',
  },
  {
    id: 'starfall', name: 'Starfall Strand', short: 'Starfall', center: [-118, 104], radius: 80, levels: 'Lv 26–36',
    color: '#6f5fc2', accent: '#c3a7ff', music: 'astral', weather: 'motes',
    desc: 'Where the Astral Concord fell. Broken sky-glass hums in the heather and the stars seem close enough to touch.',
  },
  {
    id: 'spire', name: 'The Astral Spire', short: 'Astral Spire', center: [0, -172], radius: 66, levels: 'Lv 34–50',
    color: '#8a79c9', accent: '#ffd88f', music: 'spire', weather: 'motes', special: true,
    desc: 'A needle of star-metal driven into the world\'s roof. The Eclipse Regent waits at its crown.',
  },
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
const REGIONS_BASIC = REGIONS.filter((r) => !r.special);

export function regionAt(x, z) {
  // The Spire's mountain pass takes precedence north of the lake.
  if (z < -131 && Math.abs(x) < 62) return 'spire';
  let best = REGIONS_BASIC[0].id, bestD = Infinity;
  for (const r of REGIONS_BASIC) {
    const d = (x - r.center[0]) ** 2 + (z - r.center[1]) ** 2;
    if (d < bestD) { bestD = d; best = r.id; }
  }
  return best;
}

/* Points of interest — shared by the world builder, map and quests. */
export const POI = {
  duskhollow: { x: 0, z: 78, name: 'Duskhollow' },
  crater: { x: -32, z: 100, name: 'Starfall Crater' },
  whisperGrove: { x: -118, z: -46, name: 'The Whisper Grove' },
  fairyRing: { x: -78, z: -10, name: 'The Fae Ring' },
  mistmere: { x: -44, z: -52, name: 'Mistmere' },
  sunkenShrine: { x: -10, z: -106, name: 'Sunken Shrine' },
  bridgeA: { x: -14, z: -58 },
  bridgeB: { x: -10, z: -98 },
  bridge2A: { x: -10, z: -112 },
  bridge2B: { x: -4, z: -132 },
  cinderhold: { x: 84, z: -40, name: 'Cinderhold' },
  warcamp: { x: 128, z: -58, name: 'Ironbound Warcamp' },
  emberMine: { x: 64, z: -12, name: 'Emberfall Mine' },
  hoarfrost: { x: 84, z: 86, name: 'Hoarfrost Lodge' },
  frostPeak: { x: 122, z: 128, name: 'Frostspire Peak' },
  wayfarer: { x: -88, z: 86, name: 'Wayfarer\'s Rest' },
  citadel: { x: -132, z: 116, name: 'Concord Citadel' },
  spireGate: { x: 0, z: -136, name: 'Spire Gate' },
  spireTop: { x: 0, z: -176, name: 'Spire Summit' },
};

/* World map labels (settlements, wilds, shrines). */
export const MAP_LABELS = [
  { text: 'Duskhollow', x: 0, z: 78, kind: 'town' },
  { text: 'Starfall Crater', x: -32, z: 100, kind: 'minor' },
  { text: 'Whisperwood', x: -104, z: -60, kind: 'region' },
  { text: 'Whisper Grove', x: -118, z: -30, kind: 'minor' },
  { text: 'Mistmere', x: -48, z: -44, kind: 'town' },
  { text: 'Lake of Echoes', x: -8, z: -90, kind: 'region' },
  { text: 'Sunken Shrine', x: 22, z: -108, kind: 'minor' },
  { text: 'Cinderhold', x: 84, z: -28, kind: 'town' },
  { text: 'Ironbound Warcamp', x: 140, z: -44, kind: 'minor' },
  { text: 'Hoarfrost Lodge', x: 70, z: 74, kind: 'town' },
  { text: 'Frostspire Peak', x: 146, z: 132, kind: 'minor' },
  { text: 'Wayfarer\'s Rest', x: -104, z: 72, kind: 'town' },
  { text: 'Concord Citadel', x: -132, z: 146, kind: 'minor' },
  { text: 'Astral Spire', x: 22, z: -178, kind: 'region' },
];

/* ── People of the world ────────────────────────────────────────────────── */
export const NPCS = [
  /* Duskhollow */
  {
    id: 'elder_maren', name: 'Elder Maren', role: 'Village Elder', x: 0, z: 62.6, asset: 'hero', tint: [0.86, 0.82, 1.08], scale: 0.95, yaw: Math.PI,
    lines: [
      'Duskhollow has kept its bell lit for three hundred years. Last night the sky answered it.',
      'A star fell west of the village. Since then the beasts have not been themselves — and neither, I think, have you.',
    ],
  },
  {
    id: 'merchant_toby', name: 'Toby', role: 'Provisioner', x: -11.5, z: 85.6, asset: 'hero', tint: [1.0, 0.82, 0.62], scale: 0.98, yaw: 0, shop: 'general_dusk',
    lines: ['Tonics, dew, a little luck for the road. Toby\'s Provisions has kept Duskhollow walking for twenty years.'],
  },
  {
    id: 'apothecary_ivy', name: 'Ivy', role: 'Apothecary', x: 11.6, z: 85.5, asset: 'hero', tint: [0.74, 1.04, 0.84], scale: 0.92, yaw: 0, shop: 'apothecary',
    lines: ['Moonpetal for sleep, ember root for courage, and a tonic for everything else.', 'Bring me three moonpetals and I\'ll brew something for that stubborn cough of the Elder\'s.'],
  },
  {
    id: 'smith_garrick', name: 'Garrick', role: 'Blacksmith', x: -15.8, z: 76.2, asset: 'hero', tint: [0.94, 0.64, 0.46], scale: 1.06, yaw: 1.2, shop: 'forge_dusk',
    lines: ['Steel doesn\'t care who swings it. That\'s why I only sell to people who ask nicely.', 'The old star-metal in Emberfall makes a fine edge. When you can afford it.'],
  },
  {
    id: 'innkeeper_mae', name: 'Mae', role: 'Innkeeper · The Wayfarer\'s Hearth', x: 16.6, z: 67.8, asset: 'hero', tint: [1.0, 0.86, 0.76], scale: 0.94, yaw: 2.8, inn: { cost: 25, label: 'The Wayfarer\'s Hearth' },
    lines: ['A bed, a bath, and a pot of something hot. The road always looks kinder after a night at the Hearth.'],
  },
  {
    id: 'cook_odell', name: 'Odell', role: 'Tavern Cook', x: 5.6, z: 92.0, asset: 'hero', tint: [1.04, 0.9, 0.68], scale: 1.04, yaw: 2.4,
    lines: ['A stew is only as good as the hands that pick the roots and the patience that waits for the fish.', 'Silverfin, moonpetal, ember root. Bring me those and I\'ll make the Vale\'s finest stew.'],
  },
  {
    id: 'guard_halden', name: 'Halden', role: 'Gatewarden', x: 4.4, z: 101.6, asset: 'hero', tint: [0.72, 0.82, 1.0], scale: 1.06, yaw: Math.PI,
    lines: ['South gate\'s quiet. North road\'s another matter. Keep your blade loose and your eyes open.', 'If you see a stargazer with silver hair out by the crater — she fell out of the sky, and she\'s been muttering at the grass ever since.'],
  },
  {
    id: 'child_pip', name: 'Pip', role: 'Curious Child', x: -6.2, z: 93.4, asset: 'hero', tint: [1.05, 0.9, 0.78], scale: 0.68, yaw: 2.2,
    lines: ['I saw the star fall! It went WHOOSH and then all the imps came out of the crater looking dizzy.', 'When I grow up I\'m going to catch an Aether Koi. They only bite for patient people. So... not for me yet.'],
  },
  {
    id: 'villager_nessa', name: 'Nessa', role: 'Flower Seller', x: 7.8, z: 71.6, asset: 'hero', tint: [0.92, 0.88, 1.04], scale: 0.9, yaw: 3.4,
    lines: ['The flowers opened early this morning. Grandmother says that happens when the old dragons turn over in their sleep.', 'If you\'re heading past Mistmere, look in on Isolde. She\'s been staring at the water since her boat came back empty.'],
  },

  /* Whisperwood & the crater */
  {
    id: 'hermit_owen', name: 'Owen', role: 'Woodward of the Whisperwood', x: -72.2, z: 2.8, asset: 'hero', tint: [0.8, 0.9, 0.68], scale: 0.98, yaw: 0.7,
    lines: ['The wood is older than the bell in Duskhollow, older than the Spire. It only asks that you step softly.', 'The fae still dance at their ring to the west. Leave them an honest word and they might dance with you — and teach you a thing or two.'],
  },
  {
    id: 'lyra_crater', name: 'Lyra Vane', role: 'Fallen Stargazer', x: -27.4, z: 99.6, asset: 'hero', tint: [0.72, 0.84, 1.28], scale: 0.94, yaw: -0.6, hidden: true,
    lines: ['Eleven years I studied the Concord\'s charts. I never thought the charts would study me back.'],
  },
  {
    id: 'sera_grove', name: 'Sera', role: 'Dragon-Priestess', x: -116.2, z: -38.4, asset: 'hero', tint: [0.82, 1.18, 0.86], scale: 0.97, yaw: 2.6, hidden: true,
    lines: ['The grove was a shrine before it was a forest. The roots remember. I am only here to remind them.'],
  },

  /* Mistmere */
  {
    id: 'ferryman_galen', name: 'Galen', role: 'Ferryman of Mistmere', x: -36.8, z: -48.6, asset: 'hero', tint: [0.64, 0.92, 1.0], scale: 1.0, yaw: -2.2,
    lines: ['The shrine is under the mere, and the causeway only opens for folk who\'ve woken the three beacons. I just row. I don\'t argue with water.', 'The fish have been strange since the star fell. The Silverfin practically jump into the boat — and the Aether Koi only show themselves to the patient.'],
  },
  {
    id: 'fisher_wren', name: 'Wren', role: 'Innkeeper · Mistmere Lodge', x: -49.2, z: -58.2, asset: 'hero', tint: [0.8, 1.02, 0.94], scale: 0.93, yaw: 1.4, inn: { cost: 35, label: 'Mistmere Lodge' }, shop: 'general_mere',
    lines: ['The Lodge has dry blankets, hot tea, and the best view of the lake when the mist lifts.', 'They say an Aether Koi lives in the deepest part of the mere. I\'ve fished forty years and seen it exactly once.'],
  },
  {
    id: 'villager_isolde', name: 'Isolde', role: 'Locket\'s Owner', x: -39.6, z: -59.4, asset: 'hero', tint: [0.98, 0.84, 0.96], scale: 0.92, yaw: 2.0,
    lines: ['Our boat tipped by the old island, the night the sky fell. I lost something small and silver in the reeds.', 'If you find a locket out among the western shallows, please bring it back. It has my sister\'s initials inside.'],
  },

  /* Cinderhold */
  {
    id: 'captain_rhen', name: 'Captain Rhen', role: 'Outpost Captain', x: 84.0, z: -31.8, asset: 'hero', tint: [0.96, 0.66, 0.5], scale: 1.06, yaw: Math.PI,
    lines: ['Karrg\'s warband took the Palisade a month back. They\'ve got a Puglin warden in a cage there — and the whole place stinks of eclipse-fire.', 'We can\'t spare a squad. But one sword with a dragon in his blood? That might be the whole army we need.'],
  },
  {
    id: 'forge_master_hilde', name: 'Hilde', role: 'Forge Master', x: 75.2, z: -43.4, asset: 'hero', tint: [1.02, 0.74, 0.46], scale: 1.0, yaw: 1.0, shop: 'forge_ember',
    lines: ['Emberfall iron sings when it\'s worked right. Bring me ore and I\'ll make it sing louder.', 'Frost lotus from the peaks and heartwood from the Whisperwood — those two together make a blade that won\'t tire.'],
  },
  {
    id: 'ember_merchant_ro', name: 'Ro', role: 'Caravanner', x: 90.4, z: -45.6, asset: 'hero', tint: [0.92, 0.76, 0.56], scale: 0.96, yaw: -0.8, shop: 'general_ember',
    lines: ['Tonics! Dew! Fine goods carried through a war zone at absolutely reasonable prices!'],
  },

  /* Hoarfrost Lodge */
  {
    id: 'keeper_ilse', name: 'Keeper Ilse', role: 'Keeper of Hoarfrost Lodge', x: 76.8, z: 88.6, asset: 'hero', tint: [0.82, 0.96, 1.2], scale: 0.95, yaw: 2.4, inn: { cost: 50, label: 'Hoarfrost Lodge' }, shop: 'general_frost',
    lines: ['Rest here. The mountain does not care how tired you are, and the bell does not care at all.', 'The Silver Bell keeps the Wyrm beneath the ice. Ring it only if you mean to face what wakes.'],
  },
  {
    id: 'climber_jorun', name: 'Jorun', role: 'Mountain Guide', x: 91.2, z: 90.4, asset: 'hero', tint: [0.86, 0.9, 1.06], scale: 1.02, yaw: -0.8,
    lines: ['The calm path up the peak winds north of the ridge. Or you can climb straight up the ice and hope the ice is in a good mood.', 'If the Wyrm breathes, don\'t run in a straight line. Even the mountain knows that much.'],
  },

  /* Wayfarer's Rest */
  {
    id: 'archivist_oren', name: 'Archivist Oren', role: 'Concord Archivist', x: -94.2, z: 82.4, asset: 'hero', tint: [0.8, 0.8, 1.16], scale: 0.96, yaw: 0.6,
    lines: ['The Concord fell four hundred years ago in a single night. I have spent my life copying what their machines still whisper.', 'The Citadel\'s pylons are dead. Wake them all, and the Core will remember how to open. I only wish I knew what it remembers us as.'],
  },
  {
    id: 'quartermaster_fen', name: 'Fen', role: 'Quartermaster', x: -81.8, z: 90.6, asset: 'hero', tint: [0.98, 0.86, 0.66], scale: 1.0, yaw: -0.4, shop: 'general_astral',
    lines: ['Concord steel, star-forged and secondhand. No refunds for acts of fate.'],
  },

  /* Warcamp prisoner */
  {
    id: 'brum', name: 'Brum', role: 'Puglin Warden', x: 118.8, z: -52.6, asset: 'Puglin', tint: [1.0, 0.9, 0.72], scale: 1.3, yaw: -1.2, hidden: true,
    lines: ['...You came. For Brum. Hm. Then Brum comes with you.'],
  },
];

/* ── Everything you can walk up to and press E / touch ──────────────────── */
export const INTERACTABLES = [
  /* Quest objects */
  { id: 'blight_1', kind: 'quest', label: 'Blight Heart', prompt: 'Cleanse the western blight', x: -105, z: -31, radius: 3.2 },
  { id: 'blight_2', kind: 'quest', label: 'Blight Heart', prompt: 'Cleanse the southern blight', x: -132, z: -58, radius: 3.2 },
  { id: 'blight_3', kind: 'quest', label: 'Blight Heart', prompt: 'Cleanse the eastern blight', x: -108, z: -62, radius: 3.2 },
  { id: 'beacon_s', kind: 'quest', label: 'Way-Brazier', prompt: 'Light the south brazier', x: -8, z: -55, radius: 3.4 },
  { id: 'beacon_w', kind: 'quest', label: 'Way-Brazier', prompt: 'Light the west brazier', x: -43, z: -82, radius: 3.4 },
  { id: 'beacon_e', kind: 'quest', label: 'Way-Brazier', prompt: 'Light the east brazier', x: 25, z: -86, radius: 3.4 },
  { id: 'altar_mere', kind: 'quest', label: 'Sunken Altar', prompt: 'Take the Tide Sigil', x: -10, z: -108.4, radius: 3.2 },
  { id: 'brum_cage', kind: 'quest', label: 'Iron Cage', prompt: 'Break the warcamp cage', x: 118, z: -53, radius: 3.4 },
  { id: 'ember_vault', kind: 'chest', label: 'Ironbound Vault', prompt: 'Open the Ironbound vault', x: 128, z: -67, radius: 3.0, questChest: 'main4', loot: { gold: 220, items: [['ember_sigil', 1], ['hi_potion', 2]] } },
  { id: 'silver_bell', kind: 'quest', label: 'Silver Bell', prompt: 'Ring the Silver Bell', x: 122, z: 128, radius: 3.6 },
  { id: 'altar_frost', kind: 'quest', label: 'Frost Altar', prompt: 'Take the Frost Sigil', x: 122, z: 130.6, radius: 3.2 },
  { id: 'pylon_1', kind: 'quest', label: 'Astral Pylon', prompt: 'Wake the western pylon', x: -120, z: 104, radius: 3.2 },
  { id: 'pylon_2', kind: 'quest', label: 'Astral Pylon', prompt: 'Wake the northern pylon', x: -147, z: 108, radius: 3.2 },
  { id: 'pylon_3', kind: 'quest', label: 'Astral Pylon', prompt: 'Wake the eastern pylon', x: -139, z: 134, radius: 3.2 },
  { id: 'altar_astral', kind: 'quest', label: 'Concord Core', prompt: 'Take the Astral Sigil', x: -132, z: 120.6, radius: 3.2 },
  { id: 'spire_gate', kind: 'quest', label: 'Astral Gate', prompt: 'Present the four sigils', x: 0, z: -142, radius: 3.8 },
  { id: 'rift_whisper', kind: 'quest', label: 'Eclipse Rift', prompt: 'Enter the Eclipse Rift', x: -118, z: -40, radius: 3.8 },
  { id: 'rift_ember', kind: 'quest', label: 'Eclipse Rift', prompt: 'Enter the Eclipse Rift', x: 128, z: -52, radius: 3.8 },
  { id: 'rift_citadel', kind: 'quest', label: 'Eclipse Rift', prompt: 'Enter the Eclipse Rift', x: -132, z: 122, radius: 3.8 },
  { id: 'trial_1', kind: 'quest', label: 'Verdant Trial Stone', prompt: 'Touch the Verdant Trial Stone', x: -124, z: 22, radius: 3.2 },
  { id: 'trial_2', kind: 'quest', label: 'Ember Trial Stone', prompt: 'Touch the Ember Trial Stone', x: 132, z: -10, radius: 3.2 },
  { id: 'trial_3', kind: 'quest', label: 'Frost Trial Stone', prompt: 'Touch the Frost Trial Stone', x: 134, z: 92, radius: 3.2 },
  { id: 'fairy_ring', kind: 'quest', label: 'Fae Ring', prompt: 'Dance with the fae', x: -78, z: -10, radius: 3.6 },

  /* Dragon shrines */
  { id: 'shrine_verdant', kind: 'shrine', aspect: 'verdant', label: 'Shrine of Roots', prompt: 'Touch the dragon shrine', x: -130, z: 14, radius: 3.6 },
  { id: 'shrine_ember', kind: 'shrine', aspect: 'ember', label: 'Shrine of Cinders', prompt: 'Touch the dragon shrine', x: 138, z: -16, radius: 3.6 },
  { id: 'shrine_tide', kind: 'shrine', aspect: 'tide', label: 'Shrine of Tides', prompt: 'Touch the dragon shrine', x: -44, z: -116, radius: 3.6 },
  { id: 'shrine_frost', kind: 'shrine', aspect: 'frost', label: 'Shrine of Still Winter', prompt: 'Touch the dragon shrine', x: 140, z: 96, radius: 3.6 },
  { id: 'shrine_astral', kind: 'shrine', aspect: 'astral', label: 'Shrine of Falling Stars', prompt: 'Touch the dragon shrine', x: -154, z: 86, radius: 3.6 },

  /* Waystones */
  { id: 'ws_dusk', kind: 'waystone', region: 'vale', label: 'Duskhollow Waystone', x: 14, z: 102, radius: 3.4 },
  { id: 'ws_mere', kind: 'waystone', region: 'mere', label: 'Mistmere Waystone', x: -33, z: -44.6, radius: 3.4 },
  { id: 'ws_cinder', kind: 'waystone', region: 'emberfall', label: 'Cinderhold Waystone', x: 94, z: -31.6, radius: 3.4 },
  { id: 'ws_frost', kind: 'waystone', region: 'frostspire', label: 'Hoarfrost Waystone', x: 73.6, z: 79.6, radius: 3.4 },
  { id: 'ws_rest', kind: 'waystone', region: 'starfall', label: 'Wayfarer\'s Waystone', x: -78, z: 80.8, radius: 3.4 },
  { id: 'ws_citadel', kind: 'waystone', region: 'starfall', label: 'Citadel Waystone', x: -148, z: 121, radius: 3.4 },
  { id: 'ws_spire', kind: 'waystone', region: 'spire', label: 'Spire Gate Waystone', x: -7, z: -135.6, radius: 3.4 },

  /* Camps (rest + synthesize) */
  { id: 'camp_rest', kind: 'camp', label: 'Wayfarer\'s Campfire', prompt: 'Rest at the campfire', x: -88, z: 86, radius: 3.0 },
  { id: 'camp_gate', kind: 'camp', label: 'Spire Gate Campfire', prompt: 'Rest at the campfire', x: 5, z: -135, radius: 3.0 },
  { id: 'camp_mere', kind: 'camp', label: 'Mistmere Campfire', prompt: 'Rest at the campfire', x: -45.5, z: -47.6, radius: 2.8 },
  { id: 'camp_frost', kind: 'camp', label: 'Lodge Campfire', prompt: 'Rest at the campfire', x: 79.4, z: 92.2, radius: 2.8 },

  /* Fishing spots (shore of the Lake of Echoes) */
  { id: 'fish_sw', kind: 'fish', label: 'Fishing Spot', prompt: 'Cast a line', x: -31.5, z: -68, radius: 3.2 },
  { id: 'fish_s', kind: 'fish', label: 'Fishing Spot', prompt: 'Cast a line', x: -8, z: -58.4, radius: 3.2 },
  { id: 'fish_e', kind: 'fish', label: 'Fishing Spot', prompt: 'Cast a line', x: 24, z: -90, radius: 3.2 },
  { id: 'fish_nw', kind: 'fish', label: 'Fishing Spot', prompt: 'Cast a line', x: -31.5, z: -112, radius: 3.2 },
  { id: 'fish_n', kind: 'fish', label: 'Fishing Spot', prompt: 'Cast a line', x: -8, z: -121.6, radius: 3.2 },

  /* Chests */
  { id: 'chest_crater', kind: 'chest', label: 'Weathered Chest', prompt: 'Open chest', x: -42, z: 108, radius: 2.6, loot: { gold: 45, items: [['potion', 2]] } },
  { id: 'chest_whisper_1', kind: 'chest', label: 'Mossy Chest', prompt: 'Open chest', x: -142, z: -64, radius: 2.6, loot: { gold: 80, items: [['iron_ore', 2], ['moonpetal', 1]] } },
  { id: 'chest_whisper_2', kind: 'chest', label: 'Rootbound Chest', prompt: 'Open chest', x: -64, z: -40, radius: 2.6, loot: { gold: 60, items: [['potion', 2], ['charm_fae', 1]] } },
  { id: 'chest_locket', kind: 'chest', label: 'Reed-Choked Chest', prompt: 'Open chest', x: -34, z: -114, radius: 2.8, loot: { gold: 50, items: [['locket', 1]] } },
  { id: 'chest_mere_dock', kind: 'chest', label: 'Dock Chest', prompt: 'Open chest', x: 16, z: -58, radius: 2.6, loot: { gold: 70, items: [['silverfin', 2], ['hi_potion', 1]] } },
  { id: 'chest_ember_mine', kind: 'chest', label: 'Miner\'s Chest', prompt: 'Open chest', x: 61, z: -8, radius: 2.6, loot: { gold: 110, items: [['iron_ore', 3], ['hi_potion', 1]] } },
  { id: 'chest_ember_camp', kind: 'chest', label: 'War Chest', prompt: 'Open chest', x: 141, z: -65, radius: 2.8, loot: { gold: 140, items: [['charm_ward', 1], ['ether', 1]] } },
  { id: 'chest_frost_1', kind: 'chest', label: 'Snow-Buried Chest', prompt: 'Open chest', x: 56, z: 118, radius: 2.6, loot: { gold: 160, items: [['hi_potion', 2], ['frost_lotus', 1]] } },
  { id: 'chest_frost_2', kind: 'chest', label: 'Climber\'s Cache', prompt: 'Open chest', x: 144, z: 118, radius: 2.6, loot: { gold: 180, items: [['frost_lotus', 2], ['ether', 2]] } },
  { id: 'chest_astral_1', kind: 'chest', label: 'Sky-Glass Chest', prompt: 'Open chest', x: -158, z: 136, radius: 2.6, loot: { gold: 240, items: [['star_shard', 2], ['hi_potion', 2]] } },
  { id: 'chest_astral_2', kind: 'chest', label: 'Archivist\'s Stash', prompt: 'Open chest', x: -108, z: 138, radius: 2.6, loot: { gold: 200, items: [['ether', 2], ['charm_star', 1]] } },
  { id: 'chest_citadel', kind: 'chest', label: 'Concord Vault', prompt: 'Open chest', x: -154, z: 114, radius: 2.8, loot: { gold: 300, items: [['a_4', 1], ['elixir', 1]] } },
  { id: 'chest_spire', kind: 'chest', label: 'Spire Reliquary', prompt: 'Open chest', x: -22, z: -166, radius: 2.8, loot: { gold: 350, items: [['hi_potion', 3], ['ether', 2]] } },

  /* Signs */
  { id: 'sign_cross', kind: 'sign', label: 'Crossroads Sign', prompt: 'Read sign', x: -26, z: -8, radius: 2.6, text: '← West: Whisperwood   ·   North: Mistmere and the Lake   ·   East: Cinderhold →' },
  { id: 'sign_crater', kind: 'sign', label: 'Crater Sign', prompt: 'Read sign', x: -22, z: 94, radius: 2.6, text: 'STARFALL CRATER — West of Duskhollow. Mind the shards. They mind you.' },
  { id: 'sign_dock', kind: 'sign', label: 'Mistmere Sign', prompt: 'Read sign', x: -30, z: -56.5, radius: 2.6, text: 'MISTMERE — Where the lake keeps its echoes. Beacons light the causeway. No swimming after dusk.' },
  { id: 'sign_cinder', kind: 'sign', label: 'Cinderhold Sign', prompt: 'Read sign', x: 84, z: -27, radius: 2.6, text: 'CINDERHOLD — Ironbound territory beyond the palisade. Turn back unless you carry fire.' },
  { id: 'sign_frost', kind: 'sign', label: 'Hoarfrost Sign', prompt: 'Read sign', x: 84, z: 75, radius: 2.6, text: 'HOARFROST LODGE — The Silver Bell sleeps at the peak. Do not wake it without cause.' },
  { id: 'sign_rest', kind: 'sign', label: 'Wayfarer Sign', prompt: 'Read sign', x: -74, z: 82, radius: 2.6, text: 'WAYFARER\'S REST — All roads end here, or begin. The Citadel lies west. The Spire is a long walk north.' },
  { id: 'sign_spire', kind: 'sign', label: 'Spire Sign', prompt: 'Read sign', x: 4, z: -128, radius: 2.6, text: 'THE ASTRAL SPIRE — Four sigils, four silences. Do not climb with a loud heart.' },
];

/* Gather nodes: herbs, ore, crystal, wood and stray pages. */
export const GATHER_NODES = [
  { id: 'g_moon_1', item: 'moonpetal', qty: 2, x: -58, z: 88 },
  { id: 'g_moon_2', item: 'moonpetal', qty: 2, x: -70, z: -2 },
  { id: 'g_moon_3', item: 'moonpetal', qty: 2, x: -128, z: -10 },
  { id: 'g_moon_4', item: 'moonpetal', qty: 2, x: -92, z: -68 },
  { id: 'g_moon_5', item: 'moonpetal', qty: 2, x: -150, z: -30 },
  { id: 'g_ember_1', item: 'ember_root', qty: 2, x: 62, z: -34 },
  { id: 'g_ember_2', item: 'ember_root', qty: 2, x: 96, z: -70 },
  { id: 'g_ember_3', item: 'ember_root', qty: 2, x: 142, z: -36 },
  { id: 'g_ember_4', item: 'ember_root', qty: 2, x: 76, z: -64 },
  { id: 'g_iron_1', item: 'iron_ore', qty: 2, x: 58, z: -8 },
  { id: 'g_iron_2', item: 'iron_ore', qty: 2, x: 70, z: -14 },
  { id: 'g_iron_3', item: 'iron_ore', qty: 2, x: 138, z: -24 },
  { id: 'g_iron_4', item: 'iron_ore', qty: 2, x: -140, z: -52 },
  { id: 'g_iron_5', item: 'iron_ore', qty: 2, x: -86, z: -58 },
  { id: 'g_heart_1', item: 'heartwood', qty: 2, x: -126, z: -34 },
  { id: 'g_heart_2', item: 'heartwood', qty: 2, x: -102, z: -70 },
  { id: 'g_heart_3', item: 'heartwood', qty: 2, x: -146, z: -16 },
  { id: 'g_frost_1', item: 'frost_lotus', qty: 2, x: 64, z: 108 },
  { id: 'g_frost_2', item: 'frost_lotus', qty: 2, x: 100, z: 66 },
  { id: 'g_frost_3', item: 'frost_lotus', qty: 2, x: 128, z: 116 },
  { id: 'g_frost_4', item: 'frost_lotus', qty: 2, x: 146, z: 112 },
  { id: 'g_star_1', item: 'star_shard', qty: 2, x: -110, z: 96 },
  { id: 'g_star_2', item: 'star_shard', qty: 2, x: -142, z: 100 },
  { id: 'g_star_3', item: 'star_shard', qty: 2, x: -118, z: 138 },
  { id: 'g_star_4', item: 'star_shard', qty: 2, x: -154, z: 120 },
  { id: 'g_star_5', item: 'star_shard', qty: 2, x: -150, z: 92 },
  { id: 'g_page_1', item: 'ancient_page', qty: 1, x: -137, z: -8, page: true },
  { id: 'g_page_2', item: 'ancient_page', qty: 1, x: 70, z: -74, page: true },
  { id: 'g_page_3', item: 'ancient_page', qty: 1, x: 138, z: 112, page: true },
  { id: 'g_page_4', item: 'ancient_page', qty: 1, x: -154, z: 132, page: true },
];
