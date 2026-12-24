(function(){
/*!
 * THRE3RIC 부팅 스플래시 v2 — 세 줄판
 * E 도 3 도 가로줄 세 개다. 0.57 / 0.90 / 1.27초에 화면을 가득 채우는 세 줄이 휙휙 지나가고,
 * 길게 늘어났다 작아지면서 3 을 스쳐 지나 E 가 된다. 모일 때 제자리보다 살짝 더 눌렸다가 되돌아온다(쫀득함).
 * 셋째 박자에 세 줄이 한꺼번에 켜지며 E3 블루에서 나온 은은한 그라데이션이 들고, 걷힐 때까지 남는다. E 가 앉은 뒤에는 색이 바뀌지 않는다.
 * 끝에는 E 가 한 번 움츠렸다가 벌어지고, 위아래 두 줄은 오른쪽 · 가운데 줄은 왼쪽으로 엇갈려 걷히며 게임 화면이 드러난다.
 * 소리는 건반만. 341ms 의 고른 박으로 시 · 미 · 솔#, 한 박 쉬고 E3(미)에 앉는다. E3 는 로고의 이름이자 음 이름이다.
 * 이 파일은 tools/build.mjs 가 tools/splash-bars.template.js 로부터 만든다. 고칠 때는 템플릿을 고친다.
 *
 * 사용 (워드마크판 · 심볼판과 함수 이름 · 옵션이 같다 — 불러오는 파일만 바꾸면 된다):
 *   import { playThre3ricSplash } from './thre3ric-splash-bars.js';
 *   await playThre3ricSplash();            // 끝나거나 건너뛰면 resolve
 *   startGame();
 * 걷히는 줄 사이로 뒤가 비치므로, 게임의 첫 화면을 미리 깔아 두면 자연스럽게 이어진다.
 *
 * 화면은 시각 t 하나로 정해지는 함수로 캔버스에 그린다. 어느 시각에 멈춰도 같은 그림이 나온다.
 */
const E3 = {"W":540,"H":700,"t":40,"xs":183.6,"y1":210,"y2":448,"xd":378,"dh":34,"skew":14,"lift":134.64}; // 블록 E 치수 (기울이기 전): W H t xs y1 y2 xd dh, skew(도), lift(기울여서 올라간 높이)
const VERSION = '2.5.0';

/** sunk · deep · mid 는 지나가는 줄에만 쓰는 파랑 톤온톤. 너무 어두우면 첫 1초가 번쩍거린다(2.4 까지 #082159 · #0B2F80) */
const THEMES = {
  dark: { bg: '#000000', ink: '#FFFFFF', accent: '#1F75FF', sunk: '#1246BC', deep: '#1450CF', mid: '#1652D8' },
  light: { bg: '#FFFFFF', ink: '#0B0A16', accent: '#1F75FF', sunk: '#1246BC', deep: '#1450CF', mid: '#1652D8' },
};
/**
 * 은은한 그라데이션. [자리(0~1), 색, E3 블루보다 밝은 쪽인가]. 가운데는 정확히 E3 블루이고 위는 조금 밝게, 아래는 조금 깊게 간다.
 * 색은 build.mjs 의 INTRO_TONE 에서 만든다. 멈춘 로고 파일에는 쓰지 않는다
 */
const TONE = [[0,"#3D8CFF",true],[0.0625,"#3A8AFF",true],[0.125,"#3687FF",true],[0.1875,"#3284FF",true],[0.25,"#2E81FF",true],[0.3125,"#297DFF",true],[0.375,"#257AFF",true],[0.4375,"#2177FF",true],[0.48,"#1F75FF",true],[0.5,"#1E74FE",false],[0.5625,"#1B71FB",false],[0.625,"#196EF7",false],[0.6875,"#176AF3",false],[0.75,"#1566EE",false],[0.8125,"#1363EA",false],[0.875,"#1260E6",false],[0.9375,"#105DE3",false],[1,"#0F5AE0",false]];
const TONE_DIR = [-0.42, 0.91]; // 색이 깊어지는 방향(오른쪽, 아래). 빛은 오른쪽 위에서 든다

/** 박자 시각(ms). 앞의 셋은 다른 판과 같은 0.57 / 0.90 / 1.27초, e 는 E 가 되는 순간, out 은 퇴장 시작 */
const BEAT = { b1: 570, b2: 900, b3: 1270, e: 1915, out: 3470 };
const EXIT_MS = 783;

/**
 * 움직임의 시간표(ms). 앞 동작이 끝나기 전에 다음 동작이 시작되게 겹쳐서 한 흐름으로 잇는다.
 *   pull: 줄마다 카메라가 물러나는 세 걸음 · shrink: 화면 가득한 세 줄이 완성 크기까지 작아진다
 *   right · left: 줄의 양 끝이 화면 밖에서 들어온다 (왼쪽은 붙어 있듯 늦게 떨어진다)
 *   gather: 줄의 끝이 보이기 시작 · turn: 3 이 E 로 바뀌기 시작 · settled: 탄력까지 멎어 정확히 E. 카메라는 퇴장할 때까지 아주 천천히 물러난다
 */
const TIME = {
  pull: [[380, 900], [510, 1130], [850, 1470]],
  shrink: [1165, 1990],
  right: [1476, 1945],
  left: [1490, 1945],
  gather: 1476,
  turn: 1670,
  turnMs: 300,
  settled: 2260,
};
/** 쫀득함의 세기. 0 이면 탄력 없이 매끈하게 모인다 */
const CHEW = 1;

/* ---------- 계산 ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, e) => a + (b - a) * e;
/** 크기처럼 곱으로 변하는 값의 중간 */
const logLerp = (a, b, e) => Math.exp(lerp(Math.log(a), Math.log(b), e));
/** cubic-bezier 이징 */
function bez(x1, y1, x2, y2) {
  const f = (a, b, u) => ((1 - 3 * b + 3 * a) * u + (3 * b - 6 * a)) * u * u + 3 * a * u;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const u = (lo + hi) / 2;
      if (f(x1, x2, u) < x) lo = u;
      else hi = u;
    }
    return f(y1, y2, (lo + hi) / 2);
  };
}
const SOFT = bez(0.4, 0, 0.2, 1);
const HEAD = bez(0.3, 0.1, 0.4, 1); // 줄의 앞머리: 휙
const TRAIL = bez(0.3, 0.2, 0.7, 0.88); // 뒤따르는 빛: 거의 고른 빠르기로 다음 줄까지 흐른다
const RUSH = bez(0.35, 0.12, 0.5, 1); // 셋째 박자에 파랑이 윗줄들로 번지는 빠르기
const DRIFT = bez(0.2, 0.3, 0.7, 0.84); // 머무는 E: 끝까지 멎지 않고 흐른다
const GLIDE = bez(0.4, 0.05, 0.45, 0.95); // 세 줄이 엇갈려 걷히는 빠르기
const THIN = bez(0.45, 0, 0.6, 0.86); // 검은 틈이 가늘어지는 빠르기. 실선이 된 채 오래 머물지 않게 끝이 살아 있다
const FADE = bez(0.6, 0, 0.85, 0.4);
/** 출발과 도착에서 빠르기도 가속도도 0. 언제 움직이기 시작했는지 모르게 떠나고 스르르 멎는다 */
const CALM = (x) => {
  const u = 1 - Math.pow(1 - clamp(x), 1.2);
  return Math.min(1, u * u * u * (10 - 15 * u + 6 * u * u)); // 반올림으로 1 을 넘으면 뒤의 계산이 깨진다
};
/** CALM 보다 앞에서 힘을 받고 뒤가 길게 풀린다 */
const SETTLE = (x) => CALM(1 - Math.pow(1 - clamp(x), 1.3));
/** 가운데가 고른 부드러운 곡선 */
const EVEN = (x) => {
  const q = clamp(x);
  return 0.5 * q * q * (3 - 2 * q) + 0.5 * (q - Math.sin(2 * Math.PI * q) / (2 * Math.PI));
};
/** 빠르기가 종 모양으로 오르내리는 걸음. 절반씩 겹쳐 이으면 전체 빠르기가 거의 고르다 */
const STRIDE = (x) => {
  const q = clamp(x);
  return q - Math.sin(2 * Math.PI * q) / (2 * Math.PI);
};
/** t 가 from→to 로 갈 때 0→1 */
const seg = (t, from, to, ease = (x) => x) => ease(clamp((t - from) / (to - from)));

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, e) {
  if (e <= 0) return a;
  if (e >= 1) return b;
  const p = hex(a);
  const q = hex(b);
  return `#${p.map((v, i) => Math.round(lerp(v, q[i], e)).toString(16).padStart(2, '0')).join('')}`;
}

/* ---------- 블록 E 의 모양 ----------
 * 좌표는 기울이기 전, 가로 가운데가 0. 3 과 E 는 똑같은 세 줄에 줄 사이를 막는 두 조각의 자리만 다르다. */
const { W, H, t: SLIT, xs, y1, y2, xd, dh } = E3;
const VIEW_H = H + E3.lift;
const TAN = Math.tan((E3.skew * Math.PI) / 180);
const HX = W / 2;
const SYMBOL_SHARE = [0.3, 0.42]; // 심볼이 차지하는 몫: 화면 높이의, 화면 폭의 (둘 중 작은 쪽)
const BAR_Y = [[0, y1], [y1 + SLIT, y2], [y2 + SLIT, H]];
/** 가운데 줄의 비스듬한 끝이 위 · 아래에서 물러난 길이 */
const CUT_TOP = dh;
const CUT_BOTTOM = W - xd;
const SLOPE = (CUT_BOTTOM - CUT_TOP) / (y2 - y1 - SLIT);
const E_PTS = [
  [0, 0], [W, 0], [W, y1], [xs, y1], [xs, y1 + SLIT], [W - dh, y1 + SLIT], [xd, y2],
  [xs, y2], [xs, y2 + SLIT], [W, y2 + SLIT], [W, H], [0, H],
];
const rect = (l, r, a = 0, b = H) => [[l, a], [r, a], [r, b], [l, b]];
const mirror = (poly) => poly.map(([x, y]) => [-x, y]);
/** 줄 하나. over 는 양 끝이 글자보다 더 나간 길이 */
const longBar = (i, over) => {
  const [a, b] = BAR_Y[i];
  const [top, low] = i === 1 ? [HX - CUT_TOP, HX - CUT_BOTTOM] : [HX, HX];
  return [[-top - over, a], [top + over, a], [low + over, b], [-low - over, b]];
};
/** 조각에서 x 가 at 보다 왼쪽인 부분만 남긴다. 비스듬한 끝도 정확히 잘린다 */
function keepLeft(poly, at) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    if (p[0] <= at) out.push(p);
    if (p[0] <= at !== q[0] <= at) out.push([at, lerp(p[1], q[1], (at - p[0]) / (q[0] - p[0]))]);
  });
  return out;
}
const keepRight = (poly, at) => mirror(keepLeft(mirror(poly), -at));
/** 줄을 비스듬한 선에서 둘로 자른다. [왼쪽, 오른쪽] */
function cutBar([[l0, a], [r0], [r1, b], [l1]], c, lean) {
  const ym = (a + b) / 2;
  const c0 = Math.min(r0, Math.max(l0, c - (a - ym) * lean));
  const c1 = Math.min(r1, Math.max(l1, c - (b - ym) * lean));
  return [[[l0, a], [c0, a], [c1, b], [l1, b]], [[c0, a], [r0, a], [r1, b], [c1, b]]];
}
/** 모든 조각을 같은 방향으로 감는다. 방향이 다르면 겹친 자리가 비어 보인다 */
const clockwise = (poly) => (poly.reduce((n, [x, y], i) => n + x * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * y, 0) < 0 ? poly.slice().reverse() : poly);

function trace(ctx, pts) {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
/** 조각들을 기울여서 한 번에 칠한다. 글자의 가운데(v.cx, v.cy)에 높이 yc 가 오고, k 는 단위당 픽셀 */
function drawPieces(ctx, v, k, pieces, yc = H / 2) {
  ctx.save();
  ctx.translate(v.cx, v.cy);
  ctx.scale(k, k);
  ctx.beginPath();
  for (const p of pieces) trace(ctx, p.map(([x, y]) => [x, y - yc - x * TAN]));
  ctx.fill();
  ctx.restore();
}
/** 정본 심볼 그대로 */
function drawSymbol(ctx, v) {
  ctx.save();
  ctx.translate(v.cx, v.cy);
  ctx.scale(v.symK, v.symK);
  ctx.beginPath();
  trace(ctx, E_PTS.map(([x, y]) => [x - HX, y - x * TAN + E3.lift - VIEW_H / 2]));
  ctx.fillStyle = dye(ctx, v.th.lit, BEAT.out, v);
  ctx.fill();
  ctx.restore();
}

/* ---------- 은은한 그라데이션 ----------
 * 셋째 박자에 켜진 파랑(th.lit)에만 입힌다. 장면은 색을 이름(문자열)으로만 적고, 실제로 칠할 때 그라데이션으로 바꾼다.
 * 그래야 번짐이 색을 한 가지로 세어 빠르게 그린다. */
/** 지금 카메라. 퇴장 때는 퇴장의 크기를 따른다 */
const lens = (t, v) => (t > v.outAt ? { k: exitSize(t - v.outAt, v).k, yc: H / 2 } : camera(Math.min(t, BEAT.out), v));
/** 지금 입힐 그라데이션 { a, b, c, stops }. a·x + b·y + c 가 0 에서 1 로 가는 쪽으로 깊어진다(x, y 는 기울이기 전 글자의 단위). 단색이면 null */
function tint(t, v) {
  // 화면에 이미 있는 단색 E 에 앉을 때(landOn)는 작아지는 동안 단색으로 돌아와, 앉는 순간 이미 같은 색이다
  const stay = v.land ? 1 - seg(t, 1430, 1890, CALM) : 1;
  if (stay <= 0) return null;
  // 셋째 박자에는 환하게 켜지고, 작아지면서 깊이가 생긴다. E 가 앉은 뒤에는 더 바뀌지 않는다
  const deepen = (v.land ? 0.25 : lerp(0.15, 1, seg(t, 1290, 1860, CALM))) * stay;
  // 줄이 화면을 채울 때는 화면에, 글자가 되면 글자에 맞춰 색의 폭도 함께 줄어든다
  let wide = Infinity;
  if (t > v.outAt) wide = HX + Math.max(0, exitSize(t - v.outAt, v).ext);
  else if (t >= TIME.gather) {
    const { l, r } = pose(t, v);
    wide = Math.max(HX, (l + r) / 2);
  }
  const [dx, dy] = TONE_DIR;
  const reach = Math.abs(dx) * Math.min(wide, Math.max(HX, (0.5 * v.w) / lens(t, v).k)) + (Math.abs(dy) * H) / 2;
  const [a, b] = [dx / (2 * reach), dy / (2 * reach)];
  return { a, b, c: 0.5 - (b * H) / 2, stops: TONE.map(([at, color, light]) => [at, mix(v.th.accent, color, light ? stay : deepen)]) };
}
/** 칠할 색. 받아 적는 가짜 캔버스에는 이름만 준다 */
function dye(g, color, t, v) {
  const look = color === v.th.lit && color !== v.th.accent && !g.layers ? tint(t, v) : null;
  if (!look) return color;
  // 기울인 뒤의 좌표(x, y - x·TAN - yc)로 옮긴다
  const [gx, gy] = [look.a + look.b * TAN, look.b];
  const n = gx * gx + gy * gy;
  const from = -(look.c + look.b * lens(t, v).yc) / n;
  const fill = g.createLinearGradient(from * gx, from * gy, from * gx + gx / n, from * gy + gy / n);
  for (const [at, c] of look.stops) fill.addColorStop(at, c);
  return fill;
}

/* ---------- 장면 1: 세 줄이 지나간다 ---------- */
/** 첫 줄부터 E 까지 한 번도 멈추지 않고 물러나는 카메라 */
function camera(t, v) {
  const { h, symK } = v;
  const [a, b, c] = TIME.pull.map(([from, to]) => seg(t, from, to, STRIDE));
  const d = seg(t, ...TIME.shrink, SETTLE);
  const zoom =
    Math.log(0.0052 * h) + Math.log(0.0042 / 0.0052) * a + Math.log(0.00222 / 0.0042) * b + Math.log(0.00152 / 0.00222) * c + Math.log(symK / (0.00152 * h)) * d;
  const drift = v.land ? 0 : 0.05 * (1 - seg(t, TIME.shrink[0], BEAT.out, DRIFT)); // E 가 머무는 동안에도 아주 천천히 물러난다
  return { k: Math.exp(zoom) * (1 + 0.05 * (1 - d)) * (1 + drift), yc: 100 + 172 * b + 118 * c - 40 * d };
}
/**
 * 앞머리가 휙 지나가고, 뒤따르는 빛이 지나간 자리에 어두운 제 색이 남는다.
 * 셋째 박자가 가장 세다: 직전에 윗줄들이 한 톤 더 가라앉았다가, 셋째 줄이 치고 들어오는 힘에 한꺼번에 파랗게 켜진다.
 */
function drawBars(ctx, t, v) {
  const { th } = v;
  const { b1, b2, b3 } = BEAT;
  const { k, yc } = camera(t, v);
  const half = (0.5 * v.w) / k + 210;
  const paint = (color, piece) => {
    ctx.fillStyle = dye(ctx, color, t, v);
    drawPieces(ctx, v, k, [piece], yc);
  };
  /** 화면을 가로지르는 비스듬한 선 */
  const edge = ([from, to], dir, ease) => {
    const p = seg(t, from, to, ease);
    return { p, c: dir * lerp(-half, half, p), lean: SLOPE * lerp(2.7, 1.1, p) };
  };
  /** 한 줄을 두 색으로. 지나온 쪽을 선 밑으로 살짝 더 넣어 이음선이 비치지 않게 한다 */
  const twoTone = (bar, { c, lean }, dir, behind, ahead) => {
    const back = dir > 0 ? 0 : 1;
    paint(behind, cutBar(bar, c + (dir * 0.75) / k, lean)[back]);
    paint(ahead, cutBar(bar, c, lean)[1 - back]);
  };
  const lines = [
    { dir: 1, head: [b1 - 120, b1 + 125], trail: [b1 - 125, b1 + 345], wash: [b3 - 45, b3 + 100], own: mix(mix(th.mid, th.deep, seg(t, b1, b2 + 220, STRIDE)), th.sunk, seg(t, b2 + 40, b3, STRIDE)) },
    { dir: -1, head: [b2 - 120, b2 + 125], trail: [b2 - 60, b2 + 262], wash: [b3 - 75, b3 + 70], own: mix(mix(th.accent, th.mid, 0.55 + 0.45 * seg(t, b2, b3, STRIDE)), th.deep, 0.55 * seg(t, b2 + 60, b3, STRIDE)) },
    { dir: 1, head: [b3 - 120, b3 + 105] },
  ];
  lines.forEach(({ dir, head, trail, wash, own }, i) => {
    const front = edge(head, dir, HEAD);
    if (front.p <= 0) return undefined;
    const whole = longBar(i, half + 300 - HX);
    const bar = front.p >= 1 ? whole : cutBar(whole, front.c, front.lean)[dir > 0 ? 0 : 1];
    if (!trail) return paint(th.lit, bar);
    const over = edge(wash, -dir, RUSH);
    if (over.p >= 1) return paint(th.lit, bar);
    if (over.p > 0) return twoTone(bar, over, dir, own, th.lit);
    const tail = edge(trail, dir, TRAIL);
    if (tail.p >= 1) return paint(own, bar);
    if (tail.p <= 0) return paint(th.accent, bar);
    return twoTone(bar, tail, dir, own, th.accent);
  });
}

/* ---------- 장면 2: 작아지며 3 을 지나 E ---------- */
/**
 * 3 과 E 사이의 모양. shut: 왼쪽이 막힌 정도 · slide: 틈 두 줄이 오른쪽으로 밀린 정도 · open: 오른쪽이 열린 정도 · l, r: 줄의 양 끝
 * 가운데 줄의 끝과 틈을 막는 조각을 비스듬한 선 하나가 한꺼번에 쓸고 지나간다. 그래서 동작이 겹쳐도 모서리에 홈이 남지 않는다.
 */
function threeToE({ shut, slide, open }, l, r) {
  const over = SLOPE * SLIT; // 선이 아래 틈까지 다 지나가는 데 더 필요한 거리
  const dl = (CUT_BOTTOM + over) * shut;
  const dr = (CUT_BOTTOM + over) * open - over;
  const [a1, b1] = BAR_Y[1];
  const middle = [[CUT_TOP - l - dl, a1], [r - CUT_TOP + CUT_BOTTOM - dr, a1], [r - dr, b1], [CUT_BOTTOM - l - dl, b1]];
  const pieces = [rect(-l, r, ...BAR_Y[0]), keepRight(keepLeft(middle, r), -l), rect(-l, r, ...BAR_Y[2])];
  if (slide <= 0) return [...pieces, rect(r - xs, r)]; // 아직 3
  const FAR = 4000;
  const leftLine = (y) => CUT_TOP - l - dl + (y - a1) * SLOPE;
  const rightLine = (y) => r - dr + (y2 - y) * SLOPE;
  // 틈을 막는 조각은 이음선이 비치지 않게 위아래 줄 속으로 15 씩 물린다
  for (const [a, b] of [[y1 - 15, y1 + SLIT + 15], [y2 - 15, y2 + SLIT + 15]]) {
    const onLeft = keepLeft([[leftLine(a), a], [FAR, a], [FAR, b], [leftLine(b), b]], -l + xs * slide);
    if (onLeft.length > 2) pieces.push(keepRight(onLeft, -l));
    const onRight = keepRight([[-FAR, a], [rightLine(a), a], [rightLine(b), b], [-FAR, b]], r - xs + xs * slide);
    if (slide < 1 && onRight.length > 2) pieces.push(keepLeft(onRight, r));
  }
  return pieces.filter((p) => p.length > 2).map(clockwise);
}
/**
 * 쫀득함. 직선은 지키고 비율만 바꾼다. 길게 늘어난 만큼 얇아지고, 모일 때 제자리보다 조금 더 눌렸다가 되돌아온다.
 * 몸통, 틈, 가운데 팔이 차례로 조금씩 늦게 출렁여서 말랑하게 멎는다.
 */
function pose(t, v) {
  const wide = Math.max(HX, (0.5 * v.w) / camera(TIME.gather, v).k + 200); // 처음에는 양 끝이 화면 밖에 있다
  const r = logLerp(wide, HX, seg(t, ...TIME.right, SETTLE));
  const l = logLerp(wide, HX, CALM(seg(t, ...TIME.left) ** 1.1));
  const calm = 1 - seg(t, TIME.settled - 150, TIME.settled, CALM); // 끝에서는 정확히 정본 모양
  const wobble = (from, period, fade) => {
    const x = t - from;
    return x <= 0 ? 0 : seg(x, 0, 95, CALM) * Math.exp(-x / fade) * Math.sin((2 * Math.PI * x) / period) * calm;
  };
  const body = wobble(1762, 350, 135);
  const slit = wobble(1825, 330, 115);
  const arm = wobble(1890, 310, 110);
  const thin = lerp(1, Math.pow((l + r) / W, -0.07 * CHEW), seg(t, TIME.gather, 1590, CALM));
  const sx = 1 - 0.125 * CHEW * body;
  const sy = (1 + 0.1 * CHEW * body) * thin;
  const c = (t - TIME.turn) / TIME.turnMs;
  const state = {
    shut: seg(c, -0.2, 0.44, EVEN),
    slide: seg(c, 0, 0.72, EVEN) + 0.1 * CHEW * slit,
    open: seg(c, 0.22, 1.22, SETTLE) + 0.12 * CHEW * arm,
  };
  return { l, r, sx, sy, state };
}
function gathering(t, v) {
  const { l, r, sx, sy, state } = pose(t, v);
  return threeToE(state, l, r).map((p) => p.map(([x, y]) => [x * sx, H / 2 + (y - H / 2) * sy]));
}
const LETTER_E = [longBar(0, 0), longBar(1, 0), longBar(2, 0), rect(-HX, -HX + xs)];

function drawScene(ctx, t, v) {
  if (t < TIME.gather) return drawBars(ctx, t, v);
  if (t >= BEAT.out) return drawSymbol(ctx, v);
  const { k, yc } = camera(t, v);
  ctx.fillStyle = dye(ctx, v.th.lit, t, v);
  return drawPieces(ctx, v, k, t >= TIME.settled ? LETTER_E : gathering(t, v), yc);
}

/* ---------- 장면 3: 움츠렸다 벌어지며 엇갈려 걷힌다 ---------- */
/**
 * 위아래 두 줄은 오른쪽으로, 가운데 줄은 왼쪽으로 같은 순간에 빠진다. 세 선은 기울기가 같고 화면 한가운데에서 만난다.
 * 줄 사이의 틈은 절반으로 가늘어졌다가 줄과 거의 함께 사라진다. ms 는 퇴장을 시작한 뒤의 시간
 */
function exitSize(ms, v) {
  // 움츠림: 세로보다 가로가 더 눌린다. 벌어지는 힘이 이어받아 멈추는 순간이 없다
  const pinch = seg(ms, 0, 150, SOFT) * (1 - seg(ms, 120, 340, CALM));
  const t = ms - 93;
  const grow = seg(t, 0, 520, SETTLE);
  const push = 1 + 0.045 * seg(t, 180, 830, STRIDE); // 카메라가 끝까지 아주 천천히 다가간다
  const k = logLerp(v.symK, (1.06 * (v.h + v.w * TAN)) / H, grow) * (1 - 0.035 * pinch) * push;
  return { t, k, ext: grow * ((0.56 * v.w) / k + 260 + xs - HX) - 0.075 * W * pinch, go: seg(t, 215, 632, GLIDE) };
}
function drawExit(ctx, ms, v) {
  const { t, k, ext, go } = exitSize(ms, v);
  const wide = (0.5 * v.w) / k;
  const tall = (0.5 * v.h) / k + wide * TAN;
  // 줄마다 제 높이의 한가운데를 축으로 삼아, 위아래 줄의 선이 같은 자리에서 나란히 간다
  const [far, near] = [Math.max(H / 2, tall), BAR_Y[1]];
  const axis = [(H / 2 - far + BAR_Y[0][1]) / 2, (near[0] + near[1]) / 2, (H / 2 + far + BAR_Y[2][0]) / 2];
  const reach = wide + SLOPE * Math.max(axis[1] - near[0], BAR_Y[0][1] - axis[0]) + 14;
  const c = lerp(-reach, reach, go);
  const line = (i) => (y) => (i === 1 ? -c : c) - (y - axis[i]) * SLOPE;
  const slit = SLIT * lerp(1, 0.5, seg(t, 40, 330, CALM)) * (1 - seg(t, 345, 665, THIN)) - (2 / k) * seg(t, 555, 665);
  const shut = (SLIT - slit) / 2;
  const FAR = 3 * wide + 900;
  const edge = [[-FAR, BAR_Y[0][1] + shut], [BAR_Y[1][0] - shut, BAR_Y[1][1] + shut], [BAR_Y[2][0] - shut, FAR]];
  const going = t > 215;
  if (going) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    drawPieces(ctx, v, k, edge.map(([a, b], i) => {
      const x = line(i);
      return i === 1 ? [[x(a), a], [FAR, a], [FAR, b], [x(b), b]] : [[-FAR, a], [x(a), a], [x(b), b], [-FAR, b]];
    }).map(clockwise));
    ctx.globalCompositeOperation = 'source-over';
  }
  const blue = [0, 1, 2].map((i) => {
    const [[l0], [r0], [r1], [l1]] = longBar(i, ext);
    const a = BAR_Y[i][0] - (i > 0 ? shut : 0);
    const b = BAR_Y[i][1] + (i < 2 ? shut : 0);
    if (!going) return [[l0, a], [r0, a], [r1, b], [l1, b]];
    const x = line(i);
    const cut = i === 1 ? Math.min : Math.max;
    return [[cut(l0, x(a)), a], [cut(r0, x(a)), a], [cut(r1, x(b)), b], [cut(l1, x(b)), b]];
  });
  if (t < 330) blue.push(rect(-HX - ext, -HX - ext + xs));
  ctx.fillStyle = dye(ctx, v.th.lit, v.outAt + ms, v);
  drawPieces(ctx, v, k, blue);
}

/* ---------- 질감 ----------
 * 작품의 세계에 맞춰 재료만 바꾼다. 움직임 · 박자 · 소리 · E3 블루는 그대로다.
 *   paper: 종이. 크림색 종이 위로 파란 색종이 세 장이 미끄러져 들어온다. 결은 화면이 아니라 종이에 붙어 있어서
 *          종이와 함께 움직이고 작아진다. 왼쪽 기둥은 띠를 접어 만든다: 3 이 E 로 바뀔 때 접히고, 접힌 자국은 걷힐 때까지 남는다 */
const LOOKS = {
  paper: { bg: '#FAF5EA', sunk: '#0E3178', deep: '#123F96', mid: '#1A5ADB' },
};
/** 결이 이어지는 종이 무늬 한 칸. [밝은 알갱이, 어두운 알갱이, 밝은 섬유, 어두운 섬유] 의 세기 */
function pulp(size, seed, [gl, gd, fl, fd]) {
  const g = document.createElement('canvas').getContext('2d');
  g.canvas.width = g.canvas.height = size;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const px = g.createImageData(size, size);
  for (let i = 0; i < px.data.length; i += 4) {
    const n = rnd() + rnd() - 1;
    px.data[i] = px.data[i + 1] = px.data[i + 2] = n > 0 ? 255 : 0;
    px.data[i + 3] = Math.abs(n) * (n > 0 ? gl : gd);
  }
  g.putImageData(px, 0, 0);
  g.lineCap = 'round';
  for (let i = 0; i < size / 3; i++) {
    const [x, y, a, bend, len] = [rnd() * size, rnd() * size, rnd() * Math.PI * 2, (rnd() - 0.5) * 1.8, size * (0.02 + rnd() * 0.07)];
    const f = 0.35 + 0.65 * rnd();
    g.strokeStyle = i % 3 ? `rgba(255,255,255,${fl * f})` : `rgba(24,16,4,${fd * f})`;
    g.lineWidth = 0.5 + rnd() * 0.8;
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        g.beginPath();
        g.moveTo(x + dx, y + dy);
        g.quadraticCurveTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len, x + dx + Math.cos(a + bend) * len * 1.9, y + dy + Math.sin(a + bend) * len * 1.9);
        g.stroke();
      }
    }
  }
  return g.canvas;
}
/** 평평한 그림에 종이를 입힌다. under: 바탕 종이의 결(파란 종이보다 먼저) · over: 파란 종이의 결 · 접은 자국 · 그림자 */
function paperSkin(ctx, v) {
  const main = ctx.canvas;
  const sheet = document.createElement('canvas').getContext('2d');
  const drawSheet = blurrer(sheet, v);
  const SIZE = 512;
  const ground = pulp(SIZE, 5, [28, 12, 0.45, 0.06]);
  const dyed = pulp(SIZE, 77, [18, 25, 0.17, 0.13]);
  /** 글자의 좌표(기울이기 전)로 그리게 한다 */
  const inLetter = (g, k, yc, fn) => {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.translate(v.cx, v.cy);
    g.scale(k, k);
    g.transform(1, -TAN, 0, 1, 0, -yc);
    fn();
    g.restore();
  };
  /** 카메라가 멀어져도 결이 뭉개지지 않게, 크기가 두 배씩 다른 결 두 겹을 이어 가며 칠한다 */
  const grain = (g, tile, k, x0, x1, a, b, ox, oy) => {
    const level = -Math.log2(k * v.dpr);
    const n = Math.floor(level);
    for (const [i, weight] of [[n, 1 - (level - n)], [n + 1, level - n]]) {
      if (weight < 0.02) continue;
      const s = 2 ** i;
      const [dx, dy] = [ox + s * 137 * (i & 3), oy + s * 211 * (i & 1)];
      g.save();
      g.globalAlpha = weight;
      g.translate(dx, dy);
      g.scale(s, s);
      g.fillStyle = g.createPattern(tile, 'repeat');
      g.fillRect((x0 - dx) / s, (a - dy) / s, (x1 - x0) / s, (b - a) / s);
      g.restore();
    }
  };
  /** 지금 종이가 놓인 자리: 배율, 높이, 줄마다 밀린 거리, 왼쪽 기둥의 왼쪽 끝과 접힌 정도 */
  const where = (t, outAt) => {
    if (t > outAt) {
      const { k, ext, go } = exitSize(t - outAt, v);
      const slide = go * (v.w / k + 400);
      return { k, yc: H / 2, move: [slide, -slide, slide], left: -HX - ext, fold: 1, sx: 1, sy: 1 };
    }
    const { k, yc } = camera(Math.min(t, BEAT.out), v);
    const come = (b, wait, dir) => dir * 2 * ((0.5 * v.w) / k + 210) * (seg(t, b - 120, b + wait, HEAD) - 1);
    const move = [come(BEAT.b1, 125, 1), come(BEAT.b2, 125, -1), come(BEAT.b3, 105, 1)];
    if (t < TIME.gather) return { k, yc, move, left: 0, fold: 0, sx: 1, sy: 1 };
    const { l, sx, sy, state } = pose(t, v);
    return { k, yc, move, left: -l, fold: clamp(state.slide), sx, sy };
  };
  const band = [[-9000, y1 + SLIT / 2], [y1 + SLIT / 2, y2 + SLIT / 2], [y2 + SLIT / 2, 9000]];
  /** 접힌 왼쪽 기둥. 띠가 꺾여 넘어간 쪽은 빛을 덜 받고, 접힌 선은 종이가 터서 밝다 */
  const folded = (g, k, left, fold) => {
    const X = left + xs;
    const w = Math.max(2.2, 1 / (k * v.dpr));
    const area = (color, pts) => {
      g.fillStyle = color;
      g.beginPath();
      trace(g, pts);
      g.fill();
    };
    g.globalAlpha = fold;
    const dim = g.createLinearGradient(left, 0, X, 0);
    dim.addColorStop(0, 'rgba(4,20,82,0.1)');
    dim.addColorStop(1, 'rgba(4,20,82,0.34)');
    area(dim, [[left - 2, 0], [left, 0], [X, y1], [X, y2 + SLIT], [left, H], [left - 2, H]]);
    const tail = g.createLinearGradient(X, 0, X + xs * 0.55, 0);
    tail.addColorStop(0, 'rgba(4,20,82,0.2)');
    tail.addColorStop(1, 'rgba(4,20,82,0)');
    area(tail, [[X, y1 + SLIT], [X + xs * 0.55, y1 + SLIT], [X + xs * 0.55, y2], [X, y2]]);
    const line = 'rgba(214,228,255,0.42)';
    area(line, [[left, 0], [left + w * 1.5, 0], [X, y1 - w], [X, y1]]);
    area(line, [[X - w / 2, y1 + SLIT], [X + w / 2, y1 + SLIT], [X + w / 2, y2], [X - w / 2, y2]]);
    area(line, [[X, y2 + SLIT], [X, y2 + SLIT + w], [left + w * 1.5, H], [left, H]]);
  };
  return {
    under(t, outAt) {
      const { k, yc } = where(t, outAt);
      const far = Math.max(v.w, v.h) / k;
      inLetter(ctx, k, yc, () => grain(ctx, ground, k, -far, far, yc - 1.5 * far, yc + 1.5 * far, 0, 0));
    },
    over(t, shutter, paint, outAt) {
      if (sheet.canvas.width !== main.width || sheet.canvas.height !== main.height) {
        sheet.canvas.width = main.width;
        sheet.canvas.height = main.height;
      }
      const scale = ctx.getTransform();
      sheet.setTransform(1, 0, 0, 1, 0, 0);
      sheet.clearRect(0, 0, main.width, main.height);
      sheet.setTransform(scale);
      if (shutter) drawSheet(t, shutter, paint);
      else paint(sheet, t);
      const { k, yc, move, left, fold, sx, sy } = where(t, outAt);
      const far = Math.max(v.w, v.h) / k + 300;
      inLetter(sheet, k, yc, () => {
        sheet.transform(sx, 0, 0, sy, 0, (H / 2) * (1 - sy));
        move.forEach((ox, i) => {
          const [a, b] = [Math.max(band[i][0], yc - 2 * far), Math.min(band[i][1], yc + 2 * far)];
          if (b > a) grain(sheet, dyed, k, -far, far, a, b, ox, 977 * i);
        });
        // 종이 한 장의 두께: 위쪽이 빛을 조금 더 받는다. 한 글자로 모인 동안에는 기둥에 이음새가 비치지 않게 거둔다
        sheet.globalAlpha = t > outAt ? seg(t - outAt, 200, 420) : 1 - seg(t, TIME.gather, 1640);
        BAR_Y.forEach(([a, b]) => {
          const light = sheet.createLinearGradient(0, a, 0, b);
          light.addColorStop(0, 'rgba(255,255,255,0.07)');
          light.addColorStop(0.4, 'rgba(255,255,255,0)');
          light.addColorStop(1, 'rgba(4,20,82,0.1)');
          sheet.fillStyle = light;
          sheet.fillRect(-far, a - SLIT / 2, 2 * far, b - a + SLIT);
        });
        sheet.globalAlpha = 1;
        if (fold > 0) folded(sheet, k, left, fold);
      });
      // 종이가 바탕에서 떠 있는 높이는 늘 같다. 가까이서 보면 그림자도 크다
      const u = (Math.min(main.width, main.height) / 100) * Math.min(2.2, (k / v.symK) ** 0.35);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.shadowColor = 'rgba(52,38,14,0.36)';
      ctx.shadowBlur = 1.9 * u;
      ctx.shadowOffsetX = 0.35 * u;
      ctx.shadowOffsetY = 0.85 * u;
      ctx.drawImage(sheet.canvas, 0, 0);
      ctx.shadowColor = 'rgba(214,230,255,0.8)';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = -Math.max(1, 0.1 * u);
      ctx.drawImage(sheet.canvas, 0, 0);
      ctx.restore();
    },
  };
}

/* ---------- 움직임 번짐 ----------
 * 빠른 장면이 또렷한 정지 화면 여러 장으로만 이어지면 툭툭 끊겨 보인다. 셔터가 열려 있는 동안처럼 짧은 사이의 모습들을
 * 고르게 겹쳐서 빠를수록 가장자리가 번지게 한다. 느리거나 멈춘 화면은 한 번만 그려 또렷하다. */
const SHUTTER = 10; // ms. 60Hz 한 장(16.7ms)의 0.6
/** 그리는 대신 무엇을 그리는지 받아 적는 가짜 캔버스. color 가 null 이면 뚫린 자리 */
function scribe() {
  let m = [1, 0, 0]; // 배율, 옮긴 x, 옮긴 y
  const stack = [];
  let path = [];
  const at = (x, y) => [m[0] * x + m[1], m[0] * y + m[2]];
  return {
    layers: [], fillStyle: '#000', globalCompositeOperation: 'source-over',
    save() { stack.push(m); },
    restore() { m = stack.pop(); },
    translate(x, y) { m = [m[0], ...at(x, y)]; },
    scale(k) { m = [m[0] * k, m[1], m[2]]; },
    beginPath() { path = []; },
    moveTo(x, y) { path.push([at(x, y)]); },
    lineTo(x, y) { path[path.length - 1].push(at(x, y)); },
    closePath() {},
    fill() { this.layers.push({ color: this.globalCompositeOperation === 'destination-out' ? null : this.fillStyle, polys: path }); },
  };
}
/** 두 순간 사이에 화면에서 가장 많이 움직인 거리(px) */
function distance(a, b, v) {
  if (a.length !== b.length) return Infinity;
  let far = 0;
  const cx = (x) => clamp(x, -30, v.w + 30);
  const cy = (y) => clamp(y, -30, v.h + 30);
  for (let i = 0; i < a.length; i++) {
    const [p, q] = [a[i], b[i]];
    if ((p.color === null) !== (q.color === null) || p.polys.length !== q.polys.length) return Infinity;
    for (let j = 0; j < p.polys.length; j++) {
      if (p.polys[j].length !== q.polys[j].length) return Infinity;
      p.polys[j].forEach(([x, y], n) => {
        const [x2, y2_] = q.polys[j][n];
        far = Math.max(far, Math.abs(cx(x) - cx(x2)), Math.abs(cy(y) - cy(y2_)));
      });
    }
  }
  return far;
}
/** paint(ctx, t) 가 그리는 장면을, t 를 가운데 둔 셔터 시간만큼 번지게 그리는 함수를 만든다 */
function blurrer(ctx, v) {
  const main = ctx.canvas;
  const [mask, sum, veil] = [0, 1, 2].map(() => document.createElement('canvas').getContext('2d'));
  const wipe = (g) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.clearRect(0, 0, main.width, main.height);
  };
  const add = (g, from) => {
    g.globalCompositeOperation = 'lighter';
    g.drawImage(from.canvas, 0, 0);
  };
  return (t, shutter, paint) => {
    const note = (at) => {
      const s = scribe();
      paint(s, at);
      return s.layers;
    };
    const gap = distance(note(t - shutter / 2), note(t + shutter / 2), v);
    if (gap < 0.8) return paint(ctx, t);
    const n = gap < 5 ? 5 : gap < 40 ? 15 : 51; // 255 를 나누어떨어지게 하는 수라야 색이 틀어지지 않는다
    const shots = Array.from({ length: n }, (_, i) => note(t + shutter * ((i + 0.5) / n - 0.5)));
    for (const g of [mask, sum, veil]) {
      if (g.canvas.width !== main.width || g.canvas.height !== main.height) {
        g.canvas.width = main.width;
        g.canvas.height = main.height;
      }
    }
    const scale = ctx.getTransform(); // 화면 배율. 아래에서 ctx 의 변환을 지우므로 미리 받아 둔다
    /** 한 색이 차지한 자리를 n 장에 걸쳐 평균 낸 그림 */
    const average = (color) => {
      wipe(mask);
      mask.setTransform(scale);
      mask.globalCompositeOperation = 'lighter';
      mask.globalAlpha = 1 / n;
      mask.fillStyle = '#000';
      for (const shot of shots) {
        const polys = shot.filter((l) => l.color === color).flatMap((l) => l.polys);
        if (!polys.length) continue;
        mask.beginPath();
        for (const p of polys) trace(mask, p);
        mask.fill();
      }
      mask.setTransform(1, 0, 0, 1, 0, 0);
      mask.globalAlpha = 1;
      mask.globalCompositeOperation = 'source-in';
      const fill = dye(mask, color || '#000', t, v);
      if (typeof fill !== 'string') {
        // 그라데이션은 글자와 같은 카메라로 본다
        const { k } = lens(t, v);
        const far = (v.w + v.h) / k;
        mask.setTransform(scale);
        mask.translate(v.cx, v.cy);
        mask.scale(k, k);
        mask.fillStyle = fill;
        mask.fillRect(-far, -far, 2 * far, 2 * far);
        mask.setTransform(1, 0, 0, 1, 0, 0);
        return;
      }
      mask.fillStyle = fill;
      mask.fillRect(0, 0, main.width, main.height);
    };
    const colors = [...new Set(shots.flat().map((l) => l.color))];
    wipe(sum);
    for (const color of colors) {
      if (color === null) continue;
      average(color);
      add(sum, mask);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (colors.includes(null)) {
      // 뚫린 자리와 파랑이 함께 번지는 곳에 바탕색이 비치지 않게, 둘을 더한 만큼만 바탕을 걷어 낸다
      average(null);
      wipe(veil);
      add(veil, mask);
      add(veil, sum);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(veil.canvas, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.drawImage(sum.canvas, 0, 0);
    ctx.restore();
    return undefined;
  };
}

/* ---------- 소리 (Web Audio 합성, 파일 없음) ----------
 * E3 는 음 이름이기도 하다(164.81Hz 의 미). 줄마다 E 화음의 음이 하나씩 올라가고, 셋째 줄에서 화음의 '3음'(솔#)이 울린다.
 * 3 이 E 로 바뀌는 넷째 박은 쉬고, 다섯째 박에 E3 가 앉는다. 이 박자와 음은 모든 작품에서 같다. */
/** 박자표(ms). 한 박 341ms(1분에 176박): 하나, 둘, 셋, 쉬고, E, 쉬고, 여운 … 열한째 박에 줄이 엇갈린다 */
const PULSE = { a: 560, b: 901, c: 1242, e: 1924, echo: 2606, cross: 3970 };
const NOTE = { E1: 41.2, B1: 61.74, E2: 82.41, B2: 123.47, E3: 164.81, B3: 246.94, E4: 329.63, G4s: 415.3, E5: 659.26 };
/** 건반. at(ms) → 오디오 시각. 이미 지나간 소리는 null */
function piano(ac, out, at) {
  const rate = ac.sampleRate;
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  // 넓은 방의 울림: 18ms 뒤에 시작해 높은 소리부터 먼저 잦아든다. 낮은 소리는 울림에서 빼 탁해지지 않게 한다
  const ir = ac.createBuffer(2, Math.floor(rate * 2.8), rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = Math.floor(rate * 0.018); i < d.length; i++) {
      const x = i / d.length;
      lp += (rnd() - lp) * lerp(0.5, 0.06, Math.sqrt(x));
      d[i] = lp * Math.exp(-5.2 * x) * Math.min(1, (1 - x) * 8);
    }
  }
  const room = ac.createConvolver();
  room.buffer = ir;
  const clear = ac.createBiquadFilter();
  clear.type = 'highpass';
  clear.frequency.value = 190;
  const wet = ac.createGain();
  wet.gain.value = 0.95;
  room.connect(clear).connect(wet).connect(out);

  const on = (ms, fn) => {
    const t0 = at(ms);
    if (t0 !== null) fn(t0);
  };
  const to = (node, pan, send) => {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    node.connect(p);
    p.connect(out);
    if (!send) return;
    const s = ac.createGain();
    s.gain.value = send;
    p.connect(s).connect(room);
  };
  const osc = (type, f, t0, t1, dest, cents = 0) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    o.detune.value = cents;
    o.connect(dest);
    o.start(t0);
    o.stop(t1);
    return o;
  };
  const fall = (t0, peak, attack, decay) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.setTargetAtTime(0, t0 + attack, decay / 5);
    return g;
  };
  return {
    /**
     * 음 하나. 배음은 줄이 뻣뻣한 만큼 조금씩 높게 어긋나고, 세게 칠수록(force 0~1) 밝고, 처음엔 빨리 그 뒤엔 천천히 사라진다.
     * lift: [시작, 끝](ms) 사이에 페달을 떼듯 소리를 거둔다
     */
    key: (ms, f, peak, decay, { pan = 0, force = 0.6, lift = null, send = 0.8 } = {}) => on(ms, (t0) => {
      const bus = ac.createGain();
      const [from, until] = lift ? lift.map(at) : [null, null];
      if (from !== null && until > from) {
        bus.gain.setValueAtTime(1, from);
        bus.gain.setTargetAtTime(0.05, from, (until - from) / 3.4);
      }
      to(bus, pan, send);
      const long = decay * 2.1;
      const rise = 0.0045 + (1 - force) * 0.004;
      for (let n = 1; n <= 9; n++) {
        const hz = f * n * Math.sqrt(1 + 0.00045 * n * n);
        if (hz > 7500) break;
        const loud = (peak / n ** lerp(1.75, 1.05, force)) * (n === 7 ? 0.35 : 1);
        const quick = (decay * 0.24) / (1 + n * 0.35);
        const slow = (decay * 0.9) / (1 + n * 0.28);
        const curve = new Float32Array(400).map((_, i) => {
          const x = (i / 399) * long;
          return loud * (0.62 * Math.exp(-x / quick) + 0.38 * Math.exp(-x / slow)) * (1 - i / 399) ** 0.25;
        });
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(loud, t0 + rise);
        g.gain.setValueCurveAtTime(curve, t0 + rise + 0.0005, long);
        g.connect(bus);
        // 한 음에 줄이 둘: 아주 조금 어긋나 살아 있게 울린다
        for (const cents of n < 5 ? [-0.9, 0.9] : [0]) {
          const v = ac.createGain();
          v.gain.value = n < 5 ? 0.5 : 1;
          v.connect(g);
          osc('sine', hz, t0, t0 + long + 0.02, v, cents);
        }
      }
      // 해머가 닿는 둥근 '툭'
      const knock = fall(t0, peak * (0.12 + 0.16 * force), 0.0015, 0.07);
      osc('triangle', 260, t0, t0 + 0.16, knock).frequency.exponentialRampToValueAtTime(110, t0 + 0.05);
      knock.connect(bus);
    }),
    /** 가슴에 닿는 낮은 울림. 작은 스피커에서도 느껴지게 한 옥타브 위를 살짝 섞는다 */
    deep: (ms, f, peak, decay) => on(ms, (t0) => {
      const g = fall(t0, peak, 0.008, decay);
      osc('sine', f * 1.9, t0, t0 + decay * 1.7, g).frequency.exponentialRampToValueAtTime(f, t0 + 0.07);
      to(g, 0, 0);
      const h = fall(t0, peak * 0.22, 0.006, decay * 0.4);
      osc('triangle', f * 2, t0, t0 + decay, h);
      to(h, 0, 0.3);
    }),
  };
}
/** 악보 */
function score(k) {
  const N = NOTE;
  const { a, b, c, e, echo, cross } = PULSE;
  const lift = [c + 300, e - 20]; // 넷째 박은 쉼표
  [[a, N.B3, N.E2, 0.17, 0.42, -0.28, N.E2], [b, N.E4, N.B2, 0.19, 0.5, 0.28, N.B1], [c, N.G4s, N.E2, 0.27, 0.78, 0, N.E2]].forEach(([t, high, low, loud, force, pan, floor], i) => {
    k.key(t, high, loud, 2.2, { pan, force, lift });
    k.key(t, low, loud * 0.72, 2, { force: force * 0.7, lift, send: 0.5 });
    k.deep(t, floor, 0.11 + i * 0.055, 0.42);
  });
  // E 화음은 손끝으로 굴리듯 아주 조금 벌려 친다. 가장 먼저, 가장 크게 닿는 음이 E3
  k.key(e, N.E3, 0.36, 3.4, { force: 0.7 });
  k.key(e, N.E2, 0.22, 3.2, { force: 0.45, send: 0.5 });
  k.key(e + 14, N.B3, 0.085, 3, { force: 0.4, pan: -0.3 });
  k.key(e + 26, N.E4, 0.06, 3, { force: 0.4, pan: 0.3 });
  k.deep(e, N.E1, 0.34, 1.1);
  k.key(echo, N.E5, 0.022, 2, { force: 0.3, pan: 0.32, send: 1.5 });
  // 줄이 엇갈릴 때 처음의 두 음으로 조용히 닫는다
  k.key(cross, N.E3, 0.105, 1.9, { force: 0.35 });
  k.key(cross + 12, N.B3, 0.05, 1.8, { force: 0.3, pan: -0.25 });
  k.key(cross + 24, N.E4, 0.034, 1.8, { force: 0.3, pan: 0.25 });
  k.deep(cross - 6, N.E2, 0.09, 0.5);
}

async function startSound(opts, startedAt) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  const owned = !opts.audioContext;
  try {
    const ac = opts.audioContext || new AC();
    // 사용자 입력 전에는 브라우저가 소리를 막는다. 잠깐만 기다려 보고 안 되면 소리 없이 간다
    if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 80))]);
    if (ac.state !== 'running') {
      if (owned) ac.close();
      return null;
    }
    const master = ac.createGain();
    master.gain.value = opts.volume ?? 0.8;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    master.connect(comp).connect(ac.destination);
    const zero = ac.currentTime - (performance.now() - startedAt) / 1000;
    score(piano(ac, master, (ms) => {
      const at = zero + ms / 1000;
      return at < ac.currentTime - 0.03 ? null : Math.max(at, ac.currentTime);
    }));
    const close = (after) => owned && setTimeout(() => ac.close().catch(() => {}), after);
    return {
      stop() {
        master.gain.setTargetAtTime(0, ac.currentTime, 0.04);
        close(300);
      },
      finish: () => close(2200),
    };
  } catch {
    return null;
  }
}

/* ---------- 재생 ---------- */
function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * 세 줄 부팅 스플래시를 재생한다.
 * opts: look('paper' = 종이 질감. 없으면 기본) · parent(기본 document.body = 전체 화면) · theme('dark' | 'light') · background / ink / accent(#RRGGBB) ·
 *       sound(기본 true) · volume · audioContext · skippable(기본 true) · holdMs(끝 화면을 더 보여 줄 시간) ·
 *       reducedMotion(기본: 기기 설정을 따름) · freezeAt(검수용: 그 시각에서 멈춘 화면) ·
 *       motionBlur(기본 true. 화면이 뚜렷이 밀리는 느린 기기에서는 저절로 꺼진다) ·
 *       landOn(이미 화면에 있는 E3 심볼 요소, 또는 그것을 돌려주는 함수. 주면 걷히는 대신 그 E 자리에 앉으며 2.26초에 끝난다) ·
 *       onLand(E 가 앉은 순간 1.92초에 한 번 부른다. 건너뛰었으면 true 를 받는다)
 * 반환: Promise<{ skipped: boolean }>
 */
function playThre3ricSplash(opts = {}) {
  const base = { ...(THEMES[opts.theme] || THEMES.dark) };
  const look = LOOKS[opts.look] ? opts.look : '';
  Object.assign(base, LOOKS[look]);
  const th = { ...base, bg: opts.background || base.bg, ink: opts.ink || base.ink, accent: opts.accent || base.accent };
  // 셋째 박자에 켜지는 파랑. 같은 색을 소문자로 적어 이름만 다르게 한다. 종이 질감이거나 작품이 다른 색을 쓰면 단색 그대로다
  th.lit = !look && th.accent.toUpperCase() === THEMES.dark.accent ? th.accent.toLowerCase() : th.accent;
  const parent = opts.parent || document.body;
  const full = parent === document.body;
  const reduced = opts.reducedMotion === true || (opts.reducedMotion !== false && prefersReducedMotion());
  const land = !reduced && opts.landOn ? opts.landOn : null; // 화면에 이미 있는 E(또는 그것을 찾아 주는 함수). 걷히는 대신 이 자리에 앉으며 끝난다
  const outAt = (reduced ? 1100 : BEAT.out) + Math.max(0, opts.holdMs || 0);
  const TOTAL = land ? TIME.settled : outAt + (reduced ? 400 : EXIT_MS);

  const overlay = document.createElement('div');
  overlay.setAttribute('data-thre3ric-splash', `${VERSION}-bars`);
  overlay.setAttribute('role', 'img');
  overlay.setAttribute('aria-label', 'THRE3RIC');
  overlay.style.cssText =
    `position:${full ? 'fixed' : 'absolute'};inset:0;z-index:2147483000;overflow:hidden;contain:strict;touch-action:none;` +
    `user-select:none;-webkit-user-select:none;cursor:${opts.skippable === false ? 'default' : 'pointer'};`;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  overlay.appendChild(canvas);
  parent.appendChild(overlay);
  const ctx = canvas.getContext('2d');
  // 그림판을 못 쓰는 기기에서는 가림막을 남기지 않고 바로 작품으로 넘어간다
  if (!ctx) {
    overlay.remove();
    if (land) opts.onLand?.(true);
    return Promise.resolve({ skipped: true });
  }

  const view = { th, outAt: reduced ? Infinity : outAt }; // 움직임을 줄인 화면에는 줄이 걷히는 장면이 없다
  /** E 가 자리에 앉거나 건너뛰면 한 번 알린다. 이때 페이지의 나머지를 보여 주면 된다 */
  let told = false;
  const landed = (skipped = false) => {
    if (told) return;
    told = true;
    opts.onLand?.(skipped);
  };
  const drawBlurred = blurrer(ctx, view);
  const dress = look === 'paper' ? paperSkin(ctx, view) : null;
  let blur = opts.motionBlur !== false;
  let pace = SHUTTER; // 화면이 초당 30장으로 돌면 셔터를 그만큼 길게 열어 한 장 한 장을 이어 준다
  /** 창 크기가 바뀌어도 따라간다 */
  const measure = () => {
    const w = overlay.clientWidth || 1;
    const h = overlay.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.round(w * dpr));
    const ch = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    view.w = w;
    view.h = h;
    view.dpr = cw / w;
    view.symK = Math.min((SYMBOL_SHARE[0] * h) / VIEW_H, (SYMBOL_SHARE[1] * w) / W);
    view.land = !!land;
    // E 가 설 자리는 매번 다시 재서, 화면 크기가 바뀌거나 스크롤해도 맞는다
    const seat = land && (typeof land === 'function' ? land() : land);
    view.goal = null;
    if (seat) {
      const [to, from] = [seat.getBoundingClientRect(), overlay.getBoundingClientRect()];
      view.symK = to.height / VIEW_H;
      view.goal = [to.left - from.left + to.width / 2, to.top - from.top + to.height / 2];
    }
    ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);
  };
  /** 작아지는 동안 글자의 가운데도 E 가 설 자리로 간다 */
  const place = (t) => {
    const go = view.goal ? seg(t, ...TIME.shrink, SETTLE) : 0;
    view.cx = lerp(view.w / 2, view.goal ? view.goal[0] : 0, go);
    view.cy = lerp(view.h / 2, view.goal ? view.goal[1] : 0, go);
  };
  const paint = (g, t) => {
    place(t);
    if (t > outAt) drawExit(g, t - outAt, view);
    else drawScene(g, Math.min(t, BEAT.out), view);
  };
  const render = (t) => {
    measure();
    place(t);
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = th.bg;
    if (!land || t < BEAT.e) ctx.fillRect(0, 0, view.w, view.h); // 앉은 뒤에는 바탕을 비워 뒤의 화면이 그대로 이어진다
    if (land && t >= BEAT.e) landed();
    if (!reduced) dress?.under(t, outAt);
    if (reduced) {
      ctx.globalAlpha = seg(t, 0, 300);
      drawSymbol(ctx, view);
      ctx.globalAlpha = 1;
      overlay.style.opacity = String(1 - seg(t, outAt, TOTAL, FADE));
    } else if (blur) {
      // 3 이 E 로 바뀌는 동안은 셔터를 조금 더 오래 연다
      const change = t > TIME.gather && t < TIME.settled ? Math.sin((Math.PI * (t - TIME.gather)) / (TIME.settled - TIME.gather)) : 0;
      const shutter = Math.max(pace, lerp(SHUTTER, 14, change));
      drawBlurred(t, shutter, paint);
      dress?.over(t, shutter, paint, outAt);
    } else {
      paint(ctx, t);
      dress?.over(t, 0, paint, outAt);
    }
  };

  // 검수용: 특정 시각에서 멈춘 화면
  if (typeof opts.freezeAt === 'number') {
    render(Math.min(opts.freezeAt, TOTAL - 1));
    return Promise.resolve({ skipped: false, frozen: true, overlay });
  }

  const startedAt = performance.now();
  return new Promise((resolve) => {
    let over = false;
    let sound = null;
    let raf = 0;
    if (opts.sound !== false && !reduced) {
      startSound(opts, startedAt).then((s) => {
        if (over) s?.stop();
        else sound = s;
      });
    }
    const unbind = () => {
      overlay.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip, true);
    };
    const finish = (skipped) => {
      cancelAnimationFrame(raf);
      clearTimeout(guard);
      overlay.remove();
      resolve({ skipped });
    };
    const end = () => {
      if (over) return;
      over = true;
      if (land) landed();
      unbind();
      sound?.finish();
      finish(false);
    };
    const skip = (ev) => {
      // Enter · Space 가 뒤에 있는 단추까지 눌러 인트로를 다시 틀지 않게 한다(꾹 눌러 되풀이되는 입력도)
      if (ev.type === 'keydown' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        if (ev.key === ' ') window.addEventListener('keyup', (e) => e.preventDefault(), { capture: true, once: true });
      }
      if (over || (ev.type === 'keydown' && (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey))) return;
      over = true;
      if (land) landed(true);
      unbind();
      sound?.stop();
      cancelAnimationFrame(raf);
      clearTimeout(guard);
      setTimeout(() => finish(true), 180);
      const from = Number(overlay.style.opacity || 1);
      overlay.animate?.([{ opacity: from }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
    };
    // 처음 몇 장으로 이 화면이 원래 도는 빠르기를 잰다(절전 등으로 30장에 묶인 것을 느린 기기로 오해하지 않게).
    // 그 빠르기보다 뚜렷이 밀릴 때만 번짐을 끄고 매끄러운 쪽을 고른다
    let last = 0;
    let slow = 0;
    let usual = 0;
    const gaps = [];
    const pacing = (t) => {
      const gap = last ? t - last : 0;
      last = t;
      if (gap <= 0 || gap >= 200) return;
      if (gaps.length < 7) {
        gaps.push(gap);
        if (gaps.length === 7) {
          usual = Math.min(34, gaps.slice().sort((a, b) => a - b)[3]);
          pace = clamp(0.6 * usual, SHUTTER, 20);
        }
      } else if (blur && gap > Math.max(24, usual * 1.5) && ++slow > 8) blur = false;
    };
    const loop = () => {
      const t = performance.now() - startedAt;
      pacing(t);
      if (t >= TOTAL) return end();
      render(t);
      raf = requestAnimationFrame(loop);
      return undefined;
    };
    // 화면이 가려져 있으면 그리기가 멈춘다. 그래도 게임은 시작되게 한다
    const guard = setTimeout(end, TOTAL + 400);
    if (opts.skippable !== false) {
      overlay.addEventListener('pointerdown', skip);
      window.addEventListener('keydown', skip, true);
    }
    loop();
  });
}

/** 다른 판과 한 페이지에서 같이 불러올 때 헷갈리지 않게 쓰는 다른 이름 */
const playThre3ricBarsSplash = playThre3ricSplash;
const THRE3RIC_SPLASH_VERSION = VERSION;
const THRE3RIC_SPLASH_BEATS = BEAT;

window.THRE3RIC = Object.assign(window.THRE3RIC || {}, { playBarsSplash: playThre3ricSplash, barsBeats: BEAT });
})();
