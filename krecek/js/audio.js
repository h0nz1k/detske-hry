// WebAudio synthesis — no audio files needed
let _ctx = null;
let _muted = false;
try { _muted = localStorage.getItem('krecek_muted') === '1'; } catch (e) {}
let _unlocked = false;

function getCtx() {
  if (!_ctx) {
    _ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (_ctx.state === 'suspended') {
    _ctx.resume().catch(() => {});
  }
  return _ctx;
}

export function unlockAudio() {
  if (!_muted && !_unlocked) {
    _unlocked = true;
    try { getCtx(); } catch (e) {}
  }
}

function play(fn) {
  if (_muted) return;
  try { fn(getCtx()); } catch (e) {}
}

export function playSqueek() {
  play(ac => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(950, ac.currentTime + 0.08);
    osc.frequency.exponentialRampToValueAtTime(720, ac.currentTime + 0.16);
    gain.gain.setValueAtTime(0.25, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.22);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.22);
  });
}

export function playCoin() {
  play(ac => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, ac.currentTime);
    osc.frequency.setValueAtTime(1600, ac.currentTime + 0.03);
    gain.gain.setValueAtTime(0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.25);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.25);
  });
}

export function playHome() {
  play(ac => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(330, ac.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.35);
  });
}

export function playRelease() {
  play(ac => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain); gain.connect(ac.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ac.currentTime + 0.25);
    gain.gain.setValueAtTime(0.2, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + 0.3);
  });
}

export function playWin() {
  play(ac => {
    // Happy jingle: C–E–G–high-C
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain); gain.connect(ac.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ac.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.start(t); osc.stop(t + 0.4);
    });
  });
}

// One short synth voice: freq glide f0→f1 over `dur`
function tone(ac, { f0, f1 = f0, dur = 0.15, vol = 0.15, type = 'sine', at = 0 }) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.connect(gain); gain.connect(ac.destination);
  osc.type = type;
  const t = ac.currentTime + at;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(ac, { dur = 0.15, vol = 0.12, freq = 1800, at = 0 }) {
  const n = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ac.createBufferSource(); src.buffer = buf;
  const flt = ac.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = freq;
  const gain = ac.createGain(); gain.gain.value = vol;
  src.connect(flt); flt.connect(gain); gain.connect(ac.destination);
  src.start(ac.currentTime + at);
}

const SFX = {
  nibble: ac => tone(ac, { f0: 900 + Math.random() * 300, f1: 500, dur: 0.04, vol: 0.05, type: 'square' }),
  sneeze: ac => { tone(ac, { f0: 500, f1: 900, dur: 0.18, vol: 0.12 }); noise(ac, { dur: 0.22, vol: 0.22, freq: 2600, at: 0.18 }); },
  boing:  ac => tone(ac, { f0: 180, f1: 520, dur: 0.22, vol: 0.16, type: 'triangle' }),
  // block and stage costumes
  chime:  ac => [1318.5, 1760, 2093].forEach((f, i) => tone(ac, { f0: f, dur: 0.3, vol: 0.07, at: i * 0.05 })),
  quack:  ac => { tone(ac, { f0: 520, f1: 330, dur: 0.11, vol: 0.12, type: 'sawtooth' }); tone(ac, { f0: 480, f1: 300, dur: 0.13, vol: 0.11, type: 'sawtooth', at: 0.14 }); },
  note:   ac => { tone(ac, { f0: 659.25, f1: 783.99, dur: 0.3, vol: 0.12, type: 'triangle' }); tone(ac, { f0: 987.77, dur: 0.4, vol: 0.1, type: 'triangle', at: 0.26 }); },
  drum:   ac => { tone(ac, { f0: 190, f1: 90, dur: 0.1, vol: 0.16, type: 'triangle' }); noise(ac, { dur: 0.05, vol: 0.08, freq: 1500 }); },
  bubble: ac => [0, 0.1, 0.19].forEach((at, i) => tone(ac, { f0: 500 + i * 160, f1: 1000 + i * 240, dur: 0.08, vol: 0.09, at })),
  beat:   ac => [0, 0.22, 0.44, 0.66].forEach((at, i) => { tone(ac, { f0: 130, f1: 60, dur: 0.12, vol: 0.15, type: 'triangle', at }); if (i % 2) noise(ac, { dur: 0.05, vol: 0.07, freq: 4000, at }); }),
  whee:   ac => { tone(ac, { f0: 500, f1: 1500, dur: 0.35, vol: 0.14 }); tone(ac, { f0: 1500, f1: 700, dur: 0.3, vol: 0.12, at: 0.35 }); },
  land:   ac => tone(ac, { f0: 220, f1: 90, dur: 0.12, vol: 0.14, type: 'triangle' }),
  bonk:   ac => tone(ac, { f0: 320, f1: 200, dur: 0.07, vol: 0.08, type: 'triangle' }),
  pop:    ac => { tone(ac, { f0: 400, f1: 1400, dur: 0.07, vol: 0.2 }); noise(ac, { dur: 0.08, vol: 0.12, freq: 3000 }); },
  tap:    ac => tone(ac, { f0: 700, f1: 500, dur: 0.05, vol: 0.08 }),
  lid:    ac => { noise(ac, { dur: 0.08, vol: 0.2, freq: 900 }); tone(ac, { f0: 160, f1: 110, dur: 0.12, vol: 0.16, type: 'triangle' }); },
  click:  ac => tone(ac, { f0: 1800, f1: 1400, dur: 0.03, vol: 0.07, type: 'square' }),
  meow:   ac => { tone(ac, { f0: 620, f1: 880, dur: 0.16, vol: 0.14, type: 'triangle' }); tone(ac, { f0: 880, f1: 480, dur: 0.34, vol: 0.14, type: 'triangle', at: 0.16 }); },
  purr:   ac => tone(ac, { f0: 70, f1: 60, dur: 0.5, vol: 0.1, type: 'sawtooth' }),
  beep:   ac => { tone(ac, { f0: 880, dur: 0.08, vol: 0.1, type: 'square' }); tone(ac, { f0: 660, dur: 0.12, vol: 0.1, type: 'square', at: 0.1 }); },
  toy:    ac => { tone(ac, { f0: 1100, f1: 1500, dur: 0.07, vol: 0.13 }); tone(ac, { f0: 1500, f1: 1000, dur: 0.1, vol: 0.1, at: 0.07 }); },
  no:     ac => { tone(ac, { f0: 300, f1: 240, dur: 0.12, vol: 0.14, type: 'triangle' }); tone(ac, { f0: 240, f1: 180, dur: 0.16, vol: 0.14, type: 'triangle', at: 0.13 }); },
  fanfare: ac => [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(ac, { f0: f, dur: 0.22, vol: 0.14, type: 'triangle', at: i * 0.09 })),
  fail:   ac => [392, 349.2, 311.1, 261.6].forEach((f, i) => tone(ac, { f0: f, dur: 0.26, vol: 0.13, type: 'triangle', at: i * 0.16 })),
  spell:  ac => [880, 1108.7, 1318.5].forEach((f, i) => tone(ac, { f0: f, f1: f * 1.5, dur: 0.16, vol: 0.07, at: i * 0.12 })),
  magic:  ac => { tone(ac, { f0: 700, f1: 2100, dur: 0.22, vol: 0.12 }); tone(ac, { f0: 1568, dur: 0.25, vol: 0.09, type: 'triangle', at: 0.2 }); },
  dig:    ac => { noise(ac, { dur: 0.16, vol: 0.14, freq: 600 }); noise(ac, { dur: 0.16, vol: 0.12, freq: 500, at: 0.22 }); },
  hoot:   ac => { tone(ac, { f0: 392, f1: 370, dur: 0.22, vol: 0.13, type: 'triangle' }); tone(ac, { f0: 330, f1: 300, dur: 0.4, vol: 0.13, type: 'triangle', at: 0.28 }); },
  swoop:  ac => { noise(ac, { dur: 0.3, vol: 0.14, freq: 1200 }); tone(ac, { f0: 520, f1: 260, dur: 0.3, vol: 0.08, type: 'triangle' }); },
  honk:   ac => { tone(ac, { f0: 494, dur: 0.09, vol: 0.1, type: 'square' }); tone(ac, { f0: 494, dur: 0.14, vol: 0.1, type: 'square', at: 0.13 }); },
  tick:   ac => tone(ac, { f0: 1000, dur: 0.04, vol: 0.06, type: 'square' }),
  magpie: ac => { noise(ac, { dur: 0.08, vol: 0.14, freq: 2200 }); tone(ac, { f0: 980, f1: 680, dur: 0.09, vol: 0.11, type: 'sawtooth' }); noise(ac, { dur: 0.08, vol: 0.12, freq: 2000, at: 0.12 }); tone(ac, { f0: 920, f1: 620, dur: 0.1, vol: 0.1, type: 'sawtooth', at: 0.12 }); },
  bark:   ac => { tone(ac, { f0: 360, f1: 520, dur: 0.07, vol: 0.15, type: 'triangle' }); tone(ac, { f0: 520, f1: 240, dur: 0.11, vol: 0.14, type: 'triangle', at: 0.06 }); },
  happyBark: ac => { tone(ac, { f0: 420, f1: 620, dur: 0.07, vol: 0.13, type: 'triangle' }); tone(ac, { f0: 480, f1: 700, dur: 0.09, vol: 0.13, type: 'triangle', at: 0.12 }); },
  bounce: ac => tone(ac, { f0: 210, f1: 420, dur: 0.11, vol: 0.12, type: 'sine' }),
  ufo:    ac => { tone(ac, { f0: 580, f1: 880, dur: 0.22, vol: 0.09, type: 'sine' }); tone(ac, { f0: 880, f1: 620, dur: 0.24, vol: 0.08, type: 'sine', at: 0.2 }); },
  secret: ac => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(ac, { f0: f, dur: 0.28, vol: 0.14, type: 'triangle', at: i * 0.08 })),
};

// Effects of the newer worlds (worlds3.js): fn(ac, tone, noise) with the two voices above
export function addSfx(name, fn) {
  SFX[name] = ac => fn(ac, (o) => tone(ac, o), (o) => noise(ac, o));
}

// Named effect; k shifts the pitch (combo: each one a note higher)
export function sfx(name, k = 0) {
  if (name === 'combo') {
    const f = 523.25 * Math.pow(2, Math.min(k, 8) * 2 / 12);
    play(ac => { tone(ac, { f0: f, dur: 0.12, vol: 0.16 }); tone(ac, { f0: f * 1.5, dur: 0.2, vol: 0.14, at: 0.08 }); });
    return;
  }
  const fn = SFX[name];
  if (fn) play(fn);
}

export function isMuted() { return _muted; }

export function toggleMute() {
  _muted = !_muted;
  try { localStorage.setItem('krecek_muted', _muted ? '1' : '0'); } catch (e) {}
  return _muted;
}
