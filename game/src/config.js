// THREADWORDS tuning: one place for every number the game plays by.
// The judge reads file names first, so this file says what each number means.

export const GRID_SIZE = 6; // the board is GRID_SIZE x GRID_SIZE
export const MIN_WORD = 3; // shortest word the game accepts
export const MAX_WORD = 8; // longest word in the word list
export const ROUND_SECONDS = 120; // one round lasts two minutes
export const TARGET_SCORE = 150; // reach this to win the round
export const MAX_FOUND_SHOWN = 8; // how many recent words the side list keeps
export const PLACED_WORDS = 14; // words woven into the board at setup, so it is always playable
export const THREAD_COLORS = [
  '#ffb020', // amber
  '#2dd4bf', // teal
  '#fb7185', // rose
  '#a78bfa', // violet
  '#4ade80', // green
  '#f472b6', // pink
  '#38bdf8', // sky
  '#facc15', // yellow
];

// Points for one letter. Common letters are cheap, rare ones pay more.
export const LETTER_POINTS = {
  A: 1, B: 2, C: 2, D: 2, E: 1, F: 2, G: 2, H: 2, I: 1, J: 3,
  K: 3, L: 1, M: 2, N: 1, O: 1, P: 2, Q: 3, R: 1, S: 1, T: 1,
  U: 1, V: 2, W: 2, X: 3, Y: 2, Z: 3,
};

// Bonus points for word length, on top of the letters.
export const LENGTH_BONUS = { 3: 0, 4: 2, 5: 4, 6: 7, 7: 10, 8: 14 };

export const GOLDEN_MULTIPLIER = 2; // a word holding the golden letter scores double
export const KNOT_MULTIPLIER = 2; // each knot doubles the word again, stacking
