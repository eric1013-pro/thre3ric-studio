// CANVAS 의 펜 세 자루. 끌면 세 줄이 나란히 따라온다. 로고처럼 줄이 곧 펜의 몸통이고 끝에 촉이 붙는다.
// 길은 45도 칸을 따라간다: 가로, 세로, 대각선만 쓰고 직각으로 꺾이는 모서리는 45도로 깎는다 (트릭 직곡선)
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=2ea39e3e';
import { board } from './board.js?v=5549f28a';

pressable();
// 관리 화면에서 고친 '지금' 글
board.on(({ plan }) => document.querySelectorAll('[data-now]').forEach((e) => { e.dataset.was ??= e.textContent; e.textContent = plan[e.dataset.now]?.now ?? e.dataset.was; e.hidden = !e.textContent; }));
const PENS = [['#FFC92B', 0], ['#0FA763', 1.18], ['#FF4B3E', -.7]], PAPER = '#EEF3FC', DOT = '#C6D5EF';   // 색과 앞서 나온 만큼. 로고의 비율이다
const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), box = document.querySelector('.draw'), cv = box.querySelector('canvas'), wipe = box.querySelector('.wipe'), keep = box.querySelector('.keep');
box.hidden = false;
let W = 20, P = 26, G = 78, REST = 52, cols = 0, rows = 0, ox = 0, oy = 0, vw = 0, vh = 0, ratio = 1, strokes = [], held = null, raf = 0, last = 0, shown = false, touched = false;

/* ── 길 ── nodes 는 칸의 자리. 셈은 모두 화면의 자리로 한다 */
const spot = ([c, r]) => [ox + c * G, oy + r * G], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (a) => Math.hypot(a[0], a[1]);
/** 가운데 줄: 곧게 이어지는 칸을 합치고 직각 모서리를 45도로 깎는다. 반 칸을 깎으므로 계단은 곧은 대각선이 된다.
    한 칸 만에 같은 쪽으로 또 꺾으면(돌아 나오기) 두 모서리가 한 점에서 만나 뾰족해지므로 덜 깎는다 */
const middle = (s) => {
  const p = s.nodes.map(spot), out = [p[0]]; if (p.length === 1) return out;
  const side = p.map((q, i) => { const a = i && sub(q, p[i - 1]), b = p[i + 1] && sub(p[i + 1], q); return a && b && Math.abs(a[0] * b[0] + a[1] * b[1]) < 1 ? Math.sign(a[0] * b[1] - a[1] * b[0]) : 0; });
  for (let i = 1; i < p.length - 1; i++) { const a = sub(p[i], p[i - 1]), b = sub(p[i + 1], p[i]), la = len(a), lb = len(b), dot = (a[0] * b[0] + a[1] * b[1]) / la / lb;
    if (dot > .99) continue; if (dot > .5) { out.push(p[i]); continue; }
    const c = G * (side[i] === side[i - 1] || side[i] === side[i + 1] ? .3 : .5); out.push([p[i][0] - a[0] / la * c, p[i][1] - a[1] / la * c], [p[i][0] + b[0] / lb * c, p[i][1] + b[1] / lb * c]); }
  out.push(p.at(-1)); return out.filter((q, i) => !i || len(sub(q, out[i - 1])) > .5);
};
/** 길을 따라 놓인 마디들: 방향, 길이, 양 끝에서 옆으로 벗어나는 방향 */
const lay = (s) => { if (s.laid) return s.laid; const p = middle(s), seg = [];
  if (p.length === 1) { const d = DIR[s.dir], l = len(d); p.push([p[0][0] + d[0] / l * .01, p[0][1] + d[1] / l * .01]); }
  let at = 0; for (let i = 1; i < p.length; i++) { const v = sub(p[i], p[i - 1]), l = len(v), u = [v[0] / l, v[1] / l]; seg.push({ a: p[i - 1], u, n: [-u[1], u[0]], l, at }); at += l; }
  seg.forEach((g, i) => { const m = (h) => { if (!h) return g.n; const x = [g.n[0] + h.n[0], g.n[1] + h.n[1]], k = 1 + g.n[0] * h.n[0] + g.n[1] * h.n[1]; return [x[0] / k, x[1] / k]; }; g.na = m(seg[i - 1]); g.nb = m(seg[i + 1]); });
  return s.laid = { seg, all: at }; };
/** 마디 g 에서 옆으로 d 벗어난 줄이 시작하고 끝나는 자리. 바깥 줄은 길고 안쪽 줄은 짧다 */
const lo = (g, d) => (g.na[0] * g.u[0] + g.na[1] * g.u[1]) * d, hi = (g, d) => g.l + (g.nb[0] * g.u[0] + g.nb[1] * g.u[1]) * d;
/** 가운데 길로 x 만큼 갔을 때 그 줄이 가 있는 자리. 줄마다 제 길이에 맞춰 가므로 모서리에서 건너뛰지 않는다 */
const along = (g, x, d) => { const a = lo(g, d), b = hi(g, d); return x < 0 ? a + x : x > g.l ? b + x - g.l : a + (b - a) * x / g.l; }, dot = (g, y, d) => [g.a[0] + g.u[0] * y + g.n[0] * d, g.a[1] + g.u[1] * y + g.n[1] * d];
const spread = (i) => (i - 1) * P;

/** 한 획. from 부터 to 까지 그린다. 뒤의 줄이 앞의 줄을 넘어갈 때는 종이색 틈을 두고 위로 지나간다 */
const ink = (g2, s, live) => {
  const { seg } = lay(s), n = seg.length, reach = (i) => s.go + PENS[i][1] * W, from = s.from;
  /** 마디 j 의 x0 부터 x1 까지. D 는 그 줄의 가운데, d0 과 d1 은 두 가장자리. 마디의 끝은 이웃과 비스듬히 맞닿고 가운데에서 끊긴 끝은 반듯하다 */
  const quad = (j, D, d0, d1, x0, x1) => { const g = seg[j], y0 = along(g, x0, D), y1 = along(g, x1, D), a = (d) => dot(g, j && x0 <= 0 ? lo(g, d) : j ? Math.max(lo(g, d), y0) : y0, d), b = (d) => dot(g, j < n - 1 ? (x1 >= g.l ? hi(g, d) : Math.min(hi(g, d), y1)) : y1, d); return [a(d0), b(d0), b(d1), a(d1)]; };
  const piece = (j, i) => { const g = seg[j], x0 = j ? Math.max(0, from - g.at) : from, x1 = Math.min(j === n - 1 && !s.full ? 1e9 : g.l, reach(i) - g.at); return x1 > x0 ? [x0, x1] : null; };
  const fill = (q) => { g2.beginPath(); q.forEach(([x, y], k) => (k ? g2.lineTo(x, y) : g2.moveTo(x, y))); g2.closePath(); g2.fill(); };
  const near = P - W;   // 줄 사이의 틈. 아래에 있는 줄과도 이만큼 떨어진다
  for (let j = 0; j < n; j++) {
    const got = [0, 1, 2].map((i) => piece(j, i)); g2.fillStyle = PAPER; got.forEach((r, i) => r && fill(quad(j, spread(i), spread(i) - W / 2 - near, spread(i) + W / 2 + near, ...r)));
    got.forEach((r, i) => { if (!r) return; const d = spread(i), b = j && r[0] === 0 && piece(j - 1, i), B = quad(j, d, d - W / 2, d + W / 2, ...r); g2.fillStyle = PENS[i][0];
      if (!b) return fill(B); const A = quad(j - 1, d, d - W / 2, d + W / 2, ...b); fill([A[0], A[1], B[1], B[2], A[2], A[3]]); });   // 이음매가 보이지 않게 앞 마디와 한 번에
  }
  if (live) PENS.forEach(([color], i) => { // 촉: 몸통과 틈을 두고 제 줄을 따라간다. 모서리에서도 길이는 그대로다
    const x = reach(i), d = spread(i), L = W * 1.27; if (x <= from) return; let j = n - 1; while (j && seg[j].at > x) j--;
    const walk = (far) => { let k = j, y = along(seg[j], x - seg[j].at, d) + far; while (k < n - 1 && y > hi(seg[k], d)) { y -= hi(seg[k], d); k++; y += lo(seg[k], d); } return dot(seg[k], y, d); }, a = walk(W * .24), v = sub(walk(W * .24 + L), a), l = len(v), u = [v[0] / l, v[1] / l], t = (f, d) => [a[0] + u[0] * f - u[1] * d, a[1] + u[1] * f + u[0] * d];
    const tip = (o) => [t(-o, -W / 2 - o), t(L + o, -W * .08 - o), t(L + o, W * .08 + o), t(-o, W / 2 + o)]; g2.fillStyle = PAPER; fill(tip(near)); g2.fillStyle = color; fill(tip(0)); });
};
const sheet = (g2, w, h) => { g2.fillStyle = PAPER; g2.fillRect(0, 0, w, h); g2.fillStyle = DOT; for (let c = 0; c <= cols; c++) for (let r = 0; r <= rows; r++) { const [x, y] = spot([c, r]); g2.fillRect(x - 2, y - 2, 4, 4); } };
const scene = (g2, w, h) => { sheet(g2, w, h); strokes.forEach((s, i) => ink(g2, s, i === strokes.length - 1)); };

/* ── 움직임 ── 펜은 길의 끝까지 따라간다. 멀면 빠르고 가까우면 느리다 */
const goal = (s) => s.rest ? -2.7 * W : s.full ? lay(s).all + W : Math.max(lay(s).all - 2.7 * W, REST);
/** 다 그은 획은 밑그림(under)에 구워 두고, 움직이는 획만 다시 그린다. 많이 그어도 느려지지 않는다 */
const under = document.createElement('canvas'); let fresh = false;
const draw = () => {
  const pen = (c) => { const g = c.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0); return g; }, end = strokes.at(-1);
  if (!fresh) { under.width = cv.width; under.height = cv.height; fresh = true; sheet(pen(under), vw, vh); strokes.forEach((s) => { s.dry = false; }); }
  for (const s of strokes) { if (s.dry) continue; if (s === end || s.leave || s.go !== goal(s)) break; ink(pen(under), s); s.dry = true; }   // 그은 차례대로만 굽는다
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(under, 0, 0); pen(cv); for (const s of strokes) if (!s.dry) ink(g, s, s === end);
};
/** 종이가 작아져 밖에 남은 자리는 가장 가까운 칸으로 */
const hold = ([c, r]) => [Math.max(0, Math.min(cols, c)), Math.max(0, Math.min(rows, r))];
/** 지우고 나면 펜 세 자루만 그 자리에 남는다 */
const rest = (s) => { const { seg } = lay(s), u = seg.at(-1).u; s.dir = DIR.findIndex((d) => Math.abs(d[0] / len(d) - u[0]) < .01 && Math.abs(d[1] / len(d) - u[1]) < .01); s.nodes = [hold(s.nodes.at(-1))]; s.laid = null; s.back = false; s.rest = true; s.go = goal(s); s.from = s.go - REST; };
/** 한 획을 dt 만큼 움직인다. 아직 움직이면 true */
const move = (s, dt) => {
  if (calm.matches) { s.go = goal(s); if (s.back) rest(s); if (s.leave) s.gone = true; return false; }
  const end = goal(s), gap = end - s.go; let more = false;
  if (s.leave) { s.from += Math.max(1500, (s.go - s.from) * 6) * dt; s.gone = s.from > s.go + 3 * W; return true; }
  if (Math.abs(gap) > .4) { const v = s.pace ? Math.min(s.pace, Math.abs(gap) * 7 + 40) : Math.max(260, Math.abs(gap) * 13); s.go += Math.sign(gap) * Math.min(Math.abs(gap), v * dt); more = true; } else s.go = end;
  if (s.back) { const g = s.go - REST - s.from; s.from += Math.max(0, Math.min(g, Math.max(500, g * 9) * dt)); if (!more && s.go - REST - s.from < .5) rest(s); more = true; }
  return more;
};
const tick = (t) => { raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; let more = false; for (const s of strokes) if (!s.dry) more = move(s, dt) || more; strokes = strokes.filter((s) => !s.gone); draw(); if (more) wake(); };
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

/* ── 긋기 ── */
/** 칸이 하나뿐이면 아직 긋지 않은 것이다. 펜 세 자루가 그 자리에서 쉰다 */
const start = (node, dir = 0) => { const s = { nodes: [node], dir, rest: true, go: -2.7 * W, from: -2.7 * W - REST }; strokes.push(s); return s; };
const inside = ([c, r]) => c >= 0 && r >= 0 && c <= cols && r <= rows;
const put = (s, to, d) => { s.nodes.push(to); s.dir = d; s.laid = null; if (s.rest) { s.rest = false; s.go = s.from = 0; } return true; };
const next = (s, d) => { const [c, r] = s.nodes.at(-1); return [c + DIR[d][0], r + DIR[d][1]]; }, been = (s, [c, r]) => s.nodes.slice(-14).some((n) => c === n[0] && r === n[1]);
/** 손끝 쪽으로 한 칸. 직각까지만 꺾으므로 뒤로 갈 때는 옆으로 돌아 나온다. 가까워지지 않는 걸음은 멀리 있을 때만 딛는다 */
const step = (s, x, y) => {
  const away = (n) => { const [a, b] = spot(n); return Math.hypot(x - a, y - b) / G; }, now = away(s.nodes.at(-1)); let best = null;
  for (const t of s.rest ? [0, 1, 2, 3, 4, 5, 6, 7] : [-2, -1, 0, 1, 2]) { const d = (s.dir + t + 8) % 8, to = next(s, d); if (!inside(to)) continue;
    const far = away(to) + (been(s, to) ? 1.6 : 0), cost = far + (s.rest ? 0 : Math.abs(t) * .04); if (!best || cost < best.cost) best = { cost, d, to, gain: now - far }; }
  return !!best && (best.gain >= .2 || now >= 1.7) && put(s, best.to, best.d);
};
/** 방향키로 한 칸. 직각보다 더 꺾어야 하면 그쪽으로 직각만 꺾고, 막혔으면 반대쪽으로 돈다 */
const turn = (s, want) => { const t = (want - s.dir + 8) % 8, ways = s.rest || t < 3 || t > 5 ? [want] : (t === 5 ? [6, 2] : [2, 6]).map((x) => (s.dir + x) % 8), d = ways.find((x) => inside(next(s, x)) && !been(s, next(s, x))) ?? ways.find((x) => inside(next(s, x))); return d !== undefined && put(s, next(s, d), d); };
const chase = (s, x, y) => { x = Math.max(ox, Math.min(ox + cols * G, x)); y = Math.max(oy, Math.min(oy + rows * G, y)); for (let i = 0; i < 40 && step(s, x, y); i++); };
/** 처음 긋는 순간 먼저 그려 둔 그림은 빠져나가고, 쉬던 펜은 손끝으로 온다 */
const pick = () => { const s = strokes.at(-1); if (!touched && s) s.leave = true; touched = true; if (s?.rest || s?.back) strokes.pop(); };
/** 손을 떼지 않고 아주 길게 그으면 곧은 자리에서 둘로 나눈다. 앞의 것은 구워 두므로 느려지지 않는다 */
const split = (s) => { const n = s.nodes, k = n.length - 2, a = n[k - 1], b = n[k], c = n[k + 1]; if (c[0] - b[0] !== b[0] - a[0] || c[1] - b[1] !== b[1] - a[1]) return s;
  s.nodes = n.slice(0, k + 1); s.laid = null; s.full = true; const rest = s.go - lay(s).all; s.go = goal(s); const more = start(b, s.dir); put(more, c, s.dir); more.go = Math.max(0, rest); return more; };
const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const near = ([x, y]) => hold([Math.round((x - ox) / G), Math.round((y - oy) / G)]);
cv.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; held = { id: e.pointerId, from: at(e), s: null }; cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (held?.id !== e.pointerId) return; const p = at(e);
  if (!held.s) { const v = sub(p, held.from); if (len(v) < 7 || (e.pointerType === 'touch' && Math.abs(v[0]) <= Math.abs(v[1]))) return;   // 손가락으로 위아래로 밀면 페이지가 움직인다
    pick(); held.s = start(near(held.from), (Math.round(Math.atan2(v[1], v[0]) / (Math.PI / 4)) + 8) % 8); }
  for (const q of e.getCoalescedEvents?.() || []) chase(held.s, ...at(q)); chase(held.s, ...p); if (held.s.nodes.length > 500) held.s = split(held.s); wake(); });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { if (held?.id === e.pointerId) held = null; });
cv.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 0, ArrowDown: 2, ArrowLeft: 4, ArrowUp: 6 }[e.key]; if (d === undefined || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); if (held) return;
  let s = strokes.at(-1); if (!touched || !s) { pick(); s = start([cols >> 1, rows >> 1], d); } if (s.back) rest(s); turn(s, d); wake(); });
wipe.addEventListener('click', () => { touched = true; const s = strokes.at(-1); held = null; if (!s) return; strokes = [s]; delete s.pace; s.back = !s.rest; fresh = false; wake(); });
keep.addEventListener('click', () => { const c = Object.assign(document.createElement('canvas'), { width: vw * 2, height: vh * 2 }), g2 = c.getContext('2d'); g2.scale(2, 2); scene(g2, vw, vh);
  c.toBlob((b) => { if (!b) return; const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'THRE3RIC CANVAS 펜 세 자루.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); });

/* ── 처음 보이는 그림 ── 왼쪽 밖에서 들어와 한 바퀴 돌고 오른쪽에서 멈춘다 */
const hello = () => { const s = Object.assign(start([-2, rows], 0), { rest: false, go: 0, from: 0 }), go = (d, n = 1) => { for (let i = 0; i < n; i++) { const c = s.nodes.at(-1); s.nodes.push([c[0] + DIR[d][0], c[1] + DIR[d][1]]); } s.dir = d; }, up = Math.max(1, rows - 3), x = Math.max(2, Math.round(cols * .34));
  go(0, x + 2); go(7); go(6, up); go(5); go(4); go(3); go(2, up); go(1); const rise = Math.min(rows, Math.max(1, cols - s.nodes.at(-1)[0] - 4)), left = cols - s.nodes.at(-1)[0] - rise; go(0, Math.max(1, Math.floor(left * .55))); go(7, rise); go(0, Math.max(0, cols - s.nodes.at(-1)[0])); s.laid = null; s.pace = Math.max(900, cols * G * 1.15); return s; };
/** 종이의 크기가 바뀌면 그림을 새 칸 안으로 옮긴다. 다 들어가지 않으면 그림은 두고 펜만 종이 안에 세운다 */
const fit = () => {
  strokes = strokes.filter((s) => !s.leave); const all = strokes.flatMap((s) => s.nodes), by = [cols, rows].map((max, i) => { const v = all.map((n) => n[i]), lo = Math.min(...v), hi = Math.max(...v); return hi - lo > max ? 0 : hi > max ? max - hi : lo < 0 ? -lo : 0; });
  for (const s of strokes) { s.nodes = s.nodes.map(([c, r]) => [c + by[0], r + by[1]]); s.laid = null; if (s.back) rest(s); if (s.rest) s.nodes = s.nodes.map(hold); s.go = goal(s); if (s.rest) s.from = s.go - REST; }
  const s = strokes.at(-1); if (s && !inside(s.nodes.at(-1))) { held = null; start(hold(s.nodes.at(-1)), s.dir); }
};
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w || !h || (w === vw && h === vh && r === ratio)) return; vw = w; vh = h; ratio = r; cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio);
  W = w < 560 ? 14 : w < 900 ? 17 : 20; P = W * 1.3; G = P * 3; REST = W * 2.6; const m = W * 2.7; fresh = false; cols = Math.floor((w - m * 2) / G); rows = Math.floor((h - m * 2) / G); ox = (w - cols * G) / 2; oy = (h - rows * G) / 2;
  if (!touched) { strokes = []; if (shown) { const s = hello(); s.go = goal(s); } }
  else fit(); draw(); wake(); };
new ResizeObserver(size).observe(cv); addEventListener('resize', size); size();   // 배율만 바뀌면 resize 만 온다
new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect(); shown = true; if (!touched) { strokes = []; fresh = false; const s = hello(); if (calm.matches) s.go = goal(s); wake(); } }, { threshold: .45 }).observe(cv);
