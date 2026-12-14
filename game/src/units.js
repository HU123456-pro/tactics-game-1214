// Ashen Banner Tactics data: unit classes, terrain rules and the two battle
// maps. Every name, stat and map here is original to this game.

export const GRID = { cols: 12, rows: 9, tile: 64, originX: 24, originY: 104 };

export const CLASSES = {
  knight:   { name: 'Knight',   glyph: 'K', hp: 34, atk: 12, def: 6, move: 4, range: [1, 1], speed: 6,  color: '#4d8fd1', weapon: 'Lance' },
  cavalry:  { name: 'Cavalry',  glyph: 'C', hp: 28, atk: 11, def: 4, move: 6, range: [1, 1], speed: 9,  color: '#57b6a8', weapon: 'Sabre' },
  archer:   { name: 'Archer',   glyph: 'A', hp: 22, atk: 11, def: 2, move: 4, range: [2, 3], speed: 8,  color: '#7fc24d', weapon: 'Longbow' },
  mage:     { name: 'Mage',     glyph: 'M', hp: 20, atk: 14, def: 1, move: 4, range: [1, 2], speed: 7,  color: '#a678e8', weapon: 'Ember Tome' },
  cleric:   { name: 'Cleric',   glyph: '+', hp: 24, atk: 6,  def: 2, move: 4, range: [1, 2], speed: 7,  color: '#f2d06b', weapon: 'Mend Staff', heal: 14 },
  raider:   { name: 'Raider',   glyph: 'R', hp: 22, atk: 9, def: 2, move: 5, range: [1, 1], speed: 8,  color: '#d1604d', weapon: 'Axe' },
  skirmish: { name: 'Skirmisher', glyph: 'S', hp: 18, atk: 8, def: 2, move: 5, range: [2, 2], speed: 10, color: '#e08a4d', weapon: 'Javelin' },
  hexer:    { name: 'Hexer',    glyph: 'H', hp: 16, atk: 11, def: 1, move: 4, range: [1, 2], speed: 6,  color: '#c94d8a', weapon: 'Hex Tome' },
  brute:    { name: 'Brute',    glyph: 'B', hp: 34, atk: 11, def: 3, move: 3, range: [1, 1], speed: 4,  color: '#9c4d3d', weapon: 'Maul' },
  warlord:  { name: 'Warlord',  glyph: 'W', hp: 38, atk: 12, def: 4, move: 4, range: [1, 1], speed: 7,  color: '#8a2b3d', weapon: 'Ash Blade', boss: true },
};

export const TERRAIN = {
  '.': { name: 'Plains', moveCost: 1, defBonus: 0, evade: 0, color: '#82a355', dark: '#719147' },
  F:   { name: 'Forest', moveCost: 2, defBonus: 2, evade: 15, color: '#4d7d46', dark: '#3f6b3a' },
  H:   { name: 'Hill',   moveCost: 2, defBonus: 2, evade: 10, color: '#b09a68', dark: '#9a8557' },
  '~': { name: 'River',  moveCost: Infinity, defBonus: 0, evade: 0, color: '#3d7fa8', dark: '#326e94' },
  B:   { name: 'Bridge', moveCost: 1, defBonus: 0, evade: 0, color: '#a87c50', dark: '#8f683f' },
  '+': { name: 'Fort',   moveCost: 1, defBonus: 3, evade: 10, color: '#9aa3ad', dark: '#828c96', heals: 4 },
};

export const BATTLES = [
  {
    title: 'Battle 1 — The River Crossing',
    objective: 'Defeat the Warlord and rout the raiders',
    map: [
      '............',
      '.FF....~~.F.',
      '.F..H..~~...',
      '....H..BB.F.',
      '..F....~~..+',
      '....FF.~~...',
      '.H.....~~.F.',
      '.HH..F....F.',
      '............',
    ],
    player: [
      ['knight', 'Bram', 2, 4], ['cavalry', 'Sera', 1, 6], ['archer', 'Wren', 1, 3],
      ['mage', 'Ivo', 2, 5], ['cleric', 'Mina', 0, 4],
    ],
    enemy: [
      ['raider', 'Raider', 9, 2], ['skirmish', 'Skirmisher', 10, 6],
      ['hexer', 'Hexer', 10, 1], ['brute', 'Brute', 9, 5], ['warlord', 'Ghor the Ashen', 10, 4],
    ],
  },
  {
    title: 'Battle 2 — Ashes of the Fort',
    objective: 'Hold the fort: defeat every enemy',
    map: [
      '..F......F..',
      '.FFF..H.....',
      '.....HH..F..',
      '.H...++.....',
      '....F++..~~.',
      '..F......~~.',
      '....HH...~~.',
      '.F....F..~~.',
      '............',
    ],
    player: [
      ['knight', 'Bram', 5, 4], ['cavalry', 'Sera', 4, 6], ['archer', 'Wren', 5, 2],
      ['mage', 'Ivo', 6, 5], ['cleric', 'Mina', 6, 3],
    ],
    enemy: [
      ['raider', 'Raider', 10, 1], ['raider', 'Raider', 11, 3], ['skirmish', 'Skirmisher', 9, 6],
      ['hexer', 'Hexer', 10, 7], ['brute', 'Brute', 9, 4], ['brute', 'Brute', 11, 6],
      ['warlord', 'Ghor the Ashen', 10, 4],
    ],
  },
];

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
