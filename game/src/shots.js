// Screenshot scenes behind ?shot=cover|enemy|heal|victory. Each stages the
// real world into a moment a player reaches — a knight's move and attack
// ranges with a combat forecast, the enemy phase mid-strike, the cleric
// about to mend, and the victory tally — then freezes it.

import { PHASE } from './world.js';

function byName(world, name) {
  return world.units.find((u) => u.name === name);
}

export function stageShot(name, world) {
  world.time = 2.4;
  if (name === 'enemy') {
    world.turn = 3;
    // Mid-battle: units have crossed the bridge and traded blows.
    const bram = byName(world, 'Bram'); bram.x = 8; bram.y = 3; bram.hp = 19;
    const sera = byName(world, 'Sera'); sera.x = 7; sera.y = 3; sera.hp = 14;
    const wren = byName(world, 'Wren'); wren.x = 6; wren.y = 2;
    const brute = byName(world, 'Brute'); brute.x = 9; brute.y = 3; brute.hp = 22;
    world.phase = PHASE.ENEMY;
    world.enemyQueue = [];
    world.cursor = { x: brute.x, y: brute.y };
    world.addFloater(bram.x, bram.y, '7', '#ff8a7a');
    world.log.push('Brute hits Bram for 7', 'Sera hits Raider for 6', 'Wren hits Hexer for 9');
    world.say('Enemy phase — hold the line!');
    return;
  }
  if (name === 'heal') {
    world.turn = 4;
    const bram = byName(world, 'Bram'); bram.x = 5; bram.y = 4; bram.hp = 11;
    const mina = byName(world, 'Mina'); mina.x = 4; mina.y = 4;
    const ivo = byName(world, 'Ivo'); ivo.x = 4; ivo.y = 6; ivo.hp = 13;
    const raider = byName(world, 'Raider'); raider.x = 8; raider.y = 3; raider.hp = 15;
    world.select(mina);
    world.cursor = { x: bram.x, y: bram.y };
    world.log.push('Raider hits Bram for 8', 'Ivo hits Brute for 10');
    world.say('Mina the Cleric — green ring: mend Bram for 14');
    return;
  }
  if (name === 'victory') {
    world.turn = 7;
    for (const enemy of world.enemies) enemy.alive = false;
    byName(world, 'Bram').hp = 16;
    byName(world, 'Sera').hp = 9;
    world.phase = PHASE.VICTORY;
    world.log.push('Bram hits Ghor the Ashen for 9', 'Ghor the Ashen has fallen');
    world.say('Victory! The banner still flies');
    return;
  }
  // cover: turn 2, Bram has advanced to the bridgehead; his move range,
  // weapon range, the forecast against the Brute and the turn order all show.
  world.turn = 2;
  const bram = byName(world, 'Bram'); bram.x = 7; bram.y = 3; bram.hp = 24; // on the bridge
  const sera = byName(world, 'Sera'); sera.x = 5; sera.y = 5; sera.acted = true; sera.moved = true;
  const wren = byName(world, 'Wren'); wren.x = 4; wren.y = 2;
  const ivo = byName(world, 'Ivo'); ivo.x = 4; ivo.y = 5;
  const mina = byName(world, 'Mina'); mina.x = 3; mina.y = 4;
  const brute = byName(world, 'Brute'); brute.x = 8; brute.y = 3; brute.hp = 31;
  const raider = byName(world, 'Raider'); raider.x = 9; raider.y = 2; raider.hp = 18;
  world.select(bram); // blue move range + red lance range, Brute forecast up
  world.cursor = { x: brute.x, y: brute.y };
  world.log.push('Sera hits Raider for 6', 'Wren hits Hexer for 9', 'Bram advances to the bridge');
  world.say('Bram the Knight — attack the red-ringed Brute, or W to wait');
}
