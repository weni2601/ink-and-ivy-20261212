// Seeded pseudo-random numbers, so every maze is reproducible from its seed.
// A mulberry32 generator: tiny, fast, and good enough for garden hedges.

export function createRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  // Turn a word like "demo" or a number typed into the URL into a uint32.
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randInt(rng, low, high) {
  // Inclusive on both ends.
  return low + Math.floor(rng() * (high - low + 1));
}

export function pickRandom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function shuffled(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// A stable 0..1 value per cell coordinate, for speckles and stone cracks that
// must not shimmer between frames.
export function cellNoise(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
