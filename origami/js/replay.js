// 접은 순서를 바꾸거나 빼도 다시 접어 보는 셈.
// 접기는 책상 위의 자리로 적혀 있어서 앞 단계가 달라지면 엉뚱한 곳을 접는다. 그래서 선과 잡은 점을 '펼친 종이 위의 자리'로 기억해 두고, 달라진 종이에서 그 자리를 다시 찾는다.
//   remember(start, ops)       → 기억한 것의 목록. ops와 자리가 같다. 이미 기억한 것이 섞여 있으면 그것은 그대로 두고 다시 찾아 접으며 지나간다
//   run(start, 기억, was)      → { start, mem, ops, states, status }  ops[i]는 다시 찾은 접기(못 접으면 null), states[i + 1]은 그 뒤의 종이(못 접으면 앞과 같은 것)
//                                status[i]는 same 같은 겹을 접음, changed 접히지만 다른 겹이 움직임, dead 접히지 않음. was에 전에 한 셈을 주면 같은 앞부분은 다시 접지 않는다
//   walk(start, 기억, was)     → 한 단계씩 쉬어 가며 하는 run. 긴 도안에서 화면이 멈추지 않게 한다
//   alike(a, b)                → 같은 모양이면 { flip 뒷면이 보이는가, m a의 자리를 b의 자리로 옮기는 행렬 }, 아니면 null
(root => {
  const { geom: G, fold: F } = root.Ori;
  const MANY = 24;                       // 겹을 고를 때 이만큼까지 찾아본다

  const inverse = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
  const home = (state, p) => state.findIndex(f => G.contains(f.src, p, 1e-7)), moved = (prev, next) => [...F.trail(next).moved].map(j => { const c = G.centroid(next[j].src); return { src: next[j].src, c, i: home(prev, c) }; });
  // 접기에 든 점은 이름이 무엇이든 모두 옮긴다. 새로 생기는 접기가 점을 더 가져도 그대로 쓸 수 있다
  const isPoint = v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
  const carry = (v, m) => isPoint(v) ? G.apply(m, v) : Array.isArray(v) ? v.map(w => carry(w, m)) : v, shift = (op, m) => Object.fromEntries(Object.entries(op).map(([k, v]) => [k, carry(v, m)]));

  // 잡은 점을 품고 움직이는 조각마다 자리를 기억한다. 꼭짓점은 여러 겹에 걸치므로 그 조각 안쪽으로 조금 당긴 자리(near)로 조각을 가린다.
  // 앞의 것(맨 위, 뒤로 접을 때는 맨 아래)을 먼저 쓰고, 그 조각에서 맞게 접히지 않으면 다음 것으로 해 본다
  function learn(state, next, op) {
    if (!op.line) return { op };
    if (next === state) return { op, lost: true };
    const parts = moved(state, next).filter(p => p.i >= 0), held = parts.filter(p => G.contains(state[p.i].poly, op.grab, 1e-6)).sort((a, b) => op.dir === 'back' ? a.i - b.i : b.i - a.i);
    const way = (p, k) => { const f = state[p.i], back = inverse(f.m); return { op: shift(op, back), up: f.up, at: f.m, near: G.lerp(G.apply(back, op.grab), p.c, k) }; };
    return { op, ways: held.length ? held.slice(0, 4).map(p => way(p, .05)) : parts.slice(0, 1).map(p => way(p, 1)), parts: parts.map(({ src, c }) => ({ src, c })) };
  }

  const flipped = { front: 'back', back: 'front' };
  function find(state, m) {
    if (m.lost) return null;
    if (!m.op.line) return { op: m.op, next: F.applyOp(state, m.op), exact: true };
    let best = null;
    for (const w of m.ways) {
      const f = state[home(state, w.near)]; if (!f) continue;
      // 종이가 그때 그 자리에 있으면 적힌 접기를 그대로 쓴다. 옮겼다 되옮기면 끝자리가 달라진다
      const op = w.at?.every((v, k) => Math.abs(v - f.m[k]) < 1e-12) ? { ...m.op } : shift(w.op, f.m), turned = { ...op, dir: flipped[op.dir] ?? op.dir };
      // 그 조각이 뒤집혀 있으면 앞으로 접던 것은 뒤로 접는 것이 된다. 한쪽으로만 접는 종류는 그대로 둔다
      if (f.up !== w.up && (root.Ori.store?.goodOps([turned]) ?? true)) op.dir = turned.dir;
      const most = Math.min(MANY, Math.max(1, state.filter(g => G.contains(g.poly, op.grab)).length)), seen = new Set();
      for (const n of new Set([op.n ?? 1, ...Array.from({ length: most }, (_, k) => k + 1)])) {
        const o = { ...op, n }, next = F.applyOp(state, o); if (next === state) continue;
        const now = moved(state, next), key = now.map(p => p.i).sort((a, b) => a - b).join(); if (seen.has(key)) continue; seen.add(key);
        // 움직여야 하는데 남은 조각과, 따라 움직인 남의 조각을 센다
        const own = p => m.parts.some(q => G.contains(p.src, q.c, 1e-7) || G.contains(q.src, p.c, 1e-7)), miss = m.parts.filter(q => !now.some(p => G.contains(p.src, q.c, 1e-7))).length + now.filter(p => !own(p)).length;
        if (!miss) return { op: o, next, exact: true };
        if (!best || miss < best.miss) best = { op: o, next, miss, exact: false };
      }
    }
    return best && F.valid(best.next) ? best : null;
  }

  function remember(start, ops) {
    let state = F.start(start);
    return ops.map(op => { if (op.op) { state = find(state, op)?.next ?? state; return op; } const next = F.applyOp(state, op), m = learn(state, next, op); state = next; return m; });
  }
  function* walk(start, mem, was) {
    const out = { start, mem, ops: [], states: [F.start(start)], status: [] };
    if (was && JSON.stringify(was.start) === JSON.stringify(start)) {
      let k = 0; while (k < mem.length && k < was.status.length && was.mem[k] === mem[k]) k++;
      out.ops = was.ops.slice(0, k); out.states = was.states.slice(0, k + 1); out.status = was.status.slice(0, k);
    }
    for (let i = out.status.length; i < mem.length; i++) {
      const state = out.states[i], r = find(state, mem[i]);
      out.ops.push(r?.op ?? null); out.states.push(r?.next ?? state); out.status.push(!r ? 'dead' : r.exact ? 'same' : 'changed');
      yield i;
    }
    return out;
  }
  function run(start, mem, was) { const it = walk(start, mem, was); for (;;) { const { done, value } = it.next(); if (done) return value; } }

  function alike(a, b) {
    if (a.length !== b.length) return null;
    const to = a.map(f => { const c = G.centroid(f.src), k = G.area(f.src); return b.findIndex(g => Math.abs(G.area(g.src) - k) < 1e-6 && G.contains(g.src, c, 1e-7)); });
    if (to.includes(-1) || new Set(to).size !== to.length) return null;
    const m = G.mul(b[to[0]].m, inverse(a[0].m)), flip = a[0].up !== b[to[0]].up;
    for (let i = 0; i < a.length; i++) if ((a[i].up !== b[to[i]].up) !== flip || G.mul(m, a[i].m).some((v, k) => Math.abs(v - b[to[i]].m[k]) > 1e-4)) return null;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (((to[i] > to[j]) !== flip) && G.near(a[i].poly, a[j].poly) && G.overlap(a[i].poly, a[j].poly) > 1e-6) return null;
    return { flip, m };
  }

  // 한 단계의 그림: 접기 전 모습 위에 접는 선과 화살표. op가 없으면 그 모습만 그린다. 접기 나무와 도안 편집기가 함께 쓴다
  function pic(state, paper, w, h, op = null, decor = null) {
    const { paper: P, marks: M, guide } = root.Ori, b = F.bbox(state), c = P.sheet(w * 2, h * 2), x = c.getContext('2d'), room = (p, r = 0) => { b.x0 = Math.min(b.x0, p[0] - r); b.x1 = Math.max(b.x1, p[0] + r); b.y0 = Math.min(b.y0, p[1] - r); b.y1 = Math.max(b.y1, p[1] + r); };
    if (op?.line) room(guide.target(op)); for (const d of decor ?? []) for (const p of d.pts) room(p, d.r);
    const s = Math.min(w * .84 / (b.x1 - b.x0), h * .82 / (b.y1 - b.y0), Math.min(w, h) * 1.4) * 2, mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], px = Math.max(1, Math.min(w, h) / 110) * 1.5 / s;
    x.translate(w, h); x.scale(s, s); x.translate(-mid[0], -mid[1]); P.decorate(x, decor, paper, true); P.draw(x, state, paper, { px: 1.4 / s, dpr: .8, rim: .55 }); P.decorate(x, decor, paper, false);
    if (op?.line) { for (const l of M.lines(op, state)) M.crease(x, l.line, state, l.kind, px, .9, l.set); M.arrow(x, op, mid, px); }
    return c;
  }

  root.Ori.replay = { remember, run, walk, alike, inverse, pic };
})(globalThis);
