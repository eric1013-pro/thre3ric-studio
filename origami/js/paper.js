// 색종이의 색과 질감, 그리고 접힌 상태를 캔버스에 그리는 일.
(root => {
  const { geom: G, fold: F } = root.Ori;

  const colors = {
    dahong: { name: '다홍', front: '#e0452c', back: '#fbf4e8' },
    chija: { name: '치자', front: '#f3b230', back: '#fdf7e6' },
    jjok: { name: '쪽빛', front: '#2c5ba6', back: '#eaf0f8' },
    jaju: { name: '자주', front: '#8e2f62', back: '#f7e8ee' },
    bunhong: { name: '분홍', front: '#ee8ca2', back: '#fdf0ef' },
    meok: { name: '먹색', front: '#45424c', back: '#e9e6e0', ink: '#fbe9b7' },
    mulgyeol: { name: '물결무늬', front: '#2f6fb3', back: '#f4f7fa', tile: 'wave' },
    kkot: { name: '꽃무늬', front: '#d8405f', back: '#fff3ea', tile: 'flower' }
  };
  const get = id => colors[id] ?? colors.dahong;

  const sheet = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });

  // 한지의 섬유결. 투명 바탕이라 어떤 색 위에도 얹을 수 있고, 이어 붙여도 이음매가 없다.
  let fiber;
  function texture() {
    if (fiber) return fiber;
    const N = 512, c = fiber = sheet(N), x = c.getContext('2d');
    let r = 11;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const wrap = f => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };
    for (let i = 0; i < 26; i++) {
      const px = rnd() * N, py = rnd() * N, r = 50 + rnd() * 90, tone = i % 2 ? '255,255,255' : '60,35,10', a = i % 2 ? .055 : .025;
      wrap((dx, dy) => {
        const g = x.createRadialGradient(px + dx, py + dy, 0, px + dx, py + dy, r);
        g.addColorStop(0, `rgba(${tone},${a})`); g.addColorStop(1, `rgba(${tone},0)`);
        x.fillStyle = g; x.fillRect(px + dx - r, py + dy - r, r * 2, r * 2);
      });
    }
    x.lineCap = 'round';
    for (let i = 0; i < 300; i++) {
      const px = rnd() * N, py = rnd() * N, a = rnd() * 6.3, l = 18 + rnd() * 80, b = (rnd() - .5) * 20;
      x.strokeStyle = rnd() < .6 ? `rgba(255,255,255,${.05 + rnd() * .13})` : `rgba(50,28,5,${.02 + rnd() * .05})`;
      x.lineWidth = .35 + rnd() * .6;
      wrap((dx, dy) => {
        const sx = px + dx, sy = py + dy, ex = sx + Math.cos(a) * l, ey = sy + Math.sin(a) * l;
        if (Math.max(sx, ex) < -30 || Math.min(sx, ex) > N + 30 || Math.max(sy, ey) < -30 || Math.min(sy, ey) > N + 30) return;
        x.beginPath(); x.moveTo(sx, sy);
        x.quadraticCurveTo((sx + ex) / 2 - Math.sin(a) * b, (sy + ey) / 2 + Math.cos(a) * b, ex, ey); x.stroke();
      });
    }
    const grain = sheet(N), gx = grain.getContext('2d'), d = gx.createImageData(N, N);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = rnd() - .5;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 40; d.data[i + 3] = Math.abs(v) * 17;
    }
    gx.putImageData(d, 0, 0); x.drawImage(grain, 0, 0);
    return c;
  }

  const tiles = {};
  function tile(kind) {
    if (tiles[kind]) return tiles[kind];
    const N = 96, c = tiles[kind] = sheet(N), x = c.getContext('2d');
    if (kind === 'wave') {
      x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.62)';
      for (const [cx, cy] of [[0, 48], [96, 48], [48, 72], [0, 96], [96, 96], [48, 120], [48, 24], [0, 0], [96, 0]].sort((a, b) => a[1] - b[1]))
        for (const r of [46, 32, 18]) {
          x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.fillStyle = '#2f6fb3'; x.fill(); x.stroke();
        }
    } else {
      const flower = (cx, cy, r, col) => {
        x.fillStyle = col;
        for (let k = 0; k < 5; k++) {
          const a = k * 1.2566 - 1.57;
          x.beginPath(); x.arc(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62, r * .5, 0, 7); x.fill();
        }
        x.fillStyle = '#f3b230'; x.beginPath(); x.arc(cx, cy, r * .3, 0, 7); x.fill();
      };
      flower(26, 28, 17, '#fff1ea'); flower(72, 74, 17, '#fff1ea'); flower(74, 24, 9, '#f7b6bd'); flower(24, 76, 9, '#f7b6bd');
    }
    return c;
  }

  // 평평하게 이어진 조각끼리 묶는다. 한 묶음은 한 장처럼 칠한다.
  const cache = new WeakMap();
  function groups(state) {
    if (cache.has(state)) return cache.get(state);
    const out = [];
    for (const f of state) {
      let home = null;
      for (let k = out.length - 1; k >= 0 && !home; k--) {
        const g = out[k];
        if (g.up === f.up) {
          const joins = g.list.map(h => G.near(h.src, f.src) && G.sharedEdge(h.src, f.src)).filter(Boolean);
          if (joins.length) { home = g; g.list.push(f); g.lines.push(...joins); break; }
        }
        if (g.list.some(h => G.near(h.poly, f.poly) && G.overlap(h.poly, f.poly) > 1e-6)) break;    // 사이에 덮인 겹이 있으면 따로 그린다
      }
      if (!home) out.push({ up: f.up, m: f.m, list: [f], lines: [] });
    }
    // 위에 놓인 한 묶음에 완전히 가려진 겹은 그림자를 내지 않는다. 겹마다 쌓이면 가장자리가 검어진다.
    out.forEach((g, i) => {
      const pts = g.list.flatMap(f => f.poly);
      g.covered = out.slice(i + 1).some(h => pts.every(p => h.list.some(f => G.contains(f.poly, p))));
    });
    // 뒤집힌 겹과 이어진 변은 접힌 모서리다
    for (const g of out) {
      g.folds = [];
      for (const f of g.list) for (const h of state) {
        const e = h.up !== f.up && G.near(f.src, h.src) && G.sharedEdge(f.src, h.src);
        if (e) g.folds.push(e.map(v => G.apply(f.m, v)));
      }
    }
    cache.set(state, out);
    return out;
  }

  const trace = (x, polys) => {
    x.beginPath();
    for (const p of polys) { p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); }
  };
  const patterns = new WeakMap();
  function fillWith(x, image, size) {
    let per = patterns.get(x);
    if (!per) patterns.set(x, per = new Map());
    if (!per.has(image)) per.set(image, x.createPattern(image, 'repeat'));
    x.save(); x.scale(size / image.width, size / image.width);
    x.fillStyle = per.get(image); x.fill(); x.restore();
  }

  // x는 종이 좌표로 맞춰진 캔버스, px는 화면 1픽셀의 종이 길이
  function draw(x, state, paperId, { px, dpr = 1, shadow = true, rim = 1 } = {}) {
    const c = get(paperId);
    for (const g of groups(state)) {
      const src = g.list.map(f => f.src);
      x.save();
      x.transform(...g.m);
      trace(x, src);
      if (shadow && !g.covered) {
        x.fillStyle = g.up ? c.front : c.back;
        x.shadowColor = 'rgba(12,28,34,.24)'; x.shadowBlur = 26 * dpr; x.shadowOffsetX = 3 * dpr; x.shadowOffsetY = 11 * dpr; x.fill();
        x.shadowColor = 'rgba(12,22,30,.30)'; x.shadowBlur = 4 * dpr; x.shadowOffsetX = .5 * dpr; x.shadowOffsetY = 1.5 * dpr;
      }
      x.fillStyle = g.up ? c.front : c.back; x.fill();
      x.shadowColor = 'transparent';
      if (g.up && c.tile) fillWith(x, tile(c.tile), .16);
      fillWith(x, texture(), .8);
      x.restore();

      const polys = g.list.map(f => f.poly), b = F.bbox(g.list);
      trace(x, polys);
      const l = x.createLinearGradient(b.x0, b.y0, b.x1, b.y1);
      l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(.55, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.11)');
      x.fillStyle = l; x.fill();
      if (g.folds.length) bevel(x, g, px * rim);

      x.lineJoin = 'round'; x.lineWidth = px;
      x.strokeStyle = g.up ? 'rgba(0,0,0,.24)' : 'rgba(70,45,20,.24)';
      outline(x, g);
      for (const e of g.lines) {
        const [p, q] = e.map(v => G.apply(g.m, v));
        x.strokeStyle = 'rgba(30,15,0,.26)'; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.38)'; x.beginPath(); x.moveTo(p[0] + px, p[1] + px); x.lineTo(q[0] + px, q[1] + px); x.stroke();
      }
    }
  }

  // 접힌 모서리의 두께: 끝은 빛을 받아 밝고, 바로 안쪽은 살짝 어둡다
  function bevel(x, g, px) {
    x.save(); x.clip();
    for (const [p, q] of g.folds) {
      const l = G.dist(p, q), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      const host = g.list.find(f => f.poly.length && G.contains(f.poly, G.mid(p, q), 1e-3)) ?? g.list[0], h = G.centroid(host.poly);
      const s = (h[0] - p[0]) * n[0] + (h[1] - p[1]) * n[1] >= 0 ? 1 : -1, w = 17 * px * s;
      const far = v => [v[0] + n[0] * w, v[1] + n[1] * w];
      const k = x.createLinearGradient(...p, ...far(p));
      k.addColorStop(0, 'rgba(255,255,255,.5)'); k.addColorStop(.16, 'rgba(255,255,255,.2)');
      k.addColorStop(.4, 'rgba(20,10,0,.075)'); k.addColorStop(1, 'rgba(20,10,0,0)');
      x.fillStyle = k; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.lineTo(...far(q)); x.lineTo(...far(p)); x.closePath(); x.fill();
    }
    x.restore();
  }

  // 묶음 안쪽의 이음매는 빼고 바깥 테두리만 긋는다
  function outline(x, g) {
    const joins = g.lines.map(e => e.map(v => G.apply(g.m, v)));
    x.beginPath();
    for (const { poly } of g.list) for (let i = 0; i < poly.length; i++) {
      const p = poly.at(i - 1), q = poly[i], m = G.mid(p, q);
      if (joins.some(j => Math.abs(G.side(p, j)) < 1e-4 && Math.abs(G.side(q, j)) < 1e-4 &&
        G.dist(m, j[0]) + G.dist(m, j[1]) < G.dist(...j) + 1e-4)) continue;
      x.moveTo(...p); x.lineTo(...q);
    }
    x.stroke();
  }

  // 완성한 뒤 얹는 그림: 눈, 코, 줄기
  function decorate(x, decor, paperId, under) {
    const ink = get(paperId).ink ?? '#2a2024';
    for (const d of decor ?? []) {
      if (!!d.under !== under) continue;
      x.fillStyle = d.c ?? ink; x.strokeStyle = d.c ?? ink; x.lineWidth = .011; x.lineCap = x.lineJoin = 'round';
      const [p] = d.pts;
      x.beginPath();
      if (d.k === 'dot') { x.arc(p[0], p[1], d.r, 0, 7); x.fill(); }
      else if (d.k === 'slit') { x.ellipse(p[0], p[1], d.r * .42, d.r, 0, 0, 7); x.fill(); }
      else if (d.k === 'oval') { x.ellipse(p[0], p[1], d.r, d.r * .72, 0, 0, 7); x.fill(); }
      else {
        d.pts.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q));
        if (d.k === 'poly') { x.closePath(); x.fill(); } else x.stroke();
      }
    }
  }

  // 완성작을 보기 좋은 각도로 돌리고 그림의 자리도 맞춘다
  function pose(state, pat) {
    const decor = pat?.decor ?? [], deg = pat?.pose ?? 0;
    if (!deg) return { state, decor };
    const m = G.rotation(deg, F.center(state));
    return { state: F.applyOp(state, { t: 'turn', deg }), decor: decor.map(d => ({ ...d, pts: d.pts.map(p => G.apply(m, p)) })) };
  }
  function extent({ state, decor }) {
    const b = F.bbox(state);
    for (const d of decor ?? []) for (const [x, y] of d.pts) {
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    }
    return b;
  }

  function thumb(pat, w = 116, h = w) {
    const dpr = 2, c = sheet(w * dpr, h * dpr), x = c.getContext('2d');
    const shown = pose(F.run(pat.start, pat.steps.map(s => s.op)), pat), b = extent(shown);
    const s = Math.min(w * .82 / (b.x1 - b.x0), h * .8 / (b.y1 - b.y0), Math.min(w, h) * 1.5) * dpr;
    x.translate(w * dpr / 2, h * dpr / 2); x.scale(s, s); x.translate(-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2);
    decorate(x, shown.decor, pat.paper, true);
    draw(x, shown.state, pat.paper, { px: 1.4 / s, dpr: .8, rim: .55 });
    decorate(x, shown.decor, pat.paper, false);
    return c;
  }

  // 색 고르기 단추에 쓰는 작은 색종이
  function swatch(id, size = 44) {
    const c = sheet(size * 2), x = c.getContext('2d'), s = size * 2;
    let st = F.start({ up: true });
    st = F.applyOp(st, { t: 'fold', line: [[.5, .02], [.02, .5]], grab: [.5, .5], n: 1, dir: 'front' });
    x.translate(s / 2, s / 2); x.scale(s * .8, s * .8);
    draw(x, st, id, { px: 1.4 / s, dpr: .4, rim: .4 });
    return c;
  }

  root.Ori.paper = { colors, get, texture, draw, decorate, pose, extent, thumb, swatch };
})(globalThis);
