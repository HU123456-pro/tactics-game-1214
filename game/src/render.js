// Canvas rendering for Ashen Banner Tactics: the terrain grid with forests,
// hills, river, bridge and fort; unit tokens with class glyphs and HP bars;
// move/attack range overlays; the turn-order strip; unit card, combat
// forecast, battle log and objective panel. All vector-drawn, no assets.

import { GRID, TERRAIN } from './units.js';
import { PHASE } from './world.js';

export const VIEW = { width: 1280, height: 720 };
const FONT = '"Segoe UI", system-ui, sans-serif';
const tileX = (x) => GRID.originX + x * GRID.tile;
const tileY = (y) => GRID.originY + y * GRID.tile;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(16,24,34,0.88)') {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
function text(ctx, value, x, y, size, color = '#fff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function drawTerrainTile(ctx, world, x, y) {
  const code = world.map[y][x];
  const terrain = TERRAIN[code];
  const px = tileX(x); const py = tileY(y); const t = GRID.tile;
  ctx.fillStyle = (x + y) % 2 === 0 ? terrain.color : terrain.dark;
  ctx.fillRect(px, py, t, t);
  const seed = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  const jitter = (seed - Math.floor(seed)) * 20 - 10;
  if (code === 'F') {
    for (const [ox, oy, s] of [[18, 40, 17], [40, 30, 21], [30, 50, 14]]) {
      ctx.fillStyle = '#2c5630';
      ctx.beginPath();
      ctx.moveTo(px + ox + jitter * 0.3, py + oy - s - 12);
      ctx.lineTo(px + ox - s * 0.62, py + oy);
      ctx.lineTo(px + ox + s * 0.62, py + oy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5b4028';
      ctx.fillRect(px + ox - 2, py + oy, 4, 7);
    }
  } else if (code === 'H') {
    ctx.fillStyle = 'rgba(90,72,44,0.55)';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 50);
    ctx.lineTo(px + 30 + jitter * 0.4, py + 16);
    ctx.lineTo(px + 56, py + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(px + 24 + jitter * 0.4, py + 24);
    ctx.lineTo(px + 30 + jitter * 0.4, py + 16);
    ctx.lineTo(px + 37 + jitter * 0.4, py + 24);
    ctx.lineTo(px + 30 + jitter * 0.4, py + 28);
    ctx.closePath();
    ctx.fill();
  } else if (code === '~') {
    ctx.strokeStyle = 'rgba(210,240,255,0.65)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const wy = py + 16 + i * 17;
      ctx.beginPath();
      for (let wx = 4; wx <= t - 4; wx += 8) {
        const yy = wy + Math.sin(wx * 0.3 + world.time * 2.6 + y) * 2.6;
        if (wx === 4) ctx.moveTo(px + wx, yy); else ctx.lineTo(px + wx, yy);
      }
      ctx.stroke();
    }
  } else if (code === 'B') {
    ctx.fillStyle = '#8f683f';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(px + 3, py + 6 + i * 15, t - 6, 10);
    ctx.fillStyle = '#6e4f2e';
    ctx.fillRect(px + 3, py + 2, t - 6, 5);
    ctx.fillRect(px + 3, py + t - 7, t - 6, 5);
  } else if (code === '+') {
    ctx.fillStyle = '#7c8794';
    ctx.fillRect(px + 10, py + 22, t - 20, t - 26);
    for (let i = 0; i < 4; i += 1) ctx.fillRect(px + 10 + i * 12, py + 12, 8, 12);
    ctx.fillStyle = '#3d4754';
    roundRect(ctx, px + 25, py + 38, 14, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#c94d4d';
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 4);
    ctx.lineTo(px + 47, py + 9);
    ctx.lineTo(px + 32, py + 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3d4754';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px + 32, py + 4);
    ctx.lineTo(px + 32, py + 24);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,240,0.28)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(px + 14 + i * 18 + jitter, py + 18 + ((i * 23 + x * 7) % 34), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(20,34,24,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 0.75, py + 0.75, t - 1.5, t - 1.5);
}

function drawRanges(ctx, world) {
  for (const tileKey of world.moveTiles.keys()) {
    const [x, y] = tileKey.split(',').map(Number);
    ctx.fillStyle = 'rgba(64,150,255,0.42)';
    ctx.fillRect(tileX(x) + 2, tileY(y) + 2, GRID.tile - 4, GRID.tile - 4);
    ctx.strokeStyle = 'rgba(160,210,255,0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(tileX(x) + 3, tileY(y) + 3, GRID.tile - 6, GRID.tile - 6);
  }
  if (world.selected) {
    for (const tileKey of world.attackTiles) {
      const [x, y] = tileKey.split(',').map(Number);
      if (world.moveTiles.has(tileKey) && !world.selected.moved) continue;
      ctx.fillStyle = 'rgba(255,74,60,0.30)';
      ctx.fillRect(tileX(x) + 2, tileY(y) + 2, GRID.tile - 4, GRID.tile - 4);
    }
    for (const target of world.targetsInRange(world.selected)) {
      ctx.strokeStyle = '#ff4a3c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tileX(target.x) + 32, tileY(target.y) + 30, 27 + Math.sin(world.time * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const target of world.healTargetsInRange(world.selected)) {
      ctx.strokeStyle = '#57e88a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tileX(target.x) + 32, tileY(target.y) + 30, 27, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // cursor
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 4;
  const cx = tileX(world.cursor.x); const cy = tileY(world.cursor.y);
  for (const [ox, oy, dx, dy] of [[2, 2, 1, 1], [62, 2, -1, 1], [2, 62, 1, -1], [62, 62, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + ox + dx * 15, cy + oy);
    ctx.lineTo(cx + ox, cy + oy);
    ctx.lineTo(cx + ox, cy + oy + dy * 15);
    ctx.stroke();
  }
}

/** One unit token: coloured disc, class glyph, side ring, HP bar. */
export function drawUnit(ctx, world, unit) {
  const cx = tileX(unit.x) + 32;
  const cy = tileY(unit.y) + 30 - unit.lunge * 7;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, tileY(unit.y) + 56, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const dim = unit.side === 'player' && unit.acted && world.phase === PHASE.PLAYER;
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  const grad = ctx.createRadialGradient(cx - 7, cy - 9, 4, cx, cy, 25);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, unit.cls.color);
  grad.addColorStop(1, unit.cls.color);
  ctx.fillStyle = unit.flash > 0.4 ? '#ff5a4d' : grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = unit.cls.boss ? 5 : 3.5;
  ctx.strokeStyle = unit.side === 'player' ? '#dff2ff' : '#3d1418';
  ctx.stroke();
  if (world.selected === unit) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 28 + Math.sin(world.time * 6) * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  text(ctx, unit.cls.glyph, cx, cy + 1, 25, '#ffffff', 'center', 900);
  ctx.restore();
  // HP bar + number
  const w = 46;
  roundRect(ctx, cx - w / 2, tileY(unit.y) + 54, w, 8, 4);
  ctx.fillStyle = 'rgba(8,16,24,0.8)';
  ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  roundRect(ctx, cx - w / 2 + 1, tileY(unit.y) + 55, (w - 2) * frac, 6, 3);
  ctx.fillStyle = frac > 0.5 ? '#57d977' : frac > 0.25 ? '#ffd94d' : '#ff5a4d';
  ctx.fill();
  text(ctx, `${unit.hp}`, cx + 29, tileY(unit.y) + 50, 13, '#ffffff', 'left', 900);
}

function drawTopBar(ctx, world) {
  panel(ctx, 16, 12, 1248, 80);
  text(ctx, 'ASHEN BANNER TACTICS', 34, 36, 22, '#ffd94d', 'left', 900);
  text(ctx, world.battle.title, 34, 64, 14.5, '#b8d4e4', 'left', 700);
  const phaseLabel = world.phase === PHASE.PLAYER ? `TURN ${world.turn} · YOUR PHASE`
    : world.phase === PHASE.ENEMY ? `TURN ${world.turn} · ENEMY PHASE`
      : world.phase === PHASE.VICTORY ? 'VICTORY' : 'DEFEAT';
  panel(ctx, 402, 24, 252, 38, world.phase === PHASE.ENEMY ? 'rgba(140,40,40,0.85)' : 'rgba(36,86,140,0.9)');
  text(ctx, phaseLabel, 528, 44, 17, '#fff', 'center', 900);
  text(ctx, `Allies ${world.players.length}  ·  Enemies ${world.enemies.length}`, 528, 76, 13.5, '#b8d4e4', 'center', 700);
  // turn order strip
  text(ctx, 'TURN ORDER', 690, 30, 11.5, '#8fb4c9', 'left', 800);
  world.turnOrder().slice(0, 12).forEach((unit, i) => {
    const cx = 712 + i * 46;
    ctx.fillStyle = unit.cls.color;
    ctx.beginPath();
    ctx.arc(cx, 62, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = unit.side === 'player' ? '#dff2ff' : '#3d1418';
    ctx.stroke();
    if (unit.side === 'player' && unit.acted) {
      ctx.fillStyle = 'rgba(10,18,26,0.55)';
      ctx.beginPath();
      ctx.arc(cx, 62, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, unit.cls.glyph, cx, 63, 16, '#fff', 'center', 900);
  });
}

function drawSidePanel(ctx, world, ui) {
  const x = 816;
  panel(ctx, x, 104, 448, 576);
  const px = x + 22;
  text(ctx, 'OBJECTIVE', px, 130, 13, '#8fb4c9', 'left', 800);
  text(ctx, world.battle.objective, px, 154, 16.5, '#fff', 'left', 800);

  const hovered = world.unitAt(world.cursor.x, world.cursor.y);
  const focus = hovered || world.selected;
  if (focus) {
    const terrain = world.terrainAt(focus.x, focus.y);
    panel(ctx, px - 6, 176, 412, 132, 'rgba(255,255,255,0.06)');
    ctx.fillStyle = focus.cls.color;
    ctx.beginPath();
    ctx.arc(px + 30, 218, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = focus.side === 'player' ? '#dff2ff' : '#3d1418';
    ctx.stroke();
    text(ctx, focus.cls.glyph, px + 30, 219, 26, '#fff', 'center', 900);
    text(ctx, `${focus.name} · ${focus.cls.name}${focus.level > 1 ? ` Lv${focus.level}` : ''}`,
      px + 68, 200, 19, focus.side === 'player' ? '#bfe6ff' : '#ffb3a3', 'left', 900);
    text(ctx, `${focus.cls.weapon} · range ${focus.cls.range[0]}–${focus.cls.range[1]} · move ${focus.cls.move}`,
      px + 68, 226, 14, '#b8d4e4', 'left', 700);
    const stats = [
      ['HP', `${focus.hp}/${focus.maxHp}`], ['ATK', `${focus.atk}`],
      ['DEF', `${focus.def}+${terrain.defBonus}`], ['SPD', `${focus.cls.speed}`],
    ];
    stats.forEach(([label, value], i) => {
      const sx = px + 14 + i * 100;
      text(ctx, label, sx, 270, 11.5, '#8fb4c9', 'left', 800);
      text(ctx, value, sx, 292, 19, '#fff', 'left', 900);
    });
    text(ctx, `on ${terrain.name}${terrain.defBonus ? ` (+${terrain.defBonus} DEF, ${terrain.evade}% evade)` : ''}${terrain.heals ? ` · heals ${terrain.heals}/turn` : ''}`,
      px + 68, 246, 13, '#9fd8a8', 'left', 700);
  } else {
    const terrain = world.terrainAt(world.cursor.x, world.cursor.y);
    panel(ctx, px - 6, 176, 412, 84, 'rgba(255,255,255,0.06)');
    text(ctx, terrain.name, px + 14, 204, 19, '#fff', 'left', 900);
    text(ctx, Number.isFinite(terrain.moveCost)
      ? `Move cost ${terrain.moveCost} · +${terrain.defBonus} DEF · ${terrain.evade}% evade`
      : 'Impassable — cross at the bridge', px + 14, 232, 14.5, '#b8d4e4', 'left', 700);
  }

  // combat forecast when a selected unit can hit the hovered enemy
  let forecastY = 330;
  if (world.selected && hovered && hovered.side === 'enemy' && world.targetsInRange(world.selected).includes(hovered)) {
    const f = world.forecast(world.selected, hovered);
    panel(ctx, px - 6, forecastY, 412, 104, 'rgba(140,40,40,0.35)');
    text(ctx, 'COMBAT FORECAST', px + 14, forecastY + 22, 13, '#ffb3a3', 'left', 800);
    text(ctx, `${world.selected.name} → ${hovered.name}:  ${f.damage} dmg · ${f.hit}% hit${f.kills ? ' · LETHAL' : ''}`,
      px + 14, forecastY + 50, 16, '#fff', 'left', 800);
    text(ctx, f.counter ? `Counter: ${f.counter.damage} dmg · ${f.counter.hit}% hit` : 'No counterattack',
      px + 14, forecastY + 78, 15, '#ffd9d2', 'left', 700);
    forecastY += 118;
  }

  text(ctx, 'BATTLE LOG', px, forecastY + 14, 13, '#8fb4c9', 'left', 800);
  const logLines = world.log.slice(forecastY > 340 ? -3 : -5);
  logLines.forEach((line, i) => {
    text(ctx, line, px, forecastY + 38 + i * 23, 14.5,
      i === logLines.length - 1 ? '#fff' : '#a9c6d8', 'left', 600);
  });

  const legendY = 596;
  text(ctx, 'Forest +2 DEF · Hill +2 DEF · Fort +3 DEF & heals', px, legendY, 13.5, '#9fd8a8', 'left', 700);
  text(ctx, 'Click unit → blue tile moves → red-ringed foe attacks', px, legendY + 26, 13.5, '#b8d4e4', 'left', 700);
  text(ctx, 'W wait · E end turn · Tab next unit · Esc undo · H help', px, legendY + 52, 13.5, '#8fb4c9', 'left', 700);
  if (ui && ui.help) drawHelp(ctx);
}

function drawHelp(ctx) {
  panel(ctx, 240, 120, 560, 460, 'rgba(10,20,30,0.97)');
  text(ctx, 'HOW TO COMMAND', 520, 158, 28, '#ffd94d', 'center', 900);
  const lines = [
    'Select a blue-ringed ally: blue tiles are its move range,',
    'red tiles its weapon range from where it stands.',
    'Click a blue tile to move, then a red-ringed enemy to attack',
    '(the forecast shows damage, hit chance and the counter).',
    'Archers strike at range 2–3 and cannot counter up close;',
    'the Cleric mends allies instead of fighting.',
    'Forest and hills grant +2 DEF, the fort +3 and heals.',
    'After every ally acts (or you press E), the enemy phase runs:',
    'raiders hunt your weakest unit — screen your mage and cleric.',
    'Rout every enemy to win; surviving allies level up.',
    'Arrow keys + Enter also play. Tab cycles units, W waits.',
  ];
  lines.forEach((line, i) => text(ctx, line, 520, 202 + i * 32, 16.5, '#eaf6fb', 'center', 600));
}

function drawOverlays(ctx, world, ui) {
  if (world.phase === PHASE.VICTORY || world.phase === PHASE.DEFEAT) {
    const won = world.phase === PHASE.VICTORY;
    panel(ctx, 190, 210, 460, 260, 'rgba(10,20,30,0.95)');
    text(ctx, won ? 'VICTORY!' : 'DEFEAT', 420, 262, 42, won ? '#ffd94d' : '#ff8a7a', 'center', 900);
    text(ctx, won ? `${world.battle.title} is yours in ${world.turn} turns.` : 'The banner has fallen… this time.',
      420, 312, 17, '#fff', 'center', 700);
    text(ctx, `Allies standing: ${world.players.length} · Enemies left: ${world.enemies.length}`,
      420, 346, 16, '#b8d4e4', 'center', 700);
    text(ctx, won ? 'Survivors level up. Press SPACE for the next battle'
      : 'Press SPACE to retry the battle', 420, 402, 16, '#9fd8a8', 'center', 800);
  }
  if (ui && ui.paused) {
    panel(ctx, 320, 310, 200, 70, 'rgba(10,20,30,0.92)');
    text(ctx, 'PAUSED', 420, 346, 28, '#fff', 'center', 900);
  }
}

/** Draw the whole frame. ui: { help, paused }. */
export function drawGame(ctx, world, ui = {}) {
  ctx.fillStyle = '#14202c';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // board frame
  roundRect(ctx, GRID.originX - 8, GRID.originY - 8, GRID.cols * GRID.tile + 16, GRID.rows * GRID.tile + 16, 12);
  ctx.fillStyle = '#0d1722';
  ctx.fill();
  for (let y = 0; y < GRID.rows; y += 1) {
    for (let x = 0; x < GRID.cols; x += 1) drawTerrainTile(ctx, world, x, y);
  }
  drawRanges(ctx, world);
  const sorted = world.units.filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) drawUnit(ctx, world, unit);
  for (const floater of world.floaters) {
    const fx = tileX(floater.x) + 32;
    const fy = tileY(floater.y) + 6;
    ctx.save();
    ctx.globalAlpha = Math.min(1, floater.life);
    text(ctx, floater.value, fx + 2, fy + 2, 24, 'rgba(0,0,0,0.65)', 'center', 900);
    text(ctx, floater.value, fx, fy, 24, floater.color, 'center', 900);
    ctx.restore();
  }
  drawTopBar(ctx, world);
  drawSidePanel(ctx, world, ui);
  // message strip under the board
  panel(ctx, 16, 688, 784, 26, 'rgba(10,20,30,0.75)');
  text(ctx, world.message, 408, 702, 15, '#fff', 'center', 700);
  drawOverlays(ctx, world, ui);
}
