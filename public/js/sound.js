import { flag } from './state.js';

const TUNES = {
  bad: [[200, 0.18]],
  star: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.24]],
  zap: [[1400, 0.05], [1000, 0.05], [700, 0.08]],
  boom: [[180, 0.12], [120, 0.16], [80, 0.3]],
};
let ctx;

// One audio context for effects and music. Browsers start it suspended until the first touch.
export function audio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  } catch {}
  return ctx;
}

export function sfx(name) {
  if (flag('mute')) return;
  try {
    audio();
    let t = ctx.currentTime;
    for (const [freq, dur] of TUNES[name]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur;
    }
  } catch {}
}

// The happy sound of a correct answer: a party popper, a quick run up to a bright chord, and sparkles.
export function cheer() {
  if (flag('mute')) return;
  try {
    const ac = audio(), t0 = ac.currentTime;
    const note = (freq, at, len, vol, type = 'triangle') => {
      const o = ac.createOscillator(), g = ac.createGain(), t = t0 + at;
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + len);
    };
    // the pop: a very short burst of noise
    const n = Math.floor(ac.sampleRate * 0.12), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4;
    const pop = ac.createBufferSource(), pg = ac.createGain();
    pop.buffer = buf;
    pg.gain.value = 0.16;
    pop.connect(pg).connect(ac.destination);
    pop.start(t0);
    [523, 659, 784].forEach((f, i) => note(f, 0.04 + i * 0.075, 0.16, 0.12));
    [1047, 784, 1319].forEach(f => note(f, 0.27, 0.6, 0.075));
    [2093, 2637, 3136, 2637, 4186].forEach((f, i) => note(f, 0.34 + i * 0.07, 0.2, 0.025, 'sine'));
  } catch {}
}
