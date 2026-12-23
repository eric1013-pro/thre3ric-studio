// 접는 선과 화살표. 작업대와 접는 법 종이, 기호 설명이 같은 표와 그림을 쓴다.
(root => {
  const { geom: G, fold: F, guide } = root.Ori;
  // 접기의 표(이름은 kinds.js): 설명, 짧은 이름, 색과 선의 모양, 화살표 색, 빈 화살촉인가(hollow), 접힌 조각이 가려지는가(under), 누르는 화살표가 있는가(press), 24칸 그림(icon). 새 접기는 한 줄을 더하면 된다
  // 여러 선이 함께 접히는 접기의 선은 골과 산의 색으로 그리고, 여기 적힌 색은 화살표와 이름표에 쓴다
  const DARK = '#22272b', MARK = {
    front: { short: '앞으로', how: '파란 점선과 까만 화살표', c: '#1f56b5', dash: [9, 7], ink: DARK, icon: 'M4 19h16M5 15C5 7 12 4 18 8M18.500 3.500V8.500H13.500' },
    back: { short: '뒤로', how: '빨간 점선과 속이 빈 화살표', c: '#cf2f1a', dash: [12, 6, 1, 6], ink: DARK, hollow: true, under: true, icon: 'M4 19h7M14 19h1M18 19h2M5 15C5 9 9 6 13 7M13 3l7 5-7 4z' },
    in: { short: '안으로', how: '보라 점선. 끝을 겹 사이로 밀어 넣기', c: '#7b3f98', dash: [4, 5], ink: '#7b3f98', under: true, icon: 'M4 21 10 6M20 21 14 6M12 3v12M8.500 11.500 12 15l3.500-3.500' },
    crease: { short: '선만', how: '양쪽 화살표. 접었다가 다시 펴기', c: '#46595a', dash: [9, 7], ink: DARK, icon: 'M4 20h3M10.500 20h3M17 20h3M5 14C7 6 17 6 19 14M3 10l2 4.500 4-2.500M21 10l-2 4.500-4-2.500' },
    squash: { short: '눌러', how: '청록 화살표. 세모로 가리킨 모서리를 눌러 벌리기', c: '#0a7265', dash: [9, 7], ink: '#0a7265', press: true, icon: 'M12 3 4 14l8 7 8-7zM12 3v18M12 3 8 17.500M12 3l4 14.500' },
    petal: { short: '꽃잎', how: '분홍 화살표. 끝을 들고 양옆을 모으기', c: '#b02a6b', dash: [9, 7], ink: '#b02a6b', icon: 'M12 2c5 6 5 14 0 20C7 16 7 8 12 2zM12 22V11M5 13c0 5 3 8 7 9M19 13c0 5-3 8-7 9' },
    ear: { short: '토끼 귀', how: '밤색 화살표. 세 선을 모아 끝을 세워 눕히기', c: '#87500a', dash: [9, 7], ink: '#87500a', icon: 'M3 19h18L12 4zM3 19l9-5 9 5M12 14V4' },
    out: { short: '밖으로', how: '풀빛 화살표. 두 겹을 벌려 겉으로 뒤집기', c: '#40690f', dash: [9, 7], ink: '#40690f', under: false, icon: 'M12 21V9M12 9 5 15M12 9l7 6M9 6C6 2 2 5 3 10M15 6c3-4 7-1 6 4M1 7l2 3.500L6 8M23 7l-2 3.500L18 8' },
    sink: { short: '가라앉혀', how: '남빛 화살표. 막힌 끝을 세모 쪽에서 눌러 넣기', c: '#4a4a8c', dash: [9, 7], ink: '#4a4a8c', under: true, press: true, icon: 'M3 21 8 9h8l5 12M8 9l4 7 4-7M12 2v5M9.500 4.500 12 7l2.500-2.500' }
  };
  for (const id in MARK) MARK[id].name = root.Ori.kinds.list.find(k => k.id === id).name;
  // 접었다 펴는 선은 접는 쪽의 선과 같게 그린다. 표의 crease는 이름표에만 쓴다
  const sign = op => (op.t !== 'crease' && MARK[op.t]) || MARK[op.dir] || MARK.front;
  const moving = (state, op) => new Set(F.moving(state, op));
  // 한 단계에서 그릴 선들. 선이 둘 이상인 접기도 그리는 쪽은 이 목록만 본다. 골로 접히는 선은 앞으로, 산으로 접히는 선은 뒤로 접는 선과 같은 모양이다
  const ONE = ['fold', 'crease'], SIDE = { valley: 'front', mountain: 'back' };
  const lines = (op, state) => !op.line ? [] : !ONE.includes(op.t) ? guide.creases(state, op).map((l, _, all) => ({ line: l.line, kind: SIDE[l.kind] ?? 'front', set: new Set(l.set), over: all.length > 1 ? 2 : 12 })) : [{ line: op.line, kind: MARK[op.dir] ? op.dir : 'front', set: moving(state, op) }];
  // 움직이는 조각이 지금 놓인 자리
  const parts = (state, op) => F.leaving(state, op);

  // 조각들의 바깥 테두리. 양쪽이 모두 종이인 변은 뺀다
  function rim(polys) {
    const out = [], seen = new Set(), key = p => p.map(v => Math.round(v * 1e4)).join(), inside = p => polys.some(q => G.contains(q, p, -1e-6));
    for (const poly of polys) poly.forEach((b, i) => {
      const a = poly.at(i - 1), l = G.dist(a, b), id = [key(a), key(b)].sort().join('|');
      if (l < 1e-5 || seen.has(id)) return; seen.add(id);
      const m = G.mid(a, b), n = [-(b[1] - a[1]) / l * 1e-3, (b[0] - a[0]) / l * 1e-3];
      if (inside([m[0] + n[0], m[1] + n[1]]) !== inside([m[0] - n[0], m[1] - n[1]])) out.push([a, b]);
    });
    return out;
  }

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

  // over는 선이 종이 밖으로 나가는 길이. 선이 여럿이면 끝에서 서로 엉키지 않게 짧게 준다
  function crease(ctx, line, state, dir, px, halo = .9, set, over = 12) {
    const e = span(line, state, set);
    if (!e) return;
    const u = G.sub(e[1], e[0]), l = Math.hypot(...u), k = over * px / l;
    const a = [e[0][0] - u[0] * k, e[0][1] - u[1] * k], b = [e[1][0] + u[0] * k, e[1][1] + u[1] * k];
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b);
    ctx.strokeStyle = `rgba(255,255,255,${halo})`; ctx.lineWidth = 6 * px; ctx.stroke();
    const mark = MARK[dir] ?? MARK.front;
    ctx.strokeStyle = mark.c; ctx.lineWidth = 2.6 * px; ctx.setLineDash(mark.dash.map(v => v * px)); ctx.stroke();
    ctx.restore();
  }

  // 누르는 화살표의 자리: 눌러 접기는 벌어질 모서리, 가라앉혀 접기는 막힌 끝. p에서 d 쪽(종이 안쪽)으로 누른다
  function press(state, op) {
    if (!sign(op).press) return null;
    let p = op.grab, d = G.sub(guide.target(op), op.grab);
    if (op.t === 'squash') {
      // 잡은 점이 놓인 접힌 모서리에서, 모서리가 접는 선과 만나는 막힌 끝까지의 가운데
      const e = F.seams(state).filter(s => !s.flat).map(s => s.e).find(([a, b]) => Math.abs(G.dist(a, op.grab) + G.dist(b, op.grab) - G.dist(a, b)) < 1e-4), end = e?.reduce((a, b) => Math.abs(G.side(a, op.line)) < Math.abs(G.side(b, op.line)) ? a : b);
      if (!e) return null;
      p = G.lerp(end, op.grab, .55); const u = G.sub(op.grab, end), n = [-u[1], u[0]]; d = n[0] * d[0] + n[1] * d[1] < 0 ? [-n[0], -n[1]] : n;
    }
    const l = Math.hypot(...d) || 1; return { p, d: [d[0] / l, d[1] / l] };
  }
  // 속이 빈 굵은 화살촉. 종이 바깥에서 모서리에 닿을 듯 놓인다. gap은 종이에서 떨어진 거리
  function push(ctx, state, op, px, gap = 5) {
    const a = press(state, op); if (!a) return;
    const [u, v] = a.d, at = (k, s) => [a.p[0] - u * k * px - v * s * px, a.p[1] - v * k * px + u * s * px], c = sign(op).c, g = op.t === 'sink' ? gap + 12 : gap;      // 가라앉혀 접기는 빨간 점만큼 더 물러난다
    ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(...at(g, 0)); ctx.lineTo(...at(g + 16, 10)); ctx.lineTo(...at(g + 16, -10)); ctx.closePath();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 7 * px; ctx.stroke(); ctx.fillStyle = '#fffdf6'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3 * px; ctx.stroke(); ctx.restore();
  }

  // 여러 조각을 한 덩어리로 칠한다. 도는 방향이 섞이면 겹친 곳이 비므로 한쪽으로 맞춘다
  function blob(ctx, polys) {
    ctx.beginPath();
    for (const poly of polys) {
      let k = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) k += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
      (k < 0 ? [...poly].reverse() : poly).forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath();
    }
  }
  // 밝은 종이와 어두운 풍경 어디에서나 보이도록 어두운 선 위에 흰 점선을 얹는다
  function dashed(ctx, segs, px) {
    ctx.save(); ctx.lineCap = 'butt'; ctx.beginPath(); for (const [a, b] of segs) { ctx.moveTo(...a); ctx.lineTo(...b); }
    ctx.strokeStyle = 'rgba(18,40,46,.62)'; ctx.lineWidth = 3.4 * px; ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.7 * px; ctx.setLineDash([6 * px, 5 * px]); ctx.stroke(); ctx.restore();
  }

  // 이번에 움직일 겹에 따뜻한 불빛을 비춘다. sweep(0~1)은 화살표 쪽으로 천천히 지나가는 빛의 자리
  const kept = new WeakMap();
  function tint(ctx, op, state, px, sweep = null) {
    let c = kept.get(state); if (c?.op !== op) { const p = parts(state, op); kept.set(state, c = { op, polys: p, rim: rim(p) }); }
    if (!c.polys.length) return;
    const mark = sign(op), b = guide.target(op), a = op.grab;
    ctx.save(); blob(ctx, c.polys); ctx.fillStyle = 'rgba(255,205,64,.3)'; ctx.fill();
    if (sweep != null) {
      const d = G.sub(b, a), t = -.35 + sweep * 1.2, at = k => [a[0] + d[0] * k, a[1] + d[1] * k], g = ctx.createLinearGradient(...at(t), ...at(t + .3));
      g.addColorStop(0, 'rgba(255,250,225,0)'); g.addColorStop(.5, 'rgba(255,250,225,.6)'); g.addColorStop(1, 'rgba(255,250,225,0)'); ctx.fillStyle = g; ctx.fill();
    }
    ctx.restore();
    if (mark.under) dashed(ctx, c.rim, px);
  }

  // 닿을 곳의 동그라미. on이면 지금 놓아도 되는 자리다
  function ring(ctx, p, op, px, { on = false, small = false } = {}) {
    const c = sign(op).c, r = (small ? 8 : 14) * px;
    ctx.save(); ctx.beginPath(); ctx.arc(...p, r, 0, 7); ctx.fillStyle = on ? c : 'rgba(255,255,255,.4)'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * px; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 3 * px; ctx.stroke();
    if (on) { ctx.beginPath(); ctx.moveTo(p[0] - 6 * px, p[1]); ctx.lineTo(p[0] - 1.5 * px, p[1] + 5 * px); ctx.lineTo(p[0] + 7 * px, p[1] - 5 * px); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * px; ctx.stroke(); }
    ctx.restore();
  }

  // 잡는 점에서 닿는 곳까지의 화살표. 종이 중심에서 바깥쪽으로 휜다. beat는 잡는 점 둘레가 퍼지는 정도(0~1)
  function arrow(ctx, op, centre, px, beat = null) {
    const a = op.grab, b = guide.target(op), d = G.sub(b, a), l = Math.hypot(...d) || 1, n = [-d[1] / l, d[0] / l];
    const c0 = G.mid(a, b), out = (c0[0] - centre[0]) * n[0] + (c0[1] - centre[1]) * n[1] >= 0 ? 1 : -1;
    const c = [c0[0] + n[0] * l * .24 * out, c0[1] + n[1] * l * .24 * out], { ink, hollow } = sign(op);
    const head = (p, from) => {
      const v = G.sub(p, from), m = Math.hypot(...v), u = [v[0] / m, v[1] / m], h = Math.min(15 * px, l * .42), w = h / 2;
      ctx.beginPath(); ctx.moveTo(...p);
      ctx.lineTo(p[0] - u[0] * h - u[1] * w, p[1] - u[1] * h + u[0] * w);
      ctx.lineTo(p[0] - u[0] * h + u[1] * w, p[1] - u[1] * h - u[0] * w); ctx.closePath();
      ctx.lineWidth = 4 * px; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = hollow ? '#fff' : ink; ctx.fill();
      if (hollow) { ctx.lineWidth = 2.4 * px; ctx.strokeStyle = ink; ctx.stroke(); }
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

  root.Ori.marks = { MARK, sign, lines, parts, rim, span, crease, moving, press, push, blob, dashed, tint, ring, arrow };
})(globalThis);
