// Six rinks around one frozen harbour. Each has its own ice, which changes how glass plays, and its
// own hour, which changes how it looks.

const hex = (n) => [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const all = (...list) => list.map(hex);

const COMMON = {
  post: hex(0x2a2430), trunk: hex(0x4a3527), wood: hex(0xa9713f), snow: hex(0xe6eefc), lamp: hex(0xffc862), window: hex(0xffbf59),
  home: hex(0xe8a91c), homeTrim: hex(0xfff0c2), away: hex(0xc2342e), awayTrim: hex(0xffe3dc),
  trimA: hex(0xd8453a), trimB: hex(0x1f8f8c),
  coats: all(0x2f5d8c, 0x4b7a4f, 0x7b4a86, 0x8c5a36, 0x34495e, 0xb06a8c, 0x2d8a83, 0x6d7a90),
  hats: all(0xe9553f, 0xf0c04a, 0x49a6a0, 0xf4efe2, 0x7d5ba6, 0x3f7fc0, 0xe58a3c, 0x8fbf5a),
  walls: all(0xb5483a, 0xd9a441, 0x4d7f8c, 0xe5d6b8, 0x6b8f5e, 0x8c5d74, 0x3e5f86),
  pine: hex(0x1f4a44), hill: hex(0x3a5680), hillTop: hex(0xb9cdf0), pines: 26, boats: true, lighthouse: true,
  ringOuter: hex(0x1d55b8), ringInner: hex(0x0f8f7f), line: hex(0xc9302c),
};

const NIGHT = {
  sunDir: [-0.42, -0.36, 0.83], sun: [0.44, 0.48, 0.62], sky: [0.30, 0.38, 0.66], ground: [0.20, 0.20, 0.36], fog: hex(0x24386b), fogFar: 95,
  skyTop: hex(0x0a1236), skyLow: hex(0x3d4f94), aurora: hex(0x2fe0a0), stars: 1, lampColor: [1.0, 0.60, 0.26],
  iceColor: hex(0xf2f8ff), iceDeep: hex(0xb9d2ee), snowColor: hex(0xdfe8fb), seaColor: hex(0x41628f), shine: 1,
};

export const RINKS = [
  {
    id: 'lantern-quay', name: 'LANTERN QUAY', note: 'True ice. Glass lasts until the end is over.',
    ice: { drag: 1, swing: 1, glass: 1 }, look: { ...COMMON, ...NIGHT },
  },
  {
    id: 'millrace-pond', name: 'MILLRACE POND', note: 'Swingy ice: stones curl a third more.',
    ice: { drag: 1, swing: 1.34, glass: 1 },
    look: {
      ...COMMON, ...NIGHT, sunDir: [0.62, -0.3, 0.72], sun: [0.74, 0.46, 0.30], sky: [0.40, 0.38, 0.58], ground: [0.28, 0.20, 0.30], fog: hex(0xd99a86),
      skyTop: hex(0x4c5a9c), skyLow: hex(0xf5ad83), aurora: hex(0x000000), stars: 0, iceColor: hex(0xfff6f0), iceDeep: hex(0xd8c9e4), snowColor: hex(0xfbe9e6),
      seaColor: hex(0x8a7ea6), hill: hex(0x7f6f9c), hillTop: hex(0xf6d3c8), boats: false, lighthouse: false, pines: 70, ringOuter: hex(0x6a3fa0), ringInner: hex(0xe07a2c), trimB: hex(0x5f7f3a),
    },
  },
  {
    id: 'salthouse-dock', name: 'SALTHOUSE DOCK', note: 'Heavy frost: draws die short, glass counts for more.',
    ice: { drag: 1.08, swing: 0.95, glass: 1.4 },
    look: {
      ...COMMON, ...NIGHT, sunDir: [0.3, -0.45, 0.84], sun: [0.34, 0.34, 0.34], sky: [0.36, 0.41, 0.50], ground: [0.22, 0.24, 0.29], fog: hex(0xaebfcd), fogFar: 60,
      skyTop: hex(0x7f94aa), skyLow: hex(0xc3d0da), aurora: hex(0x000000), stars: 0, iceColor: hex(0xe6eff4), iceDeep: hex(0xb3c9d6), snowColor: hex(0xeef4f7),
      seaColor: hex(0x6d8795), hill: hex(0x90a5b5), hillTop: hex(0xdde7ee), pines: 12, ringOuter: hex(0x14655f), ringInner: hex(0xd98a1f), trimA: hex(0x2b6f9e), trimB: hex(0xc8552b),
    },
  },
  {
    id: 'orchard-tarn', name: 'ORCHARD TARN', note: 'Keen ice: everything runs, so throw a little less.',
    ice: { drag: 0.93, swing: 1.08, glass: 0.9 },
    look: {
      ...COMMON, ...NIGHT, sunDir: [-0.5, -0.32, 0.8], sun: [0.56, 0.48, 0.38], sky: [0.29, 0.38, 0.53], ground: [0.22, 0.24, 0.30], fog: hex(0xbcdcf5),
      skyTop: hex(0x3f86d6), skyLow: hex(0xbfe2fa), aurora: hex(0x000000), stars: 0, iceColor: hex(0xe9f2fc), iceDeep: hex(0xb4d0ec), snowColor: hex(0xf5f9ff),
      seaColor: hex(0x7fb0d6), hill: hex(0x6f93bd), hillTop: hex(0xf3f8ff), boats: false, lighthouse: false, pines: 60, ringOuter: hex(0x1e7a4a), ringInner: hex(0xd14d6f), trimB: hex(0x2d8f5a),
    },
  },
  {
    id: 'clockmakers-square', name: "CLOCKMAKERS' SQUARE", note: 'Straight town ice: curl is shy and hits run true.',
    ice: { drag: 1, swing: 0.7, glass: 1 },
    look: {
      ...COMMON, ...NIGHT, sunDir: [0.4, -0.4, 0.82], sun: [0.42, 0.36, 0.44], sky: [0.35, 0.33, 0.58], ground: [0.24, 0.17, 0.32], fog: hex(0x5a3a74),
      skyTop: hex(0x1d1440), skyLow: hex(0xa0508a), aurora: hex(0xff7ab8), stars: 0.8, iceColor: hex(0xfaf3ff), iceDeep: hex(0xcbbbe6), snowColor: hex(0xeadff8),
      seaColor: hex(0x5b4a80), hill: hex(0x4d3a74), hillTop: hex(0xcdb6ea), boats: false, pines: 30, ringOuter: hex(0x8f2560), ringInner: hex(0x2a72c4), trimA: hex(0x9c2f6b), trimB: hex(0x2f6fb5),
    },
  },
  {
    id: 'aurora-sound', name: 'AURORA SOUND', note: 'Deep cold: half of every lane survives into the next end.',
    ice: { drag: 1, swing: 1.1, glass: 1.15, keepGlass: 0.55 },
    look: {
      ...COMMON, ...NIGHT, sun: [0.26, 0.42, 0.50], sky: [0.26, 0.46, 0.58], ground: [0.14, 0.23, 0.30], fog: hex(0x12424e), skyTop: hex(0x04101f), skyLow: hex(0x15505c),
      aurora: hex(0x5cffc0), iceColor: hex(0xeafcff), iceDeep: hex(0xa4d6dc), snowColor: hex(0xd2ecf0), seaColor: hex(0x1f5a68), hill: hex(0x1e4c5c), hillTop: hex(0x9fdcdc),
      ringOuter: hex(0x0d6f8c), ringInner: hex(0x7a3fc0), trimA: hex(0x7a3fc0), trimB: hex(0x1aa08a),
    },
  },
];

export const findRink = (id) => RINKS.find((r) => r.id === id) ?? RINKS[0];
