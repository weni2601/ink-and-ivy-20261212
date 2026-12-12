// The demo cartographer. With ?demo=<seed> in the address it walks the
// garden by itself at a watchable pace, using the same key-and-gate route
// finder that proves each level can be finished. It also shows off the
// tools: a chalk mark at the odd junction, one compass pulse per level.

import { cellDegree, closedGateEdges, findRoute } from './maze.js';
import { playerIndex } from './state.js';

export function createAutopilot() {
  return {
    waitUntil: 0,
    stepsThisLevel: 0,
    chalkDropped: 0,
    compassUsed: false,
    seenLevel: -1,
  };
}

export function autopilotTick(game, pilot, actions) {
  if (game.clock < pilot.waitUntil) return;

  if (game.screen === 'title') {
    pilot.waitUntil = game.clock + 0.7;
    actions.confirm();
    return;
  }
  if (game.screen === 'levelComplete') {
    pilot.waitUntil = game.clock + 1.7;
    actions.confirm();
    return;
  }
  if (game.screen === 'failed') {
    pilot.waitUntil = game.clock + 1.2;
    actions.confirm();
    return;
  }
  if (game.screen !== 'playing' || game.move) return;

  if (pilot.seenLevel !== game.levelIndex) {
    pilot.seenLevel = game.levelIndex;
    pilot.stepsThisLevel = 0;
    pilot.chalkDropped = 0;
    pilot.compassUsed = false;
  }

  const level = game.level;
  const exploredShare = level.explored.size / level.grid.cells.length;
  if (!pilot.compassUsed && exploredShare > 0.3) {
    pilot.compassUsed = true;
    actions.compass();
    pilot.waitUntil = game.clock + 0.55;
    return;
  }

  const here = playerIndex(game);
  if (
    pilot.chalkDropped < 3 &&
    pilot.stepsThisLevel > 6 &&
    pilot.stepsThisLevel % 13 === 0 &&
    cellDegree(level.grid, here) >= 3 &&
    !level.chalkMarks.has(here)
  ) {
    pilot.chalkDropped += 1;
    actions.chalkHere();
    pilot.waitUntil = game.clock + 0.3;
    return;
  }

  const route = findRoute(level.grid, here, level.exit, {
    keyCells: [...level.keys],
    gateEdges: closedGateEdges(level),
    keysHeld: level.keysHeld,
  });
  if (!route || route.length === 0) return;
  pilot.stepsThisLevel += 1;
  actions.step(route[0]);
}
