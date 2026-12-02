// main.js — THREADWORDS itself: the round, the scoring, the timer.
// Rules in one place: trace touching letters, submit real words, every
// accepted word leaves a coloured thread, and crossing an old thread ties
// a knot that doubles the word. Reach 150 points in 120 seconds to win.

import { GRID_SIZE, MIN_WORD, ROUND_SECONDS, TARGET_SCORE, LETTER_POINTS, LENGTH_BONUS, GOLDEN_MULTIPLIER, KNOT_MULTIPLIER } from './config.js';
import { WORD_SET } from './words.js';
import { dealBoard, cellsTouch, findWordPath } from './grid.js';
import { bindBoardInput } from './input.js';
import * as render from './render.js';
import * as sound from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const urlSeed = Number(params.get('seed'));

const game = {
  phase: 'start', // 'start' | 'playing' | 'over'
  letters: [],
  goldenLetter: 'E',
  threads: [], // { word, path, color, points, knots, golden }
  threadedCells: new Set(),
  found: [], // { word, points, knots, golden }
  foundWords: new Set(),
  score: 0,
  knots: 0,
  attempts: 0,
  accepted: 0,
  selection: [],
  timeLeft: ROUND_SECONDS,
  roundSeconds: ROUND_SECONDS,
  seed: 0,
  startedAt: 0,
  pausedMs: 0,
  pauseStartedAt: 0,
  timerId: 0,
};

// ---- scoring ---------------------------------------------------------------

function letterScore(letter) {
  return LETTER_POINTS[letter] ?? 1;
}

// Points for a word, and the story of how they were earned (for the toast).
export function scoreWord(word, path) {
  const letters = word.split('');
  const base = letters.reduce((sum, ch) => sum + letterScore(ch), 0);
  const lengthBonus = LENGTH_BONUS[word.length] ?? 14;
  const knotCells = path.filter((cell) => game.threadedCells.has(cell));
  const knots = new Set(knotCells).size;
  const golden = letters.includes(game.goldenLetter);
  let points = base + lengthBonus;
  points *= Math.pow(KNOT_MULTIPLIER, knots);
  if (golden) points *= GOLDEN_MULTIPLIER;
  return { points, base, lengthBonus, knots, golden };
}

function scoreBreakdown(word, result) {
  const parts = [`letters ${result.base}`, `length +${result.lengthBonus}`];
  if (result.knots > 0) parts.push(`${result.knots} knot${result.knots > 1 ? 's' : ''} ×${Math.pow(KNOT_MULTIPLIER, result.knots)}`);
  if (result.golden) parts.push(`golden ${game.goldenLetter} ×${GOLDEN_MULTIPLIER}`);
  return `<b>${word} +${result.points}</b> <span class="toast-detail">${parts.join(' · ')}</span>`;
}

// ---- round lifecycle -------------------------------------------------------

function newBoard(seed) {
  const dealt = dealBoard(seed);
  game.letters = dealt.letters;
  game.placedWords = dealt.placed;
  game.seed = seed;
  // The golden letter is a letter actually on this board, so it is always reachable.
  game.goldenLetter = dealt.letters[Math.floor(dealt.rng() * dealt.letters.length)];
  game.threads = [];
  game.threadedCells = new Set();
  game.found = [];
  game.foundWords = new Set();
  game.score = 0;
  game.knots = 0;
  game.attempts = 0;
  game.accepted = 0;
  game.selection = [];
  game.timeLeft = ROUND_SECONDS;
  game.pausedMs = 0;
  game.pauseStartedAt = 0;
  game.tickPlayed = false;
  render.buildBoard(game.letters, game.goldenLetter);
  refresh();
}

function refresh() {
  render.paintSelection(game);
  render.paintThreads(game);
  render.refreshHud(game);
}

function startRound() {
  stopTimer();
  game.phase = 'playing';
  game.startedAt = Date.now();
  game.pausedMs = 0;
  render.showScreen('play');
  refresh();
  game.timerId = window.setInterval(tickTimer, 100);
}

function stopTimer() {
  if (game.timerId) { window.clearInterval(game.timerId); game.timerId = 0; }
}

function tickTimer() {
  if (game.phase !== 'playing') return;
  const elapsed = (Date.now() - game.startedAt - game.pausedMs) / 1000;
  game.timeLeft = Math.max(0, ROUND_SECONDS - elapsed);
  if (game.timeLeft <= 10.5 && game.timeLeft > 10 && !game.tickPlayed) {
    game.tickPlayed = true;
    sound.playTick();
  }
  if (game.timeLeft <= 0) {
    endRound(game.score >= TARGET_SCORE);
    return;
  }
  render.refreshHud(game);
}

function endRound(won) {
  stopTimer();
  game.phase = 'over';
  game.selection = [];
  game.timeLeft = 0;
  const best = game.found.reduce((top, entry) => (entry.points > top.points ? entry : top), { word: '', points: 0 });
  const accuracy = game.attempts === 0 ? 100 : Math.round((game.accepted / game.attempts) * 100);
  refresh();
  if (won) sound.playWin(); else sound.playLose();
  render.showScreen('end', {
    won,
    score: game.score,
    target: TARGET_SCORE,
    words: game.found.length,
    bestWord: best.word,
    bestPoints: best.points,
    knots: game.knots,
    accuracy,
  });
}

// ---- moves -----------------------------------------------------------------

function currentWord() {
  return game.selection.map((i) => game.letters[i]).join('');
}

function tapCell(index) {
  if (game.phase !== 'playing' || render.isHelpOpen()) return;
  const last = game.selection[game.selection.length - 1];
  if (game.selection.length === 0) {
    game.selection = [index];
  } else if (index === last) {
    game.selection.pop(); // tapping the last letter undoes it
  } else if (!game.selection.includes(index) && cellsTouch(last, index)) {
    game.selection.push(index);
  } else {
    game.selection = [index]; // a fresh trace starts here
  }
  sound.playPick();
  refresh();
}

function extendPath(index) {
  if (game.phase !== 'playing' || render.isHelpOpen()) return;
  const last = game.selection[game.selection.length - 1];
  if (last === undefined) return;
  if (game.selection.includes(index)) return;
  if (!cellsTouch(last, index)) return;
  game.selection.push(index);
  sound.playPick();
  refresh();
}

function submitWord() {
  if (game.phase !== 'playing' || render.isHelpOpen()) return;
  const word = currentWord();
  if (word.length < MIN_WORD) {
    render.toast('Too short — weave at least 3 letters.', 'error');
    return;
  }
  game.attempts += 1;
  if (!WORD_SET.has(word.toLowerCase())) {
    render.toast(`<b>${word}</b> — not a word.`, 'error');
    render.shakeBoard();
    sound.playReject();
    render.refreshHud(game);
    return;
  }
  if (game.foundWords.has(word)) {
    render.toast(`<b>${word}</b> already woven — find a fresh one.`, 'error');
    sound.playReject();
    render.refreshHud(game);
    return;
  }
  const result = scoreWord(word, game.selection);
  const thread = {
    word,
    path: [...game.selection],
    color: render.threadColorFor(game.threads.length),
    points: result.points,
    knots: result.knots,
    golden: result.golden,
  };
  game.threads.push(thread);
  thread.path.forEach((cell) => game.threadedCells.add(cell));
  game.found.push({ word, points: result.points, knots: result.knots, golden: result.golden });
  game.foundWords.add(word);
  game.score += result.points;
  game.knots += result.knots;
  game.accepted += 1;
  game.selection = [];
  render.toast(scoreBreakdown(word, result), result.knots > 0 || result.golden ? 'gold' : 'good');
  sound.playAccept(result.knots);
  if (result.golden) sound.playGolden();
  refresh();
  if (game.score >= TARGET_SCORE) endRound(true);
}

// Play a word by spelling it on the board, the way a player would.
// Used by the screenshot stager; returns false when the board cannot spell it.
export function playWord(word) {
  const path = findWordPath(game.letters, word, game.threadedCells);
  if (!path) return false;
  game.selection = path;
  submitWord();
  return true;
}

function clearSelection() {
  if (game.phase !== 'playing') return;
  game.selection = [];
  refresh();
}

function undoLetter() {
  if (game.phase !== 'playing') return;
  game.selection.pop();
  refresh();
}

function restartRound() {
  if (game.phase === 'start') return;
  stopTimer();
  newBoard((Math.random() * 2147483647) | 0);
  startRound();
}

function toggleMute() {
  const muted = sound.setMuted(!sound.isMuted());
  render.setSoundButton(muted);
}

function toggleHelp() {
  if (game.phase === 'start') return;
  const opening = !render.isHelpOpen();
  if (game.phase === 'playing') {
    if (opening) {
      game.pauseStartedAt = Date.now();
    } else if (game.pauseStartedAt) {
      game.pausedMs += Date.now() - game.pauseStartedAt;
      game.pauseStartedAt = 0;
    }
  }
  render.setHelp(opening);
}

// ---- wiring ----------------------------------------------------------------

function wireButtons() {
  $('start-btn').addEventListener('click', () => { sound.playPick(); startRound(); });
  $('play-again-btn').addEventListener('click', () => { newBoard((Math.random() * 2147483647) | 0); startRound(); });
  $('submit-btn').addEventListener('click', submitWord);
  $('clear-btn').addEventListener('click', clearSelection);
  $('sound-btn').addEventListener('click', toggleMute);
  $('help-btn').addEventListener('click', toggleHelp);
  $('help-close-btn').addEventListener('click', toggleHelp);
  $('restart-btn').addEventListener('click', restartRound);
  window.addEventListener('resize', () => { render.sizeSvg(); render.paintThreads(game); });
}

function $(id) {
  return document.getElementById(id);
}

// ---- boot ------------------------------------------------------------------

function boot() {
  const seed = Number.isFinite(urlSeed) && urlSeed !== 0 ? urlSeed : (Date.now() % 2147483647);
  newBoard(seed);
  wireButtons();
  bindBoardInput($('board'), {
    tapCell,
    extendPath,
    endPath: () => {},
    submit: submitWord,
    cancel: () => {
      if (render.isHelpOpen()) toggleHelp();
      else clearSelection();
    },
    undo: undoLetter,
    restart: restartRound,
    toggleMute,
    toggleHelp,
  });
  render.setSoundButton(sound.isMuted());
  render.showScreen('start');
  // A ?shot= URL stages one fixed moment of the game for screenshots.
  if (params.get('shot')) {
    stageShot(params.get('shot'), game, {
      startRound,
      playWord,
      endRound,
      refresh,
      setSelection: (path) => { game.selection = path; refresh(); },
      setTimeLeft: (seconds) => {
        game.startedAt = Date.now() - (ROUND_SECONDS - seconds) * 1000;
        game.pausedMs = 0;
        game.timeLeft = seconds;
        render.refreshHud(game);
      },
    });
  }
}

document.addEventListener('DOMContentLoaded', boot);
