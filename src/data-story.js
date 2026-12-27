/* ═══════════════════════════════════════════════════════════════════════════
   DUSKBLADE: CHORUS OF STARS — STORY, SKITS & FIELD GUIDE TEXT
   ═══════════════════════════════════════════════════════════════════════════ */

export const INTRO = [
  { who: 'Narrator', text: 'Year 812 of the Concord Reckoning. For four hundred years the Astral Spire has stood silent at the world\'s crown, and the people of the Vale have kept their lamps lit beneath it.' },
  { who: 'Narrator', text: 'Last night, the sky answered the bell of Duskhollow. A star fell west of the village — and something ancient stirred in the blood of a young wayfarer.' },
  { who: 'Elder Maren', text: 'Kael! There you are. Good. The star came down past the old fence, west of the village. Beasts have been restless ever since.' },
  { who: 'Kael', text: 'I saw the light from my window. I\'ll go and look.' },
  { who: 'Narrator', text: 'A long road lies ahead: through the Whisperwood, across the Lake of Echoes, over Emberfall and the frozen peaks, to the fallen star itself. Walk it at your own pace. The world is open.' },
];

export const DIALOGUES = {
  veyra_intro: [
    { who: 'Veyra, the Eclipse Regent', text: 'Four sigils. Four silences. I remember when they were only a lock I turned myself, to keep this thing from getting out.' },
    { who: 'Lyra Vane', text: 'Veyra? Chief Astrologer Veyra? The Concord archives say you opened the Spire on the last night.' },
    { who: 'Veyra, the Eclipse Regent', text: 'They say many things. I came up to hold the door shut. The Hollow Star had other ideas about who should wear the crown.' },
    { who: 'Veyra, the Eclipse Regent', text: 'It is very cold in here, little stargazer. Come closer. I will show you how it ends.' },
  ],
  ouroboros_intro: [
    { who: '???', text: 'You sealed my rifts. You freed the woman who held my leash. You climbed all this way to find me.' },
    { who: 'Ouroboros, the Twin Sky', text: 'I am the star that eats the dawn, and the dawn that eats the star. I have ended this world a thousand times. Each time, a Kael climbs up to ask me not to.' },
    { who: 'Kael', text: 'How did that go for you?' },
    { who: 'Ouroboros, the Twin Sky', text: 'Better than it is about to go for you.' },
  ],
};

/* Camp skits — private actions at campfires and inns. Each grants +1 bond. */
export const SKITS = [
  {
    id: 'skit_stars', minChapter: 1, requires: ['lyra'], title: 'Names in the Sky',
    lines: [
      { who: 'Lyra Vane', text: 'Kael. You\'re from here, aren\'t you? What do the stars mean to a village that rings a bell at them?' },
      { who: 'Kael', text: 'That depends on who you ask. Maren says they\'re old neighbours. Odell says they\'re a good excuse for a festival.' },
      { who: 'Lyra Vane', text: 'At the Concord we catalogued them. Magnitude, colour, distance. We never once thought to ring a bell.' },
      { who: 'Kael', text: 'Maybe that\'s why they answered ours.' },
    ],
    choice: {
      prompt: 'Lyra waits, watching the embers climb.',
      options: [
        { text: '“A map, if you know how to read it.”', bond: 'lyra', reply: 'Lyra Vane: A map... I like that. I could use a cartographer who looks up.' },
        { text: '“A good night to sleep under.”', bond: 'lyra', reply: 'Lyra Vane: Practical. I think I have spent my whole life forgetting to look at the sky I was studying.' },
      ],
    },
  },
  {
    id: 'skit_root', minChapter: 2, requires: ['lyra', 'sera'], title: 'The Bell and the Root',
    lines: [
      { who: 'Sera', text: 'You keep writing on your cuff, stargazer. What is it this time?' },
      { who: 'Lyra Vane', text: 'The formula of the blight-nodes. It\'s elegant, in a horrible way. Like someone took the idea of a root and made it hungry.' },
      { who: 'Sera', text: 'The shrines say the world was sung into shape. You say it was calculated. I wonder which of us is arguing with the other\'s grandmother.' },
      { who: 'Kael', text: 'Does it matter which one is right, if the root is still hungry?' },
    ],
    choice: {
      prompt: 'The fire pops. Both women glance at you.',
      options: [
        { text: '“Faith kept the shrines alive for centuries.”', bond: 'sera', reply: 'Sera: Thank you, Kael. It is good to be reminded that faith is not the same as not thinking.' },
        { text: '“Lyra\'s right — understand it before you fight it.”', bond: 'lyra', reply: 'Lyra Vane: See? The swordsman has a head on him. I\'m keeping you both.' },
      ],
    },
  },
  {
    id: 'skit_water', minChapter: 3, requires: ['lyra', 'sera'], title: 'What the Water Keeps',
    lines: [
      { who: 'Lyra Vane', text: 'I keep thinking about Maris. She was the shrine\'s guardian. She must have been someone, before the lake got into her lungs.' },
      { who: 'Sera', text: 'The old rites say a guardian gives their name to the place they keep. She did not drown. She stayed.' },
      { who: 'Lyra Vane', text: 'That\'s meant to be comforting?' },
      { who: 'Sera', text: 'It is meant to be true. Whether it comforts is our work, not hers.' },
    ],
    choice: {
      prompt: 'The lake is very still beyond the firelight.',
      options: [
        { text: '“We\'ll remember her name when this is over.”', bond: 'sera', reply: 'Sera: Yes. I will carve it on the shrine stone myself. Thank you.' },
        { text: '“Then let\'s make sure no one else has to stay.”', bond: 'lyra', reply: 'Lyra Vane: Now that is a research goal I can put on a grant form.' },
      ],
    },
  },
  {
    id: 'skit_oath', minChapter: 4, requires: ['brum', 'lyra'], title: 'A Puglin\'s Oath',
    lines: [
      { who: 'Brum', text: 'You look at stars, Lyra. Brum looks at ground. Stars fall. Ground stays. Ground is better.' },
      { who: 'Lyra Vane', text: 'The ground under your feet is a very large rock falling through the sky, you know.' },
      { who: 'Brum', text: '...Brum did not need to know this.' },
      { who: 'Kael', text: 'He\'s not wrong, either of you. The stars fall and the ground moves. We hold on to what\'s between.' },
    ],
    choice: {
      prompt: 'Brum looks thoughtfully at his shield.',
      options: [
        { text: '“The shield line comes first. Then the stars.”', bond: 'brum', reply: 'Brum: Good. Brum will stand in front. You stand behind Brum. This is the correct order.' },
        { text: '“A little wonder keeps the shield arm strong.”', bond: 'lyra', reply: 'Lyra Vane: I\'m writing that down as a theorem. "Wonder: a load-bearing emotion."' },
      ],
    },
  },
  {
    id: 'skit_fire', minChapter: 5, requires: ['brum', 'sera'], title: 'Fire and Frost',
    lines: [
      { who: 'Sera', text: 'Hold still, Brum. Your ears are turning blue at the tips.' },
      { who: 'Brum', text: 'Brum is fine. Puglin blood is warm. Also Brum is wearing three coats.' },
      { who: 'Sera', text: 'I can see that. You look like a very determined barrel.' },
      { who: 'Brum', text: 'A warm barrel. This is the goal.' },
      { who: 'Kael', text: 'First time I\'ve heard you make a joke, Brum.' },
    ],
    choice: {
      prompt: 'Sera tucks the blanket tighter around the warden.',
      options: [
        { text: '“He\'s earned a warm barrel’s worth of rest.”', bond: 'brum', reply: 'Brum: Hm. Brum will remember this. In a good way. Brum is bad at words.' },
        { text: '“You\'d make a fine field medic, Sera.”', bond: 'sera', reply: 'Sera: I was a field medic, before I was a priestess. The prayers came after.' },
      ],
    },
  },
  {
    id: 'skit_archivist', minChapter: 6, requires: ['brum', 'lyra'], title: 'The Archivist\'s Question',
    lines: [
      { who: 'Lyra Vane', text: 'Oren asked me something before. If a machine wakes up and remembers everyone it loved is gone — is it a machine or a mourner?' },
      { who: 'Brum', text: 'Brum does not see the difference.' },
      { who: 'Lyra Vane', text: 'No. I suppose you wouldn\'t.' },
      { who: 'Brum', text: 'Brum means: if it remembers, it should be allowed to grieve. Then it should be allowed to stop grieving.' },
    ],
    choice: {
      prompt: 'The embers settle between you.',
      options: [
        { text: '“Brum\'s right. Even a sentinel deserves a rest.”', bond: 'brum', reply: 'Brum: Hm. Brum will put that on a shield someday.' },
        { text: '“Maybe the machine just needs someone to listen.”', bond: 'lyra', reply: 'Lyra Vane: I\'ll listen. After the swords part. That\'s a promise.' },
      ],
    },
  },
  {
    id: 'skit_crown', minChapter: 6, requires: ['lyra', 'sera'], title: 'The Weight of the Crown',
    lines: [
      { who: 'Sera', text: 'The old poem says the dragon does not choose its rider. The rider\'s heart chooses whether to wear the dragon.' },
      { who: 'Lyra Vane', text: 'And if the heart is tired? If it has been carrying a sword since dawn and hasn\'t had a hot meal in three days?' },
      { who: 'Sera', text: 'Then the dragon carries the rider for a while. That is also in the poem.' },
      { who: 'Kael', text: 'I could use the carrying part.' },
    ],
    choice: {
      prompt: 'The two of them exchange a look that means they have agreed on something.',
      options: [
        { text: '“Stay close when the time comes, Sera.”', bond: 'sera', reply: 'Sera: I will be beside you. The dragon can have the front.' },
        { text: '“Keep talking, Lyra. It keeps me grounded.”', bond: 'lyra', reply: 'Lyra Vane: Then I\'ll talk until we\'re both sick of the sound of me.' },
      ],
    },
  },
  {
    id: 'skit_summit', minChapter: 7, requires: ['lyra', 'brum', 'sera'], title: 'Before the Summit',
    lines: [
      { who: 'Brum', text: 'Tomorrow there is a spire and a queen and a sky that eats things. Brum has been thinking.' },
      { who: 'Lyra Vane', text: 'That\'s either very good or very bad.' },
      { who: 'Brum', text: 'When Brum left the warcamp, Brum had no hold. Now Brum has a hold. It is a very small hold. It is the four of us.' },
      { who: 'Sera', text: 'That is not small, Brum.' },
      { who: 'Kael', text: 'It\'s the only one that matters to me.' },
    ],
    choice: {
      prompt: 'The last fire before the Spire. Choose who you want beside you at the gate.',
      options: [
        { text: '“Lyra — keep my head on straight up there.”', bond: 'lyra', reply: 'Lyra Vane: Straight and slightly to the left, as usual. I\'ve got you.' },
        { text: '“Brum — stay on my left. Shield high.”', bond: 'brum', reply: 'Brum: Shield high. Always high. Brum will be there.' },
        { text: '“Sera — remind the mountain who we are.”', bond: 'sera', reply: 'Sera: I will remind the mountain, the star, and anyone else who listens.' },
      ],
    },
  },
];

/* Ending copy + epilogue. */
export const ENDINGS = {
  main: {
    kicker: 'THE ECLIPSE BREAKS',
    title: 'DAWN RETURNS',
    copy: 'Veyra falls, and the Hollow Star goes quiet. The Astral Spire dims from black to blue. Below it, for the first time in four hundred years, the day breaks clean and ordinary. But three Eclipse rifts still scar the land — and something older stirs at the Spire\'s crown.',
    note: 'The road continues. New rifts have opened across the world — seek them out, then return to the Spire Summit.',
  },
  true: {
    kicker: 'THE TWIN SKY TURNS',
    title: 'A SONG FOR THE DAWN',
    copy: 'Ouroboros falls, and the star that ate the dawn becomes the light it used to fear. The Spire blooms like a lantern. In Duskhollow the bell rings by itself — not a warning this time, but an answer. Kael, Lyra, Brum and Sera walk home together through a morning that does not end.',
    note: 'You have completed the true ending. The world is yours to wander.',
  },
};

export const TIPS = [
  'Campfires restore the party, save your journey, and play private skits that deepen bonds.',
  'Match a skill\'s element to an enemy\'s weakness for a WEAK hit and bonus damage.',
  'Dragon Trigger is filled by dealing and taking damage. Use it at the right moment.',
  'Rest at inns and campfires to advance time and respawn gathering nodes.',
  'Waystones let you travel quickly once linked. Find them in every settlement.',
  'Fishing rewards patience: release when the bar is calm, reel when the mark crosses the green.',
  'Synthesize tonics and charms at any campfire from materials you gather along the road.',
  'Side stories are posted on quest boards in Duskhollow, Mistmere, Cinderhold and beyond.',
];

export const GUIDE_SECTIONS = [
  {
    title: 'The Road',
    body: 'The world is fully open from the start. Walk anywhere — the Vale, Whisperwood, the Lake of Echoes, Emberfall, Frostspire, Starfall and the Astral Spire. The quest tracker and objective diamond point toward your current goal, and the world map (M or the Map tab) shows everything you have discovered. Waystones in each settlement unlock fast travel.',
  },
  {
    title: 'Battle',
    body: 'Combat is real-time and party-based. You control Kael; Lyra, Brum and Sera fight beside you on their own. Spend MP on Star Arts — Blazing Fang, Sunder Arc, Dragon\'s Breath and Phoenix Dive. Evade through attacks with i-frames. Build the Rush gauge with party hits to unleash Starfall Rush, and fill the Dragon gauge to trigger your Wyrmform.',
  },
  {
    title: 'The Old Blood',
    body: 'Five dragon shrines hide in the world: Verdant, Ember, Tide, Frost and Astral. Touching a shrine wakes an aspect of your dragon blood. While transformed, each aspect adds its own gift — burning strikes, healing hits, damage reduction and more. The last aspect you claim shapes your Wyrmform.',
  },
  {
    title: 'Camps, Skits & Bonds',
    body: 'At campfires you can Rest (heal fully, advance to morning, refill nodes, save), Synthesize items from materials, and share a private skit with your companions. Skit choices raise a companion\'s bond. Every bond point strengthens that companion in battle.',
  },
  {
    title: 'Fishing & Synthesis',
    body: 'Fishing spots ring the Lake of Echoes. Cast, wait for the bite, then reel when the moving mark crosses the green band. Three good pulls land the fish. Silverfin are common; the rare Aether Koi favours still water. At campfires, combine fish, herbs, ore and relics into tonics, stews and charms.',
  },
  {
    title: 'Craft & Gear',
    body: 'Weapons are made for each companion (five tiers), while armour and charms can be worn by anyone. Buy gear from smiths and quartermasters, then open the Party tab and choose Optimize to equip the best available kit, or assign pieces by hand.',
  },
];
