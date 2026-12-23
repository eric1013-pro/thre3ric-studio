// 끌 때 달라붙을 자리: 종이접기에서 자주 쓰는 기준(점과 점, 두 점을 잇는 선, 각의 이등분선)으로
// 접었을 때 잡은 점이 도착하는 곳을 모두 구한다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const T = 1e-5, MAX_POINTS = 48, MAX_LINES = 28;

  function features(state) {
    const pts = [], mids = [], lines = [];
    const by = (p, q) => Math.abs(p[0] - q[0]) < T && Math.abs(p[1] - q[1]) < T && G.dist(p, q) < T, addPt = (list, p) => { if (!pts.some(q => by(p, q)) && !list.some(q => by(p, q))) list.push(p); };
    const edges = [...state].reverse().flatMap(f => f.poly.map((p, i) => [f.poly.at(i - 1), p]));
    for (const [p, q] of edges) {
      if (G.dist(p, q) < 1e-4) continue;
      addPt(pts, q);
      if (!lines.some(l => Math.abs(G.side(p, l)) < T && Math.abs(G.side(q, l)) < T)) lines.push([p, q]);
    }
    for (const [p, q] of edges) if (G.dist(p, q) > .05) addPt(mids, G.mid(p, q));
    return { pts: pts.slice(0, MAX_POINTS), mids: mids.slice(0, MAX_POINTS), lines: lines.slice(0, MAX_LINES) };
  }

  function bisectors(l, m) {
    const d = ([a, b]) => { const k = G.dist(a, b); return [(b[0] - a[0]) / k, (b[1] - a[1]) / k]; };
    const u = d(l), v = d(m), c = G.cross(l, m);
    if (!c) {
      const h = G.side(m[0], l) / 2;                    // 평행한 두 선의 가운데
      return Math.abs(h) < T ? [] : [l.map(p => [p[0] - u[1] * h, p[1] + u[0] * h])];
    }
    return [1, -1].map(k => [u[0] + v[0] * k, u[1] + v[1] * k]).filter(w => Math.hypot(...w) > 1e-6)
      .map(w => [c, [c[0] + w[0], c[1] + w[1]]]);
  }

  // 잡은 날개가 매달린 접힌 모서리. 이 선으로 되접으면 날개가 펼쳐진다
  function hinges(state, grab) {
    const out = [];
    for (const f of state) if (G.contains(f.poly, grab)) for (const h of state) {
      const e = h.up !== f.up && G.near(f.src, h.src) && G.sharedEdge(f.src, h.src);
      if (!e) continue;
      const line = e.map(v => G.apply(f.m, v));
      if (out.some(l => line.every(v => Math.abs(G.side(v, l)) < T))) continue;
      if (['front', 'back'].some(d => F.options(state, line, grab, d).length)) out.push(line);
    }
    return out;
  }

  function targets(state, grab) {
    const { pts, mids, lines } = features(state), out = [], seen = new Set();
    const verts = state.flatMap(f => f.poly);
    const add = (line, w, hinge = false) => {
      const s = G.side(grab, line);
      if (Math.abs(s) < 1e-3) return;
      const p = G.reflect(grab, line), key = p.map(v => Math.round(v * 2e4)).join();
      if (seen.has(key)) return;
      if (!hinge && !verts.some(v => G.side(v, line) * s < -T)) return;      // 종이를 지나지 않는 선
      seen.add(key); out.push({ p, line, w });
    };
    for (const l of hinges(state, grab)) add(l, 0, true);
    for (const p of pts) if (G.dist(p, grab) > T) add(G.bisector(grab, p), 0);
    for (const p of mids) if (G.dist(p, grab) > T) add(G.bisector(grab, p), 1);
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) add([pts[i], pts[j]], 2);
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++)
      for (const b of bisectors(lines[i], lines[j])) add(b, 2);
    return out;
  }

  // ── 새 접기: 잡을 자리, 달라붙을 자리, 손가락을 따라가는 접기
  // kind는 접기 표(kinds.js)의 이름이거나 { t, dir, n }이다
  const tool = kind => { const k = typeof kind === 'string' ? root.Ori.kinds.list.find(k => k.id === kind) : kind; return { t: k.t, dir: k.dir ?? k.dirs?.[0] ?? 'front', n: k.n ?? 1 }; };
  const aim = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), wrap = a => a - 2 * Math.PI * Math.ceil((a - Math.PI) / (2 * Math.PI)), go = (p, a, r) => [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
  const onSeg = (p, [a, b], t = 1e-4) => Math.abs(G.side(p, [a, b])) < t && G.dist(p, a) + G.dist(p, b) < G.dist(a, b) + t;
  const same = (a, b) => Math.abs(wrap(a - b)) < 1e-3, uniq = (list, eq) => list.filter((v, i) => { for (let k = 0; k < i; k++) if (eq(list[k], v)) return false; return true; });
  // 꼼꼼히 재기 전에 거르기: 선에서 확실히 먼 점, 선분을 둘러싼 네모에서 확실히 벗어난 점
  const wide = (h, p) => Math.abs(h.nx * p[0] + h.ny * p[1] + h.off) > 1.1e-4, past = (h, p) => p[0] < h.box[0] - .01 || p[0] > h.box[2] + .01 || p[1] < h.box[1] - .01 || p[1] > h.box[3] + .01;

  // 상태마다 한 번만 구해 두는 것: 접힌 모서리, 서로 다른 꼭짓점
  const seen = new WeakMap();
  function facts(state) {
    if (!seen.has(state)) {
      const pts = [], keys = new Set();
      for (let i = state.length - 1; i >= 0; i--) for (const p of state[i].poly) { const k = Math.round(p[0] * 1e4) * 1e7 + Math.round(p[1] * 1e4); if (!keys.has(k)) { keys.add(k); pts.push(p); } }
      seen.set(state, { pts, folds: F.seams(state).filter(h => !h.flat) });
    }
    return seen.get(state);
  }

  // 잡을 수 있는 끝: 가려지지 않은 꼭짓점 가운데 180도로 펴지지 않은 것. 위에 놓인 것이 먼저다
  function grabs(state, kind) {
    const { t, dir } = tool(kind), { folds } = facts(state), list = dir === 'back' ? [...state].reverse() : state, out = [];
    for (let i = list.length - 1; i >= 0 && out.length < 24; i--) for (const [k, v] of list[i].poly.entries()) {
      if (out.length >= 24 || out.some(q => G.dist(q, v) < 1e-4) || list.some((f, j) => j > i && G.contains(f.poly, v, -1e-3))) continue;
      const at = list.filter(f => G.contains(f.poly, v)), f = list[i];
      if (t === 'squash' ? !folds.some(h => !wide(h, v) && !past(h, v) && onSeg(v, h.e)) : t !== 'ear' && at.length < 2) continue;
      // 평평하게 이어진 조각들의 각을 더해 끝이 뾰족한지 본다
      const flat = at.filter(g => g.up === f.up && g.m.every((x, n) => Math.abs(x - f.m[n]) < 1e-6)), turn = flat.reduce((s, g) => { const n = g.poly.findIndex(p => G.dist(p, v) < 1e-5); return s + (n < 0 ? Math.PI : Math.abs(wrap(aim(v, g.poly.at(n - 1)) - aim(v, g.poly[(n + 1) % g.poly.length])))); }, 0);
      // 눌러 접은 자리의 꽃잎은 곧은 변의 한가운데, 접었던 선이 끝나는 곳을 잡는다
      if (turn > Math.PI - .05 && !(t === 'petal' && turn < Math.PI + .05 && flat.length > 1)) continue;
      // 가라앉힐 끝은 막힌 끝이다: 펼친 종이의 안쪽에 있던 점
      if (t === 'sink' && f.src[k].some(x => Math.abs(x) > .5 - 1e-6)) continue;
      out.push(v);
    }
    return out;
  }

  // 눌러 접을 때 축이 되는 주머니의 막힌 끝들. 잡은 점이 놓인 접힌 모서리 위에 있다
  const pivots = (state, grab) => { const { pts, folds } = facts(state), on = folds.filter(h => !wide(h, grab) && !past(h, grab) && onSeg(grab, h.e)); return pts.filter(P => G.dist(P, grab) > .02 && on.some(h => !wide(h, P) && !past(h, P) && onSeg(P, h.e))); };
  const spin = (P, grab, a) => { const p = go(P, a, G.dist(P, grab)); return { p, line: G.bisector(grab, p) }; };
  function* squashes(state, grab) {
    const { pts, folds } = facts(state), late = [];
    for (const P of pivots(state, grab)) {
      const al = aim(P, grab), hinges = uniq(folds.filter(h => !wide(h, P) && Math.abs(G.side(P, h.e)) < 1e-4).map(h => aim(P, G.dist(P, h.e[0]) > G.dist(P, h.e[1]) ? h.e[0] : h.e[1])).filter(a => Math.abs(wrap(al - a)) > .05).sort((a, b) => Math.abs(wrap(al - a)) - Math.abs(wrap(al - b))), same);
      // 똑바로 누르면 모서리가 경첩 위에 온다. 다른 꼭짓점 쪽으로 눕히는 것은 그다음이고, 경첩을 넘지 않는 방향만 남긴다
      const free = b => Math.abs(wrap(b - al)) > .05 && hinges.some(a => { const d = Math.abs(wrap(al - a)), w = wrap(al - a) * wrap(al - b) > 0; return w && d < Math.PI - .05 && Math.abs(wrap(b - a)) < d - .01; });
      for (const a of hinges) if (free(a)) yield { ...spin(P, grab, a), w: 0 };
      for (const a of uniq(pts.filter(q => G.dist(P, q) > .02).map(q => aim(P, q)), same)) if (!hinges.some(b => same(a, b)) && free(a)) late.push({ ...spin(P, grab, a), w: 1 });
    }
    yield* late;
  }

  // 꽃잎의 끝이 가장 높이 올라가는 경첩: 뒤의 두 선이 종이 끝 B에서 만나는 자리. 식을 풀 수 없어 반씩 좁혀 찾는다
  function* petals(state, grab) {
    const { pts, folds } = facts(state), found = [];
    for (const P of pts) {
      const L = G.dist(P, grab); if (L < .05) continue;
      const ax = aim(P, grab), lean = uniq(folds.filter(h => !wide(h, P) && Math.abs(G.side(P, h.e)) < 1e-4).map(h => wrap(aim(P, G.dist(P, h.e[0]) > G.dist(P, h.e[1]) ? h.e[0] : h.e[1]) - ax)).filter(a => Math.abs(a) > .03 && Math.abs(a) < 1.5), same);
      for (const phi of lean) if (phi > 0 && lean.some(a => same(a, -phi))) for (const B of pts) {
        const b = G.dist(P, B); if (b < L - 1e-3 || !same(aim(P, B), ax)) continue;
        const miss = y => { const x = y * Math.tan(phi); return Math.atan2(L - y, x) - Math.acos(Math.max(-1, Math.min(1, ((b - y) * Math.cos(phi) - x * Math.sin(phi)) / Math.hypot(x, b - y)))); };
        let lo = 1e-6, hi = L - 1e-6; if (miss(lo) * miss(hi) > 0) continue;
        for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (miss(lo) * miss(m) <= 0) hi = m; else lo = m; }
        const p = go(P, ax, lo + hi - L); if (!found.some(f => G.dist(f.p, p) < 1e-4)) found.push({ p, line: G.bisector(grab, p), w: 0 });
      }
    }
    yield* found.sort((a, b) => G.dist(b.p, grab) - G.dist(a.p, grab));
  }

  // 토끼 귀: 잡은 끝 A에서 뻗은 두 변 위의 꼭짓점이 밑변 BC가 된다. C에서 A까지의 거리만큼 떨어진 곳에 눕는다
  function flanks(state, grab) {
    const { pts } = facts(state), dirs = uniq(state.flatMap(f => { const n = f.poly.findIndex(p => G.dist(p, grab) < 1e-4); return n < 0 ? [] : [f.poly.at(n - 1), f.poly[(n + 1) % f.poly.length]]; }).filter(p => G.dist(p, grab) > .03).map(p => aim(grab, p)), same);
    return dirs.map(a => pts.filter(p => G.dist(p, grab) > .03 && same(aim(grab, p), a)));
  }
  function* ears(state, grab) {
    const list = flanks(state, grab);
    for (const a of list) for (const b of list) if (a !== b) for (const C of a) for (const B of b) if (Math.abs(G.side(grab, [B, C])) > .02) { const p = G.lerp(C, B, G.dist(grab, C) / G.dist(B, C)); yield { p, line: [C, G.mid(grab, p)], w: 0 }; }
  }
  // 끝을 꺾는 접기는 다른 꼭짓점과 변의 가운데에 달라붙는다. 가까운 곳부터
  function* bends(state, grab) {
    const { pts, mids } = features(state), all = [...pts.map(p => ({ p, w: 0 })), ...mids.map(p => ({ p, w: 1 }))].filter(m => G.dist(m.p, grab) > .03).sort((a, b) => G.dist(a.p, grab) - G.dist(b.p, grab));
    for (const m of all) yield { ...m, line: G.bisector(grab, m.p) };
  }

  // 잡은 점이 갈 수 있는 자리와, 그때 할 접기. 실제로 접히는 것만 남긴다.
  // 후보를 스물네 번까지 접어 본다. 두꺼운 종이에서는 아홉 번 안에 접히는 자리가 나왔으면 거기서 그만둔다.
  // 하나도 안 나왔으면 끝까지 본다: 화면은 갈 곳이 없는 점을 지우므로, 덜 찾으면 접히는 점이 사라진다
  const WAYS = { squash: squashes, petal: petals, ear: ears, out: bends, sink: bends }, found = new WeakMap();
  function reach(state, grab, kind) {
    const { t, dir, n } = tool(kind); if (!WAYS[t]) return targets(state, grab).map(m => ({ ...m, op: { t, line: m.line, grab, n, dir } }));
    // 끄는 동안 follow가 거듭 물으므로 적어 둔다
    let m = found.get(state); if (!m) found.set(state, m = new Map());
    const key = [t, dir, n, ...grab].join(); if (!m.has(key)) m.set(key, search(state, grab, t, dir, n));
    return m.get(key);
  }
  function search(state, grab, t, dir, n) {
    const out = [], few = state.length > 90 ? 9 : 24; let tries = 0;
    for (const m of WAYS[t](state, grab)) {
      const op = { t, line: m.line, grab, n, dir };
      if (out.some(o => G.dist(o.p, m.p) < 1e-4 && G.dist(o.line[0], m.line[0]) < 1e-4)) continue;
      if (tries++ >= (out.length ? few : 24) || out.length >= 12) break;
      if (F.applyOp(state, op) !== state) out.push({ ...m, op });
    }
    return out;
  }

  // 손가락이 p에 있을 때의 접기. 눌러 접기와 토끼 귀는 끝이 축에서 같은 거리로만 돌 수 있으므로, 손가락 쪽으로 돌린 자리를 쓴다.
  // 그대로는 접히지 않아도 SLIP 안에 접히는 자리가 있으면 거기로 간다: 손가락은 늘 조금 지나치거나 비껴 놓인다
  // 똑바른 자리에서 SNUG 안이면 바로 그 자리다. 살짝 비끼면 뜻한 주머니는 걸려서 못 벌어지고 그 아래 주머니가 대신 벌어지는 일이 있다
  const SLIP = .05, SNUG = .025;
  function follow(state, grab, p, kind) {
    const { t, dir, n } = tool(kind); if (G.dist(grab, p) < .01) return null;
    const near = (a, b) => G.dist(a.p, p) - G.dist(b.p, p), spot = WAYS[t] && reach(state, grab, kind).filter(m => !m.w && G.dist(m.p, p) < SNUG).sort(near)[0];
    if (spot) return spot.op;
    let tries = [{ line: G.bisector(grab, p) }];
    if (t === 'squash') tries = pivots(state, grab).filter(P => G.dist(P, p) > .02).map(P => spin(P, grab, aim(P, p))).sort(near);
    if (t === 'ear') tries = uniq(flanks(state, grab).flat(), (a, b) => G.dist(a, b) < 1e-4).filter(C => G.dist(C, p) > .02).map(C => { const q = go(C, aim(C, p), G.dist(C, grab)); return { p: q, line: [C, G.mid(grab, q)] }; }).sort(near);
    // 끝을 넘기거나 가라앉히는 접기는 옆으로 조금 비껴도 가운데 선을 따라 접히게 한다
    const axes = t === 'petal' ? [...petals(state, grab)] : t === 'sink' ? reach(state, grab, kind) : [];
    if (axes.length) tries.push(...uniq(axes.flatMap(m => {
      const d = G.sub(m.p, grab), l = G.dist(m.p, grab), k = (d[0] * (p[0] - grab[0]) + d[1] * (p[1] - grab[1])) / (l * l), q = G.lerp(grab, m.p, Math.min(1, k)); return k > .02 && G.dist(q, p) < SLIP ? [{ p: q, line: G.bisector(grab, q) }] : [];
    }), (a, b) => G.dist(a.p, b.p) < 1e-6).sort(near));
    // 손가락에서 먼 자리로 돌려 접기 전에, 가까이 달라붙을 자리가 있으면 거기가 먼저다
    const close = m => !m.p || G.dist(m.p, p) < SLIP, first = list => { for (const { line } of list) { const op = { t, line, grab, n, dir }; if (F.applyOp(state, op) !== state) return op; } return null; };
    tries = tries.slice(0, 5);
    // 종이가 살짝 걸려 안 접히는 자리면 손가락 둘레를 조금 살펴본다. 겹이나 모서리가 없어서 안 되는 곳은 둘러봐도 없다
    const around = () => t === 'squash' || t === 'ear' || !['through', 'shape'].includes(F.why(state, { t, line: G.bisector(grab, p), grab, n, dir })) ? []
      : [.015, .03].flatMap(r => Array.from({ length: 8 }, (_, k) => ({ line: G.bisector(grab, go(p, k * Math.PI / 4, r)) })));
    return first(tries.filter(close)) ?? (WAYS[t] && reach(state, grab, kind).filter(close).sort(near)[0]?.op || null) ?? first(tries.filter(m => !close(m))) ?? first(around());
  }

  root.Ori.snap = { targets, grabs, reach, follow, WAYS };
})(globalThis);
