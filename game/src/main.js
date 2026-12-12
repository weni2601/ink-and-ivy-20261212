// Ink & Ivy — bootstrap and game loop. Wires input, rules, sound and
// drawing together; movement is a quick tween between cells with the next
// turn buffered, so walking the hedges feels immediate.

import { createAutopilot, autopilotTick } from './autopilot.js';
import { createSound } from './audio.js';
import { drawBackdrop, drawMazeScene } from './draw-maze.js';
import { drawPanel, drawTopBar } from './draw-panel.js';
import { drawScreenOverlay } from './draw-screens.js';
import { createInput } from './input.js';
import { DIRS } from './maze.js';
import { hashSeed } from './rng.js';
import { mazeGeometry } from './render-utils.js';
import {
  arriveOnCell, compassPulse, createGame, dropChalk, noteEvent, planStep,
  say, startLevel, startRun,
} from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const demoParam = params.get('demo');
const seedParam = params.get('seed');
const seed = demoParam !== null
  ? hashSeed(demoParam)
  : seedParam !== null
    ? hashSeed(seedParam)
    : (Date.now() % 2147483647) >>> 0;
const demoSpeed = Math.max(0.25, Math.min(8, Number(params.get('speed')) || 1));

const game = createGame(seed, demoParam !== null);
game.level = game.titlePreview;
{
  const startCell = game.level.grid.cells[game.level.start];
  game.player.x = startCell.x;
  game.player.y = startCell.y;
  game.player.drawX = startCell.x;
  game.player.drawY = startCell.y;
  game.level.explored.add(game.level.start);
}

const sound = createSound();
const pilot = createAutopilot();
const STEP_SECONDS = game.demo ? 0.155 / demoSpeed : 0.128;

function tryStep(dirName) {
  if (game.screen !== 'playing' || game.move) return false;
  game.player.facing = dirName;
  const plan = planStep(game, dirName);
  if (!plan.ok) {
    game.bump = { dir: dirName, t: 0 };
    if (plan.reason === 'locked') {
      say(game, 'Locked ivy. It needs a brass key.', 2);
      sound.locked();
      noteEvent(game, 'locked-gate');
    } else {
      sound.bump();
    }
    return false;
  }
  if (plan.openedGate) sound.gate();
  game.move = {
    fromX: game.player.x,
    fromY: game.player.y,
    toX: plan.toX,
    toY: plan.toY,
    t: 0,
    duration: STEP_SECONDS,
  };
  game.player.x = plan.toX;
  game.player.y = plan.toY;
  sound.step();
  return true;
}

function confirm() {
  if (game.screen === 'title') {
    startRun(game);
  } else if (game.screen === 'levelComplete') {
    startLevel(game, game.levelIndex + 1);
  } else if (game.screen === 'finished') {
    game.seed = (game.seed + 1013904223) >>> 0;
    startRun(game);
  } else if (game.screen === 'failed') {
    startLevel(game, game.levelIndex);
  } else if (game.screen === 'paused') {
    game.screen = 'playing';
  }
}

const actions = {
  step: tryStep,
  confirm,
  compass() {
    if (game.screen === 'playing') compassPulse(game, sound);
  },
  chalkHere() {
    if (game.screen === 'playing') dropChalk(game, game.player.x, game.player.y, sound);
  },
};

function handleClick(x, y) {
  for (const button of game.buttons) {
    if (x >= button.x && x <= button.x + button.width &&
        y >= button.y && y <= button.y + button.height) {
      if (button.id === 'compass') actions.compass();
      else if (button.id === 'chalk') actions.chalkHere();
      else confirm();
      return;
    }
  }
  if (game.screen !== 'playing') return;
  const geo = mazeGeometry(game.level.grid);
  const cellX = Math.floor((x - geo.originX) / geo.cell);
  const cellY = Math.floor((y - geo.originY) / geo.cell);
  const { grid } = game.level;
  if (cellX < 0 || cellY < 0 || cellX >= grid.width || cellY >= grid.height) return;
  const dx = cellX - game.player.x;
  const dy = cellY - game.player.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    // Clicking a neighbouring corridor walks into it.
    const dirName = Object.keys(DIRS).find(
      (name) => DIRS[name].dx === dx && DIRS[name].dy === dy,
    );
    tryStep(dirName);
  } else {
    // Clicking farther marks that junction in chalk on the stones.
    dropChalk(game, cellX, cellY, sound);
  }
}

const input = createInput(canvas, {
  anyGesture: () => sound.unlock(),
  compass: actions.compass,
  chalkHere: actions.chalkHere,
  confirm,
  pause() {
    if (game.screen === 'playing') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'playing';
  },
  restart() {
    if (game.screen === 'playing' || game.screen === 'paused') {
      startLevel(game, game.levelIndex);
    }
  },
  click: handleClick,
});

function update(dt) {
  game.clock += dt;

  for (const gate of game.level.gates) {
    if (gate.open && gate.openAnim < 1) {
      gate.openAnim = Math.min(1, gate.openAnim + dt * 1.8);
    }
  }
  game.particles = game.particles.filter((p) => game.clock - p.born < p.life);
  game.floaters = game.floaters.filter((f) => game.clock - f.born < 1.5);

  if (game.bump) {
    game.bump.t += dt * 6;
    if (game.bump.t >= 1) game.bump = null;
  }

  if (game.screen !== 'playing') {
    game.player.drawX = game.player.x;
    game.player.drawY = game.player.y;
    if (game.demo) autopilotTick(game, pilot, actions);
    return;
  }

  const level = game.level;
  level.time += dt;
  level.oil = Math.max(0, level.oil - level.config.oilDrain * dt);
  if (level.oil <= 0) {
    game.screen = 'failed';
    noteEvent(game, 'oil-empty');
    sound.fail();
    return;
  }

  if (game.move) {
    const move = game.move;
    move.t += dt / move.duration;
    const t = Math.min(1, move.t);
    const eased = t * t * (3 - 2 * t);
    game.player.drawX = move.fromX + (move.toX - move.fromX) * eased;
    game.player.drawY = move.fromY + (move.toY - move.fromY) * eased;
    if (move.t >= 1) {
      game.move = null;
      game.player.drawX = game.player.x;
      game.player.drawY = game.player.y;
      arriveOnCell(game, sound);
    }
  } else {
    game.player.drawX = game.player.x;
    game.player.drawY = game.player.y;
    if (game.bump) {
      const dir = DIRS[game.bump.dir];
      const push = Math.sin(Math.min(1, game.bump.t) * Math.PI) * 0.16;
      game.player.drawX += dir.dx * push;
      game.player.drawY += dir.dy * push;
    }
    if (game.demo) {
      autopilotTick(game, pilot, actions);
    } else {
      const wanted = input.wantedDir(performance.now());
      if (wanted && tryStep(wanted)) input.consumeBuffer();
    }
  }
  if (game.demo && game.screen !== 'playing') {
    autopilotTick(game, pilot, actions);
  }
}

function draw() {
  game.buttons = [];
  drawBackdrop(ctx, game);
  drawMazeScene(ctx, game);
  drawPanel(ctx, game);
  drawTopBar(ctx, game);
  drawScreenOverlay(ctx, game);
}

let lastTimestamp = performance.now();
let statusClock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  draw();
  if (now - statusClock > 1000) {
    statusClock = now;
    const level = game.level;
    statusLine.textContent =
      `Level ${game.levelIndex + 1}, ${level.steps} steps, ` +
      `${Math.ceil(level.oil)} lantern oil, ${level.keysHeld} brass keys.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small read-only snapshot for the demo driver and playtests: where the
// cartographer is, how much map is inked, and the latest notable event.
window.__inkIvy = () => ({
  screen: game.screen,
  level: game.levelIndex + 1,
  explored: game.level.explored.size,
  cells: game.level.grid.cells.length,
  steps: game.level.steps,
  totalSteps: game.totals.steps + game.level.steps,
  time: Math.round(game.level.time * 10) / 10,
  oil: Math.round(game.level.oil),
  keysHeld: game.level.keysHeld,
  player: { x: game.player.x, y: game.player.y },
  lastEvent: game.lastEvent,
  eventCount: game.eventCount,
  stars: game.totals.stars,
});
