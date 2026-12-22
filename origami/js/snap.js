// 끌 때 달라붙을 자리: 종이접기에서 자주 쓰는 기준(점과 점, 두 점을 잇는 선, 각의 이등분선)으로
// 접었을 때 잡은 점이 도착하는 곳을 모두 구한다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const T = 1e-5, MAX_POINTS = 48, MAX_LINES = 28;

  function features(state) {
    const pts = [], mids = [], lines = [];
    const addPt = (list, p) => { if (!pts.some(q => G.dist(p, q) < T) && !list.some(q => G.dist(p, q) < T)) list.push(p); };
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

  root.Ori.snap = { targets };
})(globalThis);
