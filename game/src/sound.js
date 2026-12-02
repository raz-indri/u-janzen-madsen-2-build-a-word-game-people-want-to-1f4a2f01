// sound.js — tiny WebAudio bleeps, no audio files. Everything the game
// plays is synthesized here, so the game ships zero sound assets.

let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  return muted;
}

// Browsers only let audio start after a gesture; create the context lazily.
function audioContext() {
  if (!context) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    context = new AudioCtx();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, startAt, dur, type = 'sine', gain = 0.12) {
  if (muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + startAt;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// One soft tick while a letter is picked.
export function playPick() {
  tone(620, 0, 0.07, 'triangle', 0.08);
}

// A rising arpeggio when a word is accepted; higher when knots multiply it.
export function playAccept(knots) {
  const base = [523, 659, 784];
  base.forEach((f, i) => tone(f, i * 0.06, 0.12, 'sine', 0.12));
  if (knots > 0) tone(1047, 0.2, 0.22, 'sine', 0.14);
  if (knots > 1) tone(1319, 0.28, 0.26, 'sine', 0.14);
}

// A low buzz when a word is rejected.
export function playReject() {
  tone(160, 0, 0.16, 'sawtooth', 0.07);
  tone(120, 0.08, 0.2, 'sawtooth', 0.07);
}

// A bright chime for the golden letter.
export function playGolden() {
  tone(880, 0, 0.12, 'sine', 0.12);
  tone(1175, 0.09, 0.2, 'sine', 0.12);
}

// Win jingle, then a short sad fall for a loss.
export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle', 0.13));
}

export function playLose() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.14, 0.22, 'triangle', 0.1));
}

export function playTick() {
  tone(980, 0, 0.05, 'square', 0.04);
}
