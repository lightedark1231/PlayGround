/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — RPG STATE & PROGRESSION
   Pure game logic: inventory, party, levelling, gear, shops and persistence.
   The 3D layer (main.js) reads and mutates this state through these helpers.
   ═══════════════════════════════════════════════════════════════════════════ */
import {
  CHARACTERS, ITEMS, SKILLS, PARTY_ORDER, ASPECTS, ASPECT_ORDER, SHOPS, QUESTS, MAIN_ORDER, SIDE_ORDER,
} from './data.js';

export const SAVE_KEY = 'duskblade-chorus-save-v2';

export const expToNext = (level) => Math.round(52 * Math.pow(level, 1.42) + 34 * level);

export function createNewGame() {
  const party = {};
  for (const id of PARTY_ORDER) {
    const def = CHARACTERS[id];
    party[id] = {
      unlocked: id === 'kael', level: id === 'kael' ? 1 : def.joinLevel,
      exp: 0, hp: 1, mp: 1,
      weapon: id === 'kael' ? 'w_kael_1' : id === 'sera' ? 'w_sera_1' : id === 'brum' ? 'w_brum_1' : 'w_lyra_1',
      armor: 'a_1', charm: null, bond: 0,
    };
  }
  const state = {
    version: 2,
    gold: 120,
    items: { potion: 3, moonpetal: 1, silverfin: 0 },
    party,
    partyOrder: ['kael'],
    aspects: {},
    activeAspect: null,
    quests: {},          // id -> { step, count }
    doneQuests: {},      // id -> true
    flags: {},
    world: { opened: {}, gathered: {}, waystones: { ws_dusk: true }, visited: {}, inns: {} },
    region: 'vale',
    playTime: 0,
    rests: 0,
    fishing: { caught: 0, koi: 0 },
    finalEnding: false,
  };
  for (const id of PARTY_ORDER) {
    const s = computeStats(state, id);
    party[id].hp = s.maxHp;
    party[id].mp = s.maxMp;
  }
  return state;
}

/* ── Party & stats ─────────────────────────────────────────────────────── */
export function computeStats(state, id) {
  const def = CHARACTERS[id];
  const p = state.party[id];
  const k = Math.max(0, p.level - 1);
  const base = def.base, g = def.growth;
  const s = {
    maxHp: Math.round(base.hp + g.hp * k),
    maxMp: Math.round(base.mp + g.mp * k),
    atk: Math.round(base.atk + g.atk * k),
    def: Math.round(base.def + g.def * k),
    mag: Math.round(base.mag + g.mag * k),
    res: Math.round(base.res + g.res * k),
    spd: +(base.spd + g.spd * k).toFixed(1),
    crit: 0.08,
  };
  for (const slot of ['weapon', 'armor', 'charm']) {
    const item = p[slot] && ITEMS[p[slot]];
    if (!item || !item.stats) continue;
    for (const [key, val] of Object.entries(item.stats)) {
      if (key === 'hp') s.maxHp += val;
      else if (key === 'mp') s.maxMp += val;
      else if (key === 'crit') s.crit += val;
      else if (key === 'spd') s.spd += val;
      else if (key in s) s[key] += val;
    }
  }
  const bond = p.bond || 0;
  s.maxHp = Math.round(s.maxHp * (1 + 0.025 * bond));
  s.atk = Math.round(s.atk * (1 + 0.02 * bond));
  s.mag = Math.round(s.mag * (1 + 0.02 * bond));
  return s;
}

export function itemQty(state, id) {
  return state.items[id] || 0;
}
export function addItem(state, id, qty = 1) {
  if (!ITEMS[id] || qty <= 0) return 0;
  state.items[id] = (state.items[id] || 0) + qty;
  return state.items[id];
}
export function removeItem(state, id, qty = 1) {
  if (!state.items[id]) return false;
  state.items[id] = Math.max(0, state.items[id] - qty);
  if (state.items[id] === 0) delete state.items[id];
  return true;
}
export function addGold(state, amount) {
  state.gold = Math.max(0, Math.round(state.gold + amount));
}

export function availableParty(state) {
  return PARTY_ORDER.filter((id) => state.party[id].unlocked && state.partyOrder.includes(id));
}

export function unlockParty(state, id) {
  const p = state.party[id];
  if (!p) return false;
  if (p.unlocked) return false;
  p.unlocked = true;
  if (!state.partyOrder.includes(id)) state.partyOrder.push(id);
  // New companions arrive prepared for the road ahead.
  const def = CHARACTERS[id];
  p.level = Math.max(p.level, def.joinLevel, 1);
  p.exp = 0;
  const s = computeStats(state, id);
  p.hp = s.maxHp;
  p.mp = s.maxMp;
  return true;
}

/** Award experience to all unlocked party members. Returns level-up records. */
export function grantExp(state, amount) {
  const ups = [];
  for (const id of PARTY_ORDER) {
    const p = state.party[id];
    if (!p.unlocked) continue;
    p.exp += amount;
    let guard = 0;
    while (p.exp >= expToNext(p.level) && guard++ < 50) {
      p.exp -= expToNext(p.level);
      p.level++;
      const s = computeStats(state, id);
      p.hp = s.maxHp;
      p.mp = s.maxMp;
      ups.push({ id, level: p.level });
    }
  }
  return ups;
}

export function knownSkills(state, id) {
  const p = state.party[id];
  const def = CHARACTERS[id];
  return (def?.skills || []).map((sid) => SKILLS[sid]).filter((sk) => sk && sk.unlock <= p.level);
}

export function canEquip(state, charId, itemId) {
  const item = ITEMS[itemId];
  if (!item) return { ok: false, reason: 'Unknown item.' };
  if (!['weapon', 'armor', 'charm'].includes(item.type)) return { ok: false, reason: 'Not equipment.' };
  if (item.for !== 'all' && item.for !== charId) return { ok: false, reason: `${CHARACTERS[charId].name} cannot use this.` };
  if (!state.party[charId].unlocked && charId !== 'kael') return { ok: false, reason: 'Not yet recruited.' };
  if (itemQty(state, itemId) <= 0) return { ok: false, reason: 'Not in your pack.' };
  return { ok: true, slot: item.type, item };
}

export function equipItem(state, charId, itemId) {
  const res = canEquip(state, charId, itemId);
  if (!res.ok) return res;
  const p = state.party[charId];
  // A single physical piece can only be worn by one person at a time.
  const prevOwner = PARTY_ORDER.find((id) => id !== charId && state.party[id][res.slot] === itemId);
  if (prevOwner) state.party[prevOwner][res.slot] = null;
  p[res.slot] = itemId;
  return { ok: true, slot: res.slot, item: res.item };
}

export function unequipSlot(state, charId, slot) {
  const p = state.party[charId];
  if (!p || !p[slot]) return false;
  p[slot] = null;
  return true;
}

/** Auto-equip the strongest owned gear for every party member. */
export function optimizeParty(state) {
  const score = (itemId, charId) => {
    const item = ITEMS[itemId];
    if (!item) return -1;
    if (item.for !== 'all' && item.for !== charId) return -1;
    if (itemQty(state, itemId) <= 0) return -1;
    const st = item.stats || {};
    return (st.atk || 0) * 2 + (st.mag || 0) * 2 + (st.def || 0) * 1.5 + (st.hp || 0) * 0.3 + (st.mp || 0) * 0.25 + (st.res || 0) + (st.crit || 0) * 120 + (st.spd || 0) * 1.5;
  };
  let changed = 0;
  for (const slot of ['weapon', 'armor', 'charm']) {
    // Greedy: best owned item for each unlocked hero in turn, without reusing a single copy.
    const used = new Set();
    for (const id of availableParty(state)) {
      let best = null, bestScore = -1;
      for (const itemId of Object.keys(state.items)) {
        const item = ITEMS[itemId];
        if (!item || item.type !== slot) continue;
        if (used.has(itemId) && itemQty(state, itemId) < 2) continue;
        if (item.for !== 'all' && item.for !== id) continue;
        // Prefer items the hero can actually use; never downgrade unless slot empty.
        if (state.party[id][slot] === itemId) { best = itemId; bestScore = score(itemId, id); used.add(itemId); break; }
        const sc = score(itemId, id);
        if (sc > bestScore) { bestScore = sc; best = itemId; }
      }
      if (best && state.party[id][slot] !== best) {
        if (state.party[id][slot] === null) changed++;
        state.party[id][slot] = best;
        changed++;
      }
      if (best) used.add(best);
    }
  }
  return changed;
}

/* ── Shops ─────────────────────────────────────────────────────────────── */
export function buyItem(state, shopId, itemId) {
  const shop = SHOPS[shopId];
  const item = ITEMS[itemId];
  if (!shop || !item || !shop.stock.includes(itemId)) return { ok: false, reason: 'Not sold here.' };
  if (state.gold < item.price) return { ok: false, reason: 'Not enough gold.' };
  state.gold -= item.price;
  addItem(state, itemId, 1);
  return { ok: true, item };
}
export function sellItem(state, itemId) {
  const item = ITEMS[itemId];
  if (!item || item.type === 'key' || itemQty(state, itemId) <= 0) return { ok: false, reason: 'Cannot sell that.' };
  const sell = item.sell ?? Math.floor(item.price / 2);
  if (sell <= 0) return { ok: false, reason: 'Nobody will buy that.' };
  // Do not sell a copy someone is wearing unless there is a spare.
  const worn = PARTY_ORDER.filter((id) => state.party[id].weapon === itemId || state.party[id].armor === itemId || state.party[id].charm === itemId).length;
  if (itemQty(state, itemId) <= worn) {
    const owner = PARTY_ORDER.find((id) => state.party[id].weapon === itemId || state.party[id].armor === itemId || state.party[id].charm === itemId);
    if (owner) {
      const slot = ['weapon', 'armor', 'charm'].find((s) => state.party[owner][s] === itemId);
      state.party[owner][slot] = null;
    }
  }
  removeItem(state, itemId, 1);
  state.gold += sell;
  return { ok: true, gold: sell, item };
}

/* ── Dragon aspects ────────────────────────────────────────────────────── */
export function claimAspect(state, aspectId) {
  if (!ASPECTS[aspectId] || state.aspects[aspectId]) return false;
  state.aspects[aspectId] = true;
  state.activeAspect = aspectId;
  return true;
}
export function setAspect(state, aspectId) {
  if (!state.aspects[aspectId]) return false;
  state.activeAspect = aspectId;
  return true;
}
export function aspectPassive(state) {
  const a = state.activeAspect && ASPECTS[state.activeAspect];
  return a ? a.passive : {};
}

/* ── Consumables ───────────────────────────────────────────────────────── */
export function useConsumable(state, charId, itemId) {
  const item = ITEMS[itemId];
  if (!item || item.type !== 'consumable' || !item.healPct && !item.mpPct && !item.revive) return null;
  if (!removeItem(state, itemId, 1)) return null;
  const results = [];
  for (const id of availableParty(state)) {
    const p = state.party[id];
    const s = computeStats(state, id);
    const beforeHp = p.hp, beforeMp = p.mp;
    if (item.healPct) p.hp = Math.min(s.maxHp, p.hp + s.maxHp * item.healPct);
    if (item.mpPct) p.mp = Math.min(s.maxMp, p.mp + s.maxMp * item.mpPct);
    if (item.buffAtk) p.atkBuff = { mult: 1.2, time: item.buffAtk };
    if (p.hp !== beforeHp || p.mp !== beforeMp) results.push({ id, hp: Math.round(p.hp - beforeHp), mp: Math.round(p.mp - beforeMp) });
  }
  return results;
}

/* ── Persistence ───────────────────────────────────────────────────────── */
export function saveGame(state) {
  try {
    const copy = { ...state, savedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
    return true;
  } catch (err) {
    return false;
  }
}

export function hasSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    return !!(data && data.version === 2 && data.party?.kael);
  } catch (err) { return false; }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 2 || !data.party?.kael) return null;
    const fresh = createNewGame();
    // Merge onto a fresh state so newly added fields always exist.
    return {
      ...fresh, ...data,
      party: { ...fresh.party, ...data.party },
      world: { ...fresh.world, ...(data.world || {}), opened: { ...fresh.world.opened, ...(data.world?.opened || {}) }, gathered: { ...fresh.world.gathered, ...(data.world?.gathered || {}) }, waystones: { ...fresh.world.waystones, ...(data.world?.waystones || {}) }, visited: { ...(data.world?.visited || {}) }, inns: { ...(data.world?.inns || {}) } },
      quests: data.quests || {}, doneQuests: data.doneQuests || {}, flags: data.flags || {},
      items: { ...data.items }, aspects: data.aspects || {}, fishing: { ...fresh.fishing, ...(data.fishing || {}) },
    };
  } catch (err) { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
}

/* ── Small helpers for the UI ──────────────────────────────────────────── */
export function activeMainQuest(state) {
  for (const id of MAIN_ORDER) {
    if (state.doneQuests[id]) continue;
    if (state.quests[id]) return id;
    // Auto-offer the next main quest only when it is explicitly started, except the first.
    if (id === 'main1' && !state.flags.mainStarted) return null;
  }
  return null;
}

export function itemIcon(item) {
  const kind = item?.icon || item?.type || 'item';
  return kind;
}

export function gearSummary(itemId) {
  const item = ITEMS[itemId];
  if (!item?.stats) return '';
  return Object.entries(item.stats)
    .map(([k, v]) => `${k.toUpperCase()} ${k === 'crit' ? Math.round(v * 100) + '%' : '+' + v}`)
    .join(' · ');
}

export { CHARACTERS, ITEMS, SKILLS, PARTY_ORDER, ASPECTS, ASPECT_ORDER, SHOPS, QUESTS, MAIN_ORDER, SIDE_ORDER };
