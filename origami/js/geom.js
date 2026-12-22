// 점, 선, 볼록 다각형 계산. 점은 [x, y], 선은 [[x,y],[x,y]], 행렬은 [a,b,c,d,e,f].
(root => {
  const EPS = 1e-6;

  const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

  // 선에서 점까지의 부호 있는 거리
  function side(p, [a, b]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return len < EPS ? 0 : (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / len;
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
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
      if (dist(poly[j], poly[i]) > EPS && side(p, [poly[j], poly[i]]) * s < -eps) return false;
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
  function overlap(a, b) {
    const s = Math.sign(signedArea(b));
    let out = a;
    for (let i = 0, j = b.length - 1; i < b.length && out.length; j = i++) {
      const line = [b[j], b[i]], next = [];
      for (let k = 0, h = out.length - 1; k < out.length; h = k++) {
        const d0 = side(out[h], line) * s, d1 = side(out[k], line) * s;
        if ((d0 >= 0) !== (d1 >= 0)) next.push(lerp(out[h], out[k], d0 / (d0 - d1)));
        if (d1 >= 0) next.push(out[k]);
      }
      out = next;
    }
    return out.length < 3 ? 0 : area(out);
  }

  // 두 다각형이 맞닿은 변. 없으면 null
  function sharedEdge(a, b, eps = 1e-5) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      const p = a[j], q = a[i], len = dist(p, q);
      if (len < eps) continue;
      const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
      for (let k = 0, h = b.length - 1; k < b.length; h = k++) {
        const r = b[h], s = b[k];
        if (Math.abs(side(r, [p, q])) > eps || Math.abs(side(s, [p, q])) > eps) continue;
        const t0 = (r[0] - p[0]) * u[0] + (r[1] - p[1]) * u[1];
        const t1 = (s[0] - p[0]) * u[0] + (s[1] - p[1]) * u[1];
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
    EPS, sub, dist, mid, lerp, side, apply, mul, mirror, rotation, reflect, bisector,
    area, centroid, contains, near, overlap, sharedEdge, cross
  };
})(globalThis);
