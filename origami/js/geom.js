// 점, 선, 볼록 다각형 계산. 점은 [x, y], 선은 [[x,y],[x,y]], 행렬은 [a,b,c,d,e,f].
(root => {
  const EPS = 1e-6;

  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  // Math.hypot과 마지막 자리까지 같은 값. 접을 때 수십만 번 쓰이는데 Math.hypot은 느리고, 브라우저마다 끝자리가 다르다
  function hypot(x, y) {
    const a = x < 0 ? -x : x, b = y < 0 ? -y : y, m = a > b ? a : b;
    if (!(m > 0)) return a + b;
    if (m === Infinity) return m;
    const u = a / m, v = b / m;
    return Math.sqrt(u * u + v * v) * m;
  }
  const dist = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

  // 선에서 점까지의 부호 있는 거리
  function side(p, line) {
    const a = line[0], b = line[1], dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy);
    return len < EPS ? 0 : (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / len;
  }
  // 같은 선에서 여러 점을 잴 때 쓰는 side. 선의 길이를 한 번만 구하고, 답은 마지막 자리까지 side와 같다
  function gauge(line) {
    const a = line[0], b = line[1], dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy), x = a[0], y = a[1];
    return len < EPS ? () => 0 : p => (dx * (p[1] - y) - dy * (p[0] - x)) / len;
  }

  const apply = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
  // mul(m, n): n을 먼저 적용한 뒤 m
  const mul = (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

  function mirror([a, b]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const c = (dx * dx - dy * dy) / l, s = 2 * dx * dy / l;
    return [c, s, s, -c, a[0] - c * a[0] - s * a[1], a[1] - s * a[0] + c * a[1]];
  }
  function rotation(deg, [x, y] = [0, 0]) {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y];
  }
  const reflect = (p, line) => apply(mirror(line), p);

  // p와 q가 겹치도록 접는 선
  function bisector(p, q) {
    const m = mid(p, q), d = sub(q, p);
    return [[m[0] - d[1], m[1] + d[0]], [m[0] + d[1], m[1] - d[0]]];
  }

  function signedArea(poly) {
    let s = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
      s += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
    return s / 2;
  }
  const area = poly => Math.abs(signedArea(poly));

  function centroid(poly) {
    const a = signedArea(poly);
    if (Math.abs(a) < 1e-12) return poly[0];
    let x = 0, y = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const k = poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
      x += (poly[j][0] + poly[i][0]) * k; y += (poly[j][1] + poly[i][1]) * k;
    }
    return [x / (6 * a), y / (6 * a)];
  }

  // 볼록 다각형 안(경계 포함)에 있는가
  function contains(poly, p, eps = 1e-4) {
    const s = Math.sign(signedArea(poly));
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[j], dx = poly[i][0] - a[0], dy = poly[i][1] - a[1], off = (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) * s;
      if (off >= 0 && eps >= 0) continue;                            // 변의 안쪽이면 얼마나 먼지는 재지 않아도 된다
      const len = hypot(dx, dy);
      if (len > EPS && (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / len * s < -eps) return false;
    }
    return true;
  }

  // 정밀 비교 전에 멀리 떨어진 다각형을 걸러낸다
  function near(a, b) {
    for (const k of [0, 1]) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const p of a) { if (p[k] < a0) a0 = p[k]; if (p[k] > a1) a1 = p[k]; }
      for (const p of b) { if (p[k] < b0) b0 = p[k]; if (p[k] > b1) b1 = p[k]; }
      if (a0 > b1 + 1e-5 || b0 > a1 + 1e-5) return false;
    }
    return true;
  }

  // 두 볼록 다각형이 겹친 넓이
  // 접을 때마다 수천 번 불리므로 잘라 낸 꼭짓점을 새 배열이 아니라 두 줄에 번갈아 적는다
  let from = new Float64Array(256), into = new Float64Array(256);
  function overlap(a, b) {
    const s = Math.sign(signedArea(b)); let n = a.length;
    if ((a.length + b.length) * 4 > from.length) { from = new Float64Array((a.length + b.length) * 8); into = new Float64Array(from.length); }
    for (let k = 0; k < n; k++) { from[k * 2] = a[k][0]; from[k * 2 + 1] = a[k][1]; }
    for (let i = 0, j = b.length - 1; i < b.length && n; j = i++) {
      const x = b[j][0], y = b[j][1], dx = b[i][0] - x, dy = b[i][1] - y, len = hypot(dx, dy);
      if (len < EPS) continue;                                       // 길이 없는 변은 아무것도 자르지 않는다
      let m = 0, px = from[n * 2 - 2], py = from[n * 2 - 1], d0 = (dx * (py - y) - dy * (px - x)) / len * s;
      for (let k = 0; k < n; k++) {
        const qx = from[k * 2], qy = from[k * 2 + 1], d1 = (dx * (qy - y) - dy * (qx - x)) / len * s;
        if ((d0 >= 0) !== (d1 >= 0)) { const t = d0 / (d0 - d1); into[m++] = px + (qx - px) * t; into[m++] = py + (qy - py) * t; }
        if (d1 >= 0) { into[m++] = qx; into[m++] = qy; }
        px = qx; py = qy; d0 = d1;
      }
      const was = from; from = into; into = was; n = m / 2;
    }
    if (n < 3) return 0;
    let t = 0; for (let i = 0, j = n - 1; i < n; j = i++) t += from[j * 2] * from[i * 2 + 1] - from[i * 2] * from[j * 2 + 1];
    return Math.abs(t / 2);
  }

  // 두 다각형이 맞닿은 변. 없으면 null. 접을 때마다 수천 번 불리므로 맞닿은 변을 찾기 전에는 아무것도 새로 만들지 않는다
  function sharedEdge(a, b, eps = 1e-5) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const p = a[j], q = a[i], len = dist(p, q);
      if (len < eps) continue;
      const x = p[0], y = p[1], dx = q[0] - x, dy = q[1] - y, ux = dx / len, uy = dy / len;
      let r = b[b.length - 1], was = Math.abs((dx * (r[1] - y) - dy * (r[0] - x)) / len) > eps;
      for (let k = 0; k < b.length; k++) {
        const s = b[k], off = Math.abs((dx * (s[1] - y) - dy * (s[0] - x)) / len) > eps, o = r, skip = was || off;
        r = s; was = off;
        if (skip) continue;
        const t0 = (o[0] - x) * ux + (o[1] - y) * uy;
        const t1 = (s[0] - x) * ux + (s[1] - y) * uy;
        const lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(len, Math.max(t0, t1));
        if (hi - lo > 10 * eps) return [lerp(p, q, lo / len), lerp(p, q, hi / len)];
      }
    }
    return null;
  }

  // 두 직선의 교점. 평행하면 null
  function cross([a, b], [c, d]) {
    const r = sub(b, a), s = sub(d, c), k = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(k) < 1e-9) return null;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k;
    return [a[0] + r[0] * t, a[1] + r[1] * t];
  }

  (root.Ori ||= {}).geom = {
    EPS, sub, hypot, dist, mid, lerp, side, gauge, apply, mul, mirror, rotation, reflect, bisector,
    area, signedArea, centroid, contains, near, overlap, sharedEdge, cross
  };
})(globalThis);
