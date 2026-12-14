// Ashen Banner Tactics simulation: grid movement with terrain costs, attack
// ranges, combat with counters and criticals, healing, the enemy AI phase,
// and win/lose across two battles. Pure logic, no DOM.

import { BATTLES, CLASSES, GRID, TERRAIN, makeRng } from './units.js';

export const PHASE = { PLAYER: 'player', ENEMY: 'enemy', VICTORY: 'victory', DEFEAT: 'defeat' };
const key = (x, y) => `${x},${y}`;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let nextId = 1;
function makeUnit(side, classId, name, x, y, level = 1) {
  const cls = CLASSES[classId];
  const bonus = (level - 1) * 2;
  return {
    id: nextId++, side, classId, cls, name, x, y, level,
    hp: cls.hp + bonus, maxHp: cls.hp + bonus,
    atk: cls.atk + (level - 1), def: cls.def,
    acted: false, moved: false, alive: true, lunge: 0, flash: 0,
  };
}

export class TacticsWorld {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.battleIndex = 0;
    this.levels = {};
    this.loadBattle(0);
    this.events = [];
  }

  loadBattle(index) {
    const battle = BATTLES[index];
    this.battleIndex = index;
    this.battle = battle;
    this.map = battle.map;
    this.turn = 1;
    this.phase = PHASE.PLAYER;
    this.selected = null;
    this.cursor = { x: battle.player[0][2], y: battle.player[0][3] };
    this.moveTiles = new Map();
    this.attackTiles = new Set();
    this.undo = null;
    this.enemyQueue = [];
    this.enemyTimer = 0;
    this.floaters = [];
    this.log = [`${battle.title}`, battle.objective];
    this.time = 0;
    this.units = [
      ...battle.player.map(([c, n, x, y]) => makeUnit('player', c, n, x, y, this.levels[n] || 1)),
      ...battle.enemy.map(([c, n, x, y]) => makeUnit('enemy', c, n, x, y, index + 1)),
    ];
    this.say('Your move — select a unit (blue)');
  }

  say(text) { this.message = text; }
  emit(name) { this.events.push(name); }
  get players() { return this.units.filter((u) => u.side === 'player' && u.alive); }
  get enemies() { return this.units.filter((u) => u.side === 'enemy' && u.alive); }
  terrainAt(x, y) { return TERRAIN[this.map[y][x]]; }
  unitAt(x, y) { return this.units.find((u) => u.alive && u.x === x && u.y === y) || null; }
  inBounds(x, y) { return x >= 0 && y >= 0 && x < GRID.cols && y < GRID.rows; }

  /** Turn order strip: living units by speed, player first on ties. */
  turnOrder() {
    return this.units.filter((u) => u.alive)
      .sort((a, b) => b.cls.speed - a.cls.speed || (a.side === b.side ? 0 : a.side === 'player' ? -1 : 1));
  }

  /** Dijkstra over terrain costs; occupied tiles block, allies can be passed. */
  reachableTiles(unit) {
    const dist = new Map([[key(unit.x, unit.y), 0]]);
    const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const current = frontier.shift();
      if (current.cost > dist.get(key(current.x, current.y))) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = current.x + dx; const y = current.y + dy;
        if (!this.inBounds(x, y)) continue;
        const step = this.terrainAt(x, y).moveCost;
        if (!Number.isFinite(step)) continue;
        const occupant = this.unitAt(x, y);
        if (occupant && occupant.side !== unit.side) continue;
        const cost = current.cost + step;
        if (cost > unit.cls.move) continue;
        if (cost < (dist.get(key(x, y)) ?? Infinity)) {
          dist.set(key(x, y), cost);
          frontier.push({ x, y, cost });
        }
      }
    }
    // Cannot stop on another unit.
    for (const unitKey of [...dist.keys()]) {
      const [x, y] = unitKey.split(',').map(Number);
      const occupant = this.unitAt(x, y);
      if (occupant && occupant !== unit) dist.delete(unitKey);
    }
    return dist;
  }

  /** Tiles the unit could attack (or heal) from where it stands. */
  targetTilesFrom(unit, fromX = unit.x, fromY = unit.y) {
    const tiles = new Set();
    const [min, max] = unit.cls.range;
    for (let y = 0; y < GRID.rows; y += 1) {
      for (let x = 0; x < GRID.cols; x += 1) {
        const d = Math.abs(x - fromX) + Math.abs(y - fromY);
        if (d >= min && d <= max) tiles.add(key(x, y));
      }
    }
    return tiles;
  }

  targetsInRange(unit) {
    const tiles = this.targetTilesFrom(unit);
    return this.units.filter((u) => u.alive && u.side !== unit.side && tiles.has(key(u.x, u.y)));
  }

  healTargetsInRange(unit) {
    if (!unit.cls.heal) return [];
    const tiles = this.targetTilesFrom(unit);
    return this.units.filter((u) => u.alive && u.side === unit.side && u !== unit && u.hp < u.maxHp && tiles.has(key(u.x, u.y)));
  }

  select(unit) {
    this.selected = unit;
    this.cursor = { x: unit.x, y: unit.y };
    this.moveTiles = unit.moved ? new Map([[key(unit.x, unit.y), 0]]) : this.reachableTiles(unit);
    this.attackTiles = this.targetTilesFrom(unit);
    this.emit('select');
    this.say(`${unit.name} the ${unit.cls.name} — blue: move, red: ${unit.cls.weapon} range`);
  }

  deselect() {
    if (this.undo && this.selected) {
      this.selected.x = this.undo.x;
      this.selected.y = this.undo.y;
      this.selected.moved = false;
    }
    this.undo = null;
    this.selected = null;
    this.moveTiles = new Map();
    this.attackTiles = new Set();
  }

  moveSelectedTo(x, y) {
    const unit = this.selected;
    if (!unit || unit.moved || !this.moveTiles.has(key(x, y))) return false;
    this.undo = { x: unit.x, y: unit.y };
    unit.x = x; unit.y = y; unit.moved = true;
    this.cursor = { x, y };
    this.moveTiles = new Map([[key(x, y), 0]]);
    this.attackTiles = this.targetTilesFrom(unit);
    this.emit('move');
    const targets = this.targetsInRange(unit);
    const heals = this.healTargetsInRange(unit);
    this.say(targets.length ? `Attack a red-ringed enemy, or press W to wait`
      : heals.length ? 'Heal a wounded ally, or press W to wait' : 'No target in range — press W to wait, Esc to undo');
    return true;
  }

  forecast(attacker, defender) {
    const terrain = this.terrainAt(defender.x, defender.y);
    const damage = Math.max(1, attacker.atk - defender.def - terrain.defBonus);
    const hit = Math.max(35, 92 - terrain.evade - (defender.cls.speed - attacker.cls.speed) * 2);
    let counter = null;
    const [min, max] = defender.cls.range;
    const d = manhattan(attacker, defender);
    if (d >= min && d <= max) {
      const atkTerrain = this.terrainAt(attacker.x, attacker.y);
      counter = {
        damage: Math.max(1, defender.atk - attacker.def - atkTerrain.defBonus),
        hit: Math.max(35, 92 - atkTerrain.evade - (attacker.cls.speed - defender.cls.speed) * 2),
      };
    }
    return { damage, hit, counter, kills: damage >= defender.hp };
  }

  strike(attacker, defender) {
    const terrain = this.terrainAt(defender.x, defender.y);
    const hitChance = Math.max(35, 92 - terrain.evade - (defender.cls.speed - attacker.cls.speed) * 2);
    attacker.lunge = 1;
    if (this.rng() * 100 > hitChance) {
      this.addFloater(defender.x, defender.y, 'MISS', '#d7e6ef');
      this.log.push(`${attacker.name} misses ${defender.name}`);
      this.emit('miss');
      return 0;
    }
    const crit = this.rng() < 0.1;
    let damage = Math.max(1, attacker.atk - defender.def - terrain.defBonus + Math.floor(this.rng() * 3) - 1);
    if (crit) damage = Math.round(damage * 1.6);
    defender.hp = Math.max(0, defender.hp - damage);
    defender.flash = 1;
    this.addFloater(defender.x, defender.y, crit ? `CRIT ${damage}` : `${damage}`, crit ? '#ffd94d' : '#ff8a7a');
    this.log.push(`${attacker.name} hits ${defender.name} for ${damage}${crit ? ' (crit)' : ''}`);
    this.emit(crit ? 'crit' : 'hit');
    if (defender.hp <= 0) {
      defender.alive = false;
      this.addFloater(defender.x, defender.y - 0.4, 'FALLEN', '#ffffff');
      this.log.push(`${defender.name} has fallen`);
      this.emit('fall');
    }
    return damage;
  }

  /** Full combat exchange including counterattack. Returns when done. */
  resolveCombat(attacker, defender) {
    this.strike(attacker, defender);
    if (defender.alive) {
      const [min, max] = defender.cls.range;
      const d = manhattan(attacker, defender);
      if (d >= min && d <= max) this.strike(defender, attacker);
    }
    this.checkEnd();
  }

  attackWithSelected(target) {
    const unit = this.selected;
    if (!unit || !this.targetsInRange(unit).includes(target)) return false;
    this.undo = null;
    this.resolveCombat(unit, target);
    this.finishUnit(unit);
    return true;
  }

  healWithSelected(target) {
    const unit = this.selected;
    if (!unit || !this.healTargetsInRange(unit).includes(target)) return false;
    this.undo = null;
    const amount = Math.min(unit.cls.heal, target.maxHp - target.hp);
    target.hp += amount;
    this.addFloater(target.x, target.y, `+${amount}`, '#7fe8a8');
    this.log.push(`${unit.name} mends ${target.name} for ${amount}`);
    this.emit('heal');
    this.finishUnit(unit);
    return true;
  }

  waitSelected() {
    if (!this.selected) return;
    this.undo = null;
    this.log.push(`${this.selected.name} waits`);
    this.finishUnit(this.selected);
  }

  finishUnit(unit) {
    unit.acted = true;
    unit.moved = true;
    this.selected = null;
    this.moveTiles = new Map();
    this.attackTiles = new Set();
    if (this.phase !== PHASE.PLAYER) return;
    if (this.players.every((u) => u.acted)) this.beginEnemyPhase();
    else this.say('Your move — select a unit (blue)');
  }

  endPlayerPhase() {
    if (this.phase !== PHASE.PLAYER) return;
    this.deselect();
    this.beginEnemyPhase();
  }

  beginEnemyPhase() {
    if (this.checkEnd()) return;
    this.phase = PHASE.ENEMY;
    this.enemyQueue = this.enemies.slice();
    this.enemyTimer = 0.7;
    this.say('Enemy phase — hold the line!');
    this.emit('enemy-phase');
  }

  /** One enemy acts: attack the weakest reachable foe, else advance. */
  enemyAct(unit) {
    if (!unit.alive) return;
    const reachable = this.reachableTiles(unit);
    let best = null;
    for (const tileKey of reachable.keys()) {
      const [x, y] = tileKey.split(',').map(Number);
      const tiles = this.targetTilesFrom(unit, x, y);
      for (const target of this.players) {
        if (!tiles.has(key(target.x, target.y))) continue;
        const f = this.forecast(unit, target);
        const score = f.damage * 2 + (f.kills ? 60 : 0) - target.hp * 0.4 - (f.counter ? f.counter.damage : 0);
        if (!best || score > best.score) best = { x, y, target, score };
      }
    }
    if (best) {
      unit.x = best.x; unit.y = best.y;
      this.cursor = { x: unit.x, y: unit.y };
      this.resolveCombat(unit, best.target);
      return;
    }
    // Advance along the real path to the nearest player (so the river sends
    // raiders to the bridge instead of the bank), preferring defensive ground.
    const field = this.distanceField(this.players);
    let bestTile = { x: unit.x, y: unit.y };
    let bestScore = Infinity;
    for (const tileKey of reachable.keys()) {
      const [x, y] = tileKey.split(',').map(Number);
      const path = field.get(tileKey) ?? 999;
      const score = path * 3 - this.terrainAt(x, y).defBonus;
      if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
    }
    unit.x = bestTile.x; unit.y = bestTile.y;
    this.cursor = { x: unit.x, y: unit.y };
    this.log.push(`${unit.name} advances`);
    this.emit('move');
  }

  /** Terrain-cost distance from every tile to the nearest target unit. */
  distanceField(targets) {
    const dist = new Map(targets.map((t) => [key(t.x, t.y), 0]));
    const frontier = targets.map((t) => ({ x: t.x, y: t.y, cost: 0 }));
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const current = frontier.shift();
      if (current.cost > dist.get(key(current.x, current.y))) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = current.x + dx; const y = current.y + dy;
        if (!this.inBounds(x, y)) continue;
        const step = this.terrainAt(x, y).moveCost;
        if (!Number.isFinite(step)) continue;
        const cost = current.cost + step;
        if (cost < (dist.get(key(x, y)) ?? Infinity)) {
          dist.set(key(x, y), cost);
          frontier.push({ x, y, cost });
        }
      }
    }
    return dist;
  }

  beginPlayerPhase() {
    this.turn += 1;
    this.phase = PHASE.PLAYER;
    for (const unit of this.units) {
      unit.acted = false;
      unit.moved = false;
      const terrain = this.terrainAt(unit.x, unit.y);
      if (unit.alive && terrain.heals && unit.hp < unit.maxHp) {
        const amount = Math.min(terrain.heals, unit.maxHp - unit.hp);
        unit.hp += amount;
        this.addFloater(unit.x, unit.y, `+${amount}`, '#7fe8a8');
      }
    }
    this.say(`Turn ${this.turn} — your move`);
    this.emit('player-phase');
  }

  checkEnd() {
    if (this.phase === PHASE.VICTORY || this.phase === PHASE.DEFEAT) return true;
    if (this.enemies.length === 0) {
      this.phase = PHASE.VICTORY;
      for (const unit of this.players) this.levels[unit.name] = unit.level + 1;
      this.say('Victory! The banner still flies');
      this.emit('victory');
      return true;
    }
    if (this.players.length === 0) {
      this.phase = PHASE.DEFEAT;
      this.say('Defeat — the banner has fallen');
      this.emit('defeat');
      return true;
    }
    return false;
  }

  nextBattle() {
    if (this.phase !== PHASE.VICTORY) return;
    if (this.battleIndex + 1 < BATTLES.length) this.loadBattle(this.battleIndex + 1);
    else { this.levels = {}; this.loadBattle(0); }
  }

  addFloater(x, y, value, color) {
    this.floaters.push({ x, y, value, color, life: 1.4 });
  }

  step(dt) {
    this.time += dt;
    for (const unit of this.units) {
      unit.lunge = Math.max(0, unit.lunge - dt * 3.2);
      unit.flash = Math.max(0, unit.flash - dt * 2.4);
    }
    for (const floater of this.floaters) { floater.life -= dt; floater.y -= dt * 0.55; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.phase === PHASE.ENEMY) {
      this.enemyTimer -= dt;
      if (this.enemyTimer <= 0) {
        const next = this.enemyQueue.shift();
        if (next) {
          this.enemyAct(next);
          this.enemyTimer = 0.85;
        } else if (!this.checkEnd()) {
          this.beginPlayerPhase();
        }
      }
    }
  }
}
