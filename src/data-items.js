/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — ITEMS, GEAR, SKILLS & PARTY
   ═══════════════════════════════════════════════════════════════════════════ */

export const ITEMS = {};

const add = (id, name, type, price, desc, extra = {}) => {
  ITEMS[id] = { id, name, type, price, desc, sell: extra.sell ?? Math.floor(price / 2), icon: extra.icon || type, ...extra };
};

/* ── Consumables & food ─────────────────────────────────────────────────── */
add('potion', 'Dusk Tonic', 'consumable', 35, 'A warm resin tonic. Restores 35% HP to the whole party.', { icon: 'potion', healPct: 0.35 });
add('hi_potion', 'Radiant Tonic', 'consumable', 95, 'Bottled dawnfire. Restores 65% HP to the whole party.', { icon: 'potion', healPct: 0.65, tint: 'gold' });
add('elixir', 'Elixir of Tides', 'consumable', 320, 'A single drop of the first sea. Fully restores the party.', { icon: 'elixir', healPct: 1, mpPct: 1, revive: true });
add('ether', 'Starsea Dew', 'consumable', 85, 'Faintly luminous water. Restores 45 MP to the whole party.', { icon: 'ether', mpPct: 0.45 });
add('phoenix', 'Revive Ember', 'consumable', 130, 'A coal that remembers its flame. Revives fallen allies at 45% HP.', { icon: 'phoenix', revive: true, revivePct: 0.45 });
add('hearty_stew', 'Hearty Stew', 'consumable', 70, 'Campfire stew. Restores 50% HP to the party and sharpens their attacks for 90 seconds.', { icon: 'food', healPct: 0.5, buffAtk: 90 });

/* ── Materials ──────────────────────────────────────────────────────────── */
add('silverfin', 'Silverfin', 'fish', 18, 'A bright lake fish, quick to the hook. Used in cooking and simple crafts.', { icon: 'fish' });
add('aether_koi', 'Aether Koi', 'fish', 150, 'A drifting koi that glows like a lantern. It only bites when the line is calm.', { icon: 'fish', tint: 'violet' });
add('moonpetal', 'Moonpetal', 'material', 16, 'A pale herb that opens only at dusk. Used in salves and tonics.', { icon: 'herb' });
add('ember_root', 'Ember Root', 'material', 24, 'A peppery root pulled from warm ash. Used in stews and fire salves.', { icon: 'herb', tint: 'ember' });
add('iron_ore', 'Iron Ore', 'material', 26, 'Dark, heavy ore from Emberfall. A smith can make something of it.', { icon: 'ore' });
add('heartwood', 'Heartwood', 'material', 34, 'Golden wood fallen from an ancient tree, still warm to the touch.', { icon: 'ore', tint: 'amber' });
add('frost_lotus', 'Frost Lotus', 'material', 44, 'A blue-white flower that never melts. Prized by apothecaries.', { icon: 'herb', tint: 'ice' });
add('star_shard', 'Star Shard', 'material', 60, 'A splinter of the fallen Astral Concord, humming with old light.', { icon: 'crystal', tint: 'violet' });
add('wyrm_scale', 'Wyrm Scale', 'material', 140, 'A scale shed by a great dragon. It rings faintly when struck.', { icon: 'scale' });

/* ── Key items ──────────────────────────────────────────────────────────── */
add('tide_sigil', 'Tide Sigil', 'key', 0, 'One of four seals that open the Astral Spire. Cold as deep water.', { icon: 'sigil', tint: 'water', sell: 0 });
add('ember_sigil', 'Ember Sigil', 'key', 0, 'One of four seals that open the Astral Spire. Warm as a banked coal.', { icon: 'sigil', tint: 'ember', sell: 0 });
add('frost_sigil', 'Frost Sigil', 'key', 0, 'One of four seals that open the Astral Spire. Its rim is feathered with frost.', { icon: 'sigil', tint: 'ice', sell: 0 });
add('astral_sigil', 'Astral Sigil', 'key', 0, 'One of four seals that open the Astral Spire. Stars move behind its glass.', { icon: 'sigil', tint: 'violet', sell: 0 });
add('locket', 'Tarnished Locket', 'key', 0, 'A small silver locket engraved with two initials. The clasp is salt-stained.', { icon: 'key', sell: 0 });
add('ancient_page', 'Concord Page', 'key', 0, 'A vellum page from the Astral Concord archive. The ink glows when read aloud.', { icon: 'page', sell: 0 });
add('star_of_echoes', 'Star of Echoes', 'key', 0, 'Proof of a promise kept beneath the twin skies. It hums with a familiar song.', { icon: 'star', sell: 0 });

/* ── Weapons (one path per hero, five tiers each) ───────────────────────── */
const WEAPON_TIERS = [
  // name, atk, mag, extras, price
  ['Worn', 4, 0, {}, 0],
  ['Iron', 11, 0, {}, 220],
  ['Ember', 23, 3, {}, 640],
  ['Frost', 37, 5, { res: 4 }, 1400],
  ['Astral', 54, 8, { crit: 0.1 }, 2600],
];
const WEAPON_NAMES = {
  kael: ['Worn Saber', 'Iron Falchion', 'Emberbrand', 'Frostfang', 'Astral Rend'],
  lyra: ['Starwood Wand', 'Moonwillow Staff', 'Emberglass Rod', 'Frostweave Codex', 'Astral Codex'],
  brum: ['Oak Shield', 'Ironbound Bulwark', 'Ember Aegis', 'Glacier Guard', 'Astral Ward'],
  sera: ['Pilgrim Staff', 'Dawn Crosier', 'Emberlight Scepter', 'Hoarfrost Rosary', 'Astral Hymn'],
};
const WEAPON_DESC = {
  kael: 'A bladesman\'s weapon. Raises attack.',
  lyra: 'A conduit for star-symbols. Raises magic.',
  brum: 'A warden\'s shield, swung with terrible conviction.',
  sera: 'A staff of the dragon-priests. Raises magic and spirit.',
};
for (const [charId, names] of Object.entries(WEAPON_NAMES)) {
  names.forEach((name, idx) => {
    const t = WEAPON_TIERS[idx];
    const stats = {};
    if (charId === 'lyra' || charId === 'sera') {
      stats.mag = [7, 16, 28, 42, 60][idx];
      stats.mp = [5, 12, 20, 30, 45][idx];
    } else if (charId === 'brum') {
      stats.hp = [15, 40, 70, 110, 160][idx];
      stats.def = [5, 12, 20, 30, 42][idx];
      stats.atk = [2, 5, 9, 14, 20][idx];
    } else {
      stats.atk = t[1];
      stats.mag = t[2];
    }
    if (t[3].res) stats.res = t[3].res;
    if (t[3].crit) stats.crit = t[3].crit;
    if (charId === 'sera') stats.res = [2, 4, 7, 11, 16][idx];
    if (charId === 'lyra') stats.crit = [0, 0, 0.02, 0.04, 0.08][idx];
    add(`w_${charId}_${idx + 1}`, name, 'weapon', t[4], `${WEAPON_DESC[charId]} Tier ${idx + 1}.`, { icon: 'sword', for: charId, tier: idx + 1, stats });
  });
}

/* ── Armour & charms (shared) ───────────────────────────────────────────── */
const ARMORS = [
  ['Traveler\'s Garb', { hp: 15, def: 3 }, 0],
  ['Reinforced Leather', { hp: 35, def: 8 }, 180],
  ['Emberweave Mail', { hp: 60, def: 14, res: 5 }, 520],
  ['Frostguard Regalia', { hp: 95, def: 22, res: 10 }, 1200],
  ['Astral Aegis', { hp: 145, def: 32, res: 18 }, 2400],
];
ARMORS.forEach(([name, stats, price], idx) => {
  add(`a_${idx + 1}`, name, 'armor', price, 'Armour worn over the heart and shoulders. Raises defence and vitality.', { icon: 'armor', for: 'all', tier: idx + 1, stats });
});

const CHARMS = [
  ['charm_fae', 'Fae Loop', { spd: 6, mp: 15 }, 0, 'A ring of woven clover. Raises speed and MP.'],
  ['charm_ward', 'Warden\'s Knot', { def: 8, hp: 60 }, 0, 'A carved shield-charm. Raises defence and HP.'],
  ['charm_locket', 'Silver Locket', { mag: 6, res: 8 }, 0, 'Keeps a small portrait safe. Raises magic and spirit.'],
  ['charm_sage', 'Archivist\'s Lens', { mag: 12, mp: 25 }, 0, 'A glass lens that makes symbols easier to read.'],
  ['charm_tide', 'Tidecaller\'s Pearl', { mag: 8, mp: 38 }, 0, 'A pearl that holds the sound of waves. Raises magic and MP.'],
  ['charm_frost', 'Winterbloom Pin', { res: 10, hp: 45 }, 0, 'A frost flower preserved in crystal. Raises spirit and HP.'],
  ['charm_wyrm', 'Wyrmfang Charm', { atk: 12, mag: 8 }, 0, 'A dragon tooth on a leather cord. Raises attack and magic.'],
  ['charm_ember', 'Ember Signet', { atk: 8, spd: 2 }, 700, 'A brass ring warm to the touch. Raises attack and speed.'],
  ['charm_star', 'Starfall Prism', { crit: 0.08, spd: 4 }, 1400, 'A cut prism that catches light from nowhere. Raises critical chance.'],
];
CHARMS.forEach(([id, name, stats, price, desc]) => {
  add(id, name, 'charm', price, desc, { icon: 'charm', for: 'all', stats, sell: price ? Math.floor(price / 2) : 0, unique: price === 0 });
});

export const QUICK_ITEM = 'potion';

/* ── Skill definitions ──────────────────────────────────────────────────── */
export const SKILLS = {
  /* Kael — Vanguard of the old dragon blood */
  blazing_fang: { id: 'blazing_fang', char: 'kael', name: 'Blazing Fang', unlock: 1, mp: 8, cd: 1.2, element: 'fire', power: 1.9, kind: 'cone', range: 5.6, arc: 1.25, color: 0xff7a3c, desc: 'Sweep a fan of dragonfire across nearby foes.' },
  sunder_arc: { id: 'sunder_arc', char: 'kael', name: 'Sunder Arc', unlock: 4, mp: 14, cd: 3.2, element: 'earth', power: 2.2, kind: 'aoe', radius: 4.6, center: 'front', color: 0xffc266, desc: 'Cleave the ground and shatter everything around the impact.' },
  dragons_breath: { id: 'dragons_breath', char: 'kael', name: 'Dragon\'s Breath', unlock: 10, mp: 22, cd: 6.0, element: 'fire', power: 3.1, kind: 'cone', range: 9.5, arc: 0.7, color: 0xff9a45, desc: 'Exhale a long torrent of flame in a line ahead.' },
  phoenix_dive: { id: 'phoenix_dive', char: 'kael', name: 'Phoenix Dive', unlock: 20, mp: 32, cd: 10, element: 'light', power: 3.8, kind: 'aoe', radius: 6.2, center: 'front', color: 0xffe08a, healPct: 0.12, desc: 'Leap and crash down in a pillar of dawnfire, mending the party a little.' },

  /* Lyra — Astral symbologist */
  starbolt: { id: 'starbolt', char: 'lyra', name: 'Starbolt', unlock: 1, mp: 7, cd: 1.6, element: 'astral', power: 1.7, kind: 'single', range: 17, color: 0xb79bff, desc: 'Loose a dart of condensed starlight.' },
  frost_nova: { id: 'frost_nova', char: 'lyra', name: 'Frost Nova', unlock: 5, mp: 16, cd: 5.5, element: 'ice', power: 2.0, kind: 'aoe', radius: 6.0, center: 'target', color: 0x9fe8ff, slow: true, desc: 'A ringing burst of frost that slows those it catches.' },
  astral_veil: { id: 'astral_veil', char: 'lyra', name: 'Astral Veil', unlock: 9, mp: 18, cd: 15, kind: 'partyBuff', buff: 'veil', power: 0, color: 0xc3a7ff, desc: 'Weave a veil of starlight that shields the party for a time.' },
  meteor_sigil: { id: 'meteor_sigil', char: 'lyra', name: 'Meteor Sigil', unlock: 14, mp: 28, cd: 11, element: 'astral', power: 3.4, kind: 'aoe', radius: 7.0, center: 'target', color: 0xd8a6ff, desc: 'Draw a burning constellation that falls on the enemy.' },

  /* Brum — Puglin warden */
  shield_bash: { id: 'shield_bash', char: 'brum', name: 'Shield Bash', unlock: 1, mp: 8, cd: 2.4, element: 'earth', power: 1.8, kind: 'cone', range: 3.4, arc: 1.45, color: 0xf0c070, stun: 1.3, desc: 'Slam a shield forward with a bone-rattling clang.' },
  earthsplitter: { id: 'earthsplitter', char: 'brum', name: 'Earthsplitter', unlock: 5, mp: 16, cd: 5.5, element: 'earth', power: 2.3, kind: 'aoe', radius: 5.0, center: 'self', color: 0xd4a35a, desc: 'Stomp and split the ground in a ring around you.' },
  bulwark: { id: 'bulwark', char: 'brum', name: 'Bulwark', unlock: 9, mp: 14, cd: 15, kind: 'partyBuff', buff: 'bulwark', power: 0, color: 0xe8c27a, desc: 'Raise a barrier of old oath-stone, toughening the whole party.' },
  quake: { id: 'quake', char: 'brum', name: 'Quake', unlock: 15, mp: 26, cd: 10, element: 'earth', power: 3.2, kind: 'aoe', radius: 8.0, center: 'self', color: 0xc8904a, stun: 1.5, desc: 'Bring the weight of the mountain down around you.' },

  /* Sera — Dragon-priestess */
  mend: { id: 'mend', char: 'sera', name: 'Mend', unlock: 1, mp: 9, cd: 2.6, kind: 'heal', power: 0.34, color: 0x9dffb0, desc: 'Warm dragon-prayer that restores an ally\'s HP.' },
  dawn_lance: { id: 'dawn_lance', char: 'sera', name: 'Dawn Lance', unlock: 3, mp: 12, cd: 3.0, element: 'light', power: 2.0, kind: 'single', range: 17, color: 0xfff0a8, desc: 'A spear of morning light, thrown from the heart.' },
  purify: { id: 'purify', char: 'sera', name: 'Purify', unlock: 8, mp: 16, cd: 12, kind: 'partyHeal', power: 0.3, regen: true, color: 0xbfffd0, desc: 'A gentle rain of light that heals and grants regeneration.' },
  revive: { id: 'revive', char: 'sera', name: 'Rekindle', unlock: 10, mp: 24, cd: 12, kind: 'revive', power: 0.45, color: 0xfff0c0, desc: 'Call a fallen ally back to their feet.' },
  sanctuary: { id: 'sanctuary', char: 'sera', name: 'Sanctuary', unlock: 15, mp: 30, cd: 18, kind: 'partyHeal', power: 0.65, color: 0xfff3c4, desc: 'A great hymn of shelter. Restores most of the party\'s HP.' },
};

/* ── Party members ──────────────────────────────────────────────────────── */
export const CHARACTERS = {
  kael: {
    id: 'kael', name: 'Kael', title: 'Wayfarer of Duskhollow', role: 'Vanguard', asset: 'hero',
    tint: null, scale: 1.0, element: 'fire', color: '#f2b25c', joinLevel: 1,
    blurb: 'A quiet swordsman raised at the edge of the Whisperwood. The starfall woke something old in his blood.',
    base: { hp: 135, mp: 28, atk: 15, def: 10, mag: 8, res: 8, spd: 10 },
    growth: { hp: 15, mp: 3.2, atk: 2.0, def: 1.3, mag: 0.9, res: 1.0, spd: 0.4 },
    skills: ['blazing_fang', 'sunder_arc', 'dragons_breath', 'phoenix_dive'],
  },
  lyra: {
    id: 'lyra', name: 'Lyra Vane', title: 'Fallen Stargazer', role: 'Symbologist', asset: 'hero',
    tint: [0.72, 0.84, 1.28], scale: 0.94, element: 'astral', color: '#9fb7ff', joinLevel: 3,
    blurb: 'A symbologist of the Astral Concord who fell from the sky in a glass shell. She reads the language stars still dream in.',
    base: { hp: 86, mp: 52, atk: 8, def: 6, mag: 18, res: 14, spd: 10 },
    growth: { hp: 8.5, mp: 6.5, atk: 0.7, def: 0.8, mag: 2.6, res: 1.8, spd: 0.35 },
    skills: ['starbolt', 'frost_nova', 'astral_veil', 'meteor_sigil'],
  },
  brum: {
    id: 'brum', name: 'Brum', title: 'Puglin Warden', role: 'Guardian', asset: 'Puglin',
    tint: [1.0, 0.9, 0.72], scale: 1.36, element: 'earth', color: '#e2b36a', joinLevel: 10,
    blurb: 'Last shield-sworn of a Puglin hold razed by the Ironbound. He speaks little and stands like a wall.',
    base: { hp: 190, mp: 26, atk: 14, def: 16, mag: 5, res: 11, spd: 8 },
    growth: { hp: 22, mp: 2.4, atk: 1.6, def: 2.2, mag: 0.5, res: 1.4, spd: 0.25 },
    skills: ['shield_bash', 'earthsplitter', 'bulwark', 'quake'],
  },
  sera: {
    id: 'sera', name: 'Sera', title: 'Dragon-Priestess', role: 'Oracle', asset: 'hero',
    tint: [0.82, 1.18, 0.86], scale: 0.97, element: 'light', color: '#a9e8b4', joinLevel: 6,
    blurb: 'The last priestess of the old dragon shrines. She hears the earth\'s slow heartbeat and answers it with light.',
    base: { hp: 104, mp: 58, atk: 9, def: 8, mag: 16, res: 16, spd: 9 },
    growth: { hp: 10.5, mp: 7.0, atk: 0.8, def: 1.0, mag: 2.3, res: 2.0, spd: 0.3 },
    skills: ['mend', 'dawn_lance', 'purify', 'revive', 'sanctuary'],
  },
};
export const PARTY_ORDER = ['kael', 'lyra', 'brum', 'sera'];

/* ── Dragon aspects (the old blood) ─────────────────────────────────────── */
export const ASPECTS = {
  verdant: { id: 'verdant', name: 'Verdant Wyrm', element: 'earth', color: 0x7fe08a, title: 'Root and Thorn', desc: 'Gain 10% damage reduction while transformed.', passive: { defPct: 0.12 } },
  ember: { id: 'ember', name: 'Ember Wyrm', element: 'fire', color: 0xff7a3c, title: 'Cinder and Roar', desc: 'While transformed, attacks burn foes for 6% of damage dealt each second.', passive: { burn: true } },
  tide: { id: 'tide', name: 'Tide Wyrm', element: 'water', color: 0x65cdf0, title: 'Undertow', desc: 'While transformed, each hit restores 2% of your maximum HP.', passive: { leech: 0.02 } },
  frost: { id: 'frost', name: 'Frost Wyrm', element: 'ice', color: 0xb2ecff, title: 'Still Winter', desc: 'While transformed, your attacks slow enemies and deal 10% more damage.', passive: { dmgPct: 0.10, slow: true } },
  astral: { id: 'astral', name: 'Astral Wyrm', element: 'astral', color: 0xc39bff, title: 'Falling Star', desc: 'While transformed, gain +15% critical chance and 20% longer Dragon Trigger.', passive: { crit: 0.15, duration: 1.2 } },
};
export const ASPECT_ORDER = ['verdant', 'ember', 'tide', 'frost', 'astral'];

/* ── Shop definitions ───────────────────────────────────────────────────── */
export const SHOPS = {
  forge_dusk: { name: 'Garrick\'s Forge', keeper: 'Garrick', stock: ['w_kael_2', 'w_lyra_2', 'w_brum_2', 'w_sera_2', 'a_2', 'charm_ember'] },
  general_dusk: { name: 'Toby\'s Provisions', keeper: 'Toby', stock: ['potion', 'ether', 'phoenix', 'a_1', 'charm_ward'] },
  apothecary: { name: 'Ivy\'s Remedies', keeper: 'Ivy', stock: ['potion', 'hi_potion', 'ether', 'phoenix'] },
  general_mere: { name: 'Mistmere Lodge Stores', keeper: 'Wren', stock: ['potion', 'hi_potion', 'ether', 'phoenix', 'a_2', 'charm_tide'] },
  forge_ember: { name: 'Hilde\'s Forge', keeper: 'Hilde', stock: ['w_kael_3', 'w_lyra_3', 'w_brum_3', 'w_sera_3', 'a_3', 'hi_potion', 'ether', 'phoenix'] },
  general_ember: { name: 'Caravanner\'s Wares', keeper: 'Ro', stock: ['potion', 'hi_potion', 'ether', 'phoenix', 'charm_ember'] },
  general_frost: { name: 'Hoarfrost Supplies', keeper: 'Ilse', stock: ['w_kael_4', 'w_lyra_4', 'w_brum_4', 'w_sera_4', 'a_4', 'hi_potion', 'ether', 'phoenix', 'charm_frost'] },
  general_astral: { name: 'Wayfarer\'s Quartermaster', keeper: 'Fen', stock: ['w_kael_5', 'w_lyra_5', 'w_brum_5', 'w_sera_5', 'a_5', 'hi_potion', 'ether', 'elixir', 'phoenix', 'charm_star'] },
};

/* ── Synthesis recipes (usable at camps) ────────────────────────────────── */
export const RECIPES = [
  { id: 'r_tonic', name: 'Dusk Tonic ×2', out: ['potion', 2], gold: 10, mats: { moonpetal: 1 }, desc: 'Steep moonpetal in spring water.' },
  { id: 'r_hi', name: 'Radiant Tonic', out: ['hi_potion', 1], gold: 25, mats: { moonpetal: 1, ember_root: 1 }, desc: 'A stronger brew for harder roads.' },
  { id: 'r_ether', name: 'Starsea Dew', out: ['ether', 1], gold: 20, mats: { moonpetal: 1, star_shard: 1 }, desc: 'Dissolve a grain of starlight.' },
  { id: 'r_stew', name: 'Hearty Stew', out: ['hearty_stew', 2], gold: 20, mats: { silverfin: 1, ember_root: 1 }, desc: 'A campfire classic. Feeds the whole party.' },
  { id: 'r_salve', name: 'Revive Ember', out: ['phoenix', 1], gold: 35, mats: { ember_root: 2, heartwood: 1 }, desc: 'Coax a sleeping coal back to flame.' },
  { id: 'r_fae', name: 'Fae Loop', out: ['charm_fae', 1], gold: 60, mats: { moonpetal: 2, heartwood: 1 }, desc: 'Weave clover around a ring of heartwood. (If you lack the charm.)' },
  { id: 'r_wyrm', name: 'Wyrmfang Charm', out: ['charm_wyrm', 1], gold: 120, mats: { wyrm_scale: 1, iron_ore: 2, heartwood: 1 }, desc: 'Bind a dragon scale in iron and oak.' },
  { id: 'r_elixir', name: 'Elixir of Tides', out: ['elixir', 1], gold: 90, mats: { aether_koi: 1, frost_lotus: 1, star_shard: 1 }, desc: 'An old Concord restorative, half legend.' },
];
