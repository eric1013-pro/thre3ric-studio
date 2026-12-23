// 접기 엔진. 상태는 아래에서 위 순서로 놓인 조각 목록이고, 바꾸지 않고 새로 만든다.
// 조각: src(펼친 종이에서의 자리), m(src를 지금 자리로 옮기는 행렬), up(색면이 보이는가), poly(지금 자리)
(root => {
  const G = root.Ori.geom;
  const TOL = 1e-5, MIN_AREA = 1e-7;

  // bs, bp: 펼친 자리와 접힌 자리를 둘러싼 네모 [왼쪽, 위, 오른쪽, 아래]. 멀리 있는 조각을 빨리 걸러낸다
  function boxOf(pts) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (let i = 0; i < pts.length; i++) { const x = pts[i][0], y = pts[i][1]; if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
    return [a, b, c, d];
  }
  const hit = (a, b) => !(a[0] > b[2] + TOL || b[0] > a[2] + TOL || a[1] > b[3] + TOL || b[1] > a[3] + TOL);
  const facet = (src, m, up) => { const poly = src.map(p => G.apply(m, p)); return { src, m, up, poly, bs: boxOf(src), bp: boxOf(poly) }; };
  // 옮겨도 펼친 자리는 그대로다
  const move = (f, m, flip) => { const at = G.mul(m, f.m), poly = f.src.map(p => G.apply(at, p)); return { src: f.src, m: at, up: flip ? !f.up : f.up, poly, bs: f.bs, bp: boxOf(poly) }; };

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
  let FAR = new Float64Array(64);
  function split(f, line, sign) {
    const { poly } = f, n = poly.length, x = line[0][0], y = line[0][1], dx = line[1][0] - x, dy = line[1][1] - y, len = G.hypot(dx, dy); let lo = 0, hi = 0;
    if (n > FAR.length) FAR = new Float64Array(n * 2);
    const d = FAR;                                                   // 꼭짓점마다 선에서 떨어진 거리. 부를 때마다 새로 만들지 않는다
    for (let i = 0; i < n; i++) { let v = len < G.EPS ? 0 : (dx * (poly[i][1] - y) - dy * (poly[i][0] - x)) / len * sign; if (Math.abs(v) < TOL) v = 0; d[i] = v; if (v < lo) lo = v; else if (v > hi) hi = v; }
    if (hi <= 0) return { fix: f, mov: null };
    if (lo >= 0) return { fix: null, mov: f };
    const mov = [], fix = [];
    for (let i = 0, j = n - 1; i < n; j = i++) {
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
  // 다각형의 변마다 안쪽을 향하는 법선과 거리
  function walls(poly) {
    const w = [], s = G.dist(poly.at(-1), poly[0]) < G.EPS ? 0 : Math.sign(G.signedArea(poly));
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const p = poly[j], dx = poly[i][0] - p[0], dy = poly[i][1] - p[1], l = G.hypot(dx, dy);
      if (l >= G.EPS) w.push(-dy * s / l, dx * s / l, (dy * p[0] - dx * p[1]) * s / l - 1e-4);
    }
    return w;
  }
  // 같은 조각을 여러 번 물으므로 상태마다 한 줄에 적어 둔다: skin(state)[i] ??= walls(state[i].poly)
  const skins = new WeakMap();
  function skin(state) { let k = skins.get(state); if (!k) skins.set(state, k = []); return k; }
  // 두 다각형이 MIN_AREA보다 넓게 겹치는가. 넓이를 재기 전에 뻔한 답을 먼저 한다:
  // 한쪽 변 바깥에 다른 쪽이 통째로 있으면 겹치지 않고, 어느 한쪽의 가운데가 둘 다의 안쪽에 넉넉히 들어 있으면 겹친다. 나머지만 정확히 잰다
  const DEEP = 2.5e-4;                                               // 이만한 둥근 자리가 들어가면 MIN_AREA를 넘는다
  function laps(a, b, w, v) {
    if (beyond(w, b) || beyond(v, a)) return false;
    return both(w, v, a) || both(w, v, b) || G.overlap(a, b) > MIN_AREA;
  }
  function both(w, v, poly) { let x = 0, y = 0; for (let k = 0; k < poly.length; k++) { x += poly[k][0] / poly.length; y += poly[k][1] / poly.length; } return deep(w, x, y) && deep(v, x, y); }
  // 변에 꼭 맞닿은 이웃도 바깥이다: 벽의 값은 변 위에서 -1e-4이고, 2e-8만큼 넘어온 띠의 넓이는 MIN_AREA에 못 미친다.
  // 마지막 변의 길이가 없는 조각은 벽의 방향도 없으므로(모두 0) 건너뛰고 넓이를 잰다
  function beyond(w, poly) {
    for (let i = 0; i < w.length; i += 3) { const p = w[i], q = w[i + 1], r = w[i + 2]; if (!p && !q) continue; let k = 0; while (k < poly.length && p * poly[k][0] + q * poly[k][1] + r <= -9.998e-5) k++; if (k === poly.length) return true; }
    return false;
  }
  function deep(w, x, y) { for (let i = 0; i < w.length; i += 3) if (w[i] * x + w[i + 1] * y + w[i + 2] < DEEP) return false; return true; }
  // 펼친 종이의 점 p가 행렬 m을 따라 (x, y)에 놓이는가
  function close(m, p, x, y) { const dx = m[0] * p[0] + m[2] * p[1] + m[4] - x, dy = m[1] * p[0] + m[3] * p[1] + m[5] - y; return Math.abs(dx) < 5e-5 && Math.abs(dy) < 5e-5 || G.hypot(dx, dy) <= 1e-4; }
  // 종이의 이음매: 펼친 자리에서 맞닿은 두 조각과, 그 변이 접힌 자리에서 놓인 곳. flat이면 접히지 않은 보조선이다.
  // torn이면 두 조각이 그 변을 다른 곳에 놓고 있다. 옛 접기가 드물게 남기며, 그런 종이는 새 접기를 받지 않는다
  function seams(facets) {
    const out = [], n = facets.length;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = facets[i], src = hit(a.bs, facets[j].bs) && G.sharedEdge(a.src, facets[j].src); if (!src) continue;
      const e = src.map(p => G.apply(a.m, p)), l = G.dist(e[0], e[1]), nx = (e[0][1] - e[1][1]) / l, ny = (e[1][0] - e[0][0]) / l;
      out.push({ i, j, src, e, flat: a.up === facets[j].up, box: boxOf(e), torn: !close(facets[j].m, src[0], e[0][0], e[0][1]) || !close(facets[j].m, src[1], e[1][0], e[1][1]), l, nx, ny, off: -nx * e[0][0] - ny * e[0][1] });
    }
    return out;
  }
  // 이음매 p의 직선에서 점까지가 확실히 먼가
  const apart = (p, q) => Math.abs(p.nx * q[0] + p.ny * q[1] + p.off) > 1.1e-4;

  // 종이가 서로 뚫지 않는지 보는 저울. 이음매를 숫자 줄로 펴 놓고, 아래에서 위로 놓은 순서(order)를 하나씩 달아 본다.
  // 접을 자리를 찾는 동안 수백 번 쓰이므로 물건을 새로 만들지 않고 같은 줄을 다시 쓴다. 한 번에 한 곳에서만 쓴다
  let A = new Int32Array(1024), B = new Int32Array(1024), FLAT = new Uint8Array(1024), BUSY = new Uint8Array(1024), E = new Float64Array(8192), N = new Float64Array(4096), AT = new Int32Array(1024), BP = new Float64Array(4096);
  function scales(facets, live = null, wall = r => walls(facets[r].poly)) {
    const n = facets.length, sides = [], mids = [], known = [], hot = []; let count = 0, pairs = null, u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    if (n > AT.length) { AT = new Int32Array(n * 2); BP = new Float64Array(n * 8); }
    for (let r = 0; r < n; r++) { const b = facets[r].bp; BP[r * 4] = b[0]; BP[r * 4 + 1] = b[1]; BP[r * 4 + 2] = b[2]; BP[r * 4 + 3] = b[3]; if (!live || live[r]) { hot.push(r); u0 = Math.min(u0, b[0]); v0 = Math.min(v0, b[1]); u1 = Math.max(u1, b[2]); v1 = Math.max(v1, b[3]); } }
    const wide = a => { const b = new a.constructor(a.length * 2); b.set(a); return b; };
    // 조각 i와 j의 이음매를 올린다. 두 조각이 이음매를 다른 곳으로 옮기면 찢어진 것이라 거짓. h는 옮기지 않은 이음매면 전에 구해 둔 것
    // 움직이지 않은 이음매가 움직인 종이에서 멀면 걸릴 것이 없으니 올리지 않는다
    function add(i, j, src, h = null) {
      if (h && live && !h.torn && !live[i] && !live[j] && (h.box[0] > u1 + .001 || h.box[2] < u0 - .001 || h.box[1] > v1 + .001 || h.box[3] < v0 - .001)) return true;
      if (count === A.length) { A = wide(A); B = wide(B); FLAT = wide(FLAT); BUSY = wide(BUSY); E = wide(E); N = wide(N); }
      const c = count++, k = c * 8, a = facets[i].m, b = facets[j].m, p = src[0], q = src[1];
      A[c] = i; B[c] = j; FLAT[c] = facets[i].up === facets[j].up ? 1 : 0; BUSY[c] = !live || live[i] || live[j] ? 1 : 0;
      if (h) { E[k] = h.e[0][0]; E[k + 1] = h.e[0][1]; E[k + 2] = h.e[1][0]; E[k + 3] = h.e[1][1]; N[c * 4] = h.nx; N[c * 4 + 1] = h.ny; N[c * 4 + 2] = h.off; N[c * 4 + 3] = h.l; }
      else {
        const x0 = a[0] * p[0] + a[2] * p[1] + a[4], y0 = a[1] * p[0] + a[3] * p[1] + a[5], x1 = a[0] * q[0] + a[2] * q[1] + a[4], y1 = a[1] * q[0] + a[3] * q[1] + a[5], l = G.hypot(x0 - x1, y0 - y1), nx = (y0 - y1) / l, ny = (x1 - x0) / l;
        E[k] = x0; E[k + 1] = y0; E[k + 2] = x1; E[k + 3] = y1; N[c * 4] = nx; N[c * 4 + 1] = ny; N[c * 4 + 2] = -nx * x0 - ny * y0; N[c * 4 + 3] = l;
      }
      E[k + 4] = Math.min(E[k], E[k + 2]); E[k + 5] = Math.min(E[k + 1], E[k + 3]); E[k + 6] = Math.max(E[k], E[k + 2]); E[k + 7] = Math.max(E[k + 1], E[k + 3]);
      return h ? !h.torn : close(b, p, E[k], E[k + 1]) && close(b, q, E[k + 2], E[k + 3]);
    }
    // 이음매 x가 조각 r의 안쪽을 지나는가. 가장자리를 스치는 것은 세지 않는다
    function pierces(x, r) {
      const w = sides[r] ??= wall(r), k = x * 8, x0 = E[k], y0 = E[k + 1], x1 = E[k + 2], y1 = E[k + 3]; let lo = 0, hi = 1;
      for (let i = 0; i < w.length; i += 3) {
        const a = w[i] * x0 + w[i + 1] * y0 + w[i + 2], b = w[i] * x1 + w[i + 1] * y1 + w[i + 2];
        if (a <= 0 && b <= 0) return false;
        if (a < 0) lo = Math.max(lo, a / (a - b)); else if (b < 0) hi = Math.min(hi, a / (a - b));
      }
      return (hi - lo) * N[x * 4 + 3] > 1e-3;
    }
    // 조각 r이 이음매 x의 어느 쪽에 있는가
    function half(r, x) { const c = mids[r] ??= G.centroid(facets[r].poly), k = x * 8, v = (E[k + 2] - E[k]) * (c[1] - E[k + 1]) - (E[k + 3] - E[k + 1]) * (c[0] - E[k]); return v > 0 ? 1 : v < 0 ? -1 : 0; }
    // 같은 직선에 겹쳐 놓인 이음매의 짝이 지켜야 할 관계. 순서와 상관없으므로 한 번만 모은다. 다섯 칸씩: 종류와 조각 넷
    // 0 out: c는 a와 b 사이에 끼지 않는다. 1 nest: c와 d는 a와 b 사이에 함께 들거나 함께 난다. 2 pair: a와 b, c와 d는 같은 쪽 순서다
    function collect() {
      const out = [], rows = [];
      // 접은 종이의 이음매는 몇 안 되는 직선 위에 모여 있다. 직선끼리 먼저 견주어, 만날 수 없는 직선의 이음매는 서로 재지 않는다
      for (let x = 0; x < count; x++) {
        const k = x * 8; let r = 0;
        while (r < rows.length && !(rows[r].l > .02 && Math.abs(rows[r].nx * E[k] + rows[r].ny * E[k + 1] + rows[r].off) < 1e-7 && Math.abs(rows[r].nx * E[k + 2] + rows[r].ny * E[k + 3] + rows[r].off) < 1e-7)) r++;
        if (r === rows.length) rows.push({ nx: N[x * 4], ny: N[x * 4 + 1], off: N[x * 4 + 2], l: N[x * 4 + 3], x: E[k], y: E[k + 1], on: [], hot: false });
        rows[r].on.push(x); if (BUSY[x]) rows[r].hot = true;
      }
      for (let r = 0; r < rows.length; r++) for (let q = r; q < rows.length; q++) {
        const a = rows[r], b = rows[q], slant = Math.abs(a.nx * b.ny - a.ny * b.nx);
        if (!a.hot && !b.hot || slant > .25 || slant < 1e-6 && Math.abs(a.nx * b.x + a.ny * b.y + a.off) > 2e-3) continue;
        // 한 직선 위의 이음매는 왼쪽(선 직선이면 위쪽) 끝의 차례로 늘어놓고, 겹칠 수 있는 데까지만 견준다
        if (r === q) {
          const e = Math.abs(a.ny) > Math.abs(a.nx) ? 4 : 5; a.on.sort((x, y) => E[x * 8 + e] - E[y * 8 + e]);
          for (let i = 0; i < a.on.length; i++) { const x = a.on[i], end = E[x * 8 + e + 2] + TOL; for (let j = i + 1; j < a.on.length && E[a.on[j] * 8 + e] <= end; j++) { const y = a.on[j]; if (BUSY[x] || BUSY[y]) pair(out, Math.min(x, y), Math.max(x, y)); } }
          continue;
        }
        for (let i = 0; i < a.on.length; i++) for (let j = 0; j < b.on.length; j++) { const x = a.on[i], y = b.on[j]; if (BUSY[x] || BUSY[y]) pair(out, Math.min(x, y), Math.max(x, y)); }
      }
      return out;
    }
    function pair(out, x, y) {
      const nx = N[x * 4], ny = N[x * 4 + 1], off = N[x * 4 + 2], l = N[x * 4 + 3], k = x * 8, m = y * 8;
      if (Math.abs(nx * E[m] + ny * E[m + 1] + off) > 1.1e-4 || Math.abs(nx * E[m + 2] + ny * E[m + 3] + off) > 1.1e-4) return;
      if (E[k + 4] > E[m + 6] + TOL || E[m + 4] > E[k + 6] + TOL || E[k + 5] > E[m + 7] + TOL || E[m + 5] > E[k + 7] + TOL) return;
      const ax = E[k], ay = E[k + 1], dx = E[k + 2] - ax, dy = E[k + 3] - ay, px = E[m] - ax, py = E[m + 1] - ay, qx = E[m + 2] - ax, qy = E[m + 3] - ay;
      if (Math.abs((dx * py - dy * px) / l) > 1e-4 || Math.abs((dx * qy - dy * qx) / l) > 1e-4) return;
      const t = (px * dx + py * dy) / l, u = (qx * dx + qy * dy) / l;
      if (!(Math.min(l, Math.max(t, u)) - Math.max(0, Math.min(t, u)) > 1e-3)) return;
      if (FLAT[x] && FLAT[y]) { const same = half(A[x], x) === half(A[y], x); out.push(2, A[x], same ? A[y] : B[y], B[x], same ? B[y] : A[y]); }
      else if (FLAT[x] || FLAT[y]) { const f = FLAT[x] ? y : x, g = FLAT[x] ? x : y; out.push(0, A[f], B[f], half(A[g], x) === half(A[f], x) ? A[g] : B[g], 0); }
      else if (half(A[x], x) === half(A[y], x)) out.push(1, A[x], B[x], A[y], B[y]);
    }
    const within = (a, b, c) => { const p = AT[a], q = AT[b], r = AT[c]; return p < q ? r > p && r < q : r > q && r < p; };
    const broken = (l, k) => l[k] === 0 ? within(l[k + 1], l[k + 2], l[k + 3]) : l[k] === 1 ? within(l[k + 1], l[k + 2], l[k + 3]) !== within(l[k + 1], l[k + 2], l[k + 4]) : l[k + 1] !== l[k + 2] && l[k + 3] !== l[k + 4] && AT[l[k + 1]] > AT[l[k + 2]] !== AT[l[k + 3]] > AT[l[k + 4]];
    function blocks(x, r) {
      const k = x * 8, m = r * 4;
      if (BP[m] > E[k + 6] + TOL || E[k + 4] > BP[m + 2] + TOL || BP[m + 1] > E[k + 7] + TOL || E[k + 5] > BP[m + 3] + TOL || !pierces(x, r)) return false;
      known.push(0, A[x], B[x], r, 0); return true;
    }
    // 이 순서로 놓을 수 있는가. 앞의 순서를 막은 관계가 다음 순서도 막기 쉬우므로 그것부터 본다
    function holds(order) {
      for (let k = 0; k < n; k++) AT[order[k]] = k;
      for (let k = known.length - 5; k >= 0; k -= 5) if (broken(known, k)) return false;
      // 이음매를 가로지르는 겹은 두 조각 사이에 끼일 수 없다. 사이에 놓인 조각만 재 보면 된다
      for (let x = 0; x < count; x++) {
        const i = AT[A[x]], j = AT[B[x]], lo = Math.min(i, j), hi = Math.max(i, j);
        if (BUSY[x] || hi - lo <= hot.length) { for (let q = lo + 1; q < hi; q++) { const r = order[q]; if ((BUSY[x] || live[r]) && blocks(x, r)) return false; } }
        else for (let q = 0; q < hot.length; q++) { const r = hot[q]; if (AT[r] > lo && AT[r] < hi && blocks(x, r)) return false; }
      }
      pairs ??= collect();
      for (let k = 0; k < pairs.length; k += 5) if (broken(pairs, k)) { known.push(pairs[k], pairs[k + 1], pairs[k + 2], pairs[k + 3], pairs[k + 4]); return false; }
      return true;
    }
    return { add, holds };
  }
  function valid(state) { const skins = skin(state), on = scales(state, null, r => skins[r] ??= walls(state[r].poly)); for (const h of ties(state).all) on.add(h.i, h.j, h.src, h); return on.holds(state.map((_, i) => i)); }
  // 잘리고 옮겨진 조각들의 이음매를 저울에 올린다. from[k]는 조각 k가 나온 조각, moved[k]는 옮겼는가. 찢어진 곳이 있으면 거짓.
  // 조각은 나온 조각의 차례로 놓여 있어 조각 i에서 나온 것은 first[i]부터 first[i + 1] 앞까지다.
  // 자르지 않은 조각끼리의 이음매는 전과 같고, 잘린 조각은 자르기 전에 맞닿았거나 한 조각이던 것끼리만 맞닿는다.
  // 올리는 차례도 답의 일부다: 거의 겹친 이음매의 짝은 먼저 올린 것을 자로 삼아 잰다. 자르지 않은 것이 먼저, 나머지는 번호 차례다
  function lay(on, state, facets, from, moved, first) {
    const { all, of } = ties(state), whole = uncut(state, facets, from), join = (i, j) => { const src = touch(facets[i], facets[j]); return !src || on.add(i, j, src); };
    for (const h of all) { const i = first[h.i], j = first[h.j]; if (whole[i] && whole[j] && i < first[h.i + 1] && j < first[h.j + 1] && !on.add(i, j, h.src, moved[i] || moved[j] ? null : h)) return false; }
    for (let a = 0; a < state.length; a++) for (let i = first[a], end = first[a + 1]; i < end; i++) {
      for (let j = i + 1; j < end; j++) if (!join(i, j)) return false;
      for (const h of of[a]) if (h.i === a) for (let j = first[h.j]; j < first[h.j + 1]; j++) if (!(whole[i] && whole[j]) && !join(i, j)) return false;
    }
    return true;
  }
  const uncut = (state, facets, from) => facets.map((f, k) => f.src === state[from[k]].src), touch = (f, g) => hit(f.bs, g.bs) && G.sharedEdge(f.src, g.src);
  // 안으로 접기의 이음매. 옛 작품이 그대로 열리도록 예전처럼 모든 짝을 번호 차례로 보고, 찢어진 것도 가리지 않고 올린다.
  // 머리카락보다 가는 조각을 자르면 전에 맞닿지 않던 조각과도 맞닿으므로, 잘린 조각은 누구와도 견준다. 자르지 않은 짝만 전에 알던 것을 쓴다
  function layAll(on, state, facets, from, moved, first) {
    const { of } = ties(state), n = facets.length, whole = uncut(state, facets, from), cuts = facets.flatMap((_, k) => whole[k] ? [] : [k]), join = (i, j) => { const src = touch(facets[i], facets[j]); if (src) on.add(i, j, src); };
    for (let i = 0, c = 0; i < n; i++) {
      while (cuts[c] <= i) c++;
      if (!whole[i]) { for (let j = i + 1; j < n; j++) join(i, j); continue; }
      let k = c;
      for (const h of of[from[i]]) { const j = first[h.j]; if (h.i !== from[i] || !whole[j]) continue; while (cuts[k] < j) join(i, cuts[k++]); on.add(i, j, h.src, moved[i] || moved[j] ? null : h); }
      while (k < cuts.length) join(i, cuts[k++]);
    }
  }

  // 바로 앞 동작에서 움직인 조각의 번호. 3D로 보여줄 때 쓴다
  const trails = new WeakMap();
  const trail = state => trails.get(state) ?? { moved: new Set() };
  const mark = (state, moved) => { trails.set(state, { moved: new Set(moved) }); return state; };

  // 그대로 남은 조각의 벽은 전에 구한 것을 쓴다
  const bare = (state, facets, from) => { const w = skin(state); return r => facets[r] === state[from[r]] ? w[from[r]] ??= walls(facets[r].poly) : walls(facets[r].poly); };
  // 안으로 접기: 움직이는 겹을 위아래로 갈라 그 사이에 끼운다. 종이를 뚫지 않는 자리를 찾는다
  function tuck(state, parts, set, line) {
    const m = G.mirror(line), ids = [...set].sort((a, b) => a - b), facets = [], fix = [], mov = [], from = [], moved = [], first = [];
    const put = (f, i, go) => { from.push(i); moved.push(go); return facets.push(f) - 1; };
    state.forEach((f, i) => {
      const p = set.has(i) ? parts[i] : null; first.push(facets.length);
      if (!p || p.fix) fix[i] = put(p ? p.fix : f, i, false);
      if (p) mov[i] = put(move(p.mov, m, true), i, true);
    });
    first.push(facets.length); if (ids.length < 2 || moved.every(v => v)) return null;
    const on = scales(facets, null, bare(state, facets, from)), gaps = []; layAll(on, state, facets, from, moved, first);
    for (let g = ids[0] + 1, below = 0; g <= ids.at(-1); g++) { while (ids[below] < g) below++; gaps.push([Math.abs(ids.length - 2 * below), g]); }
    for (const [, g] of gaps.sort((a, b) => a[0] - b[0])) {
      const order = [];
      for (let i = 0; i < g; i++) if (fix[i] !== undefined) order.push(fix[i]);
      for (let k = ids.length - 1; k >= 0; k--) if (ids[k] < g) order.push(mov[ids[k]]);
      for (let k = ids.length - 1; k >= 0 && ids[k] >= g; k--) order.push(mov[ids[k]]);
      for (let i = g; i < state.length; i++) if (fix[i] !== undefined) order.push(fix[i]);
      if (!on.holds(order)) continue;
      const next = order.map(k => facets[k]), which = keep => new Set(order.flatMap((k, n) => moved[k] && keep(from[k]) ? [n] : []));
      trails.set(next, { moved: which(() => true), high: which(i => i >= g) });
      return next;
    }
    return null;
  }

  // 접는 선과 잡은 점에 대해 함께 움직일 수 있는 겹의 묶음을 모두 구한다
  function plan(state, line, grab, dir = 'front') {
    if (G.dist(line[0], line[1]) < TOL) return null;
    const s = G.side(grab, line);
    if (Math.abs(s) < TOL) return null;
    const parts = state.map(f => split(f, line, Math.sign(s)));
    const idx = parts.flatMap((p, i) => p.mov ? [i] : []);
    const held = idx.filter(i => G.contains(parts[i].mov.poly, grab));
    if (dir !== 'back') held.reverse();                             // 뒤로 접을 때만 맨 아래부터 고른다
    if (!held.length) return null;

    // 조각 i가 움직이면 함께 움직이는 조각들. 모인 것은 다시 묻지 않으므로 필요한 쌍만 따진다
    const bark = skin(state), rind = [], wall = i => rind[i] ??= parts[i].mov === state[i] ? bark[i] ??= walls(state[i].poly) : walls(parts[i].mov.poly);
    const out = [], set = new Set(), pulls = i => idx.filter(j => {
      if (j === i || set.has(j)) return false;
      const p = parts[Math.min(i, j)].mov, q = parts[Math.max(i, j)].mov, e = hit(p.bs, q.bs) && G.sharedEdge(p.src, q.src);
      const hinge = e && e.every(v => Math.abs(G.side(G.apply(p.m, v), line)) < 10 * TOL);   // 접는 선 위의 이음매는 돌아간다
      return e && !hinge || dir !== 'in' && (dir === 'front') === j > i && hit(p.bp, q.bp) && laps(p.poly, q.poly, wall(Math.min(i, j)), wall(Math.max(i, j)));   // 덮은 겹은 함께 움직인다
    });
    held.forEach((h, k) => {
      if (set.has(h)) { out[out.length - 1].n = k + 1; return; }
      const todo = [h];
      while (todo.length) {
        const i = todo.pop();
        if (set.has(i)) continue;
        set.add(i); todo.push(...pulls(i));
      }
      out.push({ n: k + 1, set: new Set(set) });
    });
    // 남는 조각이 없으면 접는 것이 아니라 종이 전체가 넘어가는 것이므로 뺀다
    if (dir !== 'in') { const real = out.filter(o => o.set.size < state.length || parts.some(p => p.fix)); return real.length ? { parts, options: real, first: n => pick(real, n) } : null; }
    // 안으로 접기는 겹마다 넣을 자리를 찾는 데 오래 걸린다. 접을 때는 고른 묶음만, 겹 고르는 단추를 만들 때만 모두 따져 본다
    const goes = o => o.next === undefined ? o.next = tuck(state, parts, o.set, line) : o.next;
    let all = null;
    return { parts, sets: out, get options() { return all ??= out.filter(goes); }, first: n => out.find(o => o.n >= n && goes(o)) ?? out.filter(o => o.n < n).reverse().find(goes) };
  }

  // 같은 물음이 한 번의 끌기나 그리기에서 여러 번 오므로 답을 잠시 기억한다.
  // 되돌리기 목록이 지난 상태를 모두 붙들고 있으므로, 상태에 매달아 두면 쌓이기만 한다. 최근에 물은 네 상태의 것만 남긴다
  const recent = [];
  function bench(state) {
    let k = recent.length - 1; while (k >= 0 && recent[k].state !== state) k--;
    const b = k < 0 ? { state, memo: new Map(), flaps: new Map(), cuts: new Map() } : recent.splice(k, 1)[0];
    recent.push(b); if (recent.length > 4) recent.shift();
    return b;
  }
  function once(state, key, make) {
    const m = bench(state).memo;
    if (!m.has(key)) { if (m.size > 40) m.clear(); m.set(key, make()); }
    return m.get(key);
  }
  const recall = (state, line, grab, dir = 'front') => once(state, [dir, ...line.flat(), ...grab].join(), () => plan(state, line, grab, dir));
  const options = (state, line, grab, dir = 'front') => recall(state, line, grab, dir)?.options ?? [];

  // n겹을 골랐을 때 실제로 움직이는 묶음
  const pick = (opts, n) => opts.find(o => o.n >= n) ?? opts[opts.length - 1];

  // ── 한 번에 여러 선을 접는 접기
  // 종이를 선으로 나누어 조각마다 옮기는 행렬을 정하고, 접은 뒤 아래에서 위로 놓일 순서를 접기마다 하나 정해 둔다.
  // 이음매가 모두 이어져 있고(찢어지지 않음) 겹침 규칙을 지킬 때만 받아들이므로, 억지로 접히는 일은 없다.
  // 좌표는 화면처럼 y가 아래로 자라고, 각도는 atan2 그대로다. 뒤로 접는 것은 종이를 뒤에서 보고 앞으로 접는 것이다.
  const kept = new WeakMap(), flips = new WeakMap();
  // 상태의 이음매와, 조각마다 걸린 이음매의 목록
  function ties(state) {
    if (!kept.has(state)) { const all = seams(state), of = state.map(() => []); for (const h of all) { of[h.i].push(h); of[h.j].push(h); } kept.set(state, { all, of, folds: all.filter(h => !h.flat), over: [], area: [] }); }
    return kept.get(state);
  }
  const wrap = a => a - 2 * Math.PI * Math.ceil((a - Math.PI) / (2 * Math.PI)), aim = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), ray = (p, a) => [p, [p[0] + Math.cos(a), p[1] + Math.sin(a)]];
  const beside = ([x, y], b) => x > b[0] - .01 && x < b[2] + .01 && y > b[1] - .01 && y < b[3] + .01;      // 꼼꼼히 재기 전에 거르는 네모
  const toward = (p, line) => Math.sign(G.side(p, line)), onEdge = (p, e, t = 1e-4) => Math.abs(G.side(p, e)) < t && G.dist(p, e[0]) + G.dist(p, e[1]) < G.dist(...e) + t;
  const odd = m => m[0] * m[3] - m[1] * m[2] < 0, level = (e, l) => e.every(p => Math.abs(G.side(p, l)) < 1e-4), levels = l => { const far = G.gauge(l); return e => Math.abs(far(e[0])) < 1e-4 && Math.abs(far(e[1])) < 1e-4; };

  // 조각 i의 위에 겹쳐 놓인 조각들
  function above(state, i) {
    const { over } = ties(state);
    if (!over[i]) { const w = skin(state), at = k => w[k] ??= walls(state[k].poly); over[i] = []; for (let k = i + 1; k < state.length; k++) if (hit(state[i].bp, state[k].bp) && laps(state[i].poly, state[k].poly, at(i), at(k))) over[i].push(k); }
    return over[i];
  }
  // 선의 s쪽으로 잘린 조각. 물을 때 자르고 적어 둔다. 같은 선은 한 상태에서 여러 번 쓰인다
  function sliced(state, line, s) {
    const { cuts } = bench(state), [[x0, y0], [x1, y1]] = line, key = x0 + y0 * 3 + x1 * 7 + y1 * 13;      // 글자로 이은 이름표보다 숫자가 빠르다. 숫자가 같으면 선을 견준다
    for (let c = cuts.get(key); c; c = c.next) if (c.x0 === x0 && c.y0 === y0 && c.x1 === x1 && c.y1 === y1 && c.s === s) return c.part;
    const got = [], known = new Map(), n = state.length, bark = skin(state), rind = [], wall = (i, f) => rind[i] ??= f === state[i] ? bark[i] ??= walls(f.poly) : walls(f.poly); if (cuts.size > 200) cuts.clear();
    // 거의 모든 조각은 선의 한쪽에 통째로 있다. 둘러싼 네모만 보고 알 수 있으면 꼭짓점마다 재지 않는다
    const [p, q] = line, l = G.dist(p, q), nx = -(q[1] - p[1]) * s / l, ny = (q[0] - p[0]) * s / l, off = -nx * p[0] - ny * p[1];
    const cut = f => {
      const [a, b, c, d] = f.bp, mid = nx * (a + c) / 2 + ny * (b + d) / 2 + off, r = Math.abs(nx) * (c - a) / 2 + Math.abs(ny) * (d - b) / 2;
      return mid + r < -1e-9 ? { fix: f, mov: null } : mid - r > 2 * TOL ? { fix: null, mov: f } : split(f, line, s);
    };
    const part = i => part.cut(i).mov; part.cut = i => got[i] ??= cut(state[i]);
    // 잘린 조각끼리 겹치는가. 자르기 전에 겹치던 것(above)만 묻는다. 둘 다 잘리지 않았으면 다시 잴 것이 없다
    part.lap = (i, k) => {
      const a = part(i), b = part(k), key = i * n + k; if (a === state[i] && b === state[k]) return true;
      if (!known.has(key)) known.set(key, hit(a.bp, b.bp) && laps(a.poly, b.poly, wall(i, a), wall(k, b)));
      return known.get(key);
    };
    cuts.set(key, { x0, y0, x1, y1, s, part, next: cuts.get(key) });
    return part;
  }
  // 움직이는 쪽의 조각을 이음매로 이어진 덩어리로 묶고, 어느 덩어리 위에 어느 덩어리가 덮였는지 필요한 만큼 적어 둔다.
  // grow는 씨앗의 덩어리와 그 위에 덮인 것을 모두 모은다(spread와 같은 답). bad가 딸려 오면 null. 모서리마다 다시 모으지 않아도 된다
  function clumps(state, part, line, s, stop) {
    const far = G.gauge(line), n = state.length, id = state.map((_, i) => i), root = i => { while (id[i] !== i) i = id[i] = id[id[i]]; return i; };
    for (const h of ties(state).all) if (part(h.i) && part(h.j) && !stop(h) && (far(h.e[0]) * s > 1e-4 || far(h.e[1]) * s > 1e-4)) id[root(h.i)] = root(h.j);
    const folk = [], ups = []; for (let i = 0; i < n; i++) if (part(i)) (folk[root(i)] ??= []).push(i);
    const over = c => {
      if (!ups[c]) { const set = new Set(); for (const i of folk[c]) for (const k of above(state, i)) if (part(k)) { const d = root(k); if (d !== c && !set.has(d) && part.lap(i, k)) set.add(d); } ups[c] = [...set]; }
      return ups[c];
    };
    // 같은 덩어리에서 시작하면 모이는 것도 같으므로 덩어리마다 한 번만 모은다. 돌려준 묶음은 여럿이 함께 쓰니 고치지 않는다
    const all = [], gather = c => {
      const todo = [c], seen = new Uint8Array(n), set = new Set(); seen[c] = 1;
      for (let t = 0; t < todo.length; t++) for (const d of over(todo[t])) if (!seen[d]) { seen[d] = 1; todo.push(d); }
      for (const d of todo) for (const i of folk[d]) set.add(i);
      return { seen, set };
    };
    return (seed, bad) => {
      if (!part(seed)) return null;
      const c = root(seed), { seen, set } = all[c] ??= gather(c); return bad.some(i => seen[root(i)]) ? null : set;
    };
  }
  // 씨앗에서 이음매를 따라 함께 움직일 조각을 모은다. part(i)는 움직이는 쪽으로 잘린 조각, line의 s쪽이 움직이는 쪽이다.
  // 움직이는 쪽에 조금이라도 걸친 이음매만 잇는다: 끝점만 닿은 것까지 이으면 엉뚱한 주머니가 따라온다.
  // not은 이미 다른 쪽에 든 조각, cover면 위에 덮인 겹도 따라간다
  function spread(state, seed, part, line, s, { not, cover = true } = {}) {
    const { of } = ties(state), far = G.gauge(line), set = new Set(), todo = [seed], free = k => !set.has(k) && !not?.has(k) && part(k);
    while (todo.length) {
      const i = todo.pop();
      if (set.has(i)) continue;
      set.add(i);
      if (cover) for (const k of above(state, i)) if (free(k) && part.lap(i, k)) todo.push(k);
      for (const h of of[i]) { const k = h.i === i ? h.j : h.i; if (free(k) && (far(h.e[0]) * s > 1e-4 || far(h.e[1]) * s > 1e-4)) todo.push(k); }
    }
    return set;
  }

  // 조각을 담는 그릇. put은 조각을 넣고 번호를 묶음에 적는다. m이 없으면 제자리, role은 3D에서 함께 움직이는 판의 이름
  function tray() {
    const all = [];
    return { all, put(list, f, from, role = '', m = null) { if (!f) return -1; const k = all.push({ f, from, role, m }) - 1; list?.push(k); return k; } };
  }
  // 전부 지어 보기 전에 뻔히 찢어지는 것을 거른다: 이음매 위의 두 점이 양쪽 조각을 따라가 다른 곳에 놓이면 찢어진다
  function tears(state, pieces, first) {
    const live = new Uint8Array(state.length); for (const p of pieces) if (p.role) live[p.from] = 1;
    // 종이의 점 p가 조각 i를 따라가 놓이는 곳. 어느 조각에도 들지 않으면 null
    const goes = (i, p) => {
      let k = first[i]; const end = first[i + 1]; if (end - k > 1) while (k < end && !G.contains(pieces[k].f.src, p)) k++;
      if (k >= end) return null;
      const { m } = pieces[k], at = G.apply(state[i].m, p); return m ? G.apply(m, at) : at;
    };
    const off = (h, t) => { const p = G.lerp(h.src[0], h.src[1], t), a = goes(h.i, p), b = a && goes(h.j, p); return b && G.dist(a, b) > 2e-3; };
    for (const h of ties(state).all) if ((live[h.i] || live[h.j]) && (off(h, .03) || off(h, .97))) return true;
    return false;
  }
  // 옮긴 조각이 종이로서 말이 되는지 본다. 되면 새 상태, 안 되면 까닭을 돌려준다
  // orders는 아래에서 위로 놓을 순서의 후보들이다. 만드는 데도 품이 들므로 함수로 받아 앞의 것이 안 될 때만 만든다
  function check(state, pieces, orders, info) {
    const t = ties(state), n = pieces.length, first = new Int32Array(state.length + 1), from = new Int32Array(n), moved = new Uint8Array(n), live = new Uint8Array(n); let area = 0;
    pieces.forEach((p, k) => { from[k] = p.from; first[p.from + 1] = k + 1; moved[k] = p.m ? 1 : 0; live[k] = p.role ? 1 : 0; }); for (let i = 0; i < state.length; i++) if (first[i + 1] < first[i]) first[i + 1] = first[i];
    if (tears(state, pieces, first)) return 'shape';
    for (const { f, from: i } of pieces) area += f === state[i] ? t.area[i] ??= G.area(f.src) : G.area(f.src);
    if (Math.abs(area - 1) > 1e-6) return 'shape';
    const facets = pieces.map(p => p.m ? move(p.f, p.m, odd(p.m)) : p.f), on = scales(facets, live, bare(state, facets, from));
    if (!lay(on, state, facets, from, moved, first)) return 'shape';
    for (let c = 0; c < orders.length; c++) {
      const order = orders[c](); if (!on.holds(order)) continue;
      const next = order.map(k => facets[k]), { split: cut, ...more } = info, of = order.map(k => pieces[k]);
      trails.set(next, { moved: new Set(of.flatMap((p, n) => p.role ? [n] : [])), roles: of.map(p => p.role), from: of.map(p => p.from), ...more, ...(cut && { ups: of.map(p => p.from >= cut(c)) }) });
      return next;
    }
    return 'through';
  }

  // 눌러 접기: 접힌 모서리를 잡아 막힌 끝 P를 축으로 돌린다. 모서리의 각 al, 닿는 각 be, 경첩의 각 et.
  // 위쪽 겹은 책장처럼 경첩을 넘어가고 아래쪽 겹은 남아서, 저마다 한 번 접혀 모서리에서 다시 만난다.
  // 네 각이 a, b, a, b로 놓이므로 닿는 곳이 경첩이 아니어도 납작하다
  // 축 P에서 볼 때 선분이 뻗은 쪽은 먼 끝이다. 축이 꼭 한가운데면 양쪽으로 다 뻗은 것이다. 어느 쪽이 먼지를 소수점 끝자리가 정하게 두지 않는다
  const spans = (P, [a, b]) => { const d = G.dist(P, a) - G.dist(P, b); return Math.abs(d) < 1e-6 ? [a, b] : [d > 0 ? a : b]; };
  // 축 P에서 뻗은 접힌 모서리 가운데 경첩이 될 수 있는 것의 각. 모서리는 제자리와, 경첩에 비친 자리 사이에만 놓일 수 있다
  function pins(folds, P, al, be, way) {
    const out = [];
    for (const h of folds) {
      if (apart(h, P) || Math.abs(G.side(P, h.e)) > 1e-4) continue;
      for (const p of spans(P, h.e)) { const a = aim(P, p), d = wrap(al - a) * way; if (d > 1e-3 && d < Math.PI - 1e-3 && Math.abs(wrap(be - a)) < d - 1e-3 && !out.some(b => Math.abs(wrap(a - b)) < 1e-4)) out.push(a); }
    }
    return out;
  }
  function* squash(state, { line, grab }) {
    const { folds } = ties(state), land = G.reflect(grab, line), edges = folds.filter(h => beside(grab, h.box) && onEdge(grab, h.e)).sort((a, b) => b.j - a.j || b.i - a.i);
    if (!edges.length) yield 'edge';
    for (const edge of edges) {
      const P = G.cross(line, edge.e);
      if (!P) { yield 'hinge'; continue; }
      const al = aim(P, grab), be = aim(P, land), turn = wrap(al - be) / 2, left = turn > 0 ? turn : turn + Math.PI;
      // 정반대로 넘어가면 어느 손 쪽으로 돌아도 된다. 소수점 끝자리가 정하게 두지 않고, 정한 차례로 양쪽을 다 해 본다
      for (const half of Math.abs(turn) > Math.PI / 2 - 1e-6 ? [left, left - Math.PI] : [turn]) {
        const hinges = pins(folds, P, al, be, Math.sign(half));
        if (!hinges.length) yield 'hinge';
        for (const et of hinges.sort((a, b) => Math.abs(wrap(al - a)) - Math.abs(wrap(al - b)))) yield press(state, edge, grab, P, al, be, et, half);
      }
    }
  }
  function press(state, edge, grab, P, al, be, et, half) {
    const H = ray(P, et), s = toward(grab, H);
    // 경첩을 넘어갈 겹은 어디에 닿든 같으므로 모서리와 경첩마다 한 번만 모은다. 모서리 말고도 이어져 있으면 벌어지지 않는다(null)
    // 겹마다 구한 축은 마지막 자릿수가 조금씩 다르다. 덩어리를 묶는 데는 상관없으므로 이름표만 반올림해 함께 쓴다. 자르는 셈은 저마다의 축으로 한다
    const { flaps } = bench(state), at = [et, al, ...P].map(v => Math.round(v * 1e7)).join(), key = edge.i + ',' + edge.j + ',' + at;
    if (!flaps.has(at)) { const shut = levels(ray(P, al)); flaps.set(at, clumps(state, sliced(state, H, s), H, s, h => !h.flat && shut(h.e))); }
    if (!flaps.has(key)) flaps.set(key, flaps.get(at)(edge.j, [edge.i]));
    const top = flaps.get(key); if (!top) return 'layers';
    const C = ray(P, be + half), c = toward(grab, C), flap = sliced(state, H, s), under = sliced(state, C, c);
    if (!under(edge.i)) return 'layers';
    const low = spread(state, edge.i, under, C, c, { not: top });
    // 다른 겹의 모서리로 시작해도 움직일 조각이 같으면 결과도 같다. 이미 안 된다고 안 것은 다시 지어 보지 않는다
    const spot = at + '/' + Math.round(be * 1e7), equal = (a, b) => { if (a.size !== b.size) return false; for (const i of a) if (!b.has(i)) return false; return true; };
    const was = flaps.get(spot)?.find(w => equal(w.top, top) && equal(w.low, low)); if (was) return was.r;
    const U = ray(P, et + half), u = toward(grab, U), MH = G.mirror(H), MF = G.mul(G.mirror(ray(P, et - half)), MH), MC = G.mirror(C);
    const { all, put } = tray(), fixed = [], page = [], inner = [], outer = [];
    state.forEach((f, i) => {
      if (top.has(i)) {
        const a = flap.cut(i), b = split(a.mov, U, u);
        put(fixed, a.fix, i); put(page, b.fix, i, 'page', MH); put(outer, b.mov, i, 'outer', MF);
      } else if (low.has(i)) { const a = under.cut(i); put(fixed, a.fix, i); put(inner, a.mov, i, 'inner', MC); } else put(fixed, f, i);
    });
    const r = check(state, all, [() => [...fixed, ...page.reverse(), ...inner.reverse(), ...outer]], { kind: 'squash', P, al, et, half }); if (typeof r === 'string') { if (!flaps.has(spot)) flaps.set(spot, []); flaps.get(spot).push({ top, low, r }); }
    return r;
  }

  // 꽃잎 접기: 끝을 들어 선 h 위로 넘기면 양옆이 따라 접힌다. 한쪽만 보면 h를 경첩으로 삼은 눌러 접기와 같다.
  // h가 접힌 모서리와 만나는 K에서, 앞 장은 K와 끝을 잇는 선으로 접히고 뒷장은 (h와 앞 선의 각) = (모서리와 뒷선의 각)인 선으로 접힌다.
  // 두 뒷선이 종이 안에서 엇갈리면 접히지 않으므로, 끝을 가장 높이 올리는 h는 하나로 정해진다
  function* petal(state, { line: h, grab }) {
    const { all } = ties(state), s = toward(grab, h), len = G.dist(...h), pos = p => ((p[0] - h[0][0]) * (h[1][0] - h[0][0]) + (p[1] - h[0][1]) * (h[1][1] - h[0][1])) / len, mid = pos(grab);
    const cuts = all.flatMap(j => {
      const d = j.flat ? [] : j.e.map(p => G.side(p, h) * s);
      if (!d.length || Math.max(...d) < 1e-3 || Math.min(...d) > 1e-4) return [];
      const K = G.cross(j.e, h);
      return K && onEdge(K, j.e, 1e-3) ? [{ ...j, K, low: j.e[d[0] > d[1] ? 0 : 1], at: pos(K) }] : [];
    }).sort((a, b) => b.j - a.j || b.i - a.i);
    const lefts = cuts.filter(c => c.at < mid - 1e-4), rights = cuts.filter(c => c.at > mid + 1e-4), tried = new Set();
    if (!lefts.length || !rights.length) yield 'edge';
    const flap = sliced(state, h, s), held = state.flatMap((f, i) => G.contains(f.poly, grab, 1e-3) ? [i] : []);
    // 모서리들이 놓인 직선은 몇 가지뿐이라 덩어리는 직선의 짝마다 한 번만 묶는다
    const rows = [], row = c => { let k = rows.findIndex(e => level(c.e, e)); if (k < 0) k = rows.push(c.e) - 1; return k; }, groups = new Map();
    for (const c of cuts) c.row = row(c);
    for (const l of lefts) for (const r of rights) {
      const pair = l.row + ',' + r.row;
      if (!groups.has(pair)) { const a = levels(l.e), b = levels(r.e); groups.set(pair, clumps(state, flap, h, s, j => !j.flat && (a(j.e) || b(j.e)))); }
      const top = groups.get(pair)(l.j, [l.i, r.i]);
      if (!top?.has(r.j)) { yield 'layers'; continue; }
      if (tried.has(top)) continue;                                  // 묶음은 덩어리마다 하나라 같은 것이 거듭 온다
      if (!held.some(i => top.has(i))) { yield 'layers'; continue; }
      const key = [...top].sort((a, b) => a - b).join(); tried.add(top);
      if (tried.has(key)) continue;
      tried.add(key); yield lift(state, h, grab, s, l, r, top);
    }
  }
  function lift(state, h, grab, s, l, r, top) {
    const wing = (k, other) => {
      const front = [k.K, grab], back = ray(k.K, aim(k.K, k.low) - wrap(aim(k.K, grab) - aim(k.K, other.K))), b = toward(k.low, back), far = sliced(state, back, b);
      return { front, back, f: toward(k.low, front), b, far, set: far(k.i) ? spread(state, k.i, far, back, b, { not: top }) : new Set() };
    };
    const L = wing(l, r), Rt = wing(r, l);
    if (!L.set.size || !Rt.set.size) return 'layers';
    if ([...L.set].some(i => Rt.set.has(i) && split(L.far(i), Rt.back, Rt.b).mov)) return 'shape';      // 양옆이 가운데에서 겹친다
    const MH = G.mirror(h), { all, put } = tray(), fixed = [], back = [], mid = [], front = [];
    state.forEach((f, i) => {
      if (top.has(i)) {
        const a = split(f, h, s), b = split(a.mov, L.front, L.f), c = b.fix ? split(b.fix, Rt.front, Rt.f) : {};
        put(fixed, a.fix, i); put(front, b.mov, i, 'fl', G.mul(MH, G.mirror(L.front))); put(front, c.mov, i, 'fr', G.mul(MH, G.mirror(Rt.front))); put(mid, c.fix, i, 'mid', MH);
        return;
      }
      const a = L.set.has(i) ? split(f, L.back, L.b) : { fix: f }, b = a.fix && Rt.set.has(i) ? split(a.fix, Rt.back, Rt.b) : { fix: a.fix };
      put(fixed, b.fix, i); put(back, a.mov, i, 'bl', G.mirror(L.back)); put(back, b.mov, i, 'br', G.mirror(Rt.back));
    });
    const side = (k, o, w) => ({ P: k.K, et: aim(k.K, o.K), u: aim(k.K, grab), al: aim(k.K, k.low), c: aim(...w.back) });
    return check(state, all, [() => [...fixed, ...back.reverse(), ...mid.reverse(), ...front]], { kind: 'petal', l: side(l, r, L), r: side(r, l, Rt) });
  }

  // 토끼 귀 접기: 세모 ABC의 세 각을 반씩 접으면 선이 내심 I에서 만난다. 끝 A는 밑변 위에 누워 B 쪽으로 기운다.
  // line은 C에서 시작하는 이등분선, grab은 A. I에서 AB에 내린 발 F까지 네 줄이 접히므로 조각은 I 둘레의 네 부채꼴이다
  function* ear(state, { line, grab: A }) {
    const C = line[0], land = G.reflect(A, line), base = [C, land], s = toward(A, base), l = G.dist(C, land);
    if (l < 1e-3 || Math.abs(G.side(A, base)) < .01) { yield 'shape'; return; }
    const part = sliced(state, base, s), cut = state.map((_, i) => part.cut(i)), mov = cut.map(p => p.mov), along = p => ((p[0] - C[0]) * (land[0] - C[0]) + (p[1] - C[1]) * (land[1] - C[1])) / l, set = new Set();
    for (const seed of state.flatMap((_, i) => mov[i] && beside(A, mov[i].bp) && G.contains(mov[i].poly, A) ? [i] : []).reverse()) {
      if (set.has(seed)) continue;
      for (const i of spread(state, seed, part, base, s)) set.add(i);
      const ends = [...set].flatMap(i => mov[i].poly.filter(p => Math.abs(G.side(p, base)) < 1e-4).map(along)), hi = Math.max(...ends);
      if (!ends.length || Math.abs(Math.min(...ends)) > 1e-3 || hi < 1e-2) { yield 'shape'; continue; }         // 밑변은 C에서 시작해야 한다
      yield pinch(state, A, G.lerp(C, land, hi / l), C, cut, new Set(set));
    }
  }
  function pinch(state, A, B, C, cut, set) {
    const a = G.dist(B, C), b = G.dist(A, C), c = G.dist(A, B), sum = a + b + c;
    if ([[A, B, C], [B, A, C], [C, A, B]].some(([p, q, r]) => Math.abs(G.side(p, [q, r])) < .01)) return 'shape';
    const I = [0, 1].map(k => (a * A[k] + b * B[k] + c * C[k]) / sum), foot = G.lerp(A, B, ((I[0] - A[0]) * (B[0] - A[0]) + (I[1] - A[1]) * (B[1] - A[1])) / (c * c));
    const slice = (f, p, q) => { const m = [(I[0] + p[0] + q[0]) / 3, (I[1] + p[1] + q[1]) / 3], g = f && split(f, [I, p], toward(m, [I, p])).mov; return g && split(g, [I, q], toward(m, [I, q])).mov; };
    const MB = G.mirror([B, I]), MC = G.mirror([C, I]), MA = G.mul(MC, G.mirror([A, I])), size = f => f ? G.area(f.src) : 0;
    const { all, put } = tray(), fixed = [], one = [], two = [], three = [];
    state.forEach((f, i) => {
      if (!set.has(i)) { put(fixed, f, i); return; }
      const { fix, mov } = cut[i], stay = slice(mov, B, C), both = fix && slice(f, B, C);
      // 밑변 아래 종이가 두 이등분선 사이에 다 들어가면 밑변에서 자르지 않는다. 쓸데없는 선이 남지 않게
      if (both && Math.abs(size(both) - size(fix) - size(stay)) < MIN_AREA) put(fixed, both, i); else { put(fixed, fix, i); put(fixed, stay, i); }
      put(one, slice(mov, B, foot), i, 'b', MB); put(two, slice(mov, foot, A), i, 'a', MA); put(three, slice(mov, A, C), i, 'c', MC);
    });
    return check(state, all, [() => [...fixed, ...one.reverse(), ...two, ...three.reverse()]], { kind: 'ear', I, A, B, C, foot });
  }

  // 끝을 이루는 겹의 묶음들. 덮인 겹은 따라가지 않는다: 저마다 벌어지거나 뒤집힌다
  function* tips(state, { line, grab }) {
    const s = toward(grab, line), part = sliced(state, line, s), cut = state.map((_, i) => part.cut(i)), seen = new Set();
    for (const seed of state.flatMap((_, i) => part(i) && beside(grab, part(i).bp) && G.contains(part(i).poly, grab) ? [i] : []).reverse()) {
      if (seen.has(seed)) continue;
      const set = spread(state, seed, part, line, s, { cover: false }), ids = [...set].sort((a, b) => a - b);
      for (const i of set) seen.add(i);
      yield { cut, set, ids };
    }
  }
  // 밖으로 뒤집어 접기: 안으로 접기와 같되, 아래쪽 겹은 맨 밑으로 위쪽 겹은 맨 위로 가서 몸통을 감싼다
  function* out(state, op) {
    const m = G.mirror(op.line);
    for (const { cut, set, ids } of tips(state, op)) {
      if (ids.length < 2) { yield 'layers'; continue; }
      const { all, put } = tray(), fixed = [], turned = [];
      state.forEach((f, i) => { put(fixed, set.has(i) ? cut[i].fix : f, i); if (set.has(i)) put(turned, cut[i].mov, i, 'tip', m); });
      if (!fixed.length) continue;
      const cuts = ids.slice(1).map((_, k) => k + 1).sort((a, b) => Math.abs(ids.length - 2 * a) - Math.abs(ids.length - 2 * b)), orders = cuts.map(k => () => [...turned.slice(0, k).reverse(), ...fixed, ...turned.slice(k).reverse()]);
      yield check(state, all, orders, { kind: 'out', split: c => ids[cuts[c]] });
    }
  }
  // 가라앉혀 접기: 막힌 끝의 산과 골이 모두 뒤바뀌고 접는 선은 종이를 한 바퀴 도는 동안 한 가지다.
  // 그래서 겹마다 움직인 조각이 제 몸의 위에 놓일지 아래에 놓일지는 색면이 위인지로 정해진다
  function* sink(state, op) {
    const m = G.mirror(op.line);
    for (const { cut, set, ids } of tips(state, op)) {
      if (ids.length < 2) { yield 'layers'; continue; }
      const { all, put } = tray(), orders = [[], []];
      state.forEach((f, i) => {
        const go = set.has(i), a = put(null, go ? cut[i].fix : f, i), b = go ? put(null, cut[i].mov, i, 'tip', m) : -1;
        for (let k = 0; k < 2; k++) for (const p of f.up === !!k ? [a, b] : [b, a]) if (p >= 0) orders[k].push(p);
      });
      if (all.every(p => p.role)) continue;
      yield check(state, all, orders.map(o => () => o), { kind: 'sink', split: () => ids[ids.length >> 1] });
    }
  }

  // 접히지 않는 까닭. 뒤로 갈수록 접기에 가까이 간 것이라, 여러 겹을 시험했으면 가장 뒤의 것을 말한다
  const MAKE = { squash, petal, ear, out, sink }, WHY = ['miss', 'edge', 'hinge', 'layers', 'shape', 'through'];
  // 저장소가 받지 않을 접기는 여기서도 접지 않는다. 표(kinds.js)가 없으면 묻지 않는다
  const known = op => !root.Ori.kinds || !!root.Ori.kinds.of(op);
  // 앞에서부터 op.n번째로 접히는 주머니나 겹을 고른다. 모자라면 마지막 것
  function made(state, op) {
    const { t, line, grab, dir, n = 1 } = op;
    if (G.dist(...line) < TOL || Math.abs(G.side(grab, line)) < TOL) return { why: 'miss' };
    return once(state, [t, dir, n, ...line.flat(), ...grab].join(), () => {
      const back = dir === 'back';
      let next = null, why = 'miss', k = 0;
      if (back && !flips.has(state)) flips.set(state, [...state].reverse());
      for (const r of MAKE[t](back ? flips.get(state) : state, op)) {
        if (typeof r === 'string') { if (WHY.indexOf(r) > WHY.indexOf(why)) why = r; } else { next = r; if (++k >= n) break; }
      }
      return next ? { next: back ? behind(next, state.length - 1) : next, why: null } : { why };
    });
  }
  // 뒤에서 보고 접은 것을 다시 앞에서 본 것으로
  function behind(next, last) {
    const t = trails.get(next), n = next.length - 1, out = [...next].reverse(), turn = l => l && [...l].reverse();
    trails.set(out, { ...t, back: true, moved: new Set([...t.moved].map(i => n - i)), roles: turn(t.roles), from: turn(t.from).map(i => last - i), ...(t.ups && { ups: turn(t.ups).map(u => !u) }) });
    return out;
  }

  // 진짜 종이처럼 너무 두꺼워지면 더 접히지 않는다. 접을 때마다 조각이 곱절로 늘어 화면이 멈추는 것도 막는다
  const LIMIT = 256;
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
    if (MAKE[op.t]) return known(op) ? made(state, op).next ?? state : state;
    if (op.t !== 'fold' && op.t !== 'crease') return state;           // 이 앱이 모르는 접기를 다른 접기로 바꾸어 접지 않는다
    const p = recall(state, op.line, op.grab, op.dir), o = p?.first(op.n ?? 1);
    if (!o) return state;
    if (op.dir === 'in') return o.next;
    const { set } = o;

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
      const e = hit(state[i].bs, state[j].bs) && G.sharedEdge(state[i].src, state[j].src);
      if (!e) continue;
      const kind = state[i].up === state[j].up ? 'flat' : state[i].up ? 'valley' : 'mountain';
      out.push({ a: e[0], b: e[1], kind });
    }
    return out;
  }

  // ── 화면과 안내가 묻는 것. 접기의 종류를 몰라도 되도록 모두 같은 모양으로 답한다
  // 움직이는 조각: 어느 겹에서 나와(from) 지금 어디에 있고(now) 어디로 가는가(land). 접히지 않으면 빈 목록
  const looks = new WeakMap();
  function pieces(state, op) {
    if (MAKE[op.t]) {
      const next = known(op) && state.length <= LIMIT ? made(state, op).next : null;
      if (!next) return [];
      if (!looks.has(next)) { const { roles, from } = trails.get(next); looks.set(next, next.flatMap((f, k) => roles[k] ? [{ from: from[k], src: f.src, m: f.m, now: f.src.map(p => G.apply(state[from[k]].m, p)), land: f.poly }] : [])); }
      return looks.get(next);
    }
    const p = op.line && recall(state, op.line, op.grab, op.dir), o = p?.first(op.n ?? 1);
    if (!o) return [];
    const m = G.mirror(op.line);
    return [...o.set].map(i => ({ from: i, src: p.parts[i].mov.src, m: G.mul(m, state[i].m), now: p.parts[i].mov.poly, land: p.parts[i].mov.poly.map(v => G.apply(m, v)) }));
  }
  const moving = (state, op) => [...new Set(pieces(state, op).map(p => p.from))].sort((a, b) => a - b);
  // 접었을 때 움직인 조각들이 놓이는 자리와 떠나는 자리. 안이나 뒤로 들어가 보이지 않는 부분을 비춰 줄 때 쓴다
  const landing = (state, op) => pieces(state, op).map(p => p.land), leaving = (state, op) => pieces(state, op).map(p => p.now);

  // 접으면 생기는 선: 지금 놓인 자리에서, 지금 위에서 본 골과 산. 한 직선에 놓인 선은 맨 위에 보이는 겹의 것 하나로 모은다
  function lines(state, op) {
    const list = pieces(state, op), out = [];
    if (!list.length) return out;
    const put = (i, e, valley) => {
      let l = out.find(l => e.every(p => Math.abs(G.side(p, l.e)) < 1e-6));
      if (!l) out.push(l = { e, top: -1, all: [], set: new Set() });
      if (i > l.top) { l.top = i; l.kind = valley ? 'valley' : 'mountain'; }
      l.all.push(...e); l.set.add(i);
    };
    if (!MAKE[op.t]) for (const { from, now } of list) { const e = now.filter(p => Math.abs(G.side(p, op.line)) < 1e-5); if (e.length > 1) put(from, [e[0], e.at(-1)], (op.dir ?? 'front') === 'front'); }
    else {
      const next = made(state, op).next, { from } = trails.get(next);
      for (const { i, j, src, flat } of ties(next).all) {
        const a = state[from[i]], b = state[from[j]];
        if (flat || a.up !== b.up) continue;                              // 펴진 변과 전부터 접혀 있던 변은 새로 접는 선이 아니다
        // 뒤집히지 않은 조각은 지금 보이는 면이 그대로 위를 본다. 그 위로 덮이면 골, 밑으로 들어가면 산이다
        const e = src.map(p => G.apply(a.m, p)), valley = next[i].up === a.up;
        put(from[i], e, valley); put(from[j], e, valley);
      }
    }
    return out.map(({ e, kind, all, set }) => {
      const l = G.dist(...e), at = p => ((p[0] - e[0][0]) * (e[1][0] - e[0][0]) + (p[1] - e[0][1]) * (e[1][1] - e[0][1])) / (l * l), t = all.map(at), ends = [Math.min(...t), Math.max(...t)];
      return { line: ends.map(v => G.lerp(...e, v)), kind, set: [...set].sort((a, b) => a - b) };
    });
  }

  // 접히지 않는 까닭. 접히면 null.
  // miss 선이 종이를 지나지 않음, edge 잡은 곳에 접힌 모서리가 없음, hinge 돌 축이 없음, layers 겹이 모자라거나 이어져 있음, shape 모양이 맞지 않음, through 종이를 뚫음, thick 너무 두꺼움
  function why(state, op) {
    if (op.t === 'flip' || op.t === 'turn') return null;
    if (state.length > LIMIT) return 'thick';
    if (MAKE[op.t]) return known(op) ? made(state, op).why : 'miss';
    if (op.t !== 'fold' && op.t !== 'crease') return 'miss';
    const p = recall(state, op.line, op.grab, op.dir);
    if (!p) return 'miss';
    if (p.first(op.n ?? 1)) return applyOp(state, op) === state ? 'miss' : null;
    return p.sets.every(o => o.set.size < 2) ? 'layers' : 'through';
  }

  // 두 접기가 같은 겹을 같은 자리로 옮기는가. 선을 어느 쪽부터 적었는지는 상관없다.
  // 손으로 접은 것은 조금 어긋나므로 잡은 점은 .03(새 접기는 .045), 나머지는 .07까지 봐준다
  function same(state, a, b) {
    if (a.t !== b.t || (a.dir ?? 'front') !== (b.dir ?? 'front')) return false;
    if (!a.line) return a.deg === b.deg;
    const p = pieces(state, a), q = pieces(state, b);
    if (!p.length || !q.length) return false;
    const miss = G.dist(G.reflect(a.grab, a.line), G.reflect(a.grab, b.line));
    // 새 접기는 선이 조금만 비껴도 옆 겹의 부스러기가 함께 잘리므로 겹의 번호가 아니라 아래에서 닿는 자리로 가린다
    if (!MAKE[a.t]) { if (moving(state, a).join() !== moving(state, b).join()) return false; if (miss < .03) return true; }
    if (!MAKE[a.t]) return p.every(v => v.now.every(u => G.dist(G.reflect(u, a.line), G.reflect(u, b.line)) < .07));
    // 펼친 종이의 같은 점이 두 접기에서 어디에 놓이는지 견준다. 상대에게 움직이지 않는 점은 제자리에 있는 것이다. 부스러기는 보지 않는다
    if (miss > .045) return false;
    const fits = (x, y) => x.every(v => {
      const c = G.centroid(v.src), put = u => G.apply((y.find(w => w.from === v.from && G.contains(w.src, u, 1e-7)) ?? state[v.from]).m, u);
      return G.area(v.src) < .002 || G.dist(G.apply(v.m, c), put(c)) < .07 && v.src.every(e => { const u = G.lerp(c, e, .8); return G.dist(G.apply(v.m, u), put(u)) < .07; });
    });
    return fits(p, q) && fits(q, p);
  }

  const run = (startOpt, ops) => ops.reduce(applyOp, start(startOpt));

  root.Ori.fold = { LIMIT, start, bbox, center, options, pick, applyOp, creases, run, valid, moving, landing, leaving, lines, why, same, seams: s => ties(s).all, trail };
})(globalThis);
