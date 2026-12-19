// ROAD TO HER: the 369 levels (9 realms x 41), one data source for the game (js/realms.js) and the README table
// (tools/gen-levels-md.mjs writes README section 5.6 from this file). Added 2026-12-07 by Hark, owner brief 2026-12-07 9:38 AM PT:
// "every level must look as good as the training but have its own theme", "the first 10 levels easy, then slightly harder,
// never impossible", "not every level has a boss, but various different mobs". Story text below is copied from README 3.5-3.8,
// 4.6-4.10, 5.3, 7.1-7.4; level names, zones and weather are theme data (owner may rename any of them).
// Owner decisions 2026-12-07: realm guardian at level 21 of each realm (the README's "inside each realm"); driving (Shadow City)
// and gliding (Skybound Isles) start as on-foot stand-ins; Level 369 is a castle with the Purple Dragon, her cage in its keep (owner 2026-12-18: "Dragon is castle").
// Pure data: no Babylon imports, so node can read it.

export const REALMS = [
  { id: 1, name: 'Whispering Woods', boss: 'Fear', guardian: 'the ancient corrupted tree spirit', mechanic: 'vines, hidden paths, secret caves; Lost Kittens begins',
    look: 'Deep emerald, god rays, glowing plants, mist', mobs: ['moss', 'fox', 'blob', 'gloomling', 'bat'], hazard: 'shadow pool',
    traveler: ['Rosa the Swing Keeper', 'glowing marbles'], reveal: 'The forest creatures have become corrupted (gloom).',
    intro: [['', 'Broken hearts glow on the forest path like breadcrumbs.'], ['LIL SYNN', 'These are hers. Every one is something I said.']],
    lessons: ['Patience starts with your own feet. One step, then the next.', 'Every heart you pick up is one thing you can make right.', 'Fear makes people sharp. Notice when it happens to you.', 'Nobody is kind by accident. It takes practice. You are practising.', 'Breathe before you answer. Even the shadows.'],
    bossLines: ["Show me what you do when you're afraid. Do you lash out?", "You didn't lash out. That's the first lesson. She'd be proud."], loot: '🛡️ Shield Chorus',
    phases: [['orbs', 'fan'], ['orbs', 'ring', 'fan'], ['hands', 'orbs', 'fan', 'ring']],
    zones: ['Emerald Forest', 'Fern Valley', 'Mushroom Caves', 'Heart of the Old Oaks'], weather: ['sun shafts', 'morning mist', 'soft rain', 'fireflies at dusk'],
    adj: ['Quiet', 'Misty', 'Hidden', 'Mossy', 'Sunlit', 'Tangled', 'Whispering', 'Golden', 'Thorned', 'Glowing', 'Silver'],
    place: ['Hollow', 'Glade', 'Thicket', 'Fern Path', 'Root Bridge', 'Lantern Clearing', 'Mushroom Ring', 'Owl Hollow', 'Briar Trail', 'Willow Bend', 'Firefly Glen', 'Stone Circle', 'Old Oak', 'Vine Steps', 'Brook'],
    sky: { zenith: [0.24, 0.46, 0.86], horizon: [0.86, 0.92, 0.8], fog: [0.7, 0.82, 0.74], sun: [1, 0.96, 0.84] }, ground: [0.16, 0.34, 0.2], path: [0.42, 0.36, 0.26], leaf: ['#3f9a5a', '#58b06a', '#2e7d4a'], accent: '#7affd0', kit: 'forest' },
  { id: 2, name: 'Lost Kingdom', boss: 'Pride', guardian: 'the Gate Golem', mechanic: 'towers, ruins, climbing routes, inscriptions, magical mechanisms',
    look: 'Golden-hour stone, banners, ivy, purple dusk', mobs: ['armor', 'statue', 'blob', 'brute'], hazard: 'toxic paint',
    traveler: ['Dez the Painter', 'spray cans'], reveal: 'Ancient inscriptions reveal that music has magical properties.',
    intro: [['', 'The words he said to her are carved across an ancient kingdom wall.'], ['LIL SYNN', 'It looks worse written down.'], ['SHADOW MAN', 'Words stay longer than the moment.']],
    lessons: ['Words are paint. They stay on the wall long after you leave.', "Pride says 'they started it'. Kindness asks 'what do they need?'", 'Say less. Mean more.', 'The loudest wall in the kingdom is still just a wall.', 'Repaint what you broke, one heart at a time.'],
    bossLines: ["I'm your pride. Go on, prove you're right.", 'You stopped needing to be right. You walked around me instead of through me. Good.'], loot: '🎨 Graffiti Burst',
    phases: [['orbs', 'hands'], ['ring', 'hands', 'fan'], ['summon', 'orbs', 'hands', 'ring']],
    zones: ['Outer Walls', 'Banner Streets', 'Ivy Courtyards', 'The Throne Ruins'], weather: ['golden hour', 'clear noon', 'light breeze, banners flying', 'purple dusk'],
    adj: ['Gilded', 'Fallen', 'Ivy', 'Royal', 'Broken', 'Silent', 'Painted', 'Ancient', 'Crowned', 'Sunken', 'Bannered'],
    place: ['Gatehouse', 'Courtyard', 'Bell Tower', 'Archway', 'Rampart', 'Library', 'Market Square', 'Chapel', 'Bridge of Kings', 'Garden Maze', 'Armory', 'Well Court', 'Stair', 'Hall', 'Keep'],
    sky: { zenith: [0.3, 0.38, 0.72], horizon: [1, 0.78, 0.52], fog: [0.92, 0.78, 0.66], sun: [1, 0.82, 0.6] }, ground: [0.36, 0.38, 0.22], path: [0.66, 0.6, 0.5], leaf: ['#6b8f3a', '#8aa04a', '#5a7a30'], accent: '#ffcf5a', kit: 'kingdom' },
  { id: 3, name: 'Skybound Isles', boss: 'Impatience', guardian: 'the Thunder Kite', mechanic: 'gliding and air currents (js/skybound.js, 2026-12-13), sky puzzles, panoramas',
    look: 'Pastel sky, huge clouds, floating islands, waterfalls into the void', mobs: ['storm', 'gull', 'bat'], hazard: 'gale vent',
    traveler: ['Pip the Pigeon Keeper', 'lost feathers'], reveal: 'The corruption is spreading to other worlds.',
    intro: [['', 'Sunrise over floating islands. Far ahead, a flash of yellow.'], ['SHADOW MAN', 'You want to rush to her. Rushing is how you fell last time.']],
    lessons: ['Impatience jumps before it looks.', 'Waiting is not weakness. It is aim.', 'The sun rises slowly and nobody calls it late.', 'Be patient with the climb. Be patient with yourself.', 'She needed you to slow down. So slow down.'],
    bossLines: ["I'm your impatience. Can you wait for the right moment?", "You waited. You didn't force it. That's what she needed from you."], loot: '🌅 Skyline Dive',
    phases: [['fan', 'ring'], ['charge', 'fan', 'orbs'], ['charge', 'ring', 'charge', 'fan']],
    zones: ['Sunrise Shoals', 'Cloud Gardens', 'Waterfall Isles', 'The High Winds'], weather: ['sunrise', 'cotton clouds', 'rainbow mist', 'bright wind'],
    adj: ['Drifting', 'Pastel', 'Sunrise', 'Feather', 'Cloud', 'Windy', 'Floating', 'Rainbow', 'High', 'Silver', 'Morning'],
    place: ['Isle', 'Causeway', 'Lighthouse', 'Garden', 'Falls', 'Perch', 'Archipelago', 'Windmill', 'Kite Field', 'Sky Dock', 'Cliffs', 'Terrace', 'Spire', 'Meadow', 'Aerie'],
    sky: { zenith: [0.46, 0.62, 0.96], horizon: [1, 0.86, 0.9], fog: [0.92, 0.88, 0.96], sun: [1, 0.92, 0.86] }, ground: [0.36, 0.56, 0.34], path: [0.86, 0.84, 0.8], leaf: ['#9fd6a0', '#ffd0e0', '#b8e8c0'], accent: '#ffe27a', kit: 'sky' },
  { id: 4, name: 'Shadow City', boss: 'The Crowd', guardian: 'a chase, then a rooftop duel', mechanic: 'driving (the Neon Ride, js/shadowdrive.js, 2026-12-13; the guardian chase js/chase.js, 2026-12-16), alleys and rooftops, town plazas',
    look: 'Neon pink and purple on wet streets, rooftops, lanterns, a thousand windows', mobs: ['shade', 'graffiti', 'brute', 'bat'], hazard: 'tar',
    traveler: ['Marisol of the Market', 'golden coins'], reveal: "Shadow Man already knows every one of LIL SYNN's abilities.",
    intro: [['', 'A thousand neon windows, and in one of them, for a second, her face.'], ['SHADOW MAN', 'Say it to her, not to the city. When you\'re ready.']],
    lessons: ['A thousand eyes, and the only ones that matter are hers.', 'Kindness to strangers is practice for kindness at home.', 'Shine, but not so bright you blind the people next to you.', 'Being seen is easy. Seeing someone else is the skill.', 'Gold light, soft voice.'],
    bossLines: ['A thousand eyes. Do you shrink, or do you show off?', 'You did neither. You were just kind. That\'s rarer than shining.'], loot: '🌇 Golden Hour',
    phases: [['orbs', 'sweep'], ['sweep', 'hands', 'orbs'], ['rain', 'sweep', 'fan', 'charge']],
    zones: ['Neon Avenue', 'Lantern Market', 'Back Alleys', 'The Rooftops'], weather: ['wet streets after rain', 'golden evening', 'light drizzle', 'neon night (rare)'],
    adj: ['Neon', 'Rainy', 'Golden', 'Midnight', 'Crowded', 'Lantern', 'Pink', 'Electric', 'Hidden', 'Velvet', 'Busy'],
    place: ['Avenue', 'Market', 'Alley', 'Plaza', 'Rooftop', 'Subway', 'Arcade', 'Boulevard', 'Fountain Square', 'Overpass', 'Billboard Row', 'Night Garden', 'Theatre', 'Docks', 'Tower'],
    sky: { zenith: [0.22, 0.16, 0.42], horizon: [0.96, 0.52, 0.66], fog: [0.5, 0.36, 0.56], sun: [1, 0.7, 0.62] }, ground: [0.16, 0.14, 0.2], path: [0.26, 0.24, 0.3], leaf: ['#5a3a7a', '#7a4a9a', '#3a2a5a'], accent: '#ff4fd8', kit: 'city' },
  { id: 5, name: 'Sunken World', boss: 'Anger', guardian: 'the underwater guardian (an ally, not a fight)', mechanic: 'swimming with an air meter, underwater ruins, currents, hidden chambers',
    look: 'Ocean blues, light shafts, coral glow, a storm on the surface', mobs: ['jelly', 'crab', 'blob'], hazard: 'riptide',
    traveler: ['Old Man Theo', 'umbrella charms'], reveal: 'The underwater guardian: Shadow Man is collecting ancient fragments of power.',
    intro: [['', 'A storm on the surface; below, her footprints show only in reflections.'], ['SHADOW MAN', 'Anger is a storm. It passes. What you say during it does not.']],
    lessons: ['Let the storm pass before you speak.', 'Anger is loud. Love is louder if you let it be.', 'You can feel it without throwing it at someone.', 'Count the raindrops. Then decide.', 'Even storms run out of rain.'],
    bossLines: ["I'm your anger. Let's see you dance in it without drowning anyone.", "You felt it and you didn't hurt anyone with it. That's control. That's kindness."], loot: '⚡ Thunder Verse',
    phases: [['rain', 'ring'], ['rain', 'sweep', 'charge'], ['rain', 'hands', 'sweep', 'orbs']],
    zones: ['Storm Shore', 'Coral Gardens', 'Kelp Forest', 'The Drowned Temple'], weather: ['storm above, calm below', 'light shafts', 'glowing plankton', 'clear blue'],
    adj: ['Coral', 'Drowned', 'Glowing', 'Pearl', 'Stormy', 'Kelp', 'Azure', 'Deep', 'Tidal', 'Shell', 'Lantern'],
    place: ['Reef', 'Grotto', 'Wreck', 'Lagoon', 'Trench', 'Garden', 'Temple Steps', 'Shell Road', 'Current', 'Arches', 'Pearl Bed', 'Lighthouse', 'Cove', 'Chamber', 'Shallows'],
    sky: { zenith: [0.06, 0.24, 0.42], horizon: [0.2, 0.56, 0.7], fog: [0.1, 0.36, 0.5], sun: [0.7, 0.92, 1] }, ground: [0.62, 0.58, 0.44], path: [0.8, 0.74, 0.6], leaf: ['#ff7a8a', '#ff9e5a', '#c86aff'], accent: '#29e0ff', kit: 'sea' },
  { id: 6, name: 'Forgotten Realm', boss: 'Shame', guardian: 'optional bosses (an optional temple guardian)', mechanic: 'ancient puzzles, secret chambers, hidden artifacts, tougher enemies',
    look: 'Ancient teal and gold, overgrown temples, starlit sky', mobs: ['sentinel', 'moss', 'brute', 'statue'], hazard: 'corrupted light',
    traveler: ['Iris the Relic Hunter', 'carved relics'], reveal: 'Evidence that Shadow Man may not be the ultimate threat.',
    intro: [['', 'Overgrown temples where every mistake he ever made is carved in stone.'], ['LIL SYNN', "I can't fix all of these."], ['SHADOW MAN', "You don't have to. You have to forgive the one who made them. That's you."]],
    lessons: ['Be as kind to yourself as you are learning to be to her.', "Shame says 'I am bad'. Truth says 'I did something bad, and I can do better'.", 'You are allowed to be unfinished.', 'Old mistakes are teachers, not sentences.', 'Patience with yourself is still patience.'],
    bossLines: ['I am every time you hated yourself. Fight me kindly.', "You forgave yourself in there. That's the hardest hit you'll ever land."], loot: '🏺 Relic Echo',
    phases: [['summon', 'hands'], ['hands', 'ring', 'fan', 'orbs'], ['summon', 'sweep', 'hands', 'charge']],
    zones: ['Jungle Steps', 'Teal Temples', 'Starlit Terraces', 'The Sanctum'], weather: ['warm jungle haze', 'golden afternoon', 'starlit evening (rare)', 'light rain on stone'],
    adj: ['Overgrown', 'Teal', 'Golden', 'Forgotten', 'Carved', 'Starlit', 'Ancient', 'Silent', 'Jade', 'Sunken', 'Sacred'],
    place: ['Temple', 'Stairway', 'Sanctum', 'Relic Hall', 'Terrace', 'Shrine', 'Causeway', 'Pillared Hall', 'Vault', 'Observatory', 'Garden', 'Ziggurat', 'Gate', 'Pool', 'Archive'],
    sky: { zenith: [0.14, 0.32, 0.5], horizon: [0.9, 0.82, 0.6], fog: [0.56, 0.7, 0.62], sun: [1, 0.88, 0.66] }, ground: [0.2, 0.36, 0.3], path: [0.62, 0.58, 0.44], leaf: ['#2f8a6a', '#4aa07a', '#1f6a50'], accent: '#3fe0c0', kit: 'temple' },
  { id: 7, name: 'Cosmic Frontier', boss: 'The Void', guardian: 'the Constellation Beast', mechanic: 'planets and asteroids, gravity zones, cosmic musical puzzles',
    look: 'Deep-space purples, nebulae, ringed planets, crystal walkways', mobs: ['comet', 'bat', 'storm'], hazard: 'void light',
    traveler: ['Stargazer Vega', 'fallen stars'], reveal: 'More about the Purple Dragon and the origins of musical energy.',
    intro: [['', 'Crystal walkways over nothing, railed in light.'], ['HER', '(her voice, far away) ...LIL SYNN? Is that you?'], ['LIL SYNN', "I hear you! I'm coming, and I'm sorry!"]],
    lessons: ['Trust grows slowly, like light reaching across space.', 'Patience is believing she is worth the wait.', 'Gentle is not the same as weak.', 'Every kind thing you do is a star. Look how many there are now.', 'Almost there. Stay soft.'],
    bossLines: ['The void is honest. Are you?', 'Bring her your kindness, not your strength.'], loot: '🌌 Nebula Nova',
    phases: [['charge', 'ring', 'orbs'], ['sweep', 'rain', 'hands'], ['summon', 'charge', 'sweep', 'fan', 'ring']],
    zones: ['Crystal Walkways', 'Asteroid Gardens', 'Ringed Moons', 'The Nebula Heart'], weather: ['nebula glow', 'meteor showers', 'aurora', 'starlight'],
    adj: ['Crystal', 'Nebula', 'Starlit', 'Comet', 'Ringed', 'Silent', 'Violet', 'Orbiting', 'Aurora', 'Distant', 'Shining'],
    place: ['Walkway', 'Moon', 'Asteroid', 'Observatory', 'Comet Trail', 'Starfield', 'Orbit', 'Beacon', 'Rings', 'Crater', 'Constellation', 'Gate', 'Garden', 'Lens', 'Harbor'],
    sky: { zenith: [0.06, 0.04, 0.18], horizon: [0.5, 0.26, 0.66], fog: [0.2, 0.12, 0.32], sun: [0.86, 0.8, 1] }, ground: [0.32, 0.28, 0.44], path: [0.72, 0.7, 0.9], leaf: ['#8a6aff', '#c08aff', '#6a4ad0'], accent: '#c08aff', kit: 'cosmic' },
  { id: 8, name: 'Shadow Dimension', boss: 'The Record', guardian: "Shadow Man's trial", mechanic: 'harder challenges, strange rules, Shadow Man encounters, the archive of every word',
    look: 'Inverted colours, floating geometry, soft violet dark (never horror)', mobs: ['mirror', 'wisp', 'brute', 'gloomling'], hazard: 'ink',
    traveler: ['Archivist Noor', 'lost pages'], reveal: 'The truth: the "fragments" Shadow Man collected are the parts of LIL SYNN he has been wearing. Prepare for the end.',
    intro: [['', 'An archive of every word he ever said. One tape is labelled THE DAY I HURT HER.'], ['SHADOW MAN', 'Listen to it. All of it. Then decide who you\'ll be next time.']],
    lessons: ["You can't unsay it. You can say better things after.", 'Listen to understand, not to answer.', 'Every apology is a promise. Keep it.', 'The record shows who you were. You decide who you are.', 'She remembers how you made her feel. Make it good from now on.'],
    bossLines: ["Let's play the tape you're most afraid of.", "You listened to all of it. You didn't make excuses. You're ready to say sorry properly."], loot: '🔁 Archive Loop',
    phases: [['orbs', 'rain', 'fan'], ['sweep', 'charge', 'hands'], ['rain', 'ring', 'sweep', 'orbs', 'fan']],
    zones: ['Inverted Fields', 'Floating Geometry', 'The Tape Archive', 'The Quiet Room'], weather: ['violet calm', 'drifting shapes', 'soft static', 'mirror light'],
    adj: ['Inverted', 'Echoing', 'Violet', 'Mirrored', 'Floating', 'Quiet', 'Paper', 'Static', 'Hollow', 'Glass', 'Reversed'],
    place: ['Archive', 'Stacks', 'Hall of Tapes', 'Stair', 'Gallery', 'Prism', 'Corridor', 'Reading Room', 'Plinths', 'Echo Chamber', 'Field', 'Spiral', 'Vault', 'Atrium', 'Threshold'],
    sky: { zenith: [0.2, 0.12, 0.3], horizon: [0.62, 0.5, 0.78], fog: [0.36, 0.28, 0.46], sun: [0.9, 0.86, 1] }, ground: [0.22, 0.2, 0.3], path: [0.9, 0.86, 0.96], leaf: ['#e0d8ff', '#a89ad8', '#ffffff'], accent: '#b06cff', kit: 'shadow' },
  { id: 9, name: "Dragon's Realm", boss: 'The Mirror', guardian: 'the Purple Dragon (first sighting; the fight is at Level 369)', mechanic: 'multi-stage exploration up to the castle, the Purple Dragon, the final fight, the rescue, the concert',
    look: 'Spectacular pink-gold sky, crystal spires, sunset clouds, the castle in the portal', mobs: ['mirror', 'comet', 'sentinel', 'brute', 'shade', 'jelly', 'fox'], hazard: 'dragonfire',
    traveler: ['The Mirror Child', 'mirror shards'], reveal: 'Rescue, reunion, the concert.',
    intro: [['', 'A pink-gold sky. At the centre, a castle inside the old portal, humming the sunrise song he never played for her.'], ['SHADOW MAN', "Last world. She's at the center. So is the last lesson."], ['LIL SYNN', "Then I'll learn it."]],
    lessons: ['Everything you learned, you learned for her and for you.', 'Be kind. Be patient. Be brave enough to say sorry.', 'The last steps are the slowest. Take them anyway.', 'Love is a choice you keep making.', 'She is waiting. Go gently.'],
    bossLines: ['Last lesson. Show me everything I taught you: not how to win, but how to love.', "That's it. That's who you are now."], loot: '🪞 Mirror Chorus',
    phases: [['orbs', 'fan', 'ring'], ['sweep', 'charge', 'hands', 'rain'], ['summon', 'sweep', 'ring', 'charge'], ['rain', 'ring', 'sweep', 'orbs', 'fan', 'charge']],
    zones: ['Pink-Gold Valley', 'Crystal Spires', 'Sunset Cloudwalk', 'The Castle Approach'], weather: ['pink-gold sunset', 'crystal glitter', 'warm wind', 'sunrise over the castle'],
    adj: ['Rose', 'Crystal', 'Golden', 'Sunset', 'Dragon', 'Ember', 'Radiant', 'Royal', 'Pink', 'Glass', 'Last'],
    place: ['Spire', 'Valley', 'Bridge', 'Gate', 'Garden', 'Cloudwalk', 'Courtyard', 'Watchtower', 'Ramparts', 'Stair', 'Hall', 'Terrace', 'Cliff', 'Path', 'Approach'],
    sky: { zenith: [0.5, 0.3, 0.62], horizon: [1, 0.72, 0.5], fog: [0.96, 0.7, 0.66], sun: [1, 0.78, 0.6] }, ground: [0.5, 0.36, 0.42], path: [0.96, 0.82, 0.66], leaf: ['#ff7ac8', '#ffb0d8', '#e05aa8'], accent: '#ff7ac8', kit: 'dragon' },
];

// biomes (owner 2026-12-07 4:19 PM PT): "every level the character plays is its own little world - they all must look different -
// forests, jungles, outside and inside pyramids, inside famous landmarks, the spirit world, a glass mirror level, space level with
// swirling nebulas and supernovas, a water level, a lake level, desert levels, underground levels, sewer". Which realm gets which
// biome is Hark's PROPOSED mapping (owner may move any). 'realm' = the realm's own look.
export const BIOMES = { realm: 'the realm\'s own look', forest: 'deep forest', jungle: 'jungle', lake: 'lake shore', desert: 'desert dunes', pyramid: 'outside the pyramids', pyramidIn: 'inside a pyramid',
  landmark: 'inside a famous landmark', trailer: 'the trailer park (secret)', fresno: 'Christmas Tree Lane, Fresno (secret)', spirit: 'the spirit world', mirror: 'the glass mirror world', nebula: 'space: nebulas and supernovas', water: 'open water', underground: 'underground caverns', sewer: 'the sewers' };
const REALM_BIOMES = [['realm', 'forest', 'jungle', 'lake', 'underground', 'spirit'], ['realm', 'landmark', 'desert', 'pyramid', 'pyramidIn', 'forest'], ['realm', 'lake', 'spirit', 'mirror', 'nebula'],
  ['realm', 'sewer', 'landmark', 'underground', 'mirror'], ['realm', 'water', 'lake', 'underground', 'sewer'], ['realm', 'pyramid', 'pyramidIn', 'desert', 'jungle', 'underground'], ['realm', 'nebula', 'mirror', 'spirit', 'nebula'],
  ['realm', 'mirror', 'spirit', 'underground', 'sewer'], ['realm', 'desert', 'lake', 'landmark', 'jungle']];
// the fightable folklore creature each biome adds (from Level 11 on, so 1-10 stay easy)
export const BIOME_MOB = { forest: 'gnome', jungle: 'spider', underground: 'spider', desert: 'chupacabra', pyramid: 'chupacabra', pyramidIn: 'spider', spirit: 'gnome', sewer: 'nightcrawler', lake: 'gnome' };
// famous landmarks (README 170, Hark design, owner may change): a 'landmark' level is inside one of these, by realm (Lost Kingdom = palaces,
// Shadow City = city halls and stages, Dragon's Realm = temples). Shown on the level card; the build itself is biomes.js 'landmark'.
export const LANDMARKS = { 1: ['the Hall of Mirrors at Versailles', 'the Alhambra', 'Neuschwanstein Castle', 'the Tower of London'], 3: ['Grand Central Terminal', 'the Paris Opera House', 'Radio City Music Hall', 'the Empire State Building'], 8: ['the Forbidden City', 'Hagia Sophia', 'Angkor Wat', 'the Sistine Chapel'] };
export function landmarkOf(n, r, i) { const l = LANDMARKS[r] || LANDMARKS[1]; let k = 0; for (let j = 3; j < i; j++) if (biomeOf(r * 41 + j, r, j, j === 21 ? 'guardian' : 'level') === 'landmark') k++; return l[k % l.length]; }   // each landmark in turn
export function biomeOf(n, r, i, kind) { if (n <= 2 || kind !== 'level' || i <= 2) return 'realm'; const b = REALM_BIOMES[r]; return b[(i * 7 + Math.floor(i / 9)) % b.length]; }

export const TRAVELER_LEVELS = [3, 14, 25, 36];
export const OBJECTIVES = ['reach', 'camps', 'hearts', 'plates', 'wisps', 'rescue', 'lanterns', 'race', 'rhythm'];
const OBJ_TEXT = { reach: 'Cross the level and find the exit portal', camps: 'Clear the mob camps to open the gate', hearts: 'Gather the broken hearts to wake the gate', plates: 'Stand on the three pressure plates to open the gate', wisps: 'Break the wisps in the wisp arena', rescue: 'Find the lost kitten and bring it home', lanterns: 'Light the three lanterns along the way', race: 'Race the light to the exit (no penalty, just try again)', rhythm: 'Ring the bells in the order the Cat shows you' };
export const objText = k => OBJ_TEXT[k];

// difficulty: levels 1-10 easy (few, soft mobs), then a gentle rise to ~2.8x by Level 369. Never a one-hit kill.
export function difficulty(n) { if (n <= 10) return 0.55 + (n - 1) * 0.03; return 0.85 + 1.95 * Math.pow((n - 10) / 359, 0.9); }

function title(R, i) { // unique "Adjective Place" per level inside a realm
  const a = R.adj, p = R.place; const k = (i * 7) % (a.length * p.length); return 'The ' + a[k % a.length] + ' ' + p[Math.floor(k / a.length) % p.length]; }

// the Cat's side quests (owner 2026-12-07 4:19 PM PT unlock rule for the secret Trailer Park): every level whose goal the Cat
// gives (find the lost kitten, ring the bells in the Cat's order). Hark's reading of "the cat's side quests": PROPOSED.
export function catQuestLevels() { const out = []; for (let n = 3; n <= 369; n++) { const L = levelSpec(n); if (L.obj === 'rescue' || L.obj === 'rhythm') out.push(n); } return out; }
// secret levels (not needed to beat the game): 1001 The Trailer Park, 1002 Christmas Tree Lane, Fresno
export const SECRET_LEVELS = [1001, 1002, 1003];   // 1003 The Hidden Concert Stage (code HEADLINER, README 5.5 / owner log 158)
function secretSpec(n) { const trailer = n === 1001; const base = REALMS[3];
  const R = Object.assign({}, base, { id: 'S' + n, name: trailer ? 'The Trailer Park' : 'Christmas Tree Lane, Fresno', kit: 'city', accent: trailer ? '#ffb46a' : '#ff4a4a',
    sky: { zenith: [0.18, 0.22, 0.4], horizon: [0.6, 0.5, 0.56], fog: [0.36, 0.32, 0.4], sun: [1, 0.86, 0.7] }, ground: trailer ? [0.42, 0.36, 0.28] : [0.24, 0.36, 0.18], path: trailer ? [0.36, 0.34, 0.32] : [0.28, 0.28, 0.3],
    leaf: ['#2a5a2a', '#3a6a3a', '#1f4a24'], lessons: [''] });
  return { n, realm: 4, R, i: 5, name: R.name, zone: 'Secret world', weather: 'night', kind: 'level', obj: trailer ? 'trailer' : 'home', objText: trailer ? 'Find her' : 'Go home and sleep', d: 1.1,
    mobs: trailer ? ['nightcrawler', 'nightcrawler', 'shade'] : ['nightcrawler', 'nightcrawler', 'gnome'], camps: 4, perCamp: 3, hearts: 6, traveler: false, keeper: false, shardwright: false, whale: false,
    realmIntro: false, realmEnd: false, lesson: '', seed: n * 7919 + 13, night: true, biome: trailer ? 'trailer' : 'fresno', cryptid: 'nightcrawler', secret: true }; }
// 1003 The Hidden Concert Stage (README 5.5 "Hidden Concert Stages (the secret concert level opens with the code HEADLINER)").
// A night venue in Shadow City colours, no camps and no hearts: walk up, take the stage, pick a song, play the show (concert.js).
function headlinerSpec() { const base = REALMS[3];
  const R = Object.assign({}, base, { id: 'S1003', name: 'The Hidden Concert Stage', kit: 'city', accent: '#ff4fd8',
    sky: { zenith: [0.05, 0.03, 0.12], horizon: [0.42, 0.18, 0.5], fog: [0.16, 0.08, 0.22], sun: [0.9, 0.7, 1] }, ground: [0.16, 0.13, 0.2], path: [0.5, 0.44, 0.6], leaf: ['#5a2a7a', '#7a3a9a', '#3a1a5a'], lessons: [''] });
  return { n: 1003, realm: 4, R, i: 5, name: R.name, zone: 'Secret world', weather: 'night', kind: 'level', obj: 'headliner', objText: 'Take the stage', d: 1,
    mobs: ['shade'], camps: 0, perCamp: 0, hearts: 0, traveler: false, keeper: false, shardwright: false, whale: false,
    realmIntro: false, realmEnd: false, lesson: '', seed: 1003 * 7919 + 13, night: true, biome: 'realm', secret: true }; }
// full spec of level n (1..369; 1001-1003 secret)
export function levelSpec(n) {
  if (n === 1001 || n === 1002) return secretSpec(n);
  if (n === 1003) return headlinerSpec();
  n = Math.max(1, Math.min(369, n | 0)); const r = Math.floor((n - 1) / 41); const R = REALMS[r]; const i = (n - 1) % 41 + 1; // 1..41 inside the realm
  const zone = R.zones[Math.min(3, Math.floor((i - 1) / 10.5))];
  const kind = i === 41 ? 'boss' : i === 21 ? 'guardian' : 'level';
  let name = title(R, i), obj = OBJECTIVES[(n * 5 + r) % OBJECTIVES.length];
  if (n === 1) { name = 'The Clearing'; obj = 'boss'; } if (n === 2) { name = 'The Quiet Grove'; obj = 'camps'; }
  if (i <= 2 && n > 2) obj = 'reach'; // every realm opens gently
  if (kind === 'boss') { name = n === 369 ? 'The Castle of the Purple Dragon' : `${R.boss}: Shadow Man's Trial`; obj = 'boss'; }
  if (kind === 'guardian') { name = r === 4 ? 'The Underwater Guardian' : r === 7 ? "Shadow Man's Trial" : r === 8 ? 'First Sight of the Dragon' : 'Guardian: ' + R.guardian.replace(/^the /, '').replace(/^a /, '').replace(/^./, c => c.toUpperCase()); obj = (r === 4 || r === 8) ? 'reach' : 'guardian'; }
  const d = difficulty(n);
  const mobs = R.mobs.slice(0, Math.min(R.mobs.length, 2 + Math.floor(i / 12))); // more kinds as the realm goes on
  { const cm = BIOME_MOB[biomeOf(n, r, i, kind)]; if (cm && n > 10) mobs.push(cm); }
  const camps = kind === 'boss' ? 1 : n <= 10 ? 2 : Math.min(6, 2 + Math.floor(i / 10) + Math.floor(r / 3));
  const perCamp = n <= 10 ? 2 : Math.min(6, 2 + Math.floor(i / 14) + Math.floor(r / 3));
  return { n, realm: R.id, R, i, name, zone, weather: R.weather[(n * 3) % R.weather.length], kind, obj, objText: OBJ_TEXT[obj] || '', d, mobs, camps, perCamp,
    hearts: 6 + (i % 5) + Math.floor(r / 2), traveler: TRAVELER_LEVELS.includes(i), keeper: i === 1 || i === 20 || i === 40, shardwright: [2, 6, 7].includes(r) && (i === 1 || i === 30),
    whale: n === 15, realmIntro: i === 1, realmEnd: i === 41, lesson: R.lessons[(i - 1) % R.lessons.length], seed: n * 7919 + 13,
    night: R.weather[(n * 3) % R.weather.length].includes('night'), biome: biomeOf(n, r, i, kind), landmark: biomeOf(n, r, i, kind) === 'landmark' ? landmarkOf(n, r, i) : null, cryptid: BIOME_MOB[biomeOf(n, r, i, kind)] || null };
}
export const TOTAL_LEVELS = 369;
