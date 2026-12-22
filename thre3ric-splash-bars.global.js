(function(){
/*!
 * THRE3RIC 부팅 스플래시 v2 — 세 줄판
 * E 도 3 도 가로줄 세 개다. 0.57 / 0.90 / 1.27초에 화면을 가득 채우는 세 줄이 휙휙 지나가고,
 * 길게 늘어났다 작아지면서 3 을 스쳐 지나 E 가 된다. 모일 때 제자리보다 살짝 더 눌렸다가 되돌아온다(쫀득함).
 * 끝에는 세 줄이 다시 벌어지며 걷히고, 그 뒤로 게임 화면이 드러난다. 빛 · 그라데이션 없음.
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
const VERSION = '2.2.0';

/** deep · mid 는 지나가는 줄에만 쓰는 파랑 톤온톤. 모두 단색이고, 다 모인 뒤에는 E3 블루(accent) 한 색이다 */
const THEMES = {
  dark: { bg: '#000000', ink: '#FFFFFF', accent: '#1F75FF', deep: '#0B2F80', mid: '#1652D8' },
  light: { bg: '#FFFFFF', ink: '#0B0A16', accent: '#1F75FF', deep: '#0B2F80', mid: '#1652D8' },
};

/** 박자 시각(ms). 앞의 셋은 다른 판과 같은 0.57 / 0.90 / 1.27초, e 는 E 의 화음, out 은 퇴장 시작 */
const BEAT = { b1: 570, b2: 900, b3: 1270, e: 1915, out: 3370 };
const EXIT_MS = 780;

/**
 * 움직임의 시간표(ms). 앞 동작이 끝나기 전에 다음 동작이 시작되게 겹쳐서 한 흐름으로 잇는다.
 *   pull: 줄마다 카메라가 물러나는 세 걸음 · shrink: 화면 가득한 세 줄이 완성 크기까지 작아진다
 *   right · left: 줄의 양 끝이 화면 밖에서 들어온다 (왼쪽은 붙어 있듯 늦게 떨어진다)
 *   gather: 줄의 끝이 보이기 시작 · turn: 3 이 E 로 바뀌기 시작 · settled: 탄력까지 멎어 정확히 E · still: 카메라도 멎음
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
  still: 3170,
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
const CREEP = bez(0.25, 0.25, 0.5, 1);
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
const SYMBOL_SHARE = 0.26; // 화면 높이에서 심볼이 차지하는 몫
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
/** 조각들을 기울여서 한 번에 칠한다. 화면 가운데에 높이 yc 가 오고, k 는 단위당 픽셀 */
function drawPieces(ctx, v, k, pieces, yc = H / 2) {
  ctx.save();
  ctx.translate(v.w / 2, v.h / 2);
  ctx.scale(k, k);
  ctx.beginPath();
  for (const p of pieces) trace(ctx, p.map(([x, y]) => [x, y - yc - x * TAN]));
  ctx.fill();
  ctx.restore();
}
/** 정본 심볼 그대로 */
function drawSymbol(ctx, v) {
  ctx.save();
  ctx.translate(v.w / 2, v.h / 2);
  ctx.scale(v.symK, v.symK);
  ctx.beginPath();
  trace(ctx, E_PTS.map(([x, y]) => [x - HX, y - x * TAN + E3.lift - VIEW_H / 2]));
  ctx.fillStyle = v.th.accent;
  ctx.fill();
  ctx.restore();
}

/* ---------- 장면 1: 세 줄이 지나간다 ---------- */
/** 첫 줄부터 E 까지 한 번도 멈추지 않고 물러나는 카메라 */
function camera(t, v) {
  const { h, symK } = v;
  const [a, b, c] = TIME.pull.map(([from, to]) => seg(t, from, to, STRIDE));
  const d = seg(t, ...TIME.shrink, SETTLE);
  const zoom =
    Math.log(0.0052 * h) + Math.log(0.0042 / 0.0052) * a + Math.log(0.00222 / 0.0042) * b + Math.log(0.00152 / 0.00222) * c + Math.log(symK / (0.00152 * h)) * d;
  const drift = 0.02 * (1 - seg(t, TIME.shrink[0], TIME.still, CREEP)); // E 가 머무는 동안에도 아주 조금 가라앉는다
  return { k: Math.exp(zoom) * (1 + 0.05 * (1 - d)) * (1 + drift), yc: 100 + 172 * b + 118 * c - 40 * d };
}
/** 앞머리가 휙 지나가고, 뒤따르는 빛이 지나간 자리에 어두운 제 색이 남는다. 셋째 줄의 파랑은 윗줄들까지 번진다 */
function drawBars(ctx, t, v) {
  const { th } = v;
  const { b1, b2, b3 } = BEAT;
  const { k, yc } = camera(t, v);
  const half = (0.5 * v.w) / k + 210;
  const paint = (color, piece) => {
    ctx.fillStyle = color;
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
    { dir: 1, head: [b1 - 120, b1 + 125], trail: [b1 - 125, b1 + 345], wash: [b3 - 40, b3 + 200], own: mix(th.mid, th.deep, seg(t, b1, b2 + 220, STRIDE)) },
    { dir: -1, head: [b2 - 120, b2 + 125], trail: [b2 - 60, b2 + 262], wash: [b3 - 105, b3 + 150], own: mix(th.accent, th.mid, 0.55 + 0.45 * seg(t, b2, b3, STRIDE)) },
    { dir: 1, head: [b3 - 155, b3 + 125] },
  ];
  lines.forEach(({ dir, head, trail, wash, own }, i) => {
    const front = edge(head, dir, HEAD);
    if (front.p <= 0) return undefined;
    const whole = longBar(i, half + 300 - HX);
    const bar = front.p >= 1 ? whole : cutBar(whole, front.c, front.lean)[dir > 0 ? 0 : 1];
    if (!trail) return paint(th.accent, bar);
    const over = edge(wash, -dir, TRAIL);
    if (over.p >= 1) return paint(th.accent, bar);
    if (over.p > 0) return twoTone(bar, over, dir, own, th.accent);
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
function gathering(t, v) {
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
  return threeToE(state, l, r).map((p) => p.map(([x, y]) => [x * sx, H / 2 + (y - H / 2) * sy]));
}
const LETTER_E = [longBar(0, 0), longBar(1, 0), longBar(2, 0), rect(-HX, -HX + xs)];

function drawScene(ctx, t, v) {
  if (t < TIME.gather) return drawBars(ctx, t, v);
  if (t >= TIME.still) return drawSymbol(ctx, v);
  const { k, yc } = camera(t, v);
  ctx.fillStyle = v.th.accent;
  return drawPieces(ctx, v, k, t >= TIME.settled ? LETTER_E : gathering(t, v), yc);
}

/* ---------- 장면 3: 줄이 벌어지며 걷힌다 ---------- */
/** E 의 세 줄이 화면을 채우고, 한 줄씩 엇갈려 걷히며 뒤의 게임 화면이 드러난다. e 는 0~1 */
function drawExit(ctx, e, v) {
  const { th } = v;
  const grow = seg(e, 0, 0.7, CALM);
  const k = logLerp(v.symK, (1.06 * (v.h + v.w * TAN)) / H, grow);
  const ext = grow * ((0.56 * v.w) / k + 260 + xs - HX);
  const shut = seg(e, 0.6, 1, SOFT) * (SLIT / 2 + 1); // 줄 사이 틈도 닫혀 바탕이 남지 않는다
  const ys = [[0, y1 + shut], [y1 + SLIT - shut, y2 + shut], [y2 + SLIT - shut, H]];
  const holes = [];
  const blue = [];
  ys.forEach(([a, b], i) => {
    const [[l0], [r0], [r1], [l1]] = longBar(i, ext);
    const dir = i === 1 ? -1 : 1;
    const w = seg(e, 0.36 + i * 0.06, 0.86 + i * 0.06, SOFT);
    const reach = HX + ext + SLOPE * 150;
    const c = dir * lerp(-reach, reach, w);
    const ym = (BAR_Y[i][0] + BAR_Y[i][1]) / 2;
    const c0 = Math.min(r0, Math.max(l0, c - (a - ym) * SLOPE));
    const c1 = Math.min(r1, Math.max(l1, c - (b - ym) * SLOPE));
    const left = [[l0, a], [c0, a], [c1, b], [l1, b]];
    const right = [[c0, a], [r0, a], [r1, b], [c1, b]];
    if (w > 0) holes.push(dir > 0 ? left : right);
    if (w < 1) blue.push(dir > 0 ? right : left);
  });
  blue.push(rect(-HX - ext, -HX - ext + xs));
  if (holes.length) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    drawPieces(ctx, v, k, holes);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = th.accent;
  drawPieces(ctx, v, k, blue);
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
      mask.fillStyle = color || '#000';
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

/* ---------- 소리 (Web Audio 합성, 파일 없음) ---------- */
/** at(ms) → 오디오 시각. 이미 지나간 소리는 null */
function soundKit(ac, out, at) {
  const rate = ac.sampleRate;
  const noise = ac.createBuffer(1, Math.floor(rate * 1.5), rate);
  const nd = noise.getChannelData(0);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < nd.length; i++) nd[i] = rnd();
  // 짧은 방 울림
  const ir = ac.createBuffer(2, Math.floor(rate * 1.7), rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length;
      lp += (rnd() - lp) * lerp(0.55, 0.12, x);
      d[i] = lp * Math.pow(1 - x, 3.2);
    }
  }
  const room = ac.createConvolver();
  room.buffer = ir;
  const wet = ac.createGain();
  wet.gain.value = 0.32;
  room.connect(wet).connect(out);

  const gainEnv = (t0, peak, attack, decay, send = true) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(peak * 0.0008, t0 + attack + decay);
    g.gain.linearRampToValueAtTime(0, t0 + attack + decay + 0.02);
    g.connect(out);
    if (send) g.connect(room);
    return g;
  };
  const tone = (f, t0, dur, dest) => {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t0);
    o.connect(dest);
    o.start(t0);
    o.stop(t0 + dur);
    return o;
  };
  const on = (ms, fn) => {
    const t0 = at(ms);
    if (t0 !== null) fn(t0);
  };
  const kit = {
    /** 낮은 '둥' */
    sub: (ms, f0, f1, peak, decay) => on(ms, (t0) => {
      const o = tone(f0, t0, decay + 0.1, gainEnv(t0, peak, 0.005, decay, false));
      o.frequency.exponentialRampToValueAtTime(f1, t0 + decay * 0.6);
    }),
    /** 나무채로 친 듯한 둥근 음 (FM) */
    mallet: (ms, f, peak, decay) => on(ms, (t0) => {
      const g = gainEnv(t0, peak, 0.004, decay);
      const o = tone(f, t0, decay + 0.1, g);
      const m = ac.createGain();
      m.gain.setValueAtTime(f * 1.6, t0);
      m.gain.exponentialRampToValueAtTime(1, t0 + 0.16);
      m.connect(o.frequency);
      tone(f * 3.98, t0, 0.3, m);
      tone(f * 2.001, t0, decay * 0.5 + 0.1, gainEnv(t0, peak * 0.16, 0.004, decay * 0.5));
    }),
    /** 공기가 지나가는 소리. p0→p1 은 화면에서 줄이 지나가는 방향을 따라간다 */
    air: (ms, dur, peak, f0, f1, p0, p1) => on(ms, (t0) => {
      const d = dur / 1000;
      const src = ac.createBufferSource();
      src.buffer = noise;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(f0, t0);
      bp.frequency.exponentialRampToValueAtTime(f1, t0 + d);
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + d * 0.62);
      g.gain.linearRampToValueAtTime(0, t0 + d);
      const pan = ac.createStereoPanner();
      pan.pan.setValueAtTime(p0, t0);
      pan.pan.linearRampToValueAtTime(p1, t0 + d);
      src.connect(bp).connect(g).connect(pan);
      pan.connect(out);
      pan.connect(room);
      src.start(t0);
      src.stop(t0 + d + 0.02);
    }),
    /** 바닥에 깔리는 낮은 울림 */
    pad: (from, to, f, peak) => on(from, (t0) => {
      const t1 = t0 + (to - from) / 1000;
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(peak, t1);
      g.gain.linearRampToValueAtTime(0, t1 + 1.1);
      g.connect(out);
      for (const [m, a] of [[1, 1], [2, 0.5], [3, 0.16]]) {
        const og = ac.createGain();
        og.gain.value = a;
        og.connect(g);
        tone(f * m, t0, t1 - t0 + 1.2, og);
      }
    }),
    chord: (ms, notes, peak, decay) => notes.forEach((f, i) => kit.mallet(ms + i * 7, f, peak * (i ? 0.75 : 1.1), decay)),
  };
  return kit;
}
/** 줄마다 휙 · 둥, 작아지는 동안 긴 바람, E 에서 화음 하나, 퇴장할 때 다시 바람 */
function score(k) {
  const { b1, b2, b3, e, out } = BEAT;
  k.pad(300, 1500, 55, 0.09);
  [[b1, 220, 98, -0.8], [b2, 293.66, 110, 0.8], [b3, 440, 130, -0.8]].forEach(([hit, note, low, side], i) => {
    k.air(hit - 150, 260, 0.13 + i * 0.012, 520 + i * 200, 3400 + i * 900, side, -side);
    k.air(hit + 40, 330, 0.035, 2400, 500, -side, 0);
    k.sub(hit, low, low * 0.46, 0.32 + i * 0.05, 0.5 + i * 0.08);
    k.mallet(hit, note, 0.11, 1.4);
    k.mallet(hit, note / 2, 0.065, 1.1);
  });
  k.air(1195, 170, 0.06, 2600, 5000, 0.6, -0.6);
  k.air(1230, 170, 0.06, 3000, 5600, -0.6, 0.6);
  k.pad(1700, 2300, 82.41, 0.05);
  k.air(1165, 755, 0.075, 2600, 380, 0.6, 0.1);
  k.air(1732, 470.4, 0.035, 380, 1300, -0.4, 0.4);
  k.pad(1672, e, 110, 0.05);
  k.sub(e, 104, 50, 0.3, 0.8);
  k.chord(e, [110, 220, 329.63, 440], 0.085, 2.4);
  k.air(out, 400, 0.1, 300, 2400, 0, 0);
  [-0.7, 0.7, -0.7].forEach((side, i) => k.air(out + 260 + i * 48, 260, 0.05, 2200, 5200, side, -side));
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
    master.gain.value = opts.volume ?? 0.7;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    master.connect(comp).connect(ac.destination);
    const zero = ac.currentTime - (performance.now() - startedAt) / 1000;
    score(soundKit(ac, master, (ms) => {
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
 * opts: parent(기본 document.body = 전체 화면) · theme('dark' | 'light') · background / ink / accent(#RRGGBB) ·
 *       sound(기본 true) · volume · audioContext · skippable(기본 true) · holdMs(끝 화면을 더 보여 줄 시간) ·
 *       reducedMotion(기본: 기기 설정을 따름) · freezeAt(검수용: 그 시각에서 멈춘 화면) ·
 *       motionBlur(기본 true. 화면이 뚜렷이 밀리는 느린 기기에서는 저절로 꺼진다)
 * 반환: Promise<{ skipped: boolean }>
 */
function playThre3ricSplash(opts = {}) {
  const base = THEMES[opts.theme] || THEMES.dark;
  const th = { ...base, bg: opts.background || base.bg, ink: opts.ink || base.ink, accent: opts.accent || base.accent };
  const parent = opts.parent || document.body;
  const full = parent === document.body;
  const reduced = opts.reducedMotion === true || (opts.reducedMotion !== false && prefersReducedMotion());
  const outAt = (reduced ? 1100 : BEAT.out) + Math.max(0, opts.holdMs || 0);
  const TOTAL = outAt + (reduced ? 400 : EXIT_MS);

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

  const view = { th };
  const drawBlurred = blurrer(ctx, view);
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
    view.symK = Math.min((SYMBOL_SHARE * h) / VIEW_H, (0.5 * w) / W);
    ctx.setTransform(cw / w, 0, 0, ch / h, 0, 0);
  };
  const paint = (g, t) => {
    const e = clamp((t - outAt) / (TOTAL - outAt));
    if (e > 0) drawExit(g, e, view);
    else drawScene(g, Math.min(t, BEAT.out), view);
  };
  const render = (t) => {
    measure();
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    if (reduced) {
      ctx.globalAlpha = seg(t, 0, 300);
      drawSymbol(ctx, view);
      ctx.globalAlpha = 1;
      overlay.style.opacity = String(1 - seg(t, outAt, TOTAL, FADE));
    } else if (blur) {
      // 3 이 E 로 바뀌는 동안은 셔터를 조금 더 오래 연다
      const change = t > TIME.gather && t < TIME.settled ? Math.sin((Math.PI * (t - TIME.gather)) / (TIME.settled - TIME.gather)) : 0;
      drawBlurred(t, Math.max(pace, lerp(SHUTTER, 14, change)), paint);
    } else {
      paint(ctx, t);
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
      unbind();
      sound?.finish();
      finish(false);
    };
    const skip = (ev) => {
      if (over || (ev.type === 'keydown' && (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey))) return;
      over = true;
      unbind();
      sound?.stop();
      cancelAnimationFrame(raf);
      clearTimeout(guard);
      const from = Number(overlay.style.opacity || 1);
      overlay.animate([{ opacity: from }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
      setTimeout(() => finish(true), 180);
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
