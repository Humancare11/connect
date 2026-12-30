// Ropes of light that drift like waves, with small logos hanging from them. A logo from the bottom rope
// jumps up from rope to rope. From the top rope it flies away like a rocket, and a new logo comes up from below.
// People can drag a logo, and a double tap turns it into stars. Only decoration: one canvas behind the login box.
// Returns a function that stops it.
export default function startWaves(canvas, src) {
  const g = canvas.getContext('2d'), img = new Image(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const K = (2 * Math.PI) / 960, rnd = (a, b) => a + Math.random() * (b - a), ease = (p) => p * p * (3 - 2 * p), clamp = (p) => Math.min(1, Math.max(0, p));
  // y: place in the page (near: the same on a phone, closer to the top and the bottom), a and b: size of the wave, p: where it starts, v: speed in pixels a second
  const lines = [[0.07, 0.05, 24, 8, 0.4, -11], [0.27, 0.17, 32, 10, 2.1, 8], [0.48, 0.5, 28, 12, 4, -9], [0.69, 0.78, 34, 9, 1.2, 7], [0.87, 0.9, 24, 9, 5.2, -10]].map(([y, near, a, b, p, v]) => ({ y, near, a, b, p, v, hits: [] }));
  let W = 0, H = 0, S = 0, t = 0, last = 0, next = 1.2, items = [], stars = [], rings = [], fire = [], many = 3, frame = 0;
  const phone = () => W < 600, busy = (o) => o.jump || o.drag || o.gone || o.rocket;
  const xOf = (o, at = t) => ((((o.u + lines[o.l].v * at) % S) + S) % S) - 120;
  const uAt = (l, x, at) => x + 120 - lines[l].v * at;
  const yOf = (l, x, at = t) => {
    const n = lines[l], q = x - n.v * at, m = phone() ? 0.5 : 1;
    let y = (phone() ? n.near : n.y) * H + m * n.a * Math.sin(K * q + n.p) + m * n.b * Math.sin(2 * K * q + n.p * 1.7);
    for (const h of n.hits) { const s = at - h.t; if (s > 0) y += h.a * Math.exp(-2.4 * s) * Math.sin(8 * s) * Math.exp(-(((x - h.x - n.v * s) / 95) ** 2)); }
    return y;
  };
  const swing = (o) => Math.sin(t * o.w + o.f) * (0.09 + 0.5 * Math.exp(-1.1 * (t - o.at)));
  // The middle of a hanging logo
  const hang = (o, at = t) => { const x = xOf(o, at), y = yOf(o.l, x, at), r = o.L + o.s / 2, w = swing(o); return { x: x - Math.sin(w) * r, y: y + Math.cos(w) * r, w }; };
  function size() {
    const r = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * r; canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0);
    if (S && Math.abs(S - W - 240) < 60) return draw();
    S = W + 240; items = []; many = Math.max(3, Math.round(S / 235));
    lines.forEach((n, l) => { const gaps = Array.from({ length: many }, () => rnd(0.6, 1.4)), all = gaps.reduce((a, b) => a + b); let u = rnd(0, 200);
      for (const q of gaps) { items.push({ l, u, L: rnd(12, 40), s: rnd(24, 36), w: rnd(1.1, 1.8), f: rnd(0, 6), at: -9 }); u += (q / all) * S; } });
    // One logo is already on the top rope and one is halfway, so the first rocket goes soon after the page opens
    for (const l of [0, phone() ? 1 : 2]) {
      const o = { l, u: 0, L: 24, s: 30, w: 1.4, f: 0, at: t - 9, climb: true, since: t }; let x = 60;
      for (let i = 0; i < 80; i += 1) { x = rnd(50, W - 50); if (free(x, yOf(l, x) + 40) && !taken(o, l, x, t, 66)) break; }
      o.u = uAt(l, x, t); items.push(o);
    }
    draw();
  }
  // The login box covers the middle, so a logo there would not be seen
  const free = (x, y) => x > 30 && x < W - 30 && y > 0 && y < H && !(Math.abs(x - W / 2) < Math.min(250, W / 2) && Math.abs(y - H / 2) < (phone() ? 195 : 225));
  const taken = (o, l, x, at, gap) => items.some((q) => q !== o && !q.gone && !q.drag && !q.rocket && (q.jump ? q.jump.to.l : q.l) === l && Math.abs(xOf(q.jump ? q.jump.to : q, at) - x) < gap);
  // How many logos live on a rope. The ones that are only passing by do not count
  const count = (l) => items.filter((o) => o.l === l && !o.climb && !o.gone && !o.rocket).length;
  // On a phone the middle rope is behind the login box, so a logo goes past it
  const hidden = (l) => W / 2 - Math.min(250, W / 2) < 60 && Math.abs(yOf(l, W / 2) - H / 2) < (phone() ? 195 : 225);
  // Every journey starts on the bottom rope
  function jump() {
    if (items.filter((o) => o.climb || o.rocket).length >= (phone() ? 2 : 3)) return;
    const ready = (l) => items.filter((o) => { if (o.l !== l || o.climb || busy(o) || held?.o === o || t - o.at < 2) return false; const h = hang(o); return free(h.x, h.y); });
    const end = lines.length - 1, list = ready(end);
    if (list.length && count(end) > 1) { const o = list[Math.floor(Math.random() * list.length)]; o.climb = true; o.since = t; }
    else if (count(end) < 2) { const o = ready(0)[0]; if (o) launch(o); } // people dragged them all away: send one up, so a new one comes from below
  }
  const launch = (o) => { o.climb = false; o.rocket = { go: t + 1.15, a: (hang(o).x < W / 2 ? 1 : -1) * rnd(0.12, 0.3), dip: phone() ? 34 : 64 }; };
  // The next step of a logo on its way up
  function step(o) {
    if (busy(o) || held?.o === o || t - o.at < 0.35) return;
    if (o.l < lines.length - 1 && count(o.l) < many) { o.climb = false; return; } // this rope lost a logo, so it stays here
    if (o.l === 0) return launch(o);
    let l = o.l - 1; while (l > 0 && hidden(l)) l -= 1;
    const from = hang(o), wait = t - o.since, late = wait > 0.9;
    for (let i = 0; i < 12; i += 1) {
      const go = t + 0.35, L = rnd(14, 34), x = Math.min(W - 34, Math.max(34, from.x + rnd(late ? 0 : 35, late ? 280 : phone() ? 100 : 130) * (Math.random() < 0.5 ? 1 : -1)));
      const time = 0.8 + Math.abs(yOf(l, x) - from.y) / 700, at = go + time, y = yOf(l, x, at) + L + o.s / 2;
      if ((!late && !free(x, y)) || (wait < 9 && taken(o, l, x, at, 70))) continue;
      // Nothing may hang in its way
      const up = Math.min(76, 40 + Math.abs(y - from.y) * 0.22), meets = (k) => { const w = go + time * k, px = from.x + (x - from.x) * k, py = from.y + (y - from.y) * ease(k) - up * 4 * k * (1 - k); return items.some((q) => q !== o && !busy(q) && Math.hypot(xOf(q, w) - px, yOf(q.l, xOf(q, w), w) + q.L + q.s / 2 - py) < 44); };
      if (!late && [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].some(meets)) continue;
      o.jump = { go, time, up, to: { l, u: uAt(l, x, at), L }, side: Math.sign(x - from.x) || 1 };
      return;
    }
  }

  /* ── Drag and double tap ── */
  let held = null, tap = { t: -9, o: null };
  const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const under = (p, reach) => { let best = null, near = reach; for (const o of items) if (!o.gone && !o.jump && !o.rocket) { const h = hang(o), d = Math.hypot(h.x - p.x, h.y - p.y); if (d < near) { near = d; best = o; } } return best; };
  const down = (e) => {
    if (e.button > 0 || held) return;
    const p = point(e), reach = e.pointerType === 'mouse' ? 26 : 34;
    const o = t - tap.t < 0.38 && tap.o && !tap.o.gone && !tap.o.rocket && Math.hypot(tap.x - p.x, tap.y - p.y) < 44 ? tap.o : under(p, reach);
    if (!o) return;
    e.preventDefault();
    if (o === tap.o && t - tap.t < 0.38) { tap = { t: -9, o: null }; return burst(o); }
    tap = { t, o, x: p.x, y: p.y };
    held = { o, id: e.pointerId, from: p, to: p, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer is already up */ }
  };
  const move = (e) => {
    const p = point(e);
    if (!held) { canvas.style.cursor = e.pointerType === 'mouse' && under(p, 26) ? 'grab' : ''; return; }
    if (e.pointerId !== held.id) return;
    held.to = p;
    if (!held.moved && Math.hypot(p.x - held.from.x, p.y - held.from.y) > 6) {
      const o = held.o; held.moved = true; tap.o = null; canvas.style.cursor = 'grabbing';
      const h = o.jump?.start && o.jump.now ? o.jump.now : hang(o); o.jump = null; o.climb = false; o.drag = { x: h.x, y: h.y, w: 0, trail: [], tied: true };
    }
  };
  const up = (e) => {
    if (!held || e.pointerId !== held.id) return;
    const { o, moved } = held; held = null; canvas.style.cursor = '';
    if (!moved) { if (!busy(o)) { o.at = t; o.f = -t * o.w; } return; } // a single tap only makes it swing
    const d = o.drag; if (!d) return;
    o.drag = null; o.trail = d.trail;
    // Still tied: back to its own place. Otherwise the nearest rope catches it, where it can be seen
    let to = d.tied ? { l: o.l, u: o.u, L: o.L } : null;
    if (!to) {
      let best = 1e9;
      lines.forEach((n, l) => { for (let k = 0; k < 16; k += 1) { const x = d.x + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 45, at = t + 0.7, L = 24, y = yOf(l, x, at) + L + o.s / 2, far = Math.hypot(x - d.x, y - d.y) + (free(x, y) ? 0 : 2000) + (taken(o, l, x, at, 48) ? 900 : 0); if (far < best) { best = far; to = { l, u: uAt(l, x, at), L }; } } });
    }
    const x1 = xOf(to), y1 = yOf(to.l, x1) + to.L + o.s / 2, far = Math.hypot(x1 - d.x, y1 - d.y);
    o.jump = { go: t, time: 0.35 + Math.min(0.75, far / 520), up: Math.min(46, far * 0.3), to, side: Math.sign(x1 - d.x) || 1, start: { x: d.x, y: d.y }, loose: true };
  };
  function burst(o) {
    const h = o.drag || hang(o); held = null;
    o.drag = null; o.jump = null; o.climb = false; o.gone = t + 1.6; // after that a new one comes from below
    lines[o.l].hits.push({ x: xOf(o), t, a: -10 }); rings.push({ x: h.x, y: h.y, t });
    for (let i = 0; i < 30; i += 1) { const a = (i / 30) * 2 * Math.PI + rnd(-0.15, 0.15), v = rnd(60, 270); star(h.x, h.y, Math.cos(a) * v, Math.sin(a) * v - 40, rnd(3, 10), rnd(0.8, 1.6)); }
  }
  const COLORS = ['#FFFFFF', '#CDE6FF', '#7CC0FF', '#3E93FF'];
  const star = (x, y, vx, vy, s, life) => { if (stars.length < 260) stars.push({ x, y, vx, vy, s, life, t, w: rnd(0, 1.5), r: rnd(-3, 3), c: COLORS[Math.floor(rnd(0, 4))] }); };
  // A new logo comes up from below and hangs on the bottom rope, where there is the most room
  function grow(o) {
    const l = lines.length - 1, time = 1.15, at = t + time, L = rnd(14, 30); let x = W / 2, room = -1;
    for (let i = 0; i < 24; i += 1) { const c = rnd(40, W - 40), d = Math.min(400, ...items.filter((q) => q !== o && !q.gone && !q.rocket && !q.drag && (q.jump ? q.jump.to.l : q.l) === l).map((q) => Math.abs(xOf(q.jump ? q.jump.to : q, at) - c))); if (d > room) { room = d; x = c; } }
    const side = Math.random() < 0.5 ? 1 : -1;
    Object.assign(o, { l, u: uAt(l, x, at), L, gone: 0, climb: false, at: t, trail: [] });
    o.jump = { go: t, time, up: 34, to: { l, u: o.u, L }, side, start: { x: x - side * 36, y: H + 46 }, loose: true };
  }

  /* ── Drawing ── */
  // The ropes are made of light: a wide soft halo and a bright thin core
  const HALO = [[34, 0.035], [25, 0.045], [17, 0.06], [11, 0.09], [6.5, 0.15], [3.6, 0.3]];
  const shine = (path, halo, core) => { g.strokeStyle = halo; for (const [w, a] of HALO) { g.lineWidth = w; g.globalAlpha = a; g.stroke(path); } g.strokeStyle = core; g.lineWidth = 1.4; g.globalAlpha = 0.95; g.stroke(path); };
  // How bright a rope is at x: always a little, more where a pulse of light runs along it, and a flash where a logo lands
  const light = (n, l, x) => {
    let v = 0.34; const far = W + 500;
    for (let i = 0; i < 2; i += 1) { const at = ((((t * (62 + l * 9) + i * far * 0.53 + l * 377) % far) + far) % far) - 250, d = (n.v < 0 ? W - at : at) - x; v += 0.62 * Math.exp(-((d / 120) ** 2)); }
    for (const h of n.hits) if (h.a > 0) v += 0.7 * Math.exp(-1.7 * (t - h.t)) * Math.exp(-(((x - h.x - n.v * (t - h.t)) / 110) ** 2));
    return Math.min(1, v);
  };
  const string = (x0, y0, x1, y1, o = 1, k = 0.6) => { const path = new Path2D(); path.moveTo(x0, y0); path.lineTo(x1, y1); g.strokeStyle = '#BFDDFF'; for (const [w, a] of [[6, 0.1], [2.6, 0.24], [1.1, 0.8]]) { g.lineWidth = w; g.globalAlpha = a * o * k; g.stroke(path); } };
  const logo = (x, y, s, w) => { g.save(); g.globalAlpha = 0.88; g.translate(x, y); g.rotate(w); g.drawImage(img, -s / 2, (-s * 182) / 177 / 2, s, (s * 182) / 177); g.restore(); };
  const glow = (x, y, r, a) => { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(150, 205, 255, ${a})`); c.addColorStop(0.4, `rgba(70, 150, 255, ${a * 0.45})`); c.addColorStop(1, 'rgba(40, 110, 255, 0)'); g.globalAlpha = 1; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // The light that a dragged logo leaves behind
  function tail(list) {
    while (list.length && t - list[0].t > 0.55) list.shift();
    for (let i = 1; i < list.length; i += 1) { const p = list[i - 1], q = list[i], v = clamp(1 - (t - q.t) / 0.55); g.strokeStyle = '#4FA3FF'; for (const [w, a] of [[26, 0.06], [15, 0.12], [7, 0.28]]) { g.lineWidth = w * v; g.globalAlpha = a * v; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } g.strokeStyle = '#EAF5FF'; g.lineWidth = 2.6 * v; g.globalAlpha = 0.85 * v; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
  }
  // Flames: soft dots of light, white at the start, then yellow, orange and red
  const dots = ['255,250,225', '255,214,110', '255,140,40', '225,60,25'].map((c) => { const d = document.createElement('canvas'); d.width = d.height = 32; const q = d.getContext('2d'), f = q.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, `rgba(${c},1)`); f.addColorStop(0.35, `rgba(${c},.6)`); f.addColorStop(1, `rgba(${c},0)`); q.fillStyle = f; q.fillRect(0, 0, 32, 32); return d; });
  function drawFire() { for (const f of fire) { const p = (t - f.t) / f.life, r = f.r * (1 - p * 0.55); g.globalAlpha = 0.85 * (1 - p) ** 1.2; g.drawImage(dots[Math.min(3, Math.floor(p * 4.4))], f.x - r, f.y - r, r * 2, r * 2); } }
  function flame(x, y, s, a, power) {
    g.save(); g.translate(x, y); g.rotate(a); g.translate(0, s * 0.42); g.globalAlpha = 1;
    for (const [w, h, c0, c1] of [[0.42, 2.3, 'rgba(255,120,30,.85)', 'rgba(225,50,20,0)'], [0.28, 1.6, 'rgba(255,205,80,.95)', 'rgba(255,130,30,0)'], [0.15, 0.95, 'rgba(255,255,240,1)', 'rgba(255,225,130,0)']]) {
      const R = s * w * (0.6 + 0.4 * power), T = s * h * power * (0.85 + 0.15 * Math.sin(t * 47 + w * 40) + 0.08 * Math.sin(t * 83)), c = g.createLinearGradient(0, 0, 0, T), k = Math.sin(t * 31 + w * 9) * s * 0.08;
      c.addColorStop(0, c0); c.addColorStop(1, c1); g.fillStyle = c; g.beginPath(); g.moveTo(-R, 0); g.bezierCurveTo(-R * 1.25, T * 0.4, -R * 0.3 + k, T * 0.7, k, T); g.bezierCurveTo(R * 0.3 + k, T * 0.7, R * 1.25, T * 0.4, R, 0); g.fill();
    }
    g.restore();
  }
  function drawStars() {
    for (const s of stars) {
      const p = (t - s.t) / s.life, r = s.s * (1 - p * 0.5), a = (1 - p) * (0.75 + 0.25 * Math.sin(t * 22 + s.w * 9));
      g.save(); g.translate(s.x, s.y); g.rotate(s.w + s.r * (t - s.t)); g.fillStyle = s.c;
      for (const [k, o] of [[2.1, 0.16], [1, 1]]) { const R = r * k, q = R * 0.26; g.globalAlpha = Math.max(0, a * o); g.beginPath(); for (let i = 0; i < 8; i += 1) { const m = i % 2 ? q : R; g.lineTo(Math.cos((i * Math.PI) / 4) * m, Math.sin((i * Math.PI) / 4) * m); } g.fill(); }
      g.restore();
    }
    for (const r of rings) { const p = (t - r.t) / 0.55; glow(r.x, r.y, 30 + 70 * p, 0.8 * (1 - p)); g.globalAlpha = 0.7 * (1 - p); g.strokeStyle = '#BFE0FF'; g.lineWidth = 2.5 * (1 - p) + 0.2; g.beginPath(); g.arc(r.x, r.y, 14 + 76 * ease(p), 0, 7); g.stroke(); }
  }
  function draw() {
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
    lines.forEach((n, l) => {
      const path = new Path2D(), halo = g.createLinearGradient(0, 0, W, 0), core = g.createLinearGradient(0, 0, W, 0), many = Math.max(12, Math.round(W / 45));
      for (let x = -10; x <= W + 10; x += 10) path.lineTo(x, yOf(l, x));
      for (let i = 0; i <= many; i += 1) { const v = light(n, l, (i / many) * W); halo.addColorStop(i / many, `rgba(72, 160, 255, ${v.toFixed(3)})`); core.addColorStop(i / many, `rgba(${Math.round(120 + 125 * v)}, ${Math.round(185 + 65 * v)}, 255, ${v.toFixed(3)})`); }
      shine(path, halo, core);
    });
    for (const o of items) { const list = o.drag ? o.drag.trail : o.trail; if (list?.length) tail(list); }
    g.globalCompositeOperation = 'source-over';
    if (img.complete && img.naturalWidth) for (const o of items) if (!o.gone) one(o);
    g.globalCompositeOperation = 'lighter'; drawFire(); drawStars();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  function one(o) {
    const j = o.jump, d = o.drag, s = o.s;
    if (o.rocket) return rocket(o, o.rocket);
    if (d) {
      if (d.tied) { const x = xOf(o), y = yOf(o.l, x); string(x, y, d.x, d.y - s / 2, 1, 1.3); }
      g.globalCompositeOperation = 'lighter'; glow(d.x, d.y, s * 1.9, 0.75); g.globalCompositeOperation = 'source-over';
      return logo(d.x, d.y, s * 1.18, d.w);
    }
    if (!j || t < j.go) { // hanging. Just before a jump it pulls the string down
      const pull = j ? Math.sin(clamp(1 - (j.go - t) / 0.35) * Math.PI) * 11 : 0, x = xOf(o), y = yOf(o.l, x), h = hang({ ...o, s, L: o.L + pull });
      string(x, y, h.x + Math.sin(h.w) * (s / 2), h.y - Math.cos(h.w) * (s / 2), 1, 0.35 + 0.65 * light(lines[o.l], o.l, x)); return logo(h.x, h.y, s, h.w);
    }
    if (!j.start) { j.start = hang(o); j.x0 = xOf(o); lines[o.l].hits.push({ x: j.x0, t, a: -8 }); }
    const p = clamp((t - j.go) / j.time), x1 = xOf(j.to), y1 = yOf(j.to.l, x1), end = { x: x1, y: y1 + j.to.L + o.s / 2 };
    const x = j.start.x + (end.x - j.start.x) * (j.loose ? ease(p) : p), y = j.start.y + (end.y - j.start.y) * ease(p) - j.up * 4 * p * (1 - p);
    if (!j.loose) { const back = clamp(1 - (t - j.go) / 0.35), xb = j.x0 + lines[o.l].v * (t - j.go), yb = yOf(o.l, xb); if (back > 0) string(xb, yb, xb, yb + o.L * back, back); } // the old string goes back up
    const out = clamp((p - 0.62) / 0.38); if (out > 0) string(x1, y1, x1 + (x - x1) * out, y1 + (y - o.s / 2 - y1) * out, out); // the new one reaches for it
    if (j.loose) { o.trail?.push({ x, y, t }); g.globalCompositeOperation = 'lighter'; glow(x, y, o.s * 1.9, 0.75 * (1 - p)); g.globalCompositeOperation = 'source-over'; }
    logo(x, y, o.s * (j.loose ? 1.18 - 0.18 * p : 1), j.side * Math.sin(p * Math.PI) * 0.42);
    if (p >= 1) { Object.assign(o, j.to, { jump: null, at: t, since: t, f: (j.side > 0 ? Math.PI : 0) - t * o.w }); lines[o.l].hits.push({ x: x1, t, a: 13 }); }
  }
  function rocket(o, k) {
    if (t < k.go) { // it pulls the string down like a sling while the flames start
      const q = clamp(1 - (k.go - t) / 1.15), x = xOf(o), y = yOf(o.l, x), h = hang({ ...o, L: o.L + k.dip * ease(q) }), n = 1 - q;
      const px = x + (h.x - x) * n + Math.sin(t * 70) * 1.5 * q, a = h.w * n + k.a * ease(q);
      string(x, y, px + Math.sin(a) * (o.s / 2), h.y - Math.cos(a) * (o.s / 2), 1, 1); Object.assign(k, { x: px, y: h.y, r: a, power: clamp((q - 0.25) / 0.6) });
    } else {
      if (!k.from) { k.from = { x: k.x, y: k.y }; const x = xOf(o); lines[o.l].hits.push({ x, t, a: -14 }); rings.push({ x: k.x, y: k.y + o.s / 2, t }); }
      const s = t - k.go, far = 50 * s + 480 * s * s; Object.assign(k, { x: k.from.x + Math.sin(k.a) * far, y: k.from.y - Math.cos(k.a) * far, r: k.a, power: 1.25 });
      const back = clamp(1 - s / 0.3), xb = xOf(o), yb = yOf(o.l, xb); if (back > 0) string(xb, yb, xb, yb + o.L * back, back);
    }
    g.globalCompositeOperation = 'lighter'; if (k.power > 0) { glow(k.x, k.y, o.s * 1.7, 0.5 * Math.min(1, k.power)); flame(k.x, k.y, o.s, k.r, k.power); } g.globalCompositeOperation = 'source-over';
    logo(k.x, k.y, o.s, k.r);
  }
  function tick(ms) {
    const dt = Math.min(0.1, (ms - (last || ms)) / 1000); t += dt; last = ms;
    if (t > next) { jump(); next = t + rnd(1, 1.8); }
    for (const n of lines) if (n.hits.length) n.hits = n.hits.filter((h) => t - h.t < 3);
    for (const o of items) {
      if (o.gone && t > o.gone) grow(o);
      if (o.climb) step(o);
      const m = o.rocket;
      if (m?.power > 0.15) for (let i = 0; i < 3 && fire.length < 220; i += 1) { const v = rnd(60, 190) * m.power, a = m.r + rnd(-0.3, 0.3); fire.push({ x: m.x - Math.sin(m.r) * o.s * 0.5 + rnd(-5, 5), y: m.y + Math.cos(m.r) * o.s * 0.5, vx: -Math.sin(a) * v, vy: Math.cos(a) * v, r: rnd(5, 12) * Math.min(1, m.power), t, life: rnd(0.35, 0.85) }); }
      if (m?.from && m.y < -110) { o.rocket = null; o.gone = t + 0.15; }
      const d = o.drag; if (!d) continue;
      const k = 1 - Math.exp(-18 * dt), dx = (held.to.x - d.x) * k, dy = (held.to.y - d.y) * k;
      d.x += dx; d.y += dy; d.w += (Math.max(-0.5, Math.min(0.5, dx * 0.05)) - d.w) * Math.min(1, 8 * dt); d.trail.push({ x: d.x, y: d.y, t });
      if (Math.hypot(dx, dy) > 1.5 && Math.random() < 0.45) star(d.x + rnd(-8, 8), d.y + rnd(-8, 8), rnd(-25, 25), rnd(-10, 35), rnd(1.6, 4), rnd(0.4, 0.8));
      const x = xOf(o), y = yOf(o.l, x); // pulled too far: the string lets go
      if (d.tied && Math.hypot(d.x - x, d.y - y) > 170) { d.tied = false; lines[o.l].hits.push({ x, t, a: -12 }); rings.push({ x, y, t }); }
    }
    for (const s of stars) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - 1.5 * dt; s.vy += 130 * dt; }
    for (const f of fire) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 1.8 * dt; f.vy *= 1 - 1.8 * dt; }
    fire = fire.filter((f) => t - f.t < f.life); stars = stars.filter((s) => t - s.t < s.life); rings = rings.filter((r) => t - r.t < 0.55);
    draw(); frame = requestAnimationFrame(tick);
  }
  // A touch on a logo must not scroll or zoom the page. Everywhere else the page works as always
  const touch = (e) => { const p = point(e.touches[0]); if (under(p, 34) || t - tap.t < 0.38) e.preventDefault(); };
  const events = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['touchstart', touch]];
  img.onload = () => draw(); img.src = src;
  const watch = new ResizeObserver(size); watch.observe(canvas); size();
  if (!still) { events.forEach(([n, f]) => canvas.addEventListener(n, f, { passive: false })); frame = requestAnimationFrame(tick); }
  return () => { cancelAnimationFrame(frame); watch.disconnect(); events.forEach(([n, f]) => canvas.removeEventListener(n, f)); };
}
