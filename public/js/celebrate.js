// The party after every correct answer: confetti thrown up from both bottom corners, or fireworks.
// Drawn on one canvas above the page that ignores touches and is removed when the last piece is gone.
import { pick, range } from './util.js';

const COLORS = ['#ffd166', '#ff5d8f', '#7c5cff', '#22c55e', '#38bdf8', '#ff9f43'];
const GRAVITY = 1100; // px per second²
const rand = (a, b) => a + Math.random() * (b - a);

let canvas = null, g = null, bits = [], last = 0, W = 0, H = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Speeds follow the screen height, so the pieces reach the upper part of a phone and of a monitor.
function confetti() {
  const up = Math.sqrt(2 * GRAVITY * H);
  for (const side of [0, 1]) {
    for (let i = 0; i < 55; i++) {
      const vx = rand(0.05, 0.75) * Math.min(W, 1100);
      bits.push({
        kind: 'paper', x: side * W, y: H, vx: side ? -vx : vx, vy: -up * rand(0.65, 1.05), drag: 0.5, pull: GRAVITY,
        size: rand(7, 13), color: pick(COLORS), round: Math.random() < 0.3,
        rot: rand(0, 6), spin: rand(-9, 9), flip: rand(0, 6), wait: rand(0, 0.12), age: 0, life: rand(1.8, 2.6),
      });
    }
  }
}

function fireworks() {
  range(4, i => {
    const x = W * [0.25, 0.75, 0.5, rand(0.2, 0.8)][i], y = H * rand(0.16, 0.42), wait = i * 0.22;
    const color = pick(COLORS), reach = Math.min(W, H) * rand(0.55, 0.8);
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2, v = reach * (k % 2 ? 1 : 0.6) * rand(0.9, 1.1);
      bits.push({
        kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, pull: 160,
        size: rand(2.5, 4), color: k % 4 ? color : '#fff7d6', wait, age: 0, life: rand(0.9, 1.4),
      });
    }
  });
}

function draw(b) {
  g.globalAlpha = Math.min(1, (b.life - b.age) / 0.4);
  g.fillStyle = g.strokeStyle = b.color;
  if (b.kind === 'spark') {
    g.lineWidth = b.size;
    g.beginPath();
    g.moveTo(b.x, b.y);
    g.lineTo(b.x - b.vx * 0.06, b.y - b.vy * 0.06);
    g.stroke();
    return;
  }
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.rot);
  g.scale(1, Math.cos(b.flip)); // paper turning over in the air
  if (b.round) {
    g.beginPath();
    g.arc(0, 0, b.size / 2, 0, 7);
    g.fill();
  } else g.fillRect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5);
  g.restore();
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round';
  for (const b of bits) {
    if ((b.wait -= dt) > 0) continue;
    b.age += dt;
    if (b.age >= b.life) continue;
    const slow = Math.exp(-b.drag * dt);
    b.vx *= slow;
    b.vy = b.vy * slow + b.pull * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rot += (b.spin || 0) * dt;
    b.flip += 8 * dt;
    draw(b);
  }
  bits = bits.filter(b => b.age < b.life && b.y < H + 40);
  if (bits.length) return requestAnimationFrame(frame);
  window.removeEventListener('resize', resize);
  canvas.remove();
  canvas = null;
}

// kind: 'confetti', 'fireworks', or nothing for a random one
export function celebrate(kind = pick(['confetti', 'fireworks'])) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'party';
    canvas.setAttribute('aria-hidden', 'true');
    g = canvas.getContext('2d');
    document.body.append(canvas);
    resize();
    window.addEventListener('resize', resize);
    last = performance.now();
    requestAnimationFrame(frame);
  }
  (kind === 'fireworks' ? fireworks : confetti)();
}
