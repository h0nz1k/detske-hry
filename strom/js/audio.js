// Tiny synthesized WebAudio sounds, started only after the first user gesture
let ac = null;
let muted = false;
let unlocked = false;

export function setMuted(m) { muted = !!m; }
export function isMuted() { return muted; }

export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch (e) { ac = null; }
}

function tone(freq, at, dur, type = 'sine', vol = 0.12, slideTo = 0) {
  if (!ac || muted) return;
  try {
    const t0 = ac.currentTime + at;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}

export const sfx = {
  tap() { tone(880, 0, 0.06, 'sine', 0.05); },
  place() { tone(1320, 0, 0.14, 'triangle', 0.1); tone(1760, 0.07, 0.22, 'triangle', 0.08); },
  pop() { tone(420, 0, 0.14, 'sine', 0.12, 140); },
  swish() { tone(700, 0, 0.18, 'triangle', 0.05, 1400); },
  sparkle() { for (let i = 0; i < 6; i++) tone(1700 + Math.random() * 1900, i * 0.05, 0.16, 'sine', 0.045); },
  chime() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.55, 'sine', 0.11)); },
  hint() { tone(660, 0, 0.16, 'sine', 0.08); tone(550, 0.14, 0.22, 'sine', 0.08); },
  unlock() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.4, 'triangle', 0.09)); },
};
