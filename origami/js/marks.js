// 접는 선과 화살표. 작업대와 접는 법 종이가 같은 기호를 쓴다.
(root => {
  const { geom: G, fold: F, guide } = root.Ori;
  // 접는 방향마다 선의 색과 모양이 다르다
  const MARK = {
    front: { c: '#1f56b5', dash: [9, 7] }, back: { c: '#cf2f1a', dash: [12, 6, 1, 6] }, in: { c: '#7b3f98', dash: [4, 5] }
  };

  // 접는 선이 종이를 지나는 구간
  function span(line, state, set) {
    const d = G.sub(line[1], line[0]), l = Math.hypot(...d), u = [d[0] / l, d[1] / l];
    let lo = Infinity, hi = -Infinity;
    state.forEach((f, i) => {
      if (set && !set.has(i)) return;
      f.poly.forEach((q, j) => {
        const p = f.poly.at(j - 1), a = G.side(p, line), b = G.side(q, line);
        if (a * b > 1e-10 || (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9 && G.dist(p, q) < 1e-9)) return;
        for (const x of Math.abs(a - b) < 1e-9 ? [p, q] : [G.lerp(p, q, a / (a - b))]) {
          const t = (x[0] - line[0][0]) * u[0] + (x[1] - line[0][1]) * u[1];
          lo = Math.min(lo, t); hi = Math.max(hi, t);
        }
      });
    });
    return lo < hi ? [lo, hi].map(t => [line[0][0] + u[0] * t, line[0][1] + u[1] * t]) : null;
  }

  function crease(ctx, line, state, dir, px, halo = .9, set) {
    const e = span(line, state, set);
    if (!e) return;
    const u = G.sub(e[1], e[0]), l = Math.hypot(...u), k = 12 * px / l;
    const a = [e[0][0] - u[0] * k, e[0][1] - u[1] * k], b = [e[1][0] + u[0] * k, e[1][1] + u[1] * k];
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
    ctx.strokeStyle = `rgba(255,255,255,${halo})`; ctx.lineWidth = 6 * px; ctx.stroke();
    const mark = MARK[dir] ?? MARK.front;
    ctx.strokeStyle = mark.c; ctx.lineWidth = 2.6 * px; ctx.setLineDash(mark.dash.map(v => v * px)); ctx.stroke();
    ctx.restore();
  }

  const moving = (state, op) => F.pick(F.options(state, op.line, op.grab, op.dir), op.n)?.set;

  // 잡는 점에서 닿는 곳까지의 화살표. 종이 중심에서 바깥쪽으로 휜다. beat는 잡는 점 둘레가 퍼지는 정도(0~1)
  function arrow(ctx, op, centre, px, beat = null) {
    const a = op.grab, b = guide.target(op), d = G.sub(b, a), l = Math.hypot(...d) || 1, n = [-d[1] / l, d[0] / l];
    const c0 = G.mid(a, b), out = (c0[0] - centre[0]) * n[0] + (c0[1] - centre[1]) * n[1] >= 0 ? 1 : -1;
    const c = [c0[0] + n[0] * l * .24 * out, c0[1] + n[1] * l * .24 * out], ink = op.dir === 'in' ? MARK.in.c : '#22272b';
    const head = (p, from) => {
      const v = G.sub(p, from), m = Math.hypot(...v), u = [v[0] / m, v[1] / m], h = Math.min(15 * px, l * .42), w = h / 2;
      ctx.beginPath(); ctx.moveTo(...p);
      ctx.lineTo(p[0] - u[0] * h - u[1] * w, p[1] - u[1] * h + u[0] * w);
      ctx.lineTo(p[0] - u[0] * h + u[1] * w, p[1] - u[1] * h - u[0] * w); ctx.closePath();
      ctx.lineWidth = 4 * px; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = op.dir === 'back' ? '#fff' : ink; ctx.fill();
      if (op.dir === 'back') { ctx.lineWidth = 2.4 * px; ctx.strokeStyle = '#22272b'; ctx.stroke(); }
    };
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(...c, ...b);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 7 * px; ctx.stroke();
    ctx.strokeStyle = ink; ctx.lineWidth = 3 * px; ctx.stroke();
    head(b, c);
    if (beat != null) {
      ctx.beginPath(); ctx.arc(...a, (9 + 17 * beat) * px, 0, 7);
      ctx.strokeStyle = `rgba(207,47,26,${.75 * (1 - beat)})`; ctx.lineWidth = 3 * px; ctx.stroke();
      ctx.beginPath(); ctx.arc(...a, 9 * px, 0, 7); ctx.fillStyle = '#cf2f1a'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5 * px; ctx.stroke();
    }
    if (op.t === 'crease') head([a[0] + (c[0] - a[0]) * .12, a[1] + (c[1] - a[1]) * .12], c);
    ctx.restore();
  }

  root.Ori.marks = { MARK, span, crease, moving, arrow };
})(globalThis);
