// Ashen Banner Tactics entry point: canvas sizing, mouse + keyboard command
// input, the game loop (which also drives the animated enemy phase), and
// ?shot= screenshot staging.

import { BannerAudio } from './audio.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { GRID } from './units.js';
import { PHASE, TacticsWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const world = new TacticsWorld(Number(params.get('seed') || 7));
const audio = new BannerAudio();
const ui = { help: false, paused: false };
let shotFrozen = false;

function fitCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

if (params.has('shot')) {
  stageShot(params.get('shot'), world);
  shotFrozen = true;
  drawGame(ctx, world, ui);
}

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (1280 / rect.width);
  const py = (event.clientY - rect.top) * (720 / rect.height);
  const x = Math.floor((px - GRID.originX) / GRID.tile);
  const y = Math.floor((py - GRID.originY) / GRID.tile);
  return world.inBounds(x, y) ? { x, y } : null;
}

/** One command click / Enter press on a tile: select, move, attack, heal. */
function commandTile(tile) {
  audio.ensureStarted();
  if (ui.help || ui.paused) return;
  if (world.phase === PHASE.VICTORY) { world.nextBattle(); return; }
  if (world.phase === PHASE.DEFEAT) { world.loadBattle(world.battleIndex); return; }
  if (world.phase !== PHASE.PLAYER) return;
  world.cursor = tile;
  const occupant = world.unitAt(tile.x, tile.y);
  const selected = world.selected;
  if (selected && occupant && occupant.side === 'enemy' && world.attackWithSelected(occupant)) return;
  if (selected && occupant && occupant.side === 'player' && occupant !== selected
      && world.healWithSelected(occupant)) return;
  if (occupant && occupant.side === 'player' && !occupant.acted) {
    if (selected && selected !== occupant) world.deselect();
    world.select(occupant);
    return;
  }
  if (selected && world.moveSelectedTo(tile.x, tile.y)) return;
  if (selected && occupant === selected) world.waitSelected();
}

canvas.addEventListener('pointermove', (event) => {
  const tile = tileFromEvent(event);
  if (tile) world.cursor = tile;
});
canvas.addEventListener('pointerdown', (event) => {
  const tile = tileFromEvent(event);
  if (tile) commandTile(tile);
  else if (world.phase === PHASE.VICTORY || world.phase === PHASE.DEFEAT) commandTile(world.cursor);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  const moves = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: null, arrowdown: [0, 1], s: [0, 1] };
  if (key === 'tab') {
    event.preventDefault();
    const ready = world.players.filter((u) => !u.acted && u !== world.selected);
    if (ready.length && world.phase === PHASE.PLAYER) {
      world.deselect();
      world.select(ready[0]);
    }
  } else if (key === 'enter' || event.key === ' ') {
    event.preventDefault();
    commandTile({ ...world.cursor });
  } else if (key === 'escape') {
    world.deselect();
    world.say('Your move — select a unit (blue)');
  } else if (key === 'e') world.endPlayerPhase();
  else if (key === 'h') ui.help = !ui.help;
  else if (key === 'p') ui.paused = !ui.paused;
  else if (key === 'm') { audio.muted = !audio.muted; world.say(audio.muted ? 'Sound off' : 'Sound on'); }
  else if (key === 'r') { world.loadBattle(world.battleIndex); world.say('Battle restarted'); }
  else if (key === 'w' && world.selected && !event.repeat) world.waitSelected();
  else if (moves[key]) {
    const [dx, dy] = moves[key];
    world.cursor = {
      x: Math.max(0, Math.min(GRID.cols - 1, world.cursor.x + dx)),
      y: Math.max(0, Math.min(GRID.rows - 1, world.cursor.y + dy)),
    };
  }
});

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (shotFrozen) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!ui.paused && !ui.help) {
    world.step(dt);
    for (const event of world.events.splice(0)) audio.play(event);
    status.textContent = `${world.message} Turn ${world.turn}, allies ${world.players.length}, enemies ${world.enemies.length}.`;
  }
  drawGame(ctx, world, ui);
}
requestAnimationFrame(frame);
