// Run state and the rules of the garden: lantern oil, brass keys, chalk,
// the compass pulse, and how a finished level is scored.

import { buildLevel, cellIndex, DIRS, gateOnEdge, openNeighbours } from './maze.js';

export const LEVELS = [
  {
    name: 'The Outer Hedge',
    width: 15, height: 11, loops: 7, gates: 1, thorns: 4, flasks: 2,
    chalk: 6, oilDrain: 0.42, par: 80,
  },
  {
    name: 'The Ivy Court',
    width: 19, height: 13, loops: 11, gates: 2, thorns: 7, flasks: 2,
    chalk: 8, oilDrain: 0.5, par: 125,
  },
  {
    name: 'The Cartographer\'s Deep',
    width: 23, height: 15, loops: 16, gates: 3, thorns: 10, flasks: 3,
    chalk: 10, oilDrain: 0.58, par: 175,
  },
];

export const OIL_MAX = 100;
export const THORN_OIL_COST = 7;
export const FLASK_OIL_GAIN = 26;
export const COMPASS_OIL_COST = 4;

export function createGame(seed, demo) {
  return {
    seed,
    demo,
    screen: 'title',
    levelIndex: 0,
    level: null,
    player: { x: 0, y: 0, drawX: 0, drawY: 0, facing: 'e' },
    move: null, // { fromX, fromY, toX, toY, t, duration }
    bump: null, // { dir, t }
    totals: { time: 0, steps: 0, stars: 0 },
    levelResult: null,
    message: '',
    messageUntil: 0,
    compassUntil: 0,
    compassReadyAt: 0,
    floaters: [],
    particles: [],
    buttons: [],
    lastEvent: '',
    eventCount: 0,
    clock: 0,
    titlePreview: buildLevel(LEVELS[0], seed ^ 0x51ab),
  };
}

export function startLevel(game, levelIndex) {
  const config = LEVELS[levelIndex];
  game.levelIndex = levelIndex;
  game.level = buildLevel(config, game.seed + levelIndex * 7919);
  const startCell = game.level.grid.cells[game.level.start];
  game.player = {
    x: startCell.x, y: startCell.y,
    drawX: startCell.x, drawY: startCell.y,
    facing: 'e',
  };
  game.move = null;
  game.bump = null;
  game.floaters = [];
  game.particles = [];
  game.compassUntil = 0;
  revealAround(game);
  game.screen = 'playing';
  say(game, `${config.name} — find the light gate.`, 3.2);
}

export function startRun(game) {
  game.totals = { time: 0, steps: 0, stars: 0 };
  startLevel(game, 0);
}

export function say(game, text, seconds = 2.4) {
  game.message = text;
  game.messageUntil = game.clock + seconds;
}

export function noteEvent(game, name) {
  game.lastEvent = name;
  game.eventCount += 1;
}

export function playerIndex(game) {
  return cellIndex(game.level.grid, game.player.x, game.player.y);
}

function revealAround(game) {
  const level = game.level;
  const here = playerIndex(game);
  level.explored.add(here);
  for (const next of openNeighbours(level.grid, here)) {
    level.revealed.add(next.index);
  }
}

// Decide whether a step in this direction can happen. A closed ivy gate
// opens if the cartographer carries a brass key; the key is spent at once.
export function planStep(game, dirName) {
  const level = game.level;
  const cell = level.grid.cells[playerIndex(game)];
  if (cell.walls[dirName]) return { ok: false, reason: 'wall' };
  const dir = DIRS[dirName];
  const toX = cell.x + dir.dx;
  const toY = cell.y + dir.dy;
  const toIndex = cellIndex(level.grid, toX, toY);
  const gate = gateOnEdge(level, playerIndex(game), toIndex);
  if (gate && !gate.open) {
    if (level.keysHeld <= 0) return { ok: false, reason: 'locked', gate };
    level.keysHeld -= 1;
    gate.open = true;
    gate.openAnim = 0.0001;
    noteEvent(game, 'gate-open');
    say(game, 'The brass key turns. The ivy gate swings open.', 2.6);
    return { ok: true, toX, toY, openedGate: gate };
  }
  return { ok: true, toX, toY };
}

// Everything that happens when the cartographer arrives on a new cell:
// ink on the map, pickups, thorn stings, and reaching the light gate.
export function arriveOnCell(game, sound) {
  const level = game.level;
  const here = playerIndex(game);
  level.steps += 1;
  revealAround(game);

  if (level.keys.has(here)) {
    level.keys.delete(here);
    level.keysHeld += 1;
    noteEvent(game, 'key-pickup');
    say(game, 'A brass key! It fits an ivy gate.', 2.4);
    addFloater(game, game.player.x, game.player.y, '+ brass key', '#ffd97a');
    burst(game, game.player.x, game.player.y, '#ffd97a', 14);
    sound.key();
  }
  if (level.flasks.has(here)) {
    level.flasks.delete(here);
    level.oil = Math.min(OIL_MAX, level.oil + FLASK_OIL_GAIN);
    noteEvent(game, 'oil-flask');
    say(game, 'Lantern oil — the flame steadies.', 2.2);
    addFloater(game, game.player.x, game.player.y, `+${FLASK_OIL_GAIN} oil`, '#ffb45e');
    burst(game, game.player.x, game.player.y, '#ffb45e', 12);
    sound.flask();
  }
  if (level.thorns.has(here)) {
    level.thorns.delete(here);
    level.thornHits += 1;
    level.oil = Math.max(0, level.oil - THORN_OIL_COST);
    noteEvent(game, 'thorn-sting');
    say(game, 'Thorns! The lantern sputters as you pull free.', 2.4);
    addFloater(game, game.player.x, game.player.y, `-${THORN_OIL_COST} oil`, '#ff8f7a');
    burst(game, game.player.x, game.player.y, '#c94f6d', 10);
    sound.thorn();
  }
  if (here === level.exit) {
    finishLevel(game, sound);
  }
}

export function finishLevel(game, sound) {
  const level = game.level;
  const underPar = level.time <= level.config.par;
  const oilKept = level.oil >= 35;
  const stars = 1 + (underPar ? 1 : 0) + (oilKept ? 1 : 0);
  game.levelResult = {
    stars,
    underPar,
    oilKept,
    time: level.time,
    steps: level.steps,
    oil: Math.round(level.oil),
  };
  game.totals.time += level.time;
  game.totals.steps += level.steps;
  game.totals.stars += stars;
  game.message = '';
  const exitCell = level.grid.cells[level.exit];
  burst(game, exitCell.x, exitCell.y, '#b8fff2', 42);
  burst(game, exitCell.x, exitCell.y, '#ffd97a', 26);
  sound.finish();
  noteEvent(game, game.levelIndex === LEVELS.length - 1 ? 'run-finished' : 'level-finished');
  game.screen = game.levelIndex === LEVELS.length - 1 ? 'finished' : 'levelComplete';
}

export function dropChalk(game, x, y, sound) {
  const level = game.level;
  const index = cellIndex(level.grid, x, y);
  if (level.chalkMarks.has(index)) {
    level.chalkMarks.delete(index);
    say(game, 'Chalk mark rubbed away.', 1.4);
    return true;
  }
  if (level.chalkLeft <= 0) {
    say(game, 'No chalk left in the pouch.', 1.8);
    sound.bump();
    return false;
  }
  level.chalkLeft -= 1;
  level.chalkMarks.add(index);
  noteEvent(game, 'chalk-mark');
  sound.chalk();
  return true;
}

// A pulse of the compass needle: the way to the light gate glows for a few
// seconds, paid for in lantern oil.
export function compassPulse(game, sound) {
  const level = game.level;
  if (game.clock < game.compassReadyAt) return false;
  if (level.oil <= COMPASS_OIL_COST + 2) {
    say(game, 'Too little oil to spare for the compass.', 2);
    sound.bump();
    return false;
  }
  level.oil -= COMPASS_OIL_COST;
  level.compassUses += 1;
  game.compassUntil = game.clock + 2.8;
  game.compassReadyAt = game.clock + 4;
  noteEvent(game, 'compass-pulse');
  say(game, 'The needle trembles toward the light gate…', 2);
  sound.compass();
  return true;
}

export function objectiveText(game) {
  const level = game.level;
  if (!level) return '';
  const closed = level.gates.filter((gate) => !gate.open).length;
  if (closed > 0 && level.keysHeld === 0 && level.keys.size > 0) {
    return 'Find a brass key for the ivy gate.';
  }
  if (closed > 0 && level.keysHeld > 0) {
    return 'Carry the brass key to the ivy gate.';
  }
  return 'Follow the beacon to the light gate.';
}

export function addFloater(game, cellX, cellY, text, colour) {
  game.floaters.push({ cellX, cellY, text, colour, born: game.clock });
}

export function burst(game, cellX, cellY, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 1.8;
    game.particles.push({
      cellX, cellY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.7,
      colour,
      born: game.clock,
      life: 0.7 + Math.random() * 0.7,
      size: 2 + Math.random() * 3,
    });
  }
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
