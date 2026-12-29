// The clubs of the harbour. A club's taste bends which call its skip prefers, its hand is how far a
// throw strays, and its brooms are how well it judges a sweep. `lean` is how much weight it holds back
// on a draw, trusting the sweepers to carry the stone (and to leave a lane).

export const HOME_CLUB = {
  name: 'WICKHAVEN', short: 'YOU', cap: 0xf6b21b, trim: 0xfff6d8, coat: 0xe8a91c, coatTrim: 0xfff0c2, hat: 0x1f3a6b,
};

export const CLUBS = [
  {
    id: 'tallow-row', name: 'TALLOW ROW', skip: 'Osk Penhallow', nature: 'Friendly draws, shaky hits', words: 'We only came for the soup.',
    cap: 0x2f9e5b, trim: 0xe8ffe9, hat: 0x26452f, rink: 'orchard-tarn', style: { hit: 0.8, guard: 0.9, draw: 1.2 }, hand: { aim: 0.17, hit: 0.27, weight: 4.4 }, brooms: 0.45,
  },
  {
    id: 'gannet-stack', name: 'GANNET STACK', skip: 'Merrin Voss', nature: 'Hits everything that moves', words: 'If it sits, we hit it.',
    cap: 0x2f6fd0, trim: 0xe6f1ff, hat: 0x16305c, rink: 'clockmakers-square', style: { hit: 1.5, guard: 0.6, draw: 0.85 }, hand: { aim: 0.16, hit: 0.2, weight: 3.8 }, brooms: 0.5,
  },
  {
    id: 'brine-hollow', name: 'BRINE HOLLOW', skip: 'Tobin Sall', nature: 'Builds walls of guards', words: 'Mind the fence.',
    cap: 0x7a49b8, trim: 0xf4e8ff, hat: 0x38215c, rink: 'salthouse-dock', style: { hit: 0.8, guard: 1.7, draw: 1 }, hand: { aim: 0.13, hit: 0.2, weight: 3.1 }, brooms: 0.6,
  },
  {
    id: 'fenwatch', name: 'FENWATCH', skip: 'Ada Quill', nature: 'Sweeps long, leaves lanes', words: 'We will be needing that ice.',
    cap: 0x1a9aa0, trim: 0xe0fffd, hat: 0x0d4a50, rink: 'millrace-pond', style: { hit: 0.9, guard: 1.1, draw: 1.35 }, hand: { aim: 0.12, hit: 0.17, weight: 3.4 }, brooms: 0.95, lean: 7,
  },
  {
    id: 'rookmoor', name: 'ROOKMOOR', skip: 'Isbel Crane', nature: 'Rides whatever lane you leave', words: 'Lovely lane. Is it taken?',
    cap: 0xcf2f2b, trim: 0xffece6, hat: 0x2a2430, rink: 'lantern-quay', style: { hit: 1.05, guard: 1.05, draw: 1.1 }, hand: { aim: 0.1, hit: 0.15, weight: 2.6 }, brooms: 0.85, lean: 5,
  },
  {
    id: 'coopersgate', name: 'COOPERSGATE', skip: 'Bram Oakes', nature: 'Doubles and big weight', words: 'Two for one, as usual.',
    cap: 0xe0661c, trim: 0xfff0e0, hat: 0x5c2a10, rink: 'clockmakers-square', style: { hit: 1.6, guard: 0.8, draw: 0.9 }, hand: { aim: 0.09, hit: 0.12, weight: 2.5 }, brooms: 0.8,
  },
  {
    id: 'hollystead', name: 'HOLLYSTEAD', skip: 'Wren Tamsin', nature: 'Freezes and steals', words: 'Take it off. Go on, try.',
    cap: 0xb82e6b, trim: 0xffe6f1, hat: 0x4c1230, rink: 'aurora-sound', style: { hit: 0.75, guard: 1.35, draw: 1.35 }, hand: { aim: 0.075, hit: 0.11, weight: 2.1 }, brooms: 0.9,
  },
  {
    id: 'old-lights', name: 'THE OLD LIGHTS', skip: 'Grandmother Gale', nature: 'Forty winters without a loss', words: 'I polished this harbour, child.',
    cap: 0x4d53b8, trim: 0xffd777, hat: 0x0e1220, rink: 'aurora-sound', style: { hit: 1.1, guard: 1.15, draw: 1.15 }, hand: { aim: 0.055, hit: 0.08, weight: 1.5 }, brooms: 1,
  },
];

export const LEVELS = [
  { name: 'GENTLE', hand: 1.45 },
  { name: 'CLUB', hand: 1 },
  { name: 'CHAMPION', hand: 0.6 },
];

export const findClub = (id) => CLUBS.find((c) => c.id === id) ?? CLUBS[4];

export const handOf = (club, level) => ({ aim: club.hand.aim * level.hand, hit: club.hand.hit * level.hand, weight: club.hand.weight * level.hand });
