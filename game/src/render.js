// render.js — everything the player sees: the letter board, the coloured
// threads left behind, the knot markers, the HUD and the three screens.
// It owns no game rules; main.js tells it what to draw.

import { GRID_SIZE, THREAD_COLORS, TARGET_SCORE } from './config.js';
import { indexToRowCol } from './grid.js';

const $ = (id) => document.getElementById(id);
const SVG_NS = 'http://www.w3.org/2000/svg';

let boardEl = null;
let svgEl = null;
let cellEls = [];
let toastTimer = null;

// Centre of a cell, in pixels relative to the board wrapper (for the SVG).
function cellCentre(index) {
  const wrap = $('board-wrap').getBoundingClientRect();
  const rect = cellEls[index].getBoundingClientRect();
  return {
    x: rect.left - wrap.left + rect.width / 2,
    y: rect.top - wrap.top + rect.height / 2,
  };
}

function svgLine(points, color, width, dashed) {
  const line = document.createElementNS(SVG_NS, 'polyline');
  line.setAttribute('points', points.map((p) => `${p.x},${p.y}`).join(' '));
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', color);
  line.setAttribute('stroke-width', width);
  line.setAttribute('stroke-linecap', 'round');
  line.setAttribute('stroke-linejoin', 'round');
  line.setAttribute('opacity', '0.9');
  if (dashed) line.setAttribute('stroke-dasharray', '10 7');
  return line;
}

function svgKnot(point, label) {
  const group = document.createElementNS(SVG_NS, 'g');
  const outer = document.createElementNS(SVG_NS, 'circle');
  outer.setAttribute('cx', point.x);
  outer.setAttribute('cy', point.y);
  outer.setAttribute('r', '13');
  outer.setAttribute('fill', '#ffd34d');
  outer.setAttribute('stroke', '#7a5200');
  outer.setAttribute('stroke-width', '2.5');
  const text = document.createElementNS(SVG_NS, 'text');
  text.setAttribute('x', point.x);
  text.setAttribute('y', point.y + 4.5);
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('font-size', '13');
  text.setAttribute('font-weight', '800');
  text.setAttribute('fill', '#231a00');
  text.textContent = label;
  group.appendChild(outer);
  group.appendChild(text);
  return group;
}

// Build the 6x6 board of letter buttons once per round.
export function buildBoard(letters, goldenLetter) {
  boardEl = $('board');
  svgEl = $('threads');
  boardEl.innerHTML = '';
  cellEls = [];
  letters.forEach((letter, index) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cell';
    cell.dataset.cell = String(index);
    cell.textContent = letter;
    cell.setAttribute('aria-label', `Letter ${letter}`);
    if (letter === goldenLetter) cell.classList.add('golden-cell');
    boardEl.appendChild(cell);
    cellEls.push(cell);
  });
  sizeSvg();
}

// The SVG overlay must match the board's pixel size.
export function sizeSvg() {
  if (!svgEl || !boardEl) return;
  const wrap = $('board-wrap').getBoundingClientRect();
  svgEl.setAttribute('width', wrap.width);
  svgEl.setAttribute('height', wrap.height);
  svgEl.setAttribute('viewBox', `0 0 ${wrap.width} ${wrap.height}`);
}

// Draw every finished thread, every knot, and the live selection on top.
export function paintThreads(game) {
  if (!svgEl) return;
  svgEl.innerHTML = '';
  sizeSvg();
  const knotCells = new Map(); // cell index -> how many threads cross there
  game.threads.forEach((thread) => {
    thread.path.forEach((cell) => {
      knotCells.set(cell, (knotCells.get(cell) || 0) + 1);
    });
  });
  game.threads.forEach((thread) => {
    const points = thread.path.map((cell) => cellCentre(cell));
    svgEl.appendChild(svgLine(points, thread.color, 7, false));
  });
  // A knot is a cell two or more threads pass through: ring it in gold.
  for (const [cell, count] of knotCells) {
    if (count >= 2) svgEl.appendChild(svgKnot(cellCentre(cell), `×${count}`));
  }
  // The word being traced right now, dashed and bright.
  if (game.selection.length > 1) {
    const points = game.selection.map((cell) => cellCentre(cell));
    svgEl.appendChild(svgLine(points, '#ffffff', 5, true));
  }
}

// Mark the cells of the live selection, and the threaded ones underneath.
export function paintSelection(game) {
  const selected = new Set(game.selection);
  const threaded = new Set();
  game.threads.forEach((t) => t.path.forEach((c) => threaded.add(c)));
  cellEls.forEach((cell, index) => {
    cell.classList.toggle('selected', selected.has(index));
    cell.classList.toggle('threaded', threaded.has(index));
    cell.classList.toggle('last-picked', game.selection[game.selection.length - 1] === index);
  });
}

// Score, timer, golden letter, knots, words found, current word.
export function refreshHud(game) {
  $('score-num').textContent = String(game.score);
  $('target-num').textContent = String(TARGET_SCORE);
  $('score-fill').style.width = `${Math.min(100, (game.score / TARGET_SCORE) * 100)}%`;
  $('time-num').textContent = `${Math.ceil(game.timeLeft)}s`;
  $('time-fill').style.width = `${Math.max(0, (game.timeLeft / game.roundSeconds) * 100)}%`;
  $('time-fill').classList.toggle('urgent', game.timeLeft <= 10 && game.phase === 'playing');
  $('golden-letter').textContent = game.goldenLetter;
  $('knot-num').textContent = String(game.knots);
  $('word-count').textContent = String(game.found.length);

  const word = game.selection.map((i) => game.letters[i]).join('');
  $('current-word').textContent = word || '—';
  $('current-word').classList.toggle('empty', word.length === 0);
  $('submit-btn').disabled = word.length < 3 || game.phase !== 'playing';
  $('clear-btn').disabled = word.length === 0 || game.phase !== 'playing';

  const list = $('found-list');
  list.innerHTML = '';
  const recent = game.found.slice(-8).reverse();
  if (recent.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'found-empty';
    empty.textContent = 'No words yet — weave your first thread!';
    list.appendChild(empty);
  }
  recent.forEach((entry) => {
    const item = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = entry.word;
    const points = document.createElement('b');
    points.textContent = `+${entry.points}`;
    if (entry.knots > 0) {
      const knot = document.createElement('i');
      knot.textContent = ` ⚓×${entry.knots}`;
      item.appendChild(name);
      item.appendChild(knot);
    } else {
      item.appendChild(name);
    }
    item.appendChild(points);
    list.appendChild(item);
  });
}

// A short message under the board: points breakdown, or a red rejection.
export function toast(html, kind = 'info') {
  const el = $('toast');
  el.innerHTML = html;
  el.className = `toast show ${kind}`;
  el.setAttribute('aria-live', 'polite');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove('show'); }, 2600);
}

export function shakeBoard() {
  $('board-wrap').classList.remove('shake');
  // Force the animation to restart even when shaken twice in a row.
  void $('board-wrap').offsetWidth;
  $('board-wrap').classList.add('shake');
}

export function setSoundButton(muted) {
  $('sound-btn').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  $('sound-btn').setAttribute('aria-pressed', String(muted));
}

// Start screen, end screen, and the help panel that pauses the round.
export function showScreen(which, stats = null) {
  $('start-screen').classList.toggle('hidden', which !== 'start');
  $('end-screen').classList.toggle('hidden', which !== 'end');
  $('help-panel').classList.add('hidden');
  if (which === 'end' && stats) {
    $('end-title').textContent = stats.won ? '🎉 TARGET SMASHED!' : '⏰ TIME UP!';
    $('end-score').textContent = String(stats.score);
    $('end-target').textContent = String(stats.target);
    $('end-words').textContent = String(stats.words);
    $('end-best').textContent = stats.bestWord || '—';
    $('end-best-points').textContent = stats.bestPoints > 0 ? `+${stats.bestPoints}` : '';
    $('end-knots').textContent = String(stats.knots);
    $('end-accuracy').textContent = `${stats.accuracy}%`;
    $('end-note').textContent = stats.won
      ? `You beat the ${stats.target}-point target with ${stats.words} woven words.`
      : `You needed ${stats.target} points — ${Math.max(0, stats.target - stats.score)} short. Weave tighter knots next time!`;
  }
}

export function setHelp(open) {
  $('help-panel').classList.toggle('hidden', !open);
}

export function isHelpOpen() {
  return !$('help-panel').classList.contains('hidden');
}

// Thread colours cycle in the order words are played.
export function threadColorFor(n) {
  return THREAD_COLORS[n % THREAD_COLORS.length];
}
