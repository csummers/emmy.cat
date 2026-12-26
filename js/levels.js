// Ten trees. Every number is gameplay, every string is a joke. Some are both.
const N = [[0, 6.4], [1, 2.6]];
export const LEVELS = [
{ id: 'home', name: 'The Living Room', place: 'Home', seed: 11, H: 23, prof: [[0, 6], [1, 2.6]], dy: [1.6, 2.1], gap: [0.5, 1.6], w: [1.8, 2.4], weave: 0.26, turn: 0.15, mix: { branch: 7, stout: 3, spring: 0.5 }, naps: [0.5], fill: 14, orn: 78, song: 'tannenbaum', par: 70,
  haz: { lob: { every: 13, skin: 'spray', from: 9 } }, special: 'photo',
  trick: 'Follow the gold paw. If it has bark and fairy lights, Emmy can climb it, so look up and jump straight through.',
  intro: 'The humans brought a tree inside, covered it in toys, and said “No, Emmy.” Emmy does not speak English.',
  says: ['Human: “What was that noise?”', 'Human: “It is two in the morning.”', 'Human: “That one was Grandma’s!”', 'Human: “I can see you, Emmy.”', 'Robot vacuum: “I am not cleaning that up.”', 'Human: “Who is a good girl? Not you.”', 'Human: “Use your own tree! It was ninety dollars!”'],
  org: 'The Humans', charge: 'Being a cat, indoors, near a tree', note: 'We bought her a $90 cat tree. She is in the other tree.', item: 'family photo ornament' },
{ id: 'mall', name: 'The Mall Ice Rink', place: 'The Mall', seed: 23, H: 27, prof: N, dy: [1.6, 2.2], gap: [0.5, 1.5], w: [1.71, 2.3], weave: 0.32, turn: 0.18, mix: { ice: 6, branch: 2, stout: 2, twig: 0.8 }, naps: [0.5], fill: 14, orn: 84, song: 'jingle', par: 85, iceFloor: true,
  haz: { lob: { every: 10, skin: 'snowball', from: 6 } }, special: 'pretzel',
  trick: 'The branches are iced. Emmy’s brakes are decorative.',
  intro: 'Emmy rode in inside a tote bag. The rink crew iced the floor, the tree, and by the look of it, the hot chocolate.',
  says: ['Mall Santa: “I get paid by the hour.”', 'Intercom: “Would the owner of a small grey tornado…”', 'Skater: “I meant to fall. I saw the cat do it.”', 'Zamboni driver: “Not on my ice.”', 'Security: “Ma’am, she is on level three.”', 'Teen: “This is the best mall ever.”', 'Intercom: “Clean-up on… everywhere.”'],
  org: 'Mall Security, Unit 1 of 1', charge: 'Skating without shoes. Or skates. Or shame.', note: 'Suspect fled at four miles per hour on a pretzel napkin.', item: 'soft pretzel' },
{ id: 'whitehouse', name: 'The White House', place: 'Washington, D.C.', seed: 38, H: 31, prof: [[0, 7], [1, 2.6]], dy: [1.7, 2.3], gap: [0.7, 2], w: [1.5, 2.11], weave: 0.32, turn: 0.2, mix: { branch: 5, stout: 2, mover: 2.4, twig: 1 }, naps: [0.5], fill: 15, orn: 92, song: 'deck', par: 95, catnip: 1,
  haz: { laser: true }, special: 'eagle', mover: 'drone',
  trick: 'Agents are using a laser pointer. This is entrapment. Get the red dot.',
  intro: 'A motorcade stopped for gas. It left with one extra passenger, who has diplomatic immunity because she says so.',
  says: ['Agent: “Eagle One, we have a Code Meow.”', 'Agent: “She has no lanyard. Repeat, no lanyard.”', 'Agent: “Do NOT make eye contact.”', 'Tour guide: “And on your left, a felony.”', 'Agent: “Requesting backup. And tuna.”', 'Agent: “The laser pointer was your idea, Dave.”', 'Press: “Is it true she did it on purpose?”'],
  org: 'Secret Service, Small Animals Desk', charge: 'Unauthorized climbing of a national tree', note: 'Redacted. Redacted. Fluffy. Redacted.', item: 'tiny gold eagle' },
{ id: 'rockefeller', name: 'Rockefeller Center', place: 'New York City', seed: 41, H: 40, prof: [[0, 8.4], [1, 2.6]], dy: [1.8, 2.5], gap: [0.86, 2.46], w: [1.45, 2.03], weave: 0.32, turn: 0.2, mix: { branch: 6, stout: 2, spring: 1, twig: 1.4, mover: 1 }, naps: [0.33, 0.66], fill: 20, orn: 120, song: 'wish', par: 130, wreath: 0.06, catnip: 2,
  haz: { birds: 4, wind: 2.2 }, special: 'taxi', mover: 'taxi', bird: 'pigeon',
  trick: 'Pigeons do not yield. A hairball is a perfectly good opening argument.',
  intro: 'Thousands of lights. One enormous crystal star. Eight million New Yorkers, none of whom will look up.',
  says: ['New Yorker: “I’m climbin’ here!”', 'Tourist: “Is this included in the pass?”', 'Pigeon: “Hey. HEY. This is a no-cat zone.”', 'New Yorker: “Seen worse on the F train.”', 'Hot dog guy: “She paid in ornaments.”', 'Cabbie: “Star’s comin’ down. That’ll be forty bucks.”', 'New Yorker: “Rent is still three thousand for that branch.”'],
  org: 'NYPD, 1st Precinct of Whiskers', charge: 'Jaywalking, vertically', note: 'Eleven witnesses. All of them said “fuhgeddaboudit.”', item: 'yellow cab' },
{ id: 'london', name: 'Trafalgar Square', place: 'London', seed: 57, H: 38, prof: [[0, 7.4], [1, 2.6]], dy: [1.8, 2.5], gap: [0.86, 2.46], w: [1.36, 1.94], weave: 0.32, turn: 0.24, mix: { branch: 5, stout: 1.5, mover: 3, twig: 1.4, ice: 1 }, naps: [0.33, 0.66], fill: 18, orn: 112, song: 'godrest', par: 130, wreath: 0.05, catnip: 1,
  haz: { birds: 6, icicles: 4 }, special: 'teacup', mover: 'bus', bird: 'pigeon',
  trick: 'Some branches have a bus tied to them. They leave every two seconds. Mind the gap.',
  intro: 'Norway sends London a tree every year to say thank you. Emmy has flown in to say something else.',
  says: ['Guard: “…”', 'Gentleman: “I say. That’s frightfully feline.”', 'Pigeon: “Oi. You got a licence for them paws?”', 'Tannoy: “Mind the gap. Mind the cat.”', 'Lady: “Someone put the kettle on. This is serious.”', 'Bronze lion: “Taught her everything she knows.”', 'Queue: “She has not queued.”'],
  org: 'Scotland Yard, Dept. of Tutting', charge: 'Failure to queue', note: 'Suspect was offered tea. Suspect pushed tea off the table while making eye contact.', item: 'china teacup' },
{ id: 'market', name: 'The Christmas Market', place: 'Strasbourg', seed: 68, H: 39, prof: [[0, 7.6], [1, 2.6]], dy: [1.8, 2.6], gap: [0.86, 2.46], w: [1.55, 2.13], weave: 0.32, turn: 0.24, mix: { branch: 5, stout: 2, spring: 1.6, twig: 1.5, mover: 1 }, naps: [0.68], trains: [0.36], fill: 18, orn: 118, song: 'wenceslas', par: 135, wreath: 0.05, catnip: 2,
  haz: { nuts: 6 }, special: 'heart', mover: 'sled', types: { ginger: 20 },
  trick: 'Nutcrackers open wide before they bite. That is your target.',
  intro: 'Strasbourg calls itself the Capital of Christmas. It smells of gingerbread and sausage. Emmy is here for the sausage.',
  says: ['Baker: “Not the gingerbread! They have families!”', 'Gingerbread man: “I was two days from retirement.”', 'Nutcracker: “CLACK.”', 'Sausage vendor: “I am missing eleven sausages.”', 'Choir: “♪ Oh no-o, oh no-o ♪”', 'Grandmother: “In my day the cats wore clogs.”', 'Nutcracker: “I have one job.”'],
  org: 'The Mayor and Several Bakers', charge: 'Gingerbread-related offences (many)', note: 'The nutcrackers have formed a union.', item: 'gingerbread heart' },
{ id: 'paris', name: 'The Upside-Down Tree', place: 'Paris', seed: 77, H: 38, prof: [[0, 2.8], [0.8, 7.8], [1, 3]], dy: [1.8, 2.6], gap: [0.86, 2.36], w: [1.45, 2.03], weave: 0.32, turn: 0.26, mix: { branch: 5, stout: 2, twig: 3, mover: 1.8, spring: 0.8 }, naps: [0.34, 0.68], fill: 20, orn: 116, song: 'angels', par: 135, wreath: 0.16, catnip: 1, flip: true,
  haz: { icicles: 3, birds: 3 }, special: 'croissant', mover: 'balloon', bird: 'dove', crumble: 0.8,
  trick: 'Leap through the wreaths for a boost. Bare grey branches will not hold a grudge, or a cat.',
  intro: 'Under a stained glass dome, a grand department store hung its tree upside down. For once, a tree makes sense to Emmy.',
  says: ['Shopper: “It is upside down.” Clerk: “It is fashion.”', 'Perfume clerk: “Eau de Chat. Very bold.”', 'Mime: (is trapped in an actual box)', 'Critic: “Finally, some honesty in the work.”', 'Waiter: “One milk. Room temperature. With contempt.”', 'Shopper: “Bravo! Again! Break the big one!”', 'Clerk: “The cat is not for sale. We asked.”'],
  org: 'Le Bureau des Chats', charge: 'Insufficient remorse', note: 'The critics called it “the most important installation of the season.”', item: 'warm croissant' },
{ id: 'rio', name: 'The Floating Tree', place: 'Rio de Janeiro', seed: 86, H: 42, prof: [[0, 7.8], [1, 2.6]], dy: [1.9, 2.6], gap: [0.86, 2.46], w: [1.45, 2.03], weave: 0.32, turn: 0.24, mix: { branch: 5, stout: 1.6, mover: 2.4, twig: 1.8, spring: 1.2 }, naps: [0.33, 0.66], fill: 20, orn: 124, song: 'joy', par: 145, wreath: 0.1, catnip: 2,
  haz: { sway: 0.055, birds: 4 }, special: 'fruit', mover: 'gondola', bird: 'toucan',
  trick: 'The tree is on a boat, and the boat is on a lagoon. Lean with it.',
  intro: 'It floats. Someone built a Christmas tree on a lake and assumed that would keep cats away. Bless them.',
  says: ['Toucan: “Nice ears.” (coming from him)', 'Swan boat: “Quack. I am told I am a swan.”', 'Band: “She has rhythm!”', 'Fisherman: “I have caught nine baubles and a bell.”', 'Dancer: “Samba, gatinha, samba!”', 'Toucan: “I also knock things over with my face.”', 'Captain: “The tree is listing. So is the insurance.”'],
  org: 'Harbour Patrol, Lagoon Division', charge: 'Piracy, technically', note: 'Suspect refused a life jacket and then slept on it.', item: 'glass pineapple' },
{ id: 'sydney', name: 'Christmas on the Beach', place: 'Sydney', seed: 95, H: 43, prof: [[0, 7.8], [1, 2.6]], dy: [1.9, 2.7], gap: [0.83, 2.31], w: [1.44, 2.05], weave: 0.32, turn: 0.26, mix: { branch: 5, spring: 2.6, mover: 2.4, twig: 1.6, stout: 1 }, naps: [0.33, 0.66], fill: 18, orn: 122, song: 'surf', par: 150, wreath: 0.08, catnip: 2,
  haz: { birds: 8, wind: 3 }, special: 'thong', mover: 'surf', bird: 'gull', summer: true,
  trick: 'Lime green branches bounce. Seagulls steal. The sea breeze is not on your side.',
  intro: 'It is thirty-four degrees and Santa is wearing board shorts. Emmy has found the world’s largest litter box.',
  says: ['Seagull: “MINE.”', 'Seagull: “MINE?”', 'Lifeguard: “Swim between the flags. Climb… nowhere, mate.”', 'Kangaroo: “Decent vertical, that.”', 'Surfing Santa: “Ho ho whoa—”', 'Bloke: “Someone save the prawns!”', 'Lifeguard: “She’ll be right.” (She was not.)'],
  org: 'Surf Life Saving, Cat Division', charge: 'Use of a beach as a litter box', note: 'No worries.', item: 'glitter flip-flop' },
{ id: 'northpole', name: 'The North Pole', place: 'Top of the world', seed: 107, H: 52, prof: [[0, 9], [1, 2.6]], dy: [1.9, 2.7], gap: [0.83, 2.31], w: [1.54, 2.15], weave: 0.32, turn: 0.26, mix: { branch: 4, ice: 2.5, spring: 1.6, mover: 2.4, twig: 2, stout: 2 }, naps: [0.44, 0.84], trains: [0.24, 0.62], fill: 26, orn: 150, song: 'finale', par: 190, wreath: 0.1, catnip: 3,
  haz: { nuts: 4, icicles: 5, wind: 2, lob: { every: 11, skin: 'snowball', from: 8 } }, special: 'sleigh', mover: 'sleigh', trainSpd: 0.5,
  trick: 'Everything you have learned, all at once, and it is cold.',
  intro: 'The original. The big one. Santa checked his list twice and Emmy’s name is on every page of one half of it.',
  says: ['Elf: “We JUST finished that side!”', 'Santa: “Ho ho… no. No no no.”', 'Reindeer: “Finally, someone else is in trouble.”', 'Penguin: “Is this the South Pole? I have been walking for a year.”', 'Elf: “Who gave the cat a map?”', 'Santa: “She is on the list. She IS the list.”', 'Mrs. Claus: “Leave her be, Nick. Look at those ears.”'],
  org: 'S. Claus, North Pole', charge: 'See attached list (page 1 of 212)', note: 'Checked twice. Still naughty. Extremely cute. Recommend: presents.', item: 'tiny sleigh' },
];

const L1 = ['#ff4b3e', '#ffd24a', '#3fd67a', '#4aa8ff', '#ff7ad0'], B1 = ['#d3182f', '#f2b632', '#1f8a52', '#2f6fd0', '#fff1dc', '#b3308a'];
const NIGHT = { stars: true, frost: true, tree: ['#0d3524', '#2a6e48', '#8fc4a0'], lights: L1, balls: B1, hemi: ['#a9c6ff', '#4a4a66', 1.5], key: ['#fff0d6', 2.3], fog: ['#16264d', 70, 260], sky: ['#050b22', '#142a5c', '#3a5590'] };
export const LOOK = {
  home: { ...NIGHT, stars: false, frost: false, tree: ['#12432b', '#2f8550', '#79c088'], hemi: ['#ffe9cc', '#6a4a34', 1.75], key: ['#ffe0b0', 2.1], fog: ['#3a2418', 90, 300], sky: ['#2a1a12', '#2a1a12', '#2a1a12'], gear: 'bow', snow: 0 },
  mall: { ...NIGHT, stars: true, tree: ['#124534', '#2f7f63', '#a8dcd2'], lights: ['#bfe9ff', '#ffffff', '#7ac0ff', '#ffd98a'], balls: ['#d3182f', '#dfe9f4', '#4aa8ff', '#f2b632', '#8f5ad0'], hemi: ['#fff6e6', '#8fb4d6', 1.9], key: ['#fff4e0', 1.9], fog: ['#6f86a8', 70, 240], gear: 'muffs', snow: 0.4 },
  whitehouse: { ...NIGHT, lights: ['#ff4b3e', '#ffffff', '#5a9aff', '#ffd98a'], balls: ['#d3182f', '#ffffff', '#24509e', '#f2b632'], gear: 'agent', snow: 1 },
  rockefeller: { ...NIGHT, sky: ['#070a1e', '#1d2450', '#5a4a7a'], fog: ['#262a50', 70, 250], hemi: ['#b9c4f4', '#6a5548', 1.55], gear: 'beanie', snow: 1 },
  london: { ...NIGHT, frost: false, tree: ['#113f2a', '#2f7a4c', '#86bf92'], lights: ['#fff0c4', '#ffe2a0', '#ffffff'], balls: ['#d3182f', '#f2b632', '#24509e', '#fff1dc'], sky: ['#131a36', '#38456e', '#8a7f9a'], fog: ['#4a5478', 55, 220], hemi: ['#c4d0ee', '#5a5560', 1.65], gear: 'guard', snow: 0.8 },
  market: { ...NIGHT, sky: ['#0c1234', '#33306a', '#a0607a'], fog: ['#4a3a62', 60, 230], hemi: ['#d0c6f4', '#7a5548', 1.6], key: ['#ffdfb0', 2.4], balls: ['#d3182f', '#f2b632', '#1f8a52', '#fff1dc', '#a5622a'], gear: 'alpine', snow: 1 },
  paris: { ...NIGHT, stars: false, frost: false, tree: ['#154a34', '#358a5c', '#9ad0a4'], lights: ['#ffe2a0', '#ffd0e0', '#fff6dc'], balls: ['#d9a62a', '#e58fb0', '#fff1dc', '#7a2e8a', '#c4142b'], hemi: ['#fff0d8', '#8a5a5a', 1.8], key: ['#ffe9c4', 2.0], fog: ['#6a4238', 80, 260], sky: ['#2a1420', '#3a1a24', '#3a1a24'], gear: 'beret', snow: 0 },
  rio: { ...NIGHT, frost: false, tree: ['#0e4a36', '#1f9a62', '#8ae0a0'], lights: ['#ffcf33', '#1fe08a', '#4ab4ff', '#ff5a8a', '#ffffff'], balls: ['#ffcf33', '#1fb567', '#2f6fd0', '#ff5a8a', '#ff8b2c'], sky: ['#080a2a', '#2a1c5e', '#b0506a'], fog: ['#3a2a5a', 80, 280], gear: 'samba', snow: 0 },
  sydney: { ...NIGHT, stars: false, frost: false, tree: ['#157045', '#35a868', '#a4e8a8'], lights: ['#ffffff', '#ffe08a', '#ff8fb0'], balls: ['#ff5a4e', '#28b5c4', '#ffcf33', '#ff8fb0', '#ffffff'], sky: ['#1f86dc', '#6fc6f2', '#d8f4fa'], fog: ['#c4ecf6', 110, 330], hemi: ['#e4f6ff', '#e8cf9a', 2.1], key: ['#fff6dc', 2.6], gear: 'surf', snow: 0 },
  northpole: { ...NIGHT, sky: ['#030a24', '#0c2c5a', '#2a6a86'], fog: ['#173a66', 70, 270], hemi: ['#b0e0ff', '#5a5a86', 1.65], gear: 'santa', snow: 1.3 },
};
for (const l of LEVELS) { l.pal = LOOK[l.id]; l.gear = LOOK[l.id].gear; l.snow = LOOK[l.id].snow; }
LEVELS.find(l => l.id === 'rio').ground = 'water';
LEVELS.find(l => l.id === 'london').view = Math.PI; // Big Ben is behind you
for (const id of ['home', 'mall', 'paris']) LEVELS.find(l => l.id === id).inside = true;

export const COMBOS = [[4, 'Oops!'], [8, 'Whoopsie!'], [12, 'Cat-astrophe!'], [18, 'Claw and disorder!'], [26, 'Purrfect storm!'], [36, 'NINE LIVES!'], [50, 'Christmas is cancelled!']];
export const FALLS = ['She meant to do that.', 'Gravity one, Emmy nil.', 'Landed on her feet. Emotionally, less so.', 'The floor was always the plan.', 'Nobody saw that. Look casual.', 'The ears did not deploy.', 'A tactical descent.', 'That branch had it coming.'];
export const TIPS = ['Knocked ornaments can take others down with them. Aim high.', 'Twelve in a row sets off the zoomies.', 'There is one pickle on every tree. Emmy is terrified of it. This is useful.', 'Tap jump again in the air for a second leap.', 'Nap spots save your place. Emmy considers all spots nap spots.', 'A sock full of catnip doubles every point. Ask no questions.', 'Real mice live in these trees. Pounce for 200 points. They are always released, slightly offended.', 'Follow the gold paw prints. An arrow points to them when they are out of sight.', 'Hold jump on the way down to glide. The ears finally pay rent.', 'Emmy can thread herself up through any branch. Bones are optional.', 'Press C, or the little down arrow, to pour through a branch like soup.', 'Six hairballs, then a quick groom. Press R to groom early.', 'Humans throw things. Cough at them first for a bonus.', 'Stop moving and Emmy will sit. Stop for longer and she will tell you about it.', 'Just missed it? She will grab on and curl up over the top. Jump again to leap straight off.', 'Lime green branches are springy. Bare grey ones are not staying.', 'See a red dot? Pounce on it five times and the battery gives up. It always runs up the tree.', 'Land in a cardboard box and nothing can touch her. Jump to pop out, higher than usual.', 'Bump into the loose end of a string of lights and keep climbing. The whole lot comes with her.', 'Explore the floor and walk into the robot vacuum to drive it. Biscuit is terrified of it.', 'Somebody is asleep on the floor next to a plate of cookies. Move while he snores, freeze when he stops.'];

LEVELS.find(l => l.id === 'london').haz.wind = 1.9;
LEVELS.find(l => l.id === 'rio').haz.sway = .095;
