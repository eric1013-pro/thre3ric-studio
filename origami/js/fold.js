// 접기 엔진. 상태는 아래에서 위 순서로 놓인 조각 목록이고, 바꾸지 않고 새로 만든다.
// 조각: src(펼친 종이에서의 자리), m(src를 지금 자리로 옮기는 행렬), up(색면이 보이는가), poly(지금 자리)
(root => {
  const G = root.Ori.geom, near = G.near;
  const TOL = 1e-5, MIN_AREA = 1e-7;

  const facet = (src, m, up) => ({ src, m, up, poly: src.map(p => G.apply(m, p)) });
  const move = (f, m, flip) => facet(f.src, G.mul(m, f.m), flip ? !f.up : f.up);

  function start({ deg = 0, up = false } = {}) {
    return [facet([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], G.rotation(deg), up)];
  }

  function bbox(state) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const f of state) for (const [x, y] of f.poly) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    return { x0, y0, x1, y1 };
  }

  function center(state) {
    let x = 0, y = 0, a = 0;
    for (const f of state) {
      const w = G.area(f.poly), c = G.centroid(f.poly);
      x += c[0] * w; y += c[1] * w; a += w;
    }
    return [x / a, y / a];
  }

  // 조각을 선으로 잘라 sign 쪽(움직임)과 반대쪽(고정)으로 나눈다
  function split(f, line, sign) {
    const d = f.poly.map(p => { const v = G.side(p, line) * sign; return Math.abs(v) < TOL ? 0 : v; });
    if (d.every(v => v <= 0)) return { fix: f, mov: null };
    if (d.every(v => v >= 0)) return { fix: null, mov: f };
    const mov = [], fix = [];
    for (let i = 0, j = d.length - 1; i < d.length; j = i++) {
      if (d[j] * d[i] < 0) {
        const p = G.lerp(f.src[j], f.src[i], d[j] / (d[j] - d[i]));
        mov.push(p); fix.push(p);
      }
      if (d[i] >= 0) mov.push(f.src[i]);
      if (d[i] <= 0) fix.push(f.src[i]);
    }
    if (G.area(mov) < MIN_AREA) return { fix: f, mov: null };
    if (G.area(fix) < MIN_AREA) return { fix: null, mov: f };
    return { fix: facet(fix, f.m, f.up), mov: facet(mov, f.m, f.up) };
  }

  // ── 겹침 규칙
  // 선분 e가 볼록 다각형 poly의 안쪽을 지나는가. 가장자리를 스치는 것은 세지 않는다
  function pierces(e, poly) {
    let lo = 0, hi = 1;
    const s = Math.sign(G.side(G.centroid(poly), [poly.at(-1), poly[0]]));
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if (G.dist(poly[j], poly[i]) < G.EPS) continue;
      const a = G.side(e[0], [poly[j], poly[i]]) * s - 1e-4, b = G.side(e[1], [poly[j], poly[i]]) * s - 1e-4;
      if (a <= 0 && b <= 0) return false;
      if (a < 0) lo = Math.max(lo, a / (a - b)); else if (b < 0) hi = Math.min(hi, a / (a - b));
    }
    return (hi - lo) * G.dist(e[0], e[1]) > 1e-3;
  }
  // 두 선분이 한 직선 위에서 겹치는가
  function along(e, h) {
    if (h.some(p => Math.abs(G.side(p, e)) > 1e-4)) return false;
    const l = G.dist(e[0], e[1]), t = h.map(p => ((p[0] - e[0][0]) * (e[1][0] - e[0][0]) + (p[1] - e[0][1]) * (e[1][1] - e[0][1])) / l);
    return Math.min(l, Math.max(...t)) - Math.max(0, Math.min(...t)) > 1e-3;
  }

  // 종이가 서로 뚫지 않으려면 지켜야 하는 위아래 관계. 자리만 보므로 순서를 바꿔 가며 다시 쓸 수 있다
  function rules(facets) {
    const joints = [], out = [];
    for (let i = 0; i < facets.length; i++) for (let j = i + 1; j < facets.length; j++) {
      const a = facets[i], b = facets[j], e = near(a.src, b.src) && G.sharedEdge(a.src, b.src);
      if (e) joints.push({ i, j, e: e.map(p => G.apply(a.m, p)), flat: a.up === b.up });
    }
    const half = (k, e) => Math.sign(G.side(G.centroid(facets[k].poly), e));
    for (const h of joints)                                     // 이음매를 가로지르는 겹은 두 조각 사이에 끼일 수 없다
      facets.forEach((f, r) => { if (r !== h.i && r !== h.j && near(h.e, f.poly) && pierces(h.e, f.poly)) out.push(['out', h.i, h.j, r]); });
    for (let x = 0; x < joints.length; x++) for (let y = x + 1; y < joints.length; y++) {
      const p = joints[x], q = joints[y];
      if (!near(p.e, q.e) || !along(p.e, q.e)) continue;        // 같은 선에 놓인 이음매끼리
      if (p.flat && q.flat) {
        const same = half(p.i, p.e) === half(q.i, p.e);
        out.push(['pair', p.i, same ? q.i : q.j, p.j, same ? q.j : q.i]);
      } else if (p.flat || q.flat) {
        const [fold, flat] = p.flat ? [q, p] : [p, q], s = half(fold.i, p.e);
        out.push(['out', fold.i, fold.j, half(flat.i, p.e) === s ? flat.i : flat.j]);
      } else if (half(p.i, p.e) === half(q.i, p.e)) out.push(['nest', p.i, p.j, q.i, q.j]);
    }
    return out;
  }
  // at[k]는 조각 k가 아래에서 몇 번째인가
  function obeys(list, at) {
    const between = (a, b, r) => at[r] > Math.min(at[a], at[b]) && at[r] < Math.max(at[a], at[b]);
    return list.every(([kind, a, b, c, d]) =>
      kind === 'out' ? !between(a, b, c)
        : kind === 'nest' ? between(a, b, c) === between(a, b, d)
          : a === b || c === d || (at[a] > at[b]) === (at[c] > at[d]));
  }
  const valid = state => obeys(rules(state), state.map((_, i) => i));

  // 바로 앞 동작에서 움직인 조각의 번호. 3D로 보여줄 때 쓴다
  const trails = new WeakMap();
  const trail = state => trails.get(state) ?? { moved: new Set() };
  const mark = (state, moved) => { trails.set(state, { moved: new Set(moved) }); return state; };

  // 안으로 접기: 움직이는 겹을 위아래로 갈라 그 사이에 끼운다. 종이를 뚫지 않는 자리를 찾는다
  function tuck(state, parts, set, line) {
    const m = G.mirror(line), ids = [...set].sort((a, b) => a - b), facets = [], fix = [], mov = [];
    state.forEach((f, i) => {
      const p = set.has(i) ? parts[i] : { fix: f };
      if (p.fix) fix[i] = facets.push(p.fix) - 1;
      if (set.has(i)) mov[i] = facets.push(move(p.mov, m, true)) - 1;
    });
    if (ids.length < 2 || !fix.some(k => k >= 0)) return null;
    const list = rules(facets), gaps = [];
    for (let g = ids[0] + 1; g <= ids.at(-1); g++) {
      const below = ids.filter(i => i < g).length;
      gaps.push([Math.abs(ids.length - 2 * below), g]);
    }
    for (const [, g] of gaps.sort((a, b) => a[0] - b[0])) {
      const low = ids.filter(i => i < g).reverse(), high = ids.filter(i => i >= g).reverse();
      const order = [...fix.slice(0, g), ...low.map(i => mov[i]), ...high.map(i => mov[i]), ...fix.slice(g)].filter(k => k !== undefined);
      const at = [];
      order.forEach((k, n) => { at[k] = n; });
      if (obeys(list, at)) {
        const next = order.map(k => facets[k]), up = new Set(high.map(i => mov[i])), all = new Set(mov);
        const which = s => new Set(order.flatMap((k, n) => s.has(k) ? [n] : []));
        trails.set(next, { moved: which(all), high: which(up) });
        return next;
      }
    }
    return null;
  }

  // 접는 선과 잡은 점에 대해 함께 움직일 수 있는 겹의 묶음을 모두 구한다
  function plan(state, line, grab, dir) {
    if (G.dist(line[0], line[1]) < TOL) return null;
    const s = G.side(grab, line);
    if (Math.abs(s) < TOL) return null;
    const parts = state.map(f => split(f, line, Math.sign(s)));
    const idx = parts.flatMap((p, i) => p.mov ? [i] : []);
    const held = idx.filter(i => G.contains(parts[i].mov.poly, grab));
    if (dir !== 'back') held.reverse();                             // 뒤로 접을 때만 맨 아래부터 고른다
    if (!held.length) return null;

    const links = new Map(idx.map(i => [i, []]));
    for (let a = 0; a < idx.length; a++) for (let b = a + 1; b < idx.length; b++) {
      const i = idx[a], j = idx[b], p = parts[i].mov, q = parts[j].mov;
      const e = near(p.src, q.src) && G.sharedEdge(p.src, q.src);
      const hinge = e && e.every(v => Math.abs(G.side(G.apply(p.m, v), line)) < 10 * TOL);   // 접는 선 위의 이음매는 돌아간다
      if (e && !hinge) { links.get(i).push(j); links.get(j).push(i); }
      else if (dir !== 'in' && near(p.poly, q.poly) && G.overlap(p.poly, q.poly) > MIN_AREA)
        dir === 'front' ? links.get(i).push(j) : links.get(j).push(i);   // 덮은 겹은 함께 움직인다
    }

    const out = [], set = new Set();
    held.forEach((h, k) => {
      if (set.has(h)) { out[out.length - 1].n = k + 1; return; }
      const todo = [h];
      while (todo.length) {
        const i = todo.pop();
        if (set.has(i)) continue;
        set.add(i); todo.push(...links.get(i));
      }
      out.push({ n: k + 1, set: new Set(set) });
    });
    // 남는 조각이 없으면 접는 것이 아니라 종이 전체가 넘어가는 것이므로 뺀다
    const real = out.filter(o => dir === 'in' ? o.next = tuck(state, parts, o.set, line) : o.set.size < state.length || parts.some(p => p.fix));
    return real.length ? { parts, options: real } : null;
  }

  // 같은 물음이 한 번의 끌기나 그리기에서 여러 번 오므로 답을 잠시 기억한다
  const memo = new WeakMap();
  function recall(state, line, grab, dir) {
    let m = memo.get(state);
    if (!m) memo.set(state, m = new Map());
    const key = [dir, ...line.flat(), ...grab].join();
    if (!m.has(key)) { if (m.size > 40) m.clear(); m.set(key, plan(state, line, grab, dir)); }
    return m.get(key);
  }
  const options = (state, line, grab, dir = 'front') => recall(state, line, grab, dir)?.options ?? [];

  // n겹을 골랐을 때 실제로 움직이는 묶음
  const pick = (opts, n) => opts.find(o => o.n >= n) ?? opts[opts.length - 1];

  // 진짜 종이처럼 너무 두꺼워지면 더 접히지 않는다. 접을 때마다 조각이 곱절로 늘어 화면이 멈추는 것도 막는다
  const LIMIT = 128;
  function applyOp(state, op) {
    if (op.t === 'flip') {
      const x = center(state)[0], m = [-1, 0, 0, 1, 2 * x, 0];
      return mark(state.map(f => move(f, m, true)).reverse(), state.keys());
    }
    if (op.t === 'turn') {
      const m = G.rotation(op.deg, center(state));
      return mark(state.map(f => move(f, m, false)), state.keys());
    }
    if (state.length > LIMIT) return state;
    const p = recall(state, op.line, op.grab, op.dir);
    if (!p) return state;
    const { set, next } = pick(p.options, op.n ?? 1);
    if (op.dir === 'in') return next;

    if (op.t === 'crease') {
      if (![...set].some(i => p.parts[i].fix)) return state;
      const next = [], swing = [];
      state.forEach((f, i) => {
        const { fix, mov } = p.parts[i];
        if (!set.has(i)) next.push(f);
        else { if (fix) next.push(fix); swing.push(next.push(mov) - 1); }
      });
      return mark(next, swing);
    }
    const m = G.mirror(op.line), fixed = [], moved = [];
    state.forEach((f, i) => {
      if (!set.has(i)) { fixed.push(f); return; }
      if (p.parts[i].fix) fixed.push(p.parts[i].fix);
      moved.unshift(move(p.parts[i].mov, m, true));
    });
    if (!fixed.length) return state;
    const back = op.dir === 'back', from = back ? 0 : fixed.length;
    return mark(back ? [...moved, ...fixed] : [...fixed, ...moved], moved.map((_, i) => from + i));
  }

  // 펼친 종이 위의 접은 선. 색면을 앞에 두고 봤을 때의 골과 산
  function creases(state) {
    const out = [];
    for (let i = 0; i < state.length; i++) for (let j = i + 1; j < state.length; j++) {
      const e = near(state[i].src, state[j].src) && G.sharedEdge(state[i].src, state[j].src);
      if (!e) continue;
      const kind = state[i].up === state[j].up ? 'flat' : state[i].up ? 'valley' : 'mountain';
      out.push({ a: e[0], b: e[1], kind });
    }
    return out;
  }

  // 접었을 때 움직인 조각들이 놓이는 자리. 안이나 뒤로 들어가 보이지 않는 부분을 비춰 줄 때 쓴다
  function landing(state, op) {
    const p = recall(state, op.line, op.grab, op.dir);
    if (!p) return [];
    const m = G.mirror(op.line);
    return [...pick(p.options, op.n ?? 1).set].map(i => p.parts[i].mov.poly.map(v => G.apply(m, v)));
  }

  const run = (startOpt, ops) => ops.reduce(applyOp, start(startOpt));

  root.Ori.fold = { LIMIT, start, bbox, center, options, pick, applyOp, creases, run, valid, landing, trail };
})(globalThis);
