// 접은 종이를 입체로 세운다. 접는 과정의 어느 순간이든 조각마다 공간의 자리를 구하고, 그릴 수 있는 그물로 바꾼다.
// 좌표는 접기 엔진의 [x, y]에 높이 z를 더한 것이고, z가 클수록 보는 사람 쪽이다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const RAD = Math.PI / 180, GAP = .0042, STEP = .06, BULGE = .12;

  // 겹의 높이. 바로 아래에 겹친 조각보다 한 칸 위에 놓인다
  const heights = new WeakMap();
  function levels(state) {
    if (heights.has(state)) return heights.get(state);
    const out = [];
    state.forEach((f, i) => {
      let z = 0;
      for (let j = 0; j < i; j++)
        if (out[j] >= z && G.near(state[j].poly, f.poly) && G.overlap(state[j].poly, f.poly) > 1e-6) z = out[j] + 1;
      out.push(z);
    });
    heights.set(state, out);
    return out;
  }

  // 조각이 이전 상태의 어느 조각에서 나왔는가
  const roots = new WeakMap();
  function parents(next, prev) {
    if (!roots.has(next)) roots.set(next, next.map(f => { const c = G.centroid(f.src); return prev.findIndex(p => G.contains(p.src, c, 1e-7)); }));
    return roots.get(next);
  }

  // 이웃한 조각과 맞닿은 변
  const joints = new WeakMap();
  function seams(state) {
    if (joints.has(state)) return joints.get(state);
    const out = [];
    for (let i = 0; i < state.length; i++) for (let j = i + 1; j < state.length; j++) {
      const e = G.near(state[i].src, state[j].src) && G.sharedEdge(state[i].src, state[j].src);
      if (e) out.push({ i, j, e });
    }
    joints.set(state, out);
    return out;
  }

  // 도안 전체를 되돌려 볼 수 있는 필름
  function film(start, ops) {
    const states = [F.start(start)], used = [];
    for (const op of ops) {
      const next = F.applyOp(states.at(-1), op);
      if (next !== states.at(-1)) { states.push(next); used.push(op); }
    }
    return { start, ops: used, states };
  }

  // 선분들에서 얼마나 떨어졌는가. 가장 가까운 거리를 그대로 쓰면 두 선분의 가운데에 모난 능선이 생기고, 그 능선이 겹마다 다른 칸에 걸려
  // 아래 겹이 위로 비친다. 가까운 것들을 부드럽게 섞는다. 선분 위에서는 0이라 이음매는 벌어지지 않는다. 겹마다 되풀이되는 선분은 한 번만 센다
  function away(list) {
    const seen = new Set(), segs = [];
    for (const [a, b] of list) { const k = [a, b].map(p => p.map(v => Math.round(v * 1e5)).join()).sort().join(); if (!seen.has(k)) { seen.add(k); segs.push(a[0], a[1], b[0] - a[0], b[1] - a[1], (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2); } }
    return p => {
      let sum = 0;
      for (let k = 0; k < segs.length; k += 5) {
        const x = p[0] - segs[k], y = p[1] - segs[k + 1], u = segs[k + 2], v = segs[k + 3], l = segs[k + 4], t = l < 1e-12 ? 0 : Math.max(0, Math.min(1, (x * u + y * v) / l)), d = (x - u * t) ** 2 + (y - v * t) ** 2;
        if (d < 1e-18) return 0;
        sum += 1 / d;
      }
      return sum ? 1 / Math.sqrt(sum) : Infinity;
    };
  }

  // ── 한 번에 여러 선을 접는 접기의 움직임
  // 네 줄이 만나는 꼭짓점은 구 위의 사각형과 같아서 한 각이 정해지면 나머지도 정해진다. 판은 휘지 않으므로 늘어나거나 찢어지지 않는다.
  // 각도는 종이 위의 방향(atan2), 벡터는 꼭짓점에서 뻗는 길이 1의 화살표다. 뒤로 접는 것은 높이만 뒤집는다
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, ray = a => [Math.cos(a), Math.sin(a), 0], wrap = a => a - 2 * Math.PI * Math.ceil((a - Math.PI) / (2 * Math.PI)), aim = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  // 화살표 c1에서 d1, c2에서 d2만큼 떨어진 화살표. 답이 둘이라 hand(1, -1)로 고른다
  function meet(c1, d1, c2, d2, hand) {
    const c = dot(c1, c2), p = Math.cos(d1), q = Math.cos(d2), e = Math.abs(p - q) < 1e-9 ? 0 : p - q, k = (1 - c) * (1 + c);
    const x = (e + q * (1 - c)) / k, y = (-e + p * (1 - c)) / k, w = hand * Math.sqrt(Math.max(0, 1 - x * x - y * y - 2 * x * y * c)), n = unit(cross3(c1, c2));
    return n.map((v, i) => x * c1[i] + y * c2[i] + w * v);
  }
  // 두 답은 서로 다른 움직임이다. 도중에 바꾸면 종이가 튀므로, 내내 책상 위에 있는 쪽을 처음에 한 번 고른다
  const above = f => { const low = h => Math.min(...[.1, .5, 1.2, 1.9, 2.6, 3.04].map(w => f(w, h)[2])); return low(1) >= low(-1) ? 1 : -1; };
  // 방향 b의 화살표를 방향 a를 축으로 w만큼 들어 올린다
  function raise(a, b, w) {
    const x = wrap(b - a), h = ray(a), n = ray(a + Math.sign(x) * Math.PI / 2), c = Math.cos(Math.abs(x)), s = Math.sin(Math.abs(x));
    return [0, 1, 2].map(i => c * h[i] + s * (n[i] * Math.cos(w) + (i === 2 ? Math.sin(w) : 0)));
  }
  // P를 지나는 판. 방향 a, b에 있던 두 줄이 지금 U, V에 있으면 판 위의 모든 점의 자리가 정해진다. h는 판에서 띄운 높이
  function plate(P, a, b, U, V, z) {
    const u = ray(a), v = ray(b), k = u[0] * v[1] - u[1] * v[0], N = unit(cross3(U, V)).map(x => x * Math.sign(k));
    return ([x, y], h) => {
      const dx = x - P[0], dy = y - P[1], s = (dx * v[1] - dy * v[0]) / k, t = (u[0] * dy - u[1] * dx) / k;
      return [P[0] + s * U[0] + t * V[0] + h * N[0], P[1] + s * U[1] + t * V[1] + h * N[1], (s * U[2] + t * V[2] + h * N[2]) * z];
    };
  }
  // 남는 판에 대해 줄 S가 접힌 각의 tan(반)
  const bent = (b, S, side) => Math.tan(Math.atan2(S[2], dot(S, ray(b + side * Math.PI / 2))) / 2);
  // 눌러 접는 꼭짓점: 경첩 et, 도는 겹의 접는 선 u, 접힌 모서리 al, 남는 겹의 접는 선 c
  function corner({ P, et, u, al, c }, w, z) {
    const S0 = (w, h) => meet(ray(c), Math.abs(wrap(al - c)), raise(et, u, w), Math.abs(wrap(al - u)), h), U = raise(et, u, w), S = S0(w, above(S0));
    return { near: plate(P, et, u, ray(et), U, z), far: plate(P, u, al, U, S, z), low: plate(P, c, al, ray(c), S, z), p: bent(c, S, Math.sign(wrap(al - c))) };
  }
  const PLATES = {
    squash({ P, al, et, half }, w, z) { const c = corner({ P, et, u: et + half, al, c: al - half }, w, z); return { page: c.near, outer: c.far, inner: c.low, p: c.p }; },
    petal({ l, r }, w, z) { const a = corner(l, w, z), b = corner(r, w, z); return { mid: a.near, fl: a.far, bl: a.low, fr: b.far, br: b.low, p: Math.sqrt(a.p * b.p) }; },
    ear({ I, A, B, C, foot }, w, z) {
      const [a, b, c, f] = [A, B, C, foot].map(q => aim(I, q)), S0 = (w, h) => meet(ray(c), Math.abs(wrap(a - c)), raise(b, f, w), Math.abs(wrap(a - f)), h), F = raise(b, f, w), S = S0(w, above(S0));
      return { b: plate(I, b, f, ray(b), F, z), a: plate(I, f, a, F, S, z), c: plate(I, c, a, ray(c), S, z), p: bent(c, S, Math.sign(wrap(a - c))) };
    }
  };
  // 두 경첩의 각은 tan(a/2) = p·tan(b/2)로 묶여 있다. 한쪽만 고르게 돌리면 다른 쪽이 튀므로 둘이 똑같이 나누어 갖게 한다
  const paces = new WeakMap();
  function plates(info, t) {
    const make = w => PLATES[info.kind](info, w, info.back ? -1 : 1);
    if (!paces.has(info)) paces.set(info, Math.sqrt(make(Math.PI / 2).p));
    return make(2 * Math.atan2(Math.sin(Math.PI * t / 2), Math.cos(Math.PI * t / 2) * paces.get(info)));
  }

  // k번째 동작이 t(0~1)만큼 진행된 순간의 자리
  function during(f, k, t, gap) {
    const op = f.ops[k], a = f.states[k], b = f.states[k + 1], la = levels(a), lb = levels(b), up = parents(b, a), trail = F.trail(b), { moved, high } = trail;
    const before = (i, uv) => [...G.apply(a[up[i]].m, uv), la[up[i]] * gap], after = (i, uv) => [...G.apply(b[i].m, uv), lb[i] * gap];
    const mix = (p, q) => p.map((v, d) => v + (q[d] - v) * t);

    if (op.t === 'turn' || op.t === 'flip') {
      const c = F.center(a), w = (op.t === 'turn' ? op.deg * RAD : Math.PI) * t, cos = Math.cos(w), sin = Math.sin(w), top = Math.max(...la) * gap;
      return { state: b, at(i, uv) {
        const [x, y, z] = before(i, uv);
        if (op.t === 'turn') return [c[0] + (x - c[0]) * cos - (y - c[1]) * sin, c[1] + (x - c[0]) * sin + (y - c[1]) * cos, z + (after(i, uv)[2] - z) * t];
        const h = z - top / 2;
        return [c[0] + (x - c[0]) * cos + h * sin, y, top / 2 + h * cos - (x - c[0]) * sin];
      } };
    }

    if (PLATES[trail.kind]) {
      const pl = plates(trail, t), z = trail.back ? -1 : 1;
      return { state: b, at(i, uv) {
        const p = before(i, uv), q = after(i, uv), put = pl[trail.roles[i]];
        return put ? put(p, z * (p[2] * (1 - t) + q[2] * t * (b[i].up === a[up[i]].up ? 1 : -1))) : mix(p, q);
      } };
    }

    const [p0, p1] = op.line, l = G.dist(p0, p1), s = Math.sign(G.side(op.grab, op.line));
    const n = [-(p1[1] - p0[1]) / l * s, (p1[0] - p0[0]) / l * s];                  // 움직이는 쪽을 향한다
    const far = p => G.side(p, op.line) * s;

    if (op.dir === 'in' || trail.ups) {
      // 끝을 겹 사이로 넣거나 밖으로 뒤집거나 가라앉힐 때는 위아래 겹이 입처럼 벌어졌다가 다문다.
      // 판을 휘지 않고는 할 수 없는 접기라 종이가 조금 늘어나 보인다. 이음매는 벌어지지 않는다
      const at = [...moved], lo = Math.min(...at), ups = trail.ups ?? b.map((_, i) => moved.has(i) ? high.has(i) : i > lo);
      const hinge = away(seams(b).filter(e => ups[e.i] !== ups[e.j]).map(e => e.e.map(v => G.apply(a[up[e.i]].m, v))));
      const w = Math.PI * t, open = Math.sin(w), cos = Math.cos(w);
      return { state: b, at(i, uv) {
        const p = before(i, uv), q = after(i, uv), d = far(p), width = Math.min(9, hinge(p));
        const puff = open * .8 * width / (1 + width * 2.2) * Math.exp(-Math.abs(d) * 2.4) * (ups[i] ? 1 : -1);
        // 벌어지는 동안은 겹 사이도 조금 띄워, 휜 겹끼리 서로 뚫고 보이지 않게 한다
        const mid = lb[Math.min(...at)] * gap, z = (p[2] + (q[2] - p[2]) * t - mid) * (1 + open * 3.5) + mid + puff;
        return moved.has(i) ? [p[0] + n[0] * d * (cos - 1), p[1] + n[1] * d * (cos - 1), z] : [p[0], p[1], z];
      } };
    }

    const crease = op.t === 'crease', turn = crease ? Math.sin(Math.PI * t) * 150 * RAD : Math.PI * t, dir = op.dir === 'back' ? -1 : 1;
    const cos = Math.cos(turn), sin = Math.sin(turn) * dir;
    return { state: b, at(i, uv) {
      const p = before(i, uv), q = after(i, uv);
      if (!moved.has(i)) return mix(p, q);
      const swing = (d, z, c, v) => [p[0] + n[0] * (d * c - z * v - far(p)), p[1] + n[1] * (d * c - z * v - far(p)), d * v + z * c];
      const from = swing(far(p), p[2], cos, sin);
      if (crease) return from;
      // 다 접었을 때의 자리에서 거꾸로 펴 온 것과 섞어, 겹의 높이가 튀지 않게 한다
      const to = swing(far(q), q[2], -cos, -sin);
      return mix(from, to);
    } };
  }

  // 접는 선 하나를 축으로 통째로 들 수 있는 조각. 꽃잎은 양옆이 남고 끝만 들린다. 눌러 접기와 토끼 귀는 들면 찢어진다
  const lids = ({ moved, kind, roles }) => kind === 'squash' || kind === 'ear' ? [] : kind === 'petal' ? [...moved].filter(i => ['mid', 'fl', 'fr'].includes(roles[i])) : [...moved];

  // 다 접은 뒤 다시 벌릴 접기들. 뒤에 놓인 뒤집기와 돌리기를 따라가 지금 자리의 선을 구한다
  function joins(f, list, amount) {
    const last = f.states.length - 1, state = f.states[last], lv = levels(state);
    return list.map(o => {
      let set = lids(F.trail(f.states[o.i + 1])), line = f.ops[o.i].line, s = f.ops[o.i].dir === 'back' ? -1 : 1, seed = null;
      const op = f.ops[o.i], side = Math.sign(G.side(op.grab, line)), folded = op.t !== 'crease';
      // 움직이는 쪽을 가리키는 점
      const m = G.mid(...line), len = G.dist(...line), away = [m[0] - (line[1][1] - line[0][1]) / len * side, m[1] + (line[1][0] - line[0][0]) / len * side];
      seed = away;
      for (let k = o.i + 1; k < last; k++) {
        const next = f.states[k + 1], up = parents(next, f.states[k]), was = new Set(set), q = f.ops[k];
        set = next.flatMap((_, i) => was.has(up[i]) ? [i] : []);
        if (q.t !== 'flip' && q.t !== 'turn') continue;
        const c = F.center(f.states[k]), t = q.t === 'flip' ? [-1, 0, 0, 1, 2 * c[0], 0] : G.rotation(q.deg, c);
        line = line.map(p => G.apply(t, p)); seed = G.apply(t, seed);
        if (q.t === 'flip') s = -s;
      }
      const L = G.dist(...line), d = Math.sign(G.side(seed, line)), n = [-(line[1][1] - line[0][1]) / L * d, (line[1][0] - line[0][0]) / L * d];
      const heights = set.map(i => lv[i]), base = !folded ? 0 : s > 0 ? Math.min(...heights) - .5 : Math.max(...heights) + .5;
      return { set: new Set(set), line, n, d, s, base, folded, by: (o.deg - (folded ? 180 : 0)) * RAD * amount, curl: (o.curl ?? 0) * RAD * amount };
    });
  }

  // 손을 뗀 종이는 마지막에 접은 겹이 살짝 떠 있다. 위에 덮인 것이 없는 겹만 고른다
  function springs(f, taken, deg = 7) {
    const last = f.states.length - 1, state = f.states[last], out = [];
    for (let i = last - 1; i >= 0 && out.length < 6; i--) {
      const op = f.ops[i];
      if (op.t !== 'fold' || op.dir === 'in' || taken.some(o => o.i === i)) continue;
      const [j] = joins(f, [{ i, deg: 180 - deg }], 1);
      if (j.s < 0 || !j.set.size) continue;
      const free = state.every((g, k) => j.set.has(k) || ![...j.set].some(q => q < k && G.near(g.poly, state[q].poly) && G.overlap(g.poly, state[q].poly) > 1e-5));
      const mixed = out.some(o => [...o.set].some(k => j.set.has(k)));
      if (free && !mixed) out.push({ i, deg: 180 - deg, set: j.set });
    }
    return out.map(({ i, deg }) => ({ i, deg }));
  }

  function settled(f, k, { gap, open = [], amount = 0 }) {
    const state = f.states[k], lv = levels(state), hinges = amount && open.length && k === f.states.length - 1
      ? joins(f, [...open].sort((a, b) => b.i - a.i), amount) : [];
    return { state, at(i, uv) {
      let p = [...G.apply(state[i].m, uv), lv[i] * gap];
      for (const h of hinges) {
        if (!h.set.has(i)) continue;
        const e = G.side(p, h.line) * h.d, z0 = h.base * gap, z = (p[2] - z0) * h.s, t = Math.abs(e), start = (e < 0 ? Math.PI : 0) + h.by;
        const phi = h.by + h.curl * t;
        // 휘는 만큼 조금씩 꺾으며 나아간 자리. 휘지 않으면 곧은 회전과 같다
        const run = Math.abs(h.curl) < 1e-6 ? [t * Math.cos(start), t * Math.sin(start)]
          : [(Math.sin(start + h.curl * t) - Math.sin(start)) / h.curl, (Math.cos(start) - Math.cos(start + h.curl * t)) / h.curl];
        const u = run[0] - z * Math.sin(phi), v = run[1] + z * Math.cos(phi);
        p = [p[0] + h.n[0] * (u - e), p[1] + h.n[1] * (u - e), z0 + v * h.s];
      }
      return p;
    } };
  }

  // time: 0은 처음, 정수 k는 k번째 동작을 마친 뒤. open은 다 접은 뒤 다시 벌릴 접기, amount는 벌린 정도(0~1)
  function moment(f, time, { gap = GAP, open = [], amount = 0 } = {}) {
    const n = f.ops.length, t = Math.max(0, Math.min(n, time)), k = Math.min(Math.floor(t), n), part = t - k;
    return part < 1e-6 || k === n ? settled(f, k, { gap, open, amount }) : during(f, k, part, gap);
  }

  // ── 접는 도중을 위에서 본 그림. 작업대가 손가락을 따라 그릴 때 쓴다
  // 돌려주는 조각은 평평한 상태와 같은 모양 { src, m, up, poly }이고 뒤에 있는 것부터 놓인다. m은 눌린 만큼 찌그러진 행렬이다.
  // plate가 다른 조각은 이어져 있어도 기울기가 다르므로 한 장으로 묶어 칠하면 안 된다
  const views = new WeakMap(), det = m => m[0] * m[3] - m[1] * m[2], SAME = [1, 0, 0, 1, 0, 0];
  function view(state, op) {
    const key = JSON.stringify(op); let v = views.get(state);
    if (v?.key !== key) { const next = F.applyOp(state, op); views.set(state, v = { key, next, from: next === state ? null : F.trail(next).from ?? parents(next, state) }); }
    return v;
  }
  function glance(state, op, t) {
    const { next, from } = view(state, op);
    if (next === state || t <= 0) return state;
    if (t >= 1) return next;
    const show = (list, A, plate) => {                       // 한 판에 놓인 조각들. 판이 뒤집혀 보이면 앞뒤와 겹 순서가 함께 뒤집힌다
      const over = det(A) < 0, out = list.map(({ src, k }) => { const m = G.mul(A, state[k].m); return { src, m, up: over ? !state[k].up : state[k].up, poly: src.map(p => G.apply(m, p)), plate }; });
      return over ? out.reverse() : out;
    };
    const sheet = state.map((f, k) => ({ src: f.src, k }));
    if (op.t === 'turn') return show(sheet, G.rotation(op.deg * t, F.center(state)), '');
    if (op.t === 'flip') { const c = Math.cos(Math.PI * t); return show(sheet, [c, 0, 0, 1, F.center(state)[0] * (1 - c), 0], ''); }

    const trail = F.trail(next), role = i => trail.roles?.[i] ?? (trail.moved.has(i) ? 'tip' : ''), bits = next.map((f, i) => ({ src: f.src, k: from[i], i, role: role(i) })).sort((a, b) => a.k - b.k);
    const fixed = bits.filter(b => !b.role), under = trail.back || op.dir === 'back';
    if (PLATES[trail.kind]) {
      const pl = plates(trail, t), groups = [...new Set(bits.map(b => b.role))].filter(Boolean).map(r => {
        const [o, x, y] = [[0, 0], [1, 0], [0, 1]].map(p => pl[r](p, 0)), A = [x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]];
        return { list: show(bits.filter(b => b.role === r), A, r), high: q => { const d = det(A), u = q[0] - A[4], v = q[1] - A[5]; return pl[r]([(A[3] * u - A[2] * v) / d, (A[0] * v - A[1] * u) / d], 0)[2]; }, flat: Math.abs(det(A)) < 1e-3 };
      });
      // 판끼리는 서로 뚫지 않으므로 겹쳐 보이는 한 곳의 높이만 견주면 어느 판이 위인지 안다. 가장 뚜렷한 곳에서 잰다
      const above = (a, b) => {
        let d = 0; if (a.flat || b.flat) return d;
        for (const [x, y] of [[a, b], [b, a]]) for (const f of x.list) {
          const c = G.centroid(f.poly);
          for (const p of [c, ...f.poly.map(v => G.lerp(c, v, .9))]) if (y.list.some(g => G.contains(g.poly, p, 0))) { const e = a.high(p) - b.high(p); if (Math.abs(e) > Math.abs(d)) d = e; if (Math.abs(d) > .03) return d; }
        }
        return d;
      };
      const order = []; for (const g of groups) { let k = order.length; while (k > 0 && above(g, order[k - 1]) < 0) k--; order.splice(k, 0, g); }
      const moving = order.flatMap(g => g.list), rest = show(fixed, SAME, ''); return under ? [...moving, ...rest] : [...rest, ...moving];
    }

    // 선 하나를 축으로 도는 접기는 위에서 보면 선 쪽으로 납작해졌다가 반대쪽에서 다시 펴진다
    const [p0, p1] = op.line, l = G.dist(p0, p1), nx = -(p1[1] - p0[1]) / l, ny = (p1[0] - p0[0]) / l, c = Math.cos(op.t === 'crease' ? Math.sin(Math.PI * t) * 150 * RAD : Math.PI * t) - 1, off = (p0[0] * nx + p0[1] * ny) * c;
    const A = [1 + c * nx * nx, c * nx * ny, c * nx * ny, 1 + c * ny * ny, -off * nx, -off * ny], tip = bits.filter(b => b.role);
    if (op.dir === 'in' && op.t !== 'crease' || trail.ups) {
      // 겹 사이로 드나드는 끝은 선 위에 서는 순간 순서가 바뀐다. 그때는 보이지 않으므로 앞은 접기 전, 뒤는 접은 뒤의 순서로 그린다
      const list = t < .5 ? bits : [...bits].sort((a, b) => a.i - b.i); return list.flatMap(b => show([b], b.role ? A : SAME, b.role));
    }
    const turned = show(tip, A, 'tip'), rest = show(fixed, SAME, ''); return under ? [...turned, ...rest] : [...rest, ...turned];
  }

  // 조각을 잘게 나눈 그물. 위상은 상태마다 한 번만 만들고 자리는 순간마다 채운다
  const nets = new WeakMap();
  function net(state) {
    if (nets.has(state)) return nets.get(state);
    const face = [], uv = [], index = [];
    state.forEach((f, i) => {
      const seen = new Map();
      const vert = p => {
        const key = Math.round(p[0] * 1e6) + ',' + Math.round(p[1] * 1e6);
        if (!seen.has(key)) { seen.set(key, face.length); face.push(i); uv.push(p[0], p[1]); }
        return seen.get(key);
      };
      const cut = (a, b, c) => {
        // 긴 변만 반으로 나누므로 이웃한 삼각형끼리 어긋나지 않는다
        const long = [G.dist(a, b), G.dist(b, c), G.dist(c, a)], w = long.indexOf(Math.max(...long));
        if (long[w] < STEP) { index.push(vert(a), vert(b), vert(c)); return; }
        const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][w], m = G.mid(p, q);
        cut(p, m, r); cut(m, q, r);
      };
      for (let k = 1; k + 1 < f.src.length; k++) cut(f.src[0], f.src[k], f.src[k + 1]);
    });
    const faces = index.length / 3, walls = [];
    // 접힌 자리에서 위아래 두 조각을 잇는 벽. 가운데 줄은 mesh가 접힌 자리 밖으로 조금 내민다
    for (const { i, j, e } of seams(state)) {
      const n = Math.max(1, Math.ceil(G.dist(...e) / STEP)), first = face.length;
      for (let k = 0; k <= n; k++) { const p = G.lerp(e[0], e[1], k / n); for (const q of [i, i, j]) { face.push(q); uv.push(p[0], p[1]); } }
      for (let k = 0; k < n; k++) for (const v of [first + k * 3, first + k * 3 + 1]) index.push(v, v + 1, v + 3, v + 1, v + 4, v + 3);
      if (state[i].up !== state[j].up) walls.push({ i, j, first, n, p: G.mid(...e), in: [i, j].map(q => { const [[ax, ay], [bx, by]] = e, l = G.dist(...e), c = G.centroid(state[q].src), s = Math.sign(G.side(c, e)); return [-(by - ay) / l * s * .01, (bx - ax) / l * s * .01]; }) });
      else walls.push({ i, j, first, n });
    }
    const out = { face, uv: new Float32Array(uv), index: new Uint16Array(index), faces, walls };
    nets.set(state, out);
    return out;
  }

  function mesh(m) {
    const g = net(m.state), n = g.face.length, pos = new Float32Array(n * 3), normal = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) pos.set(m.at(g.face[v], [g.uv[v * 2], g.uv[v * 2 + 1]]), v * 3);
    // 여러 겹을 한 번에 접으면 벽이 접는 선 위에 겹쳐 선다. 그대로 두면 어느 벽이 앞인지 정해지지 않아 앞뒤 색이 얼룩진다.
    // 벽마다 제 높이만큼 밖으로 불룩하게 하면, 높은 벽이 안에 든 낮은 벽을 늘 감싼다. 진짜 종이도 그렇게 접힌다.
    // 두 조각이 뻗은 쪽의 반대로 내밀므로, 펴지는 동안에는 저절로 줄어 판판해진다
    for (const w of g.walls) {
      let away = null;
      if (w.p) { const o = [w.i, w.j].map((q, k) => { const a = m.at(q, w.p), b = m.at(q, [w.p[0] + w.in[k][0], w.p[1] + w.in[k][1]]); return unit([0, 1, 2].map(d => a[d] - b[d])); }); away = [0, 1, 2].map(d => (o[0][d] + o[1][d]) / 2 * BULGE); }
      for (let k = 0; k <= w.n; k++) { const v = (w.first + k * 3) * 3, h = away ? Math.hypot(pos[v] - pos[v + 6], pos[v + 1] - pos[v + 7], pos[v + 2] - pos[v + 8]) / 2 : 0; for (let d = 0; d < 3; d++) pos[v + 3 + d] = (pos[v + d] + pos[v + 6 + d]) / 2 + (away ? away[d] * h : 0); }
    }
    for (let k = 0; k < g.index.length; k += 3) {
      const [a, b, c] = [g.index[k] * 3, g.index[k + 1] * 3, g.index[k + 2] * 3];
      const u = [0, 1, 2].map(d => pos[b + d] - pos[a + d]), w = [0, 1, 2].map(d => pos[c + d] - pos[a + d]);
      const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const v of [a, b, c]) for (let d = 0; d < 3; d++) normal[v + d] += x[d];
    }
    for (let v = 0; v < n * 3; v += 3) {
      const l = Math.hypot(normal[v], normal[v + 1], normal[v + 2]) || 1;
      for (let d = 0; d < 3; d++) normal[v + d] /= l;
    }
    return { ...g, pos, normal };
  }

  root.Ori.solid = { GAP, levels, seams, film, moment, springs, mesh, glance };
})(globalThis);
