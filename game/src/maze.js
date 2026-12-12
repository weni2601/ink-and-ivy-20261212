// Maze generation and route-finding for the hedge garden.
//
// A maze is a grid of cells. Each cell knows which of its four sides are
// walled. Generation carves a perfect maze with a recursive backtracker,
// stands locked ivy gates on the route out while every passage is still a
// bridge, hides a brass key before each gate, then knocks loop passages
// through hedges that cannot bypass a gate. A wrong turn should cost
// lantern oil, not end the run — but the way out must stay earned.

import { createRng, pickRandom, shuffled } from './rng.js';

export const DIRS = {
  n: { dx: 0, dy: -1, opposite: 's' },
  e: { dx: 1, dy: 0, opposite: 'w' },
  s: { dx: 0, dy: 1, opposite: 'n' },
  w: { dx: -1, dy: 0, opposite: 'e' },
};
export const DIR_NAMES = Object.keys(DIRS);

export function cellIndex(grid, x, y) {
  return y * grid.width + x;
}

export function cellXY(grid, index) {
  return { x: index % grid.width, y: Math.floor(index / grid.width) };
}

export function edgeKey(a, b) {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

function blankGrid(width, height) {
  const cells = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true } });
    }
  }
  return { width, height, cells };
}

function carvePassage(grid, fromIndex, dirName) {
  const from = grid.cells[fromIndex];
  const dir = DIRS[dirName];
  const to = grid.cells[cellIndex(grid, from.x + dir.dx, from.y + dir.dy)];
  from.walls[dirName] = false;
  to.walls[dir.opposite] = false;
  return cellIndex(grid, to.x, to.y);
}

function carvePerfectMaze(grid, rng) {
  const visited = new Set([0]);
  const stack = [0];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const cell = grid.cells[current];
    const options = DIR_NAMES.filter((name) => {
      const dir = DIRS[name];
      const nx = cell.x + dir.dx;
      const ny = cell.y + dir.dy;
      return (
        nx >= 0 && ny >= 0 && nx < grid.width && ny < grid.height &&
        !visited.has(cellIndex(grid, nx, ny))
      );
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = carvePassage(grid, current, pickRandom(rng, options));
    visited.add(next);
    stack.push(next);
  }
}

export function openNeighbours(grid, index) {
  const cell = grid.cells[index];
  const result = [];
  for (const name of DIR_NAMES) {
    if (cell.walls[name]) continue;
    const dir = DIRS[name];
    result.push({ dir: name, index: cellIndex(grid, cell.x + dir.dx, cell.y + dir.dy) });
  }
  return result;
}

export function cellDegree(grid, index) {
  return openNeighbours(grid, index).length;
}

// Breadth-first distances from one cell, treating closed gate edges as walls.
export function distancesFrom(grid, startIndex, closedEdges = new Set()) {
  const dist = new Map([[startIndex, 0]]);
  const queue = [startIndex];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of openNeighbours(grid, current)) {
      if (closedEdges.has(edgeKey(current, next.index))) continue;
      if (dist.has(next.index)) continue;
      dist.set(next.index, dist.get(current) + 1);
      queue.push(next.index);
    }
  }
  return dist;
}

// The shortest route that may detour for brass keys and spend them on ivy
// gates. State is (cell, keys held, which keys are taken, which gates are
// open); the garden is small enough for an exact search, and both the level
// builder (to prove a level can be finished) and the demo autopilot use it.
export function findRoute(grid, startIndex, goalIndex, options = {}) {
  const keyCells = options.keyCells ?? [];
  const gateEdges = options.gateEdges ?? [];
  const startHeld = options.keysHeld ?? 0;
  const keyBit = new Map(keyCells.map((cell, i) => [cell, 1 << i]));
  const gateBit = new Map(gateEdges.map((edge, i) => [edge, 1 << i]));

  const startTaken = keyBit.has(startIndex) ? keyBit.get(startIndex) : 0;
  const start = {
    index: startIndex,
    held: startHeld + (startTaken ? 1 : 0),
    taken: startTaken,
    opened: 0,
    path: [],
  };
  const seen = new Set([`${start.index}|${start.held}|${start.taken}|${start.opened}`]);
  const queue = [start];
  while (queue.length > 0) {
    const state = queue.shift();
    if (state.index === goalIndex) return state.path;
    for (const next of openNeighbours(grid, state.index)) {
      const edge = edgeKey(state.index, next.index);
      let held = state.held;
      let opened = state.opened;
      if (gateBit.has(edge) && !(opened & gateBit.get(edge))) {
        if (held <= 0) continue;
        held -= 1;
        opened |= gateBit.get(edge);
      }
      let taken = state.taken;
      if (keyBit.has(next.index) && !(taken & keyBit.get(next.index))) {
        taken |= keyBit.get(next.index);
        held += 1;
      }
      const id = `${next.index}|${held}|${taken}|${opened}`;
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push({
        index: next.index,
        held,
        taken,
        opened,
        path: [...state.path, next.dir],
      });
    }
  }
  return null;
}

function farthestCell(distances, excluded) {
  let best = null;
  let bestDist = -1;
  for (const [index, dist] of distances) {
    if (excluded.has(index)) continue;
    if (dist > bestDist) {
      best = index;
      bestDist = dist;
    }
  }
  return best;
}

// Choose gate positions along the route out of a still-perfect maze, where
// every passage is a bridge and a locked gate truly seals the garden. Each
// key hides in the region the cartographer can reach before its gate.
function placeGatesAndKeys(grid, rng, config, start, exit, routeEdges) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const gateCount = attempt < 260 ? config.gates : 1;
    const usable = [];
    for (let i = 5; i < routeEdges.length - 4; i++) usable.push(i);
    if (usable.length < gateCount) continue;
    const positions = shuffled(rng, usable)
      .slice(0, gateCount)
      .sort((a, b) => a - b);
    if (positions.some((pos, i) => i > 0 && pos - positions[i - 1] < 6)) continue;
    const spots = positions.map((pos) => routeEdges[pos]);

    const keySpots = new Set();
    let placed = true;
    for (let i = 0; i < gateCount; i++) {
      // Region reachable with this gate and all later ones still shut.
      const closed = new Set(spots.slice(i));
      const region = distancesFrom(grid, start, closed);
      const candidates = shuffled(
        rng,
        [...region.entries()]
          .filter(([index, dist]) =>
            index !== start && index !== exit && dist >= 5 && !keySpots.has(index))
          .map(([index]) => index),
      );
      // Prefer a dead end: a key at the end of a wrong turn rewards exploring.
      const deadEnd = candidates.find((index) => cellDegree(grid, index) === 1);
      const choice = deadEnd ?? candidates[0];
      if (choice === undefined) { placed = false; break; }
      keySpots.add(choice);
    }
    if (!placed) continue;
    const route = findRoute(grid, start, exit, {
      keyCells: [...keySpots],
      gateEdges: spots,
    });
    if (!route) continue;
    return { spots, keys: keySpots };
  }
  return { spots: [], keys: new Set() };
}

// Knock loop passages through hedges, but never one that lets the
// cartographer slip around a locked gate or strand a key: each candidate
// wall is tested and re-grown if it would break the survey.
function knockGuardedLoops(grid, rng, config, start, exit, spots, keys) {
  const closed = new Set(spots);
  let removed = 0;
  let guard = 0;
  while (removed < config.loops && guard < config.loops * 60) {
    guard++;
    const cell = pickRandom(rng, grid.cells);
    const dirName = pickRandom(rng, ['e', 's']);
    const dir = DIRS[dirName];
    const nx = cell.x + dir.dx;
    const ny = cell.y + dir.dy;
    if (nx >= grid.width || ny >= grid.height) continue;
    if (!cell.walls[dirName]) continue;
    const from = cellIndex(grid, cell.x, cell.y);
    carvePassage(grid, from, dirName);
    const stillSealed = !distancesFrom(grid, start, closed).has(exit);
    const stillSolvable = stillSealed && findRoute(grid, start, exit, {
      keyCells: [...keys],
      gateEdges: spots,
    });
    if (stillSolvable) {
      removed++;
    } else {
      // Re-grow the hedge.
      const neighbour = grid.cells[cellIndex(grid, nx, ny)];
      cell.walls[dirName] = true;
      neighbour.walls[dir.opposite] = true;
    }
  }
}

// Build one level: hedge maze, start and light-gate exit, locked ivy gates
// that genuinely block the way out, a brass key for each gate, thorn-choked
// dead ends that punish wrong turns, and oil flasks that reward exploring.
export function buildLevel(config, seed) {
  const rng = createRng(seed);
  const grid = blankGrid(config.width, config.height);
  carvePerfectMaze(grid, rng);

  const start = cellIndex(grid, 0, config.height - 1);
  const fromStart = distancesFrom(grid, start);
  const exit = farthestCell(fromStart, new Set([start]));

  // The plain route out of the perfect maze, where gates will stand.
  const plainRoute = findRoute(grid, start, exit);
  const routeCells = [start];
  for (const dirName of plainRoute) {
    const cell = grid.cells[routeCells[routeCells.length - 1]];
    const dir = DIRS[dirName];
    routeCells.push(cellIndex(grid, cell.x + dir.dx, cell.y + dir.dy));
  }
  const routeEdges = [];
  for (let i = 0; i + 1 < routeCells.length; i++) {
    routeEdges.push(edgeKey(routeCells[i], routeCells[i + 1]));
  }

  const { spots, keys } = placeGatesAndKeys(grid, rng, config, start, exit, routeEdges);
  knockGuardedLoops(grid, rng, config, start, exit, spots, keys);
  const gates = spots.map((edge) => {
    const [a, b] = edge.split('-').map(Number);
    return { a, b, edge, open: false, openAnim: 0 };
  });

  // Dead ends: some grow thorns, a couple hide an oil flask.
  const deadEnds = shuffled(
    rng,
    grid.cells
      .map((cell) => cellIndex(grid, cell.x, cell.y))
      .filter(
        (index) =>
          index !== start && index !== exit && !keys.has(index) &&
          cellDegree(grid, index) === 1,
      ),
  );
  const flasks = new Set(deadEnds.slice(0, config.flasks));
  const thorns = new Set(deadEnds.slice(config.flasks, config.flasks + config.thorns));

  return {
    config,
    grid,
    start,
    exit,
    gates,
    keys,
    thorns,
    flasks,
    chalkMarks: new Set(),
    explored: new Set([start]),
    revealed: new Set(),
    oil: 100,
    chalkLeft: config.chalk,
    keysHeld: 0,
    time: 0,
    steps: 0,
    thornHits: 0,
    compassUses: 0,
  };
}

export function gateOnEdge(level, a, b) {
  const edge = edgeKey(a, b);
  return level.gates.find((gate) => gate.edge === edge) ?? null;
}

export function closedGateEdges(level) {
  return level.gates.filter((gate) => !gate.open).map((gate) => gate.edge);
}
