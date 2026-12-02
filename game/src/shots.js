// shots.js — stages one fixed moment of the game for screenshots.
// ?shot=howto shows the start screen with the rules; ?shot=play shows a
// round in progress (threads, a knot, the golden letter, a live trace);
// ?shot=end shows the finished round. Every staged moment is produced by
// playing the real game logic, never by faking the DOM.

import { TARGET_SCORE } from './config.js';
import { findWordPath } from './grid.js';

// Play placed words until the score passes `atLeast`, preferring words
// whose path crosses threads already on the board (those tie knots).
function weaveUntil(api, game, atLeast, maxWords) {
  let played = 0;
  for (const placed of game.placedWords) {
    if (played >= maxWords) break;
    if (game.score >= atLeast) break;
    if (api.playWord(placed.word)) played++;
  }
  return played;
}

export function stageShot(shot, game, api) {
  if (shot === 'howto') {
    // The start screen already carries the full how-to panel.
    return;
  }
  if (shot === 'play') {
    api.startRound();
    weaveUntil(api, game, 40, 3);
    // Leave a live trace on the board: the first three letters of the
    // next placed word, so the shot shows a word mid-weave.
    const next = game.placedWords.find((p) => !game.foundWords.has(p.word));
    if (next) {
      const path = findWordPath(game.letters, next.word, game.threadedCells);
      if (path && path.length >= 3) api.setSelection(path.slice(0, 3));
    }
    api.setTimeLeft(87);
    return;
  }
  if (shot === 'end') {
    api.startRound();
    weaveUntil(api, game, TARGET_SCORE, 12);
    api.endRound(game.score >= TARGET_SCORE);
  }
}
