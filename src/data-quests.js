/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — QUESTS
   Main story: eight chapters. Side stories: twelve. All quests are driven by
   the same small step machine in main.js:
     talk / reach / kill / interact / collect
   Actions are plain strings executed when a step starts, completes, or a quest
   is turned in (see runAction in main.js).
   ═══════════════════════════════════════════════════════════════════════════ */

const L = (who, text) => ({ who, text });

export const QUESTS = {
  /* ─────────────────────────── MAIN STORY ─────────────────────────── */
  main1: {
    id: 'main1', type: 'main', chapter: 1, title: 'The Star That Fell', level: 1,
    summary: 'A star fell west of Duskhollow, and the beasts of the Vale have not been themselves since. Elder Maren asks you to investigate.',
    steps: [
      { id: 'elder', type: 'talk', target: 'elder_maren', text: 'Speak with Elder Maren in Duskhollow', map: { x: 0, z: 62 }, lines: [
        L('Elder Maren', 'Kael. Good. Last night the sky answered our bell — a star fell west of the village, out past the old fence.'),
        L('Elder Maren', 'Since then the beasts have not been themselves. Even the puglins are snapping at shadows. Go to the crater and see what came down.'),
        L('Kael', 'I\'ll take a look. Keep the bell lit, Maren.'),
      ] },
      { id: 'crater', type: 'reach', target: { x: -32, z: 100, r: 8 }, text: 'Investigate the starfall crater west of Duskhollow', map: { x: -32, z: 100 }, onComplete: ['spawnAmbush:shardling:4:-32:100'] },
      { id: 'clear', type: 'kill', target: 'shardling', count: 4, text: 'Drive off the shardlings at the crater', map: { x: -32, z: 100 } },
      { id: 'lyra', type: 'talk', target: 'lyra_crater', text: 'Speak with the fallen stargazer', map: { x: -27, z: 100 }, lines: [
        L('Lyra Vane', 'Oh — you\'re not another shardling. Good. I was beginning to think the crater had opinions about visitors.'),
        L('Lyra Vane', 'My name is Lyra Vane. I studied the stars from the Astral Concord, until one of them reached up and pulled me down.'),
        L('Lyra Vane', 'That was no meteor, Kael. It was a shard of the Hollow Star — and it is still falling. We need to reach the Whisperwood before the blight spreads.'),
        L('Kael', 'You read minds now?'),
        L('Lyra Vane', 'Only the loud ones. You were thinking it very hard.'),
      ], onComplete: ['party:lyra'] },
      { id: 'report', type: 'talk', target: 'elder_maren', text: 'Report to Elder Maren in Duskhollow', map: { x: 0, z: 62 }, lines: [
        L('Elder Maren', 'A stargazer, a shard of the Hollow Star... and you brought her home for supper. Typical Kael.'),
        L('Lyra Vane', 'The blight will spread from the Whisperwood if it isn\'t cut at the root. Your elder keeps an old shrine map, I think.'),
        L('Elder Maren', 'Aye. The grove heart. Go north-west through the Whisperwood, both of you. And Kael — mind the old blood. It has been stirring since the star fell.'),
      ], onComplete: ['startQuest:main2'] },
    ],
    rewards: { exp: 260, gold: 120, items: [['potion', 2]] },
  },

  main2: {
    id: 'main2', type: 'main', chapter: 2, title: 'Roots of the Whisperwood', level: 4,
    summary: 'Blight is pooling beneath the oldest trees of the Whisperwood. Cleanse the grove heart and find the source.',
    steps: [
      { id: 'reach', type: 'reach', target: { x: -118, z: -46, r: 14 }, text: 'Travel to the Whisper Grove in Whisperwood', map: { x: -118, z: -46 } },
      { id: 'b1', type: 'interact', target: 'blight_1', text: 'Cleanse the western blight heart', map: { x: -105, z: -31 }, onComplete: ['spawnAmbush:gloom_imp:2:-104:-31'] },
      { id: 'b2', type: 'interact', target: 'blight_2', text: 'Cleanse the southern blight heart', map: { x: -132, z: -58 }, onComplete: ['spawnAmbush:gloom_imp:2:-131:-57'] },
      { id: 'b3', type: 'interact', target: 'blight_3', text: 'Cleanse the eastern blight heart', map: { x: -108, z: -62 }, onComplete: ['spawnAmbush:gloom_imp:2:-109:-61'] },
      { id: 'boss', type: 'kill', target: 'blightwarden', count: 1, text: 'Defeat the Blightwarden at the grove heart', map: { x: -118, z: -46 }, onStart: ['spawnBoss:blightwarden'] },
      { id: 'sera', type: 'talk', target: 'sera_grove', text: 'Speak with the priestess at the grove heart', map: { x: -116, z: -38 }, lines: [
        L('Sera', 'The roots are quiet again. You have the old blood in you, swordsman — I felt it push back against the blight.'),
        L('Lyra Vane', 'She means Kael is a dragon. Partly. Statistically.'),
        L('Sera', 'I am Sera, last priestess of the dragon shrines. The blight came from the Hollow Star, and the Hollow Star fell from the Astral Spire.'),
        L('Sera', 'There are four seals on the Spire gate: Tide, Ember, Frost and Astral. I will walk with you. Someone must remind the old shrines what they were for.'),
      ], onComplete: ['party:sera'] },
      { id: 'report', type: 'talk', target: 'elder_maren', text: 'Bring word of the grove to Elder Maren', map: { x: 0, z: 62 }, lines: [
        L('Elder Maren', 'The grove breathes easy, and you bring home a priestess. The bell has not rung this loudly in my lifetime.'),
        L('Sera', 'The next seal lies beneath the Lake of Echoes. Its way-braziers must be lit before the causeway will open.'),
        L('Elder Maren', 'Then Mistmere first. Wren keeps the Lodge, and Galen still rows the lake, stubborn old trout. Go well, all of you.'),
      ], onComplete: ['startQuest:main3'] },
    ],
    rewards: { exp: 650, gold: 260, items: [['hi_potion', 2], ['ether', 1]] },
  },

  main3: {
    id: 'main3', type: 'main', chapter: 3, title: 'Echoes in the Mere', level: 9,
    summary: 'The Sunken Shrine holds the Tide Sigil. Its causeway only wakes when the three way-braziers around the Lake of Echoes are lit.',
    steps: [
      { id: 'galen', type: 'talk', target: 'ferryman_galen', text: 'Speak with Galen the ferryman at Mistmere', map: { x: -36, z: -48 }, lines: [
        L('Galen', 'Aye, the shrine\'s still down there, and no, I won\'t row you onto a drowned god\'s doorstep. Not until the beacons are lit.'),
        L('Galen', 'Three way-braziers ring the lake: one south by the causeway, one west below Mistmere, one east past the reeds. Light them and the old stones will remember the way.'),
        L('Lyra Vane', 'The causeway will open, the shrine will wake, and its guardian will try to drown us. Wonderful. I\'ll bring a towel.'),
      ] },
      { id: 'beacon_s', type: 'interact', target: 'beacon_s', text: 'Light the southern way-brazier', map: { x: -8, z: -55 } },
      { id: 'beacon_w', type: 'interact', target: 'beacon_w', text: 'Light the western way-brazier', map: { x: -43, z: -82 } },
      { id: 'beacon_e', type: 'interact', target: 'beacon_e', text: 'Light the eastern way-brazier', map: { x: 25, z: -86 } },
      { id: 'boss', type: 'kill', target: 'tidecaller', count: 1, text: 'Cross the causeway and defeat Tidecaller Maris', map: { x: -10, z: -106 }, onStart: ['spawnBoss:tidecaller'] },
      { id: 'sigil', type: 'interact', target: 'altar_mere', text: 'Claim the Tide Sigil from the Sunken Altar', map: { x: -10, z: -108 }, onComplete: ['item:tide_sigil:1'] },
      { id: 'galen2', type: 'talk', target: 'ferryman_galen', text: 'Tell Galen the lake is quiet again', map: { x: -36, z: -48 }, lines: [
        L('Galen', 'The water\'s flat as a looking-glass. You actually did it. Well I\'ll be a barnacle\'s uncle.'),
        L('Galen', 'The Ironbound warband\'s been raiding the eastern road all season. Cinderhold\'s still holding, last I heard. If anyone knows where the Ember Sigil went, it\'s Captain Rhen.'),
      ], onComplete: ['startQuest:main4'] },
    ],
    rewards: { exp: 1250, gold: 430, items: [['hi_potion', 3], ['ether', 2]] },
  },

  main4: {
    id: 'main4', type: 'main', chapter: 4, title: 'Iron and Ember', level: 14,
    summary: 'The Ironbound warband has taken the Ember Sigil — and a Puglin warden with it. Cinderhold\'s captain wants both back.',
    steps: [
      { id: 'rhen', type: 'talk', target: 'captain_rhen', text: 'Speak with Captain Rhen at Cinderhold', map: { x: 84, z: -32 }, lines: [
        L('Captain Rhen', 'So you\'re the ones who quieted the lake. Good. We\'ve got a worse problem east of here.'),
        L('Captain Rhen', 'Warlord Karrg\'s Ironbound took the old palisade and renamed it a warcamp. They\'ve got the Ember Sigil locked in a vault there — and a Puglin warden in a cage.'),
        L('Sera', 'The warden is likely tied to the old oaths. He may know how to carry the Ember fire without burning.'),
        L('Captain Rhen', 'Break the cage, break Karrg, take the sigil. I\'d send a squad, but you\'ve seen how thin we are.'),
      ] },
      { id: 'reach', type: 'reach', target: { x: 122, z: -56, r: 13 }, text: 'Reach the Ironbound Warcamp', map: { x: 124, z: -56 }, onComplete: ['spawnAmbush:ember_orc:2:117:-54'] },
      { id: 'reavers', type: 'kill', target: 'ember_orc', count: 2, text: 'Break through the Ironbound reavers', map: { x: 118, z: -54 } },
      { id: 'cage', type: 'interact', target: 'brum_cage', text: 'Break the cage in the warcamp', map: { x: 118, z: -53 } },
      { id: 'boss', type: 'kill', target: 'warlord_karrg', count: 1, text: 'Defeat Warlord Karrg', map: { x: 128, z: -58 }, onStart: ['spawnBoss:warlord_karrg'] },
      { id: 'brum', type: 'talk', target: 'brum', text: 'Speak with the freed Puglin warden', map: { x: 118, z: -53 }, lines: [
        L('Brum', '...You came. For Brum. Hm. Then Brum comes with you.'),
        L('Brum', 'Ironbound took my hold. Took my shield-brothers. Brum will take Karrg\'s head. Then Brum will guard your left side. This is fair.'),
        L('Lyra Vane', 'He\'s very direct. I like him already.'),
      ], onComplete: ['party:brum'] },
      { id: 'vault', type: 'interact', target: 'ember_vault', text: 'Open the Ironbound vault and take the Ember Sigil', map: { x: 128, z: -67 } },
      { id: 'rhen2', type: 'talk', target: 'captain_rhen', text: 'Report to Captain Rhen at Cinderhold', map: { x: 84, z: -32 }, lines: [
        L('Captain Rhen', 'The palisade\'s ours again — what\'s left of it. You even brought the warden back. Or... he brought you. Hard to tell.'),
        L('Brum', 'Brum brought them. Mostly.'),
        L('Captain Rhen', 'Word came down from Hoarfrost Lodge. The Silver Bell on Frostspire Peak has been ringing on its own. Keeper Ilse is asking for anyone with a strong sword arm.'),
      ], onComplete: ['startQuest:main5'] },
    ],
    rewards: { exp: 2050, gold: 680, items: [['hi_potion', 3], ['ether', 2]] },
  },

  main5: {
    id: 'main5', type: 'main', chapter: 5, title: 'The Frozen Vow', level: 19,
    summary: 'The Silver Bell on Frostspire Peak was forged to keep a wyrm asleep. It has started ringing by itself — and the Frost Sigil rests beside it.',
    steps: [
      { id: 'ilse', type: 'talk', target: 'keeper_ilse', text: 'Speak with Keeper Ilse at Hoarfrost Lodge', map: { x: 77, z: 88 }, lines: [
        L('Keeper Ilse', 'You hear it? Three nights now, the Silver Bell has rung itself. The ice beneath the peak is thinner than it has been in a hundred winters.'),
        L('Sera', 'The Frostbound Wyrm. The bell was a vow: the mountain keeps the wyrm, and the wyrm keeps the mountain still.'),
        L('Keeper Ilse', 'Then someone must walk up there and renew the vow. Ring the bell if you must — but be ready for what answers it.'),
      ] },
      { id: 'bell', type: 'interact', target: 'silver_bell', text: 'Ring the Silver Bell at Frostspire Peak', map: { x: 122, z: 128 } },
      { id: 'boss', type: 'kill', target: 'frostbound_wyrm', count: 1, text: 'Defeat the Frostbound Wyrm', map: { x: 122, z: 128 }, onStart: ['spawnBoss:frostbound_wyrm'] },
      { id: 'sigil', type: 'interact', target: 'altar_frost', text: 'Take the Frost Sigil from the peak altar', map: { x: 122, z: 130 }, onComplete: ['item:frost_sigil:1'] },
      { id: 'ilse2', type: 'talk', target: 'keeper_ilse', text: 'Tell Keeper Ilse the mountain is quiet', map: { x: 77, z: 88 }, lines: [
        L('Keeper Ilse', 'The bell has stopped. I had forgotten what quiet sounded like.'),
        L('Sera', 'The wyrm sleeps, but it is dreaming of the eclipse. It called something toward the Concord wreck. We should make for Wayfarer\'s Rest.'),
        L('Keeper Ilse', 'Take the south-west road past the lake. And tell Oren he still owes me for the winter boots.'),
      ], onComplete: ['startQuest:main6'] },
    ],
    rewards: { exp: 3150, gold: 980, items: [['hi_potion', 4], ['ether', 3]] },
  },

  main6: {
    id: 'main6', type: 'main', chapter: 6, title: 'The Fallen Star', level: 24,
    summary: 'The Astral Concord fell in a single night. Its wreck still guards the Astral Sigil — and something in the dark has learned to wear it.',
    steps: [
      { id: 'oren', type: 'talk', target: 'archivist_oren', text: 'Speak with Archivist Oren at Wayfarer\'s Rest', map: { x: -94, z: 82 }, lines: [
        L('Oren', 'The Citadel\'s pylons are dead. Three of them, ringing the wreck: west, north, east. Wake all three and the Core will remember how to open.'),
        L('Oren', 'I have spent thirty years copying what those machines whisper. I should very much like to know what they say when they are awake.'),
        L('Lyra Vane', 'And if they say "intruder"? I\'ve seen Concord airlocks with better manners than people.'),
        L('Oren', 'Then I suggest you bring a large Puglin.'),
        L('Brum', 'Brum is ready.'),
      ] },
      { id: 'pylon1', type: 'interact', target: 'pylon_1', text: 'Wake the western Astral Pylon', map: { x: -120, z: 104 }, onComplete: ['spawnAmbush:star_imp:2:-119:-103'] },
      { id: 'pylon2', type: 'interact', target: 'pylon_2', text: 'Wake the northern Astral Pylon', map: { x: -147, z: 108 }, onComplete: ['spawnAmbush:star_imp:2:-147:107'] },
      { id: 'pylon3', type: 'interact', target: 'pylon_3', text: 'Wake the eastern Astral Pylon', map: { x: -139, z: 134 }, onComplete: ['spawnAmbush:star_imp:2:-139:133'] },
      { id: 'boss', type: 'kill', target: 'ruin_sentinel', count: 1, text: 'Defeat the Ruin Sentinel guarding the Concord Core', map: { x: -132, z: 116 }, onStart: ['spawnBoss:ruin_sentinel'] },
      { id: 'sigil', type: 'interact', target: 'altar_astral', text: 'Take the Astral Sigil from the Concord Core', map: { x: -132, z: 120 }, onComplete: ['item:astral_sigil:1'] },
      { id: 'oren2', type: 'talk', target: 'archivist_oren', text: 'Tell Archivist Oren what slept in the Core', map: { x: -94, z: 82 }, lines: [
        L('Oren', 'It said... "the Regent is still climbing"? Oh, stars above. Veyra. The chief astrologer. She went up the Spire the night the Concord fell.'),
        L('Lyra Vane', 'Then she\'s still up there. Four hundred years, wearing the Hollow Star like a crown.'),
        L('Sera', 'Four sigils open the Spire gate. We have them all. Kael — the old blood in you is almost awake. Are you ready to meet what it remembers?'),
        L('Kael', 'Only one way to find out.'),
      ], onComplete: ['startQuest:main7'] },
    ],
    rewards: { exp: 4850, gold: 1450, items: [['hi_potion', 5], ['ether', 3]] },
  },

  main7: {
    id: 'main7', type: 'main', chapter: 7, title: 'The Astral Spire', level: 28,
    summary: 'Four sigils, four silences. Present them at the gate and climb to the crown of the world, where the Eclipse Regent waits.',
    steps: [
      { id: 'gate', type: 'interact', target: 'spire_gate', text: 'Present the four sigils at the Astral Gate', map: { x: 0, z: -142 }, onComplete: ['flag:spireOpen'] },
      { id: 'climb', type: 'reach', target: { x: 0, z: -176, r: 14 }, text: 'Climb the Spire to its summit', map: { x: 0, z: -176 } },
      { id: 'boss', type: 'kill', target: 'veyra', count: 1, text: 'Defeat Veyra, the Eclipse Regent', map: { x: 0, z: -176 }, onStart: ['spawnBoss:veyra', 'dialog:veyra_intro'] },
    ],
    rewards: { exp: 8200, gold: 3200, items: [['star_of_echoes', 1]], actions: ['ending', 'startQuest:main8'] },
  },

  main8: {
    id: 'main8', type: 'main', chapter: 8, title: 'Starfall Requiem', level: 33,
    summary: 'The Eclipse is sealed, but its rifts still bleed into the world. Hunt the three Rift Shadows, then return to the Spire for the last dawn.',
    steps: [
      { id: 'rift1', type: 'interact', target: 'rift_whisper', text: 'Enter the Eclipse Rift in Whisperwood', map: { x: -118, z: -40 } },
      { id: 'r1', type: 'kill', target: 'rift_warden', count: 1, text: 'Defeat the Eclipse of the Grove', map: { x: -118, z: -46 }, onStart: ['spawnBoss:rift_warden'] },
      { id: 'rift2', type: 'interact', target: 'rift_ember', text: 'Enter the Eclipse Rift at the Warcamp', map: { x: 128, z: -52 } },
      { id: 'r2', type: 'kill', target: 'rift_tidecaller', count: 1, text: 'Defeat the Eclipse of the Forge', map: { x: 128, z: -58 }, onStart: ['spawnBoss:rift_tidecaller'] },
      { id: 'rift3', type: 'interact', target: 'rift_citadel', text: 'Enter the Eclipse Rift at the Concord Citadel', map: { x: -132, z: 122 } },
      { id: 'r3', type: 'kill', target: 'rift_sentinel', count: 1, text: 'Defeat the Eclipse of the Core', map: { x: -132, z: 116 }, onStart: ['spawnBoss:rift_sentinel'] },
      { id: 'summit', type: 'reach', target: { x: 0, z: -176, r: 14 }, text: 'Return to the Spire Summit for the last dawn', map: { x: 0, z: -176 } },
      { id: 'final', type: 'kill', target: 'ouroboros', count: 1, text: 'Defeat Ouroboros, the Twin Sky', map: { x: 0, z: -176 }, onStart: ['spawnBoss:ouroboros', 'dialog:ouroboros_intro'] },
    ],
    rewards: { exp: 15000, gold: 5000, items: [['elixir', 3]], actions: ['trueEnding'] },
  },

  /* ─────────────────────────── SIDE STORIES ─────────────────────────── */
  side_rod: {
    id: 'side_rod', type: 'side', title: 'The Ferryman\'s Rod', level: 2, giver: 'Galen',
    summary: 'Galen will talk about the lake until the fish swim into the boat. He needs two Silverfin for Mistmere\'s evening pot.',
    steps: [
      { id: 'fish', type: 'collect', target: 'silverfin', count: 2, take: true, text: 'Catch Silverfin at the Lake of Echoes', map: { x: -31, z: -68 } },
      { id: 'return', type: 'talk', target: 'ferryman_galen', text: 'Deliver the Silverfin to Galen at Mistmere', map: { x: -36, z: -48 }, lines: [
        L('Galen', 'Two Silverfin, bright as new coins. You\'ve the patience of a heron, friend.'),
        L('Galen', 'Take this for your trouble. And if you see that Aether Koi, tell it Galen says hello.'),
      ] },
    ],
    rewards: { exp: 200, gold: 220, items: [['potion', 3]] },
  },
  side_remedy: {
    id: 'side_remedy', type: 'side', title: 'A Remedy for Maren', level: 2, giver: 'Ivy',
    summary: 'Ivy wants to brew something for Elder Maren\'s cough. Three Moonpetals should do it.',
    steps: [
      { id: 'herbs', type: 'collect', target: 'moonpetal', count: 3, take: true, text: 'Gather Moonpetal in the Vale and Whisperwood', map: { x: -58, z: 88 } },
      { id: 'return', type: 'talk', target: 'apothecary_ivy', text: 'Bring the Moonpetal to Ivy in Duskhollow', map: { x: 11, z: 85 }, lines: [
        L('Ivy', 'Oh, these are perfect. Still cool from the evening dew.'),
        L('Ivy', 'I\'ll have the Elder breathing easy by morning. Here — a little something for your pack.'),
      ] },
    ],
    rewards: { exp: 230, gold: 150, items: [['potion', 3], ['ether', 1]] },
  },
  side_fae: {
    id: 'side_fae', type: 'side', title: 'The Fae Ring', level: 5, giver: 'Owen',
    summary: 'The fae of the Whisperwood ring still dance at dusk. Owen says an honest heart and a strong sword are the only introductions they respect.',
    steps: [
      { id: 'dance', type: 'interact', target: 'fairy_ring', text: 'Step into the Fae Ring in Whisperwood', map: { x: -78, z: -10 }, onComplete: ['spawnAmbush:gloom_imp:3:-78:-5'] },
      { id: 'imps', type: 'kill', target: 'gloom_imp', count: 3, text: 'Drive the gloom imps from the ring', map: { x: -78, z: -10 } },
      { id: 'return', type: 'talk', target: 'hermit_owen', text: 'Tell Owen the ring is dancing again', map: { x: -72, z: 3 }, lines: [
        L('Owen', 'Heh. They liked you. That or they liked watching you swing a sword at their leftovers.'),
        L('Owen', 'Either way, they left you a favour. Clover doesn\'t wilt for people the wood has taken a shine to.'),
      ] },
    ],
    rewards: { exp: 450, gold: 280, items: [['charm_fae', 1]] },
  },
  side_forge: {
    id: 'side_forge', type: 'side', title: 'Ore for the Forge', level: 8, giver: 'Hilde',
    summary: 'Hilde\'s forge in Cinderhold runs on Emberfall iron. Bring her four pieces of ore and she will make it worth your while.',
    steps: [
      { id: 'ore', type: 'collect', target: 'iron_ore', count: 4, take: true, text: 'Gather Iron Ore in Emberfall', map: { x: 58, z: -8 } },
      { id: 'return', type: 'talk', target: 'forge_master_hilde', text: 'Deliver the Iron Ore to Hilde at Cinderhold', map: { x: 75, z: -43 }, lines: [
        L('Hilde', 'Now that\'s good ore. See how it catches the light? That\'s a blade waiting to happen.'),
        L('Hilde', 'I can\'t forge your sword here with the warband breathing down our necks. But I can forge this. Take it.'),
      ] },
    ],
    rewards: { exp: 680, gold: 340, items: [['charm_ward', 1], ['hi_potion', 2]] },
  },
  side_teeth: {
    id: 'side_teeth', type: 'side', title: 'Teeth on the Road', level: 6, giver: 'Captain Rhen',
    summary: 'Dust puglins have been raiding the trade road between Cinderhold and the Vale. Captain Rhen wants the road quiet again.',
    steps: [
      { id: 'hunt', type: 'kill', target: 'dust_puglin', count: 6, text: 'Thin the Dust Puglin packs along the roads', map: { x: 46, z: 56 } },
      { id: 'return', type: 'talk', target: 'captain_rhen', text: 'Report to Captain Rhen at Cinderhold', map: { x: 84, z: -32 }, lines: [
        L('Captain Rhen', 'Six less of them? The caravans might actually make it to Duskhollow before dark.'),
        L('Captain Rhen', 'Here\'s your pay. Don\'t spend it all on tonics — though stars know I would.'),
      ] },
    ],
    rewards: { exp: 540, gold: 320, items: [['hi_potion', 2]] },
  },
  side_locket: {
    id: 'side_locket', type: 'side', title: 'The Lost Locket', level: 9, giver: 'Isolde',
    summary: 'Isolde lost a silver locket when her boat tipped near the old island. It is somewhere in the reeds and shallows north-west of the lake.',
    steps: [
      { id: 'find', type: 'collect', target: 'locket', count: 1, take: true, text: 'Find the locket in the reeds north-west of the lake', map: { x: -34, z: -114 } },
      { id: 'return', type: 'talk', target: 'villager_isolde', text: 'Return the locket to Isolde at Mistmere', map: { x: -40, z: -59 }, lines: [
        L('Isolde', 'You found it. You found it. Oh, thank you — look, you can still see her initials.'),
        L('Isolde', 'My sister wore this every day. Keep the clasp charm, please. I want it to see the world she loved.'),
      ] },
    ],
    rewards: { exp: 740, gold: 380, items: [['charm_locket', 1]] },
  },
  side_stew: {
    id: 'side_stew', type: 'side', title: 'The Perfect Stew', level: 10, giver: 'Odell',
    summary: 'Odell swears the Vale\'s best stew needs one Silverfin, two Moonpetals and two Ember Roots. He is very serious about this.',
    steps: [
      { id: 'ing', type: 'collect', target: 'multi', items: [['silverfin', 1], ['moonpetal', 2], ['ember_root', 2]], take: true, text: 'Gather Silverfin ×1, Moonpetal ×2, Ember Root ×2', map: { x: 0, z: 92 } },
      { id: 'return', type: 'talk', target: 'cook_odell', text: 'Bring the ingredients to Odell in Duskhollow', map: { x: 0, z: 92 }, lines: [
        L('Odell', 'Silverfin, moonpetal, ember root. Look at that. A stew worth singing about.'),
        L('Odell', 'Sit, sit! First bowl is yours. The rest goes to the Hearth — and these are for the road.'),
      ] },
    ],
    rewards: { exp: 820, gold: 360, items: [['hi_potion', 3], ['hearty_stew', 2]] },
  },
  side_pages: {
    id: 'side_pages', type: 'side', title: 'Pages in the Dust', level: 20, giver: 'Oren',
    summary: 'Four glowing pages from the Concord archive were scattered when the Citadel fell. Oren can piece the story together if you find them.',
    steps: [
      { id: 'pages', type: 'collect', target: 'ancient_page', count: 4, take: true, text: 'Find the four Concord Pages scattered across the world', map: { x: -137, z: -8 } },
      { id: 'return', type: 'talk', target: 'archivist_oren', text: 'Bring the Concord Pages to Oren at Wayfarer\'s Rest', map: { x: -94, z: 82 }, lines: [
        L('Oren', 'Page four! And the margin notes — do you see? Veyra argued against opening the Spire. She was outvoted.'),
        L('Oren', 'Then she went up alone. Not to claim the star... to hold it shut. The eclipse took her from the inside.'),
        L('Sera', 'Then we will give her what rest we can. Thank you, Oren. Take this lens; it was made to read between the lines.'),
      ] },
    ],
    rewards: { exp: 2300, gold: 880, items: [['charm_sage', 1], ['ether', 2]] },
  },
  side_trials: {
    id: 'side_trials', type: 'side', title: 'Trials of the Wyrm', level: 18, giver: 'Shrine Stele',
    summary: 'Three trial stones stand near the dragon shrines of Verdant, Ember and Frost. Each guards a memory of the old wyrms.',
    steps: [
      { id: 't1', type: 'interact', target: 'trial_1', text: 'Touch the Verdant Trial Stone', map: { x: -124, z: 22 } },
      { id: 'k1', type: 'kill', target: 'trial_guardian', count: 1, text: 'Defeat the Verdant Trial Echo', map: { x: -124, z: 22 }, onStart: ['spawnBoss:trial_guardian_1'] },
      { id: 't2', type: 'interact', target: 'trial_2', text: 'Touch the Ember Trial Stone', map: { x: 132, z: -10 } },
      { id: 'k2', type: 'kill', target: 'trial_guardian', count: 1, text: 'Defeat the Ember Trial Echo', map: { x: 132, z: -10 }, onStart: ['spawnBoss:trial_guardian_2'] },
      { id: 't3', type: 'interact', target: 'trial_3', text: 'Touch the Frost Trial Stone', map: { x: 134, z: 92 } },
      { id: 'k3', type: 'kill', target: 'trial_guardian', count: 1, text: 'Defeat the Frost Trial Echo', map: { x: 134, z: 92 }, onStart: ['spawnBoss:trial_guardian_3'] },
    ],
    rewards: { exp: 2900, gold: 1250, items: [['charm_wyrm', 1], ['wyrm_scale', 2]] },
  },
  side_fins: {
    id: 'side_fins', type: 'side', title: 'Fins of Legend', level: 14, giver: 'Wren',
    summary: 'An Aether Koi is said to live in the deepest water of the Lake of Echoes. Wren has waited forty years to see one up close.',
    steps: [
      { id: 'koi', type: 'collect', target: 'aether_koi', count: 1, take: true, text: 'Catch an Aether Koi in the Lake of Echoes', map: { x: -8, z: -58 } },
      { id: 'return', type: 'talk', target: 'fisher_wren', text: 'Show the Aether Koi to Wren at Mistmere Lodge', map: { x: -49, z: -58 }, lines: [
        L('Wren', 'Oh. Oh, look at it. Like a piece of moon on a string.'),
        L('Wren', 'Forty years. Worth every cold morning. Here, it\'s only right you take its pearl — and I\'ll make sure the Lodge never forgets your name.'),
      ] },
    ],
    rewards: { exp: 1150, gold: 540, items: [['charm_tide', 1]] },
  },
  side_star: {
    id: 'side_star', type: 'side', title: 'The Stargazer\'s Atlas', level: 24, giver: 'Fen',
    summary: 'Fen wants five Star Shards to finish a sky-chart for the Wayfarers. The shards glint in the heather of Starfall Strand.',
    steps: [
      { id: 'shards', type: 'collect', target: 'star_shard', count: 5, take: true, text: 'Gather Star Shards across Starfall Strand', map: { x: -110, z: 96 } },
      { id: 'return', type: 'talk', target: 'quartermaster_fen', text: 'Deliver the Star Shards to Fen at Wayfarer\'s Rest', map: { x: -82, z: 90 }, lines: [
        L('Fen', 'Five clean shards. I can finish the chart tonight.'),
        L('Fen', 'The old Concord used charts like this to sail between stars. Take a case of Starsea Dew. You look like someone who has been falling from a great height.'),
      ] },
    ],
    rewards: { exp: 2700, gold: 1050, items: [['ether', 4]] },
  },
  side_smiths: {
    id: 'side_smiths', type: 'side', title: 'Ember and Ice', level: 20, giver: 'Hilde',
    summary: 'Hilde believes a blade made from frozen lotus petals and living heartwood will never tire. Bring her two of each.',
    steps: [
      { id: 'ing', type: 'collect', target: 'multi', items: [['frost_lotus', 2], ['heartwood', 2]], take: true, text: 'Gather Frost Lotus ×2 and Heartwood ×2', map: { x: 64, z: 108 } },
      { id: 'return', type: 'talk', target: 'forge_master_hilde', text: 'Bring the rare materials to Hilde at Cinderhold', map: { x: 75, z: -43 }, lines: [
        L('Hilde', 'Ha! Still cold. Still alive. You\'ve an eye for rare things.'),
        L('Hilde', 'This charm is what I made from the leftovers. A little ember, a little ice. Keeps you steady when the air turns hard.'),
      ] },
    ],
    rewards: { exp: 1750, gold: 800, items: [['charm_frost', 1], ['wyrm_scale', 1]] },
  },
};

export const MAIN_ORDER = ['main1', 'main2', 'main3', 'main4', 'main5', 'main6', 'main7', 'main8'];
export const SIDE_ORDER = ['side_rod', 'side_remedy', 'side_fae', 'side_forge', 'side_teeth', 'side_locket', 'side_stew', 'side_fins', 'side_trials', 'side_pages', 'side_star', 'side_smiths'];
export const MAIN_CTA = {
  main1: 'The star fell west of Duskhollow. Elder Maren is waiting by the village hall.',
  main2: 'The Whisperwood lies north-west. Seek the grove heart and the blight beneath it.',
  main3: 'Mistmere sits on the north-west shore of the Lake of Echoes. Ferryman Galen knows the way.',
  main4: 'Cinderhold lies east, past the crossroads. Captain Rhen needs a sword at the warcamp.',
  main5: 'Hoarfrost Lodge is south-east, beyond the snowline. The Silver Bell waits at the peak.',
  main6: 'Wayfarer\'s Rest sits south-west. Archivist Oren studies the fallen Concord.',
  main7: 'The Astral Spire rises at the far north, above the lake. Four sigils open its gate.',
  main8: 'Three Eclipse Rifts remain: in Whisperwood, at the Warcamp, and in the Concord Citadel. Then return to the summit.',
};
