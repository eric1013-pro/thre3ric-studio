// 접은 종이를 입체로 세운다. 접는 과정의 어느 순간이든 조각마다 공간의 자리를 구하고, 그릴 수 있는 그물로 바꾼다.
// 좌표는 접기 엔진의 [x, y]에 높이 z를 더한 것이고, z가 클수록 보는 사람 쪽이다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const RAD = Math.PI / 180, GAP = .0042, STEP = .085;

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

  function toSegment(p, [a, b]) {
    const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
    const t = l < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l));
    return G.dist(p, G.lerp(a, b, t));
  }

  // k번째 동작이 t(0~1)만큼 진행된 순간의 자리
  function during(f, k, t, gap) {
    const op = f.ops[k], a = f.states[k], b = f.states[k + 1], la = levels(a), lb = levels(b), up = parents(b, a), { moved, high } = F.trail(b);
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

    const [p0, p1] = op.line, l = G.dist(p0, p1), s = Math.sign(G.side(op.grab, op.line));
    const n = [-(p1[1] - p0[1]) / l * s, (p1[0] - p0[0]) / l * s];                  // 움직이는 쪽을 향한다
    const far = p => G.side(p, op.line) * s;

    if (op.dir === 'in') {
      // 끝을 겹 사이로 넣을 때는 위아래 겹이 입처럼 벌어졌다가 다문다
      const at = [...moved], lo = Math.min(...at), ups = b.map((_, i) => moved.has(i) ? high.has(i) : i > lo);
      const hinge = seams(b).filter(e => ups[e.i] !== ups[e.j]).map(e => e.e.map(v => G.apply(a[up[e.i]].m, v)));
      const w = Math.PI * t, open = Math.sin(w), cos = Math.cos(w);
      return { state: b, at(i, uv) {
        const p = before(i, uv), q = after(i, uv), d = far(p), width = Math.min(...hinge.map(h => toSegment(p, h)));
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

  // 다 접은 뒤 다시 벌릴 접기들. 뒤에 놓인 뒤집기와 돌리기를 따라가 지금 자리의 선을 구한다
  function joins(f, list, amount) {
    const last = f.states.length - 1, state = f.states[last], lv = levels(state);
    return list.map(o => {
      let set = [...F.trail(f.states[o.i + 1]).moved], line = f.ops[o.i].line, s = f.ops[o.i].dir === 'back' ? -1 : 1, seed = null;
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
    const faces = index.length / 3;
    for (const { i, j, e } of seams(state)) {
      const n = Math.max(1, Math.ceil(G.dist(...e) / STEP)), first = face.length;
      for (let k = 0; k <= n; k++) { const p = G.lerp(e[0], e[1], k / n); for (const q of [i, j]) { face.push(q); uv.push(p[0], p[1]); } }
      for (let k = 0; k < n; k++) { const v = first + k * 2; index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
    }
    const out = { face, uv: new Float32Array(uv), index: new Uint16Array(index), faces };
    nets.set(state, out);
    return out;
  }

  function mesh(m) {
    const g = net(m.state), n = g.face.length, pos = new Float32Array(n * 3), normal = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) pos.set(m.at(g.face[v], [g.uv[v * 2], g.uv[v * 2 + 1]]), v * 3);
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

  root.Ori.solid = { GAP, levels, seams, film, moment, springs, mesh };
})(globalThis);
