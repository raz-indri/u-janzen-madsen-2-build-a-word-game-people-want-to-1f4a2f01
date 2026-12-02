// grid.js — builds the 6x6 letter board and answers questions about it.
// A board is always playable: several real words are woven onto it first
// along touching-letter walks, and only the leftover cells get random letters.

import { GRID_SIZE, PLACED_WORDS } from './config.js';
import { PLAYABLE_WORDS } from './words.js';

// Small seeded random generator, so a ?seed= URL always deals the same board.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Letters weighted the way they appear in English, for the filler cells.
const FILLER_BAG = 'EEEEEEEEAAAAIIIIOOOOONNNRRRTTTLLLSSSUUUDDGBCMPFHVWYKJXQZ';

export function indexToRowCol(index) {
  return { row: Math.floor(index / GRID_SIZE), col: index % GRID_SIZE };
}

export function rowColToIndex(row, col) {
  return row * GRID_SIZE + col;
}

export function insideBoard(row, col) {
  return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

// Every cell touching (row, col), diagonals included.
export function neighboursOf(index) {
  const { row, col } = indexToRowCol(index);
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      if (insideBoard(row + dr, col + dc)) out.push(rowColToIndex(row + dr, col + dc));
    }
  }
  return out;
}

export function cellsTouch(a, b) {
  return neighboursOf(a).includes(b);
}

// A random walk of `length` cells where each step touches the last one.
function randomWalk(rng, length, start) {
  const path = [start];
  while (path.length < length) {
    const last = path[path.length - 1];
    const options = neighboursOf(last).filter((n) => !path.includes(n));
    if (options.length === 0) return null;
    path.push(options[Math.floor(rng() * options.length)]);
  }
  return path;
}

// Lay `word` onto `letters` along a fresh walk. Returns the path, or null
// when no walk fits (the caller then tries another word or another start).
function placeWord(letters, word, rng) {
  const upper = word.toUpperCase();
  for (let attempt = 0; attempt < 40; attempt++) {
    const start = Math.floor(rng() * GRID_SIZE * GRID_SIZE);
    const path = randomWalk(rng, upper.length, start);
    if (!path) continue;
    // A placed word may share a cell with an earlier word only when the
    // letters agree there; otherwise the two words would fight over it.
    let fits = true;
    for (let i = 0; i < upper.length; i++) {
      const at = letters[path[i]];
      if (at !== null && at !== upper[i]) { fits = false; break; }
    }
    if (!fits) continue;
    for (let i = 0; i < upper.length; i++) letters[path[i]] = upper[i];
    return path;
  }
  return null;
}

// Deal a fresh board: weave real words in, then fill the gaps.
export function dealBoard(seed) {
  const rng = mulberry32(seed);
  const letters = new Array(GRID_SIZE * GRID_SIZE).fill(null);
  const placed = [];
  const pool = [...PLAYABLE_WORDS].filter((w) => w.length >= 4 && w.length <= 6);
  // Shuffle the pool with the seeded rng so the board varies by seed.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  let placedCount = 0;
  for (const word of pool) {
    if (placedCount >= PLACED_WORDS) break;
    const path = placeWord(letters, word, rng);
    if (path) { placed.push({ word: word.toUpperCase(), path }); placedCount++; }
  }
  for (let i = 0; i < letters.length; i++) {
    if (letters[i] === null) {
      letters[i] = FILLER_BAG[Math.floor(rng() * FILLER_BAG.length)];
    }
  }
  return { letters, placed, rng };
}

// Find a touching-letter path spelling `word` on this board, if one exists.
// Prefers paths that cross cells already threaded (for knot-rich screenshots
// and for the hint the play shot uses). Depth-first, deterministic order.
export function findWordPath(letters, word, threaded = new Set()) {
  const upper = word.toUpperCase();
  const first = upper[0];
  const starts = [];
  for (let i = 0; i < letters.length; i++) if (letters[i] === first) starts.push(i);
  let best = null;
  let bestKnots = -1;
  const walk = (path) => {
    const depth = path.length;
    if (depth === upper.length) {
      const knots = path.filter((c) => threaded.has(c)).length;
      if (knots > bestKnots) { bestKnots = knots; best = [...path]; }
      return;
    }
    const last = path[depth - 1];
    for (const n of neighboursOf(last)) {
      if (path.includes(n)) continue;
      if (letters[n] !== upper[depth]) continue;
      path.push(n);
      walk(path);
      path.pop();
      if (bestKnots === upper.length) return; // cannot do better
    }
  };
  for (const s of starts) {
    walk([s]);
    if (bestKnots === upper.length) break;
  }
  return best;
}

// Every word in the list that the board can actually spell, in list order.
export function findableWords(letters, wordList) {
  const found = [];
  for (const word of wordList) {
    if (findWordPath(letters, word)) found.push(word.toUpperCase());
  }
  return found;
}
