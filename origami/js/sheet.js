// 도면을 견주고 그리는 셈: 접은 종이를 펼쳤을 때의 선이 도면과 같은가, 다음에 접을 선은 어느 것인가, 도면 맞히기의 보기 고르기.
// 선은 색면을 앞에 두고 본 자리({ a, b, kind })로 다루고, kind는 'valley'(앞으로)나 'mountain'(뒤로)이다.
(root => {
  const { geom: G, fold: F, LEVELS } = root.Ori;
  const TOL = .012, NEED = .04, SLANT = .12;      // 같은 선으로 보는 틈, 빠져도 되는 가장 긴 토막, 나란하다고 보는 기울기(종이 한 변이 1)
  const LIKE = .8;                                // 실루엣이 이보다 많이 겹치면 같은 모양으로 본다
  const len = c => G.dist(c.a, c.b), sum = l => l.reduce((t, c) => t + len(c), 0), longest = l => l.reduce((m, c) => Math.max(m, len(c)), 0);

  // 접힌 선을 한 줄로 이어진 것끼리 합친다. 접었다 편 선은 뺀다
  function lines(state) {
    const rows = [];
    for (const c of F.creases(state).filter(c => c.kind !== 'flat').sort((p, q) => len(q) - len(p))) {
      let r = rows.find(r => r.kind === c.kind && Math.abs(G.side(c.a, r.l)) < 1e-4 && Math.abs(G.side(c.b, r.l)) < 1e-4);
      if (!r) { const d = G.sub(c.b, c.a), l = Math.hypot(...d); rows.push(r = { kind: c.kind, l: [c.a, c.b], u: d.map(v => v / l), spans: [] }); }
      const at = p => (p[0] - r.l[0][0]) * r.u[0] + (p[1] - r.l[0][1]) * r.u[1]; r.spans.push([at(c.a), at(c.b)].sort((p, q) => p - q));
    }
    return rows.flatMap(r => join(r.spans, 1e-4).map(([s, t]) => ({ a: [r.l[0][0] + r.u[0] * s, r.l[0][1] + r.u[1] * s], b: [r.l[0][0] + r.u[0] * t, r.l[0][1] + r.u[1] * t], kind: r.kind })));
  }
  function join(spans, gap = 0) {
    const out = [];
    for (const [s, t] of spans.sort((p, q) => p[0] - q[0])) { const o = out.at(-1); if (o && s <= o[1] + gap) o[1] = Math.max(o[1], t); else out.push([s, t]); }
    return out;
  }

  // want의 선마다 have에 있는 토막(hit)과 없는 토막(lack)으로 나눈다. 나란히 포개진 같은 종류의 선만 있는 것으로 친다
  function cut(want, have, tol = TOL) {
    const hit = [], lack = [];
    for (const c of want) {
      const l = len(c); if (l < 1e-9) continue;
      const u = [(c.b[0] - c.a[0]) / l, (c.b[1] - c.a[1]) / l], got = [];
      for (const h of have) {
        if (h.kind !== c.kind) continue;
        const [p, q] = [h.a, h.b].map(v => { const d = G.sub(v, c.a); return [d[0] * u[0] + d[1] * u[1], d[1] * u[0] - d[0] * u[1]]; }), k = (q[1] - p[1]) / (q[0] - p[0]);
        if (!(Math.abs(k) <= SLANT)) continue;
        let lo = Math.min(p[0], q[0]), hi = Math.max(p[0], q[0]);
        if (Math.abs(k) < 1e-9) { if (Math.abs(p[1]) > tol) continue; }
        else { const [s, t] = [-tol, tol].map(v => p[0] + (v - p[1]) / k).sort((a, b) => a - b); lo = Math.max(lo, s); hi = Math.min(hi, t); if (lo > hi) continue; }
        got.push([Math.max(0, lo - tol), Math.min(l, hi + tol)]);
      }
      const at = (s, t, to) => { if (t - s > 1e-6) to.push({ a: G.lerp(c.a, c.b, s / l), b: G.lerp(c.a, c.b, t / l), kind: c.kind }); };
      let end = 0; for (const [s, t] of join(got.filter(([s, t]) => t > s))) { at(end, s, lack); at(s, t, hit); end = t; }
      at(end, l, lack);
    }
    return { hit, lack };
  }
  const left = (want, have, tol) => cut(want, have, tol).lack;

  // 네모난 종이를 돌리거나 거울로 뒤집어 놓는 여덟 가지
  const SPIN = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0], [-1, 0, 0, 1], [1, 0, 0, -1], [0, 1, 1, 0], [0, -1, -1, 0]];
  const spin = (m, l) => m === SPIN[0] ? l : l.map(c => ({ ...c, a: [m[0] * c.a[0] + m[2] * c.a[1], m[1] * c.a[0] + m[3] * c.a[1]], b: [m[0] * c.b[0] + m[2] * c.b[1], m[1] * c.b[0] + m[3] * c.b[1]] }));
  // 도면(want)과 접은 선(mine)을 가장 잘 맞는 쪽으로 놓고 견준다. 비기면 그려진 그대로가 먼저다
  function meet(want, mine) {
    let best = null;
    for (const m of SPIN) { const u = spin(m, mine), { hit, lack } = cut(want, u), extra = left(u, want), miss = sum(lack) + sum(extra); if (!best || miss < best.miss - 1e-6) best = { hit, lack, extra, miss, gap: Math.max(longest(lack), longest(extra)) }; }
    return best;
  }
  const match = (a, b, need = NEED) => meet(a, b).gap < need;

  // 한 도안의 도면. born[i]는 i번째 단계에서 생겨 끝까지 그대로 남는 선, need는 통과 기준이다. 마지막에 아주 조금 접는 도안은 기준을 더 좁힌다
  const goals = new WeakMap(), ends = new WeakMap(), final = p => { if (!ends.has(p)) ends.set(p, lines(F.run(p.start, p.steps.map(s => s.op)))); return ends.get(p); };
  function goal(p) {
    if (goals.has(p)) return goals.get(p);
    const states = [F.start(p.start)]; for (const { op } of p.steps) states.push(F.applyOp(states.at(-1), op));
    const each = states.map(lines), all = each.at(-1), born = []; let rest = all, need = NEED;
    for (let i = each.length - 2; i >= 0; i--) { const c = cut(rest, each[i], 1e-3); born[i] = c.lack; rest = c.hit; }
    for (let k = each.length - 2; k >= 0; k--) { const { gap } = meet(all, each[k]); if (gap > TOL) { need = Math.min(NEED, gap * .6); break; } }
    const count = p.steps.reduce((l, { op }) => [...l, l.at(-1) + (op.line && op.t !== 'crease' ? 1 : 0)], [0]);      // 단계마다 그때까지 접은 횟수
    const g = { lines: all, states, each, sums: each.map(sum), folds: count, born, need, total: sum(all), par: p.steps.filter(s => s.op.line && s.op.t !== 'crease').length }; goals.set(p, g); return g;
  }
  // 도안의 길에서 몇 단계까지 온 모습인가. 길 위에 없으면 -1이다. 도안대로 접어도 골과 산은 나중에 바뀔 수 있으므로 끝난 도면과만 견주어서는 알 수 없다
  function way(mine, g) {
    const t = sum(mine);
    for (let k = g.each.length - 1; k >= 0; k--) if (Math.abs(g.sums[k] - t) < .3 && longest(left(g.each[k], mine)) < g.need && longest(left(mine, g.each[k])) < g.need) return k;
    return -1;
  }
  function judge(state, g) {
    const mine = lines(state), r = meet(g.lines, mine), ok = r.gap < g.need, k = ok ? -1 : way(mine, g), done = k > 0 ? g.folds[k] / g.folds.at(-1) : 1 - (sum(r.lack) + sum(r.extra) / 2) / g.total;
    const both = c => [c, { ...c, kind: OTHER[c.kind] }], hit = k > 0 ? cut(g.lines, mine.flatMap(both)).hit : r.hit;
    return { ...r, hit, ok, way: k, rate: ok ? 100 : Math.max(0, Math.min(99, Math.round(done * 100))) };
  }
  // 다음에 접을 단계와 그때 생기는 선. 길 위에 있으면 바로 다음 접기, 아니면 아직 없는 첫 선이다. 다 접었으면 null
  function next(state, g) {
    const mine = lines(state), k = way(mine, g);
    if (k >= 0) { for (let i = k; i < g.born.length; i++) if (g.folds[i + 1] > g.folds[i]) { const l = left(g.each[i + 1], g.each[i], 1e-3); return { i, lines: l.length ? l : g.born[i] }; } return null; }
    for (let i = 0; i < g.born.length; i++) if (longest(left(g.born[i], mine)) >= g.need / 2) return { i, lines: g.born[i] };
    return null;
  }
  // ── 그려진 선의 자석. 도안의 선은 절반이 꼭짓점이나 가운데와 상관없는 자리에 있어서, 보통 자석만으로는 손가락으로 맞출 수 없다
  // 지금 놓인 모양에서 그려진 선들이 지나는 자리. 이미 접힌 선(조각의 가장자리에 놓인 것)은 뺀다
  function prints(state, lines) {
    const out = [];
    for (const f of state) {
      const c = G.centroid(f.src), sides = f.src.map((q, i) => { const e = [f.src.at(i - 1), q]; return [e, Math.sign(G.side(c, e))]; }).filter(([e]) => G.dist(...e) > 1e-6);
      for (const l of lines) {
        let a = 0, b = 1;
        for (const [e, s] of sides) { const u = G.side(l.a, e) * s, v = G.side(l.b, e) * s; if (u < 1e-5 && v < 1e-5) { b = 0; break; } if (u < 0) a = Math.max(a, u / (u - v)); else if (v < 0) b = Math.min(b, u / (u - v)); }
        if (b - a < 1e-6) continue; const seg = [a, b].map(t => G.apply(f.m, G.lerp(l.a, l.b, t))); if (G.dist(...seg) < .003) continue;      // 뾰족한 끝을 가로지르는 선은 아주 짧다
        if (!out.some(o => seg.every(p => Math.abs(G.side(p, o)) < 1e-4))) out.push(seg);
      }
    }
    return out;
  }
  // grab을 잡았을 때 그려진 선대로 접으면 닿는 자리들. 여러 선이 함께 접히는 접기는 정말 접히는 것만 남긴다
  function pulls(state, lines, grab, op) {
    const plain = op.t === 'fold' || op.t === 'crease';
    return prints(state, lines).filter(l => Math.abs(G.side(grab, l)) > 1e-3).map(line => ({ p: G.reflect(grab, line), line, w: 0 })).map(m => plain ? m : { ...m, op: { t: op.t, line: m.line, grab, n: op.n, dir: op.dir } }).filter(m => plain || F.applyOp(state, m.op) !== state);
  }
  // 그려진 선의 자석 바로 옆에 있는 보통 자석은 치운다. 눈으로는 가려낼 수 없는데 접으면 도면에 없는 선이 된다.
  // 종이의 가장자리나 접힌 모서리를 따라 넘기는 자석은 새 선을 만들지 않으므로 남긴다(책장 넘기기)
  const edged = (state, l) => state.some(f => f.poly.some((q, i) => { const p = f.poly.at(i - 1); return G.dist(p, q) > .02 && Math.abs(G.side(p, l)) < 1e-4 && Math.abs(G.side(q, l)) < 1e-4; }));
  const sift = (state, own, rest) => [...own, ...rest.filter(m => own.every(o => G.dist(o.p, m.p) > .12) || edged(state, m.line))];
  // ── 손으로 잡을 곳. 책상은 손가락 가까이(HOLD)에 꼭짓점이 있으면 그 꼭짓점을 잡는다. 두 다리가 끝을 함께 쓰는 모양에서 끝을 잡으면 둘 다 딸려 오므로, 한쪽만 잡히는 곳을 찾아 힌트로 보여 준다
  const HOLD = .13, plainly = op => op.t === 'fold' || op.t === 'crease', ids = set => [...set].sort((a, b) => a - b).join();
  const flat = (m, [x, y]) => { const d = m[0] * m[3] - m[1] * m[2]; return [(m[3] * (x - m[4]) - m[2] * (y - m[5])) / d, (m[0] * (y - m[5]) - m[1] * (x - m[4])) / d]; };      // 보이는 자리를 펼친 종이의 자리로
  const top = (state, p) => state.findLastIndex(f => G.contains(f.poly, p, 1e-6));
  function handle(state, op) {
    const set = plainly(op) ? F.pick(F.options(state, op.line, op.grab, op.dir), op.n)?.set : F.moving(state, op), want = set && ids(set); if (!want) return null;
    const corners = state.flatMap((f, i) => f.poly.filter(p => state.findLastIndex(g => inner(g.poly, p)) <= i));
    const held = (p, hold) => corners.reduce((b, v) => { const d = G.dist(v, p); return d < hold && d < b.d ? { v, d } : b; }, { v: p, d: Infinity }).v;
    const tried = new Map(), good = g => { const k = g.map(v => v.toFixed(5)).join(); if (!tried.has(k)) tried.set(k, fits(g)); return tried.get(k); }, from = Math.sign(G.side(op.grab, op.line)), fits = g => G.side(g, op.line) * from > .01 && (plainly(op) ? F.options(state, op.line, g, op.dir).some(o => ids(o.set) === want) : [1, 2, 3, 4].some(n => ids(F.moving(state, { ...op, grab: g, n })) === want));
    const near = v => { const f = state[top(state, v)]; return f ? G.lerp(v, G.centroid(f.poly), .02) : v; }, spots = [op.grab, ...[...set].flatMap(i => { const { poly } = state[i], c = G.centroid(poly); return [c, ...poly, ...poly.flatMap((p, k) => [G.lerp(c, p, .5), G.lerp(c, p, .8), G.mid(p, poly.at(k - 1))])]; }).sort((a, b) => Math.abs(G.side(b, op.line)) - Math.abs(G.side(a, op.line)))];
    // 가장 넓게 비어 있는 곳부터. 좁은 다리는 종이를 키워야 잡히므로 더 가까운 곳도 받아들인다
    for (const hold of [HOLD, .07, .035, .018]) for (const p of spots) { const g = held(p, hold); if (!good(g)) continue; const q = near(p), f = state[top(state, q)]; if (f) return { p, g, hold, src: flat(f.m, q), up: f.up }; }
    return null;
  }
  const inner = (poly, p) => { const c = G.centroid(poly); return poly.every((q, i) => { const e = [poly.at(i - 1), q]; return G.dist(...e) < 1e-6 || G.side(p, e) * Math.sign(G.side(c, e)) > 1e-4; }); };
  // 잡을 곳(handle이 준 것)이 지금 보이는가. 1 보인다, -1 뒤집어야 보인다(반대쪽 면이 위에 있다), 0 다른 겹에 덮여 있다
  function shown(state, { src, up }) { const i = state.findIndex(f => G.contains(f.src, src, 1e-9)); if (i < 0) return 0; if (state[i].up !== up) return -1; const p = G.apply(state[i].m, src); return state.some((f, j) => j > i && inner(f.poly, p)) ? 0 : 1; }
  const onWay = (state, g) => way(lines(state), g) >= 0;
  const stars = (folds, par, hints) => Math.min(folds <= par ? 3 : folds <= par + 2 ? 2 : 1, !hints ? 3 : hints <= Math.max(1, par / 2) ? 2 : 1);

  // 마지막 접기가 만드는 선이 너무 짧은 도안은 뺀다: 검은 .015뿐이라, 한 번 덜 접은 것을 가려낼 만큼 엄하게 재면(need가 FINE 아래) 손으로 바르게 접은 것까지 떨어진다.
  // 재려면 도안을 모두 접어 만들어야 해서 화면에서는 적어 둔 이름을 쓴다. 도안을 고치면 시험(tests/sheet.test.mjs)이 모두 다시 재어 이 줄을 어떻게 고칠지 알려 준다
  const FINE = .02, SHORT = ['sword'];
  // 도면으로 풀 만한 도안. 단계 수만 보므로 도안을 접어 만들지 않는다
  const list = () => root.Ori.patterns.filter(p => !p.drill && p.count >= 3 && !SHORT.includes(p.id)).map((p, i) => [p, LEVELS.indexOf(p.level), i]).sort((a, b) => a[1] - b[1] || a[0].count - b[0].count || a[2] - b[2]).map(a => a[0]);

  // ── 실루엣: 무게 중심과 가장 먼 꼭짓점으로 크기를 맞춘 작은 격자. 45도 돌린 것도 함께 둔다
  const N = 52;
  function mask(state) {
    const c = F.center(state), r = Math.max(...state.flatMap(f => f.poly.map(p => G.dist(p, c)))) * 1.02;
    return [0, 45].map(deg => {
      const m = G.rotation(deg), out = new Uint8Array(N * N), at = p => G.apply(m, G.sub(p, c)).map(v => (v / r + 1) * N / 2);
      for (const f of state) {
        const poly = f.poly.map(at), y = poly.map(p => p[1]);
        for (let j = Math.max(0, Math.ceil(Math.min(...y) - .5)); j < N && j + .5 <= Math.max(...y); j++) {
          let lo = N, hi = 0; for (let i = 0; i < poly.length; i++) { const a = poly.at(i - 1), b = poly[i], h = j + .5; if ((a[1] - h) * (b[1] - h) > 0 || a[1] === b[1]) continue; const x = a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1]); lo = Math.min(lo, x); hi = Math.max(hi, x); }
          for (let i = Math.max(0, Math.ceil(lo - .5)); i < N && i + .5 <= hi; i++) out[j * N + i] = 1;
        }
      }
      return out;
    });
  }
  // 두 실루엣이 겹치는 정도. 돌리거나 뒤집어 가장 잘 맞는 쪽으로 잰다
  function alike(a, b) {
    const area = m => m.reduce((t, v) => t + v, 0), p = area(a[0]), q = area(b[0]); let best = 0;
    if (Math.min(p, q) / Math.max(p, q) < .6) return Math.min(p, q) / Math.max(p, q);
    for (const g of b) for (const m of SPIN) {
      let both = 0, any = 0; const mid = (N - 1) / 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - mid, y = j - mid, u = Math.round(m[0] * x + m[2] * y + mid), v = Math.round(m[1] * x + m[3] * y + mid), s = a[0][j * N + i], t = g[v * N + u]; if (s || t) any++; if (s && t) both++; }
      best = Math.max(best, both / any);
    }
    return best;
  }

  // ── 도면 맞히기의 한 문제. 같은 씨앗이면 같은 문제다. 많이 맞힐수록(streak) 단계가 많은 도안, 접다 만 모양, 비슷한 보기가 나온다
  const cards = new Map();
  function card(p, n) {
    const key = p.id + '/' + n; if (cards.has(key)) return cards.get(key);
    const state = F.run(p.start, p.steps.slice(0, n).map(s => s.op)), c = { p, n, state, lines: lines(state), full: n >= p.count, mask: mask(state) };
    if (cards.size > 240) cards.delete(cards.keys().next().value); cards.set(key, c); return c;
  }
  function ask(seed, streak = 0, recent = []) {
    let r = (seed * 7919 + 104729) % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, any = l => l[Math.floor(rnd() * l.length)], mix = l => l.map(v => [rnd(), v]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    rnd(); rnd();
    // 단계가 많은 도안은 만드는 데 오래 걸리므로, 어려울 때 답 하나로만 쓰고 나머지 보기로는 쓰지 않는다
    const all = list(), hard = streak >= 7, quick = all.filter(p => p.count <= (hard ? 22 : 14)), fits = p => streak < 3 ? p.count <= 8 : hard ? p.count >= 8 : p.count >= 5 && p.count <= 20, pool = all.filter(p => fits(p) && !recent.includes(p.id));
    let a; for (let k = 0; k < 40 && (!a || a.lines.length < 4); k++) { const p = any(pool.length ? pool : all); a = card(p, streak >= 4 && rnd() < .4 ? Math.max(3, Math.ceil(p.count * (.45 + rnd() * .5))) : p.count); }
    const chosen = [a], good = (c, wide) => c.lines.length >= 3 && Math.max(c.lines.length, a.lines.length) / Math.min(c.lines.length, a.lines.length) < wide && chosen.every(o => alike(o.mask, c.mask) < LIKE - .04) && !match(a.lines, c.lines);
    // 어려울 때는 같은 도안을 덜 접은 모양을 보기 하나로 섞는다
    if (hard) for (const n of mix([...Array(a.p.count - 2).keys()].map(i => i + 3)).slice(0, 6)) { const c = n !== a.n && card(a.p, n); if (c && good(c, 2.4)) { chosen.push(c); break; } }
    for (const wide of [2.4, 99]) for (const p of mix(quick.filter(p => p !== a.p))) { if (chosen.length > 3) break; const c = card(p, p.count); if (!chosen.includes(c) && good(c, wide)) chosen.push(c); }
    const options = mix(chosen); return { right: options.indexOf(a), options };
  }

  // ── 그리기. x는 펼친 종이의 가운데가 0이고 한 변이 1인 캔버스다. 뒷면에서 보면(swap) 골과 산이 바뀐다
  const INK = { valley: ['#1f56b5', [.036, .02]], mountain: ['#cf2f1a', [.044, .017, .008, .017]] };
  const OTHER = { valley: 'mountain', mountain: 'valley' };
  function draw(x, list, { w = .007, swap = false, halo = null, ink = null, solid = false } = {}) {
    x.save(); x.lineCap = 'butt'; x.lineJoin = 'round';
    for (const pass of halo ? [0, 1] : [1]) for (const c of list) {
      const [color, dash] = INK[swap ? OTHER[c.kind] : c.kind]; x.beginPath(); x.moveTo(...c.a); x.lineTo(...c.b);
      x.strokeStyle = pass ? ink ?? color : halo; x.lineWidth = pass ? w : w * 2.6; x.setLineDash(pass && !solid ? dash.map(v => v * w / .007) : []); x.stroke();
    }
    x.restore();
  }

  root.Ori.sheet = { TOL, NEED, LIKE, FINE, SHORT, lines, cut, left, match, final, goal, judge, next, onWay, prints, pulls, sift, handle, shown, stars, list, mask, alike, card, ask, draw };
})(globalThis);
