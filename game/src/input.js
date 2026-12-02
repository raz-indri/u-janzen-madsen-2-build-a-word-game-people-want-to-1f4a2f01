// input.js — turns mouse, touch and keyboard into game moves.
// Drag across touching letters, or click them one by one: both feed the
// same selection. The game logic itself lives in main.js; this file only
// translates raw events into calls on it.

export function bindBoardInput(boardEl, api) {
  let dragging = false;

  const cellIndexAt = (x, y) => {
    // The board holds pointer capture while dragging, so raw event
    // targets stop being the cells: ask the page what is under the point.
    const el = document.elementFromPoint(x, y);
    const cell = el ? el.closest('[data-cell]') : null;
    if (!cell || !boardEl.contains(cell)) return -1;
    return Number(cell.dataset.cell);
  };

  boardEl.addEventListener('pointerdown', (event) => {
    const index = cellIndexAt(event.clientX, event.clientY);
    if (index < 0) return;
    event.preventDefault();
    dragging = true;
    boardEl.setPointerCapture(event.pointerId);
    api.tapCell(index);
  });

  boardEl.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const index = cellIndexAt(event.clientX, event.clientY);
    if (index < 0) return;
    api.extendPath(index);
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    api.endPath();
  };
  boardEl.addEventListener('pointerup', endDrag);
  boardEl.addEventListener('pointercancel', endDrag);

  // Keyboard: Enter submits, Esc clears (or closes help), Backspace undoes
  // the last letter, M mutes, R restarts, H or ? opens the how-to panel.
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Enter') { event.preventDefault(); api.submit(); }
    else if (key === 'Escape') { event.preventDefault(); api.cancel(); }
    else if (key === 'Backspace') { event.preventDefault(); api.undo(); }
    else if (key === 'm' || key === 'M') { api.toggleMute(); }
    else if (key === 'r' || key === 'R') { api.restart(); }
    else if (key === 'h' || key === 'H' || key === '?') { api.toggleHelp(); }
  });
}
