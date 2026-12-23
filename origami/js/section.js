// 겹 단면: 종이 위에 선을 하나 놓고, 그 선을 따라 자른 모습을 옆에서 본다. 속에 접혀 들어간 겹과 이번에 움직일 겹이 보인다.
// 앞쪽은 화면을 모르는 셈이고 Node에서 시험한다. 자리 t는 선의 첫 점에서 잰 길이다
(root => {
  const { fold: F, geom: G, solid: D, peek } = root.Ori;
  const EPS = 1e-6;

  // 볼록한 조각을 선으로 자른 구간. 꼭짓점의 부호만 보므로 몇 각형이든 같다
  function chord(poly, line, u) {
    let lo = Infinity, hi = -Infinity; const put = p => { const t = (p[0] - line[0][0]) * u[0] + (p[1] - line[0][1]) * u[1]; lo = Math.min(lo, t); hi = Math.max(hi, t); };
    poly.forEach((q, i) => { const p = poly.at(i - 1), a = G.side(p, line), b = G.side(q, line); if (a * b < 0) put(G.lerp(p, q, a / (a - b))); else { if (!a) put(p); if (!b) put(q); } });
    return hi - lo > EPS ? [lo, hi] : null;
  }
  // 접힌 선 위를 그대로 따라가면 그 겹이 있는지 없는지 정할 수 없다. 눈에 안 띄게 옆으로 비켜 자른다
  function nudge(state, line) {
    const u = G.sub(line[1], line[0]), l = Math.hypot(...u), n = [-u[1] / l, u[0] / l];
    for (const d of [0, 3e-4, -3e-4, 7e-4, -7e-4]) { const at = line.map(p => [p[0] + n[0] * d, p[1] + n[1] * d]); if (!state.some(f => { const s = f.poly.map(p => Math.abs(G.side(p, at)) < 1e-4); return s.some((v, i) => v && s.at(i - 1) && G.dist(f.poly[i], f.poly.at(i - 1)) > 1e-3); })) return at; }
    return line;
  }

  // pieces { i 조각의 번호, up 색면이 위인가, a, b 구간, level 아래에서 몇째 높이 } · joints { p, q 이어진 두 조각, t 자리, fold 접혔는가, side 둥글게 도는 쪽 } · thick 가장 두꺼운 곳의 겹 수
  function cut(state, wish) {
    const out = { line: wish, pieces: [], joints: [], levels: 0, thick: 0, lo: 0, hi: 0 }, len = G.dist(...wish); if (len < 1e-4) return out;
    const line = out.line = nudge(state, wish), u = G.sub(line[1], line[0]).map(v => v / len), seat = new Map();
    state.forEach((f, i) => { const c = chord(f.poly, line, u); if (c) { seat.set(i, out.pieces.length); out.pieces.push({ i, up: f.up, a: c[0], b: c[1], level: 0 }); } });
    if (!out.pieces.length) return out;
    for (const { i, j, e } of D.seams(state)) {
      if (!seat.has(i) || !seat.has(j)) continue;
      const [p, q] = e.map(v => G.apply(state[i].m, v)), a = G.side(p, line), b = G.side(q, line); if (a * b > 0 || Math.abs(a - b) < 1e-9) continue;
      const x = G.lerp(p, q, a / (a - b)), t = (x[0] - line[0][0]) * u[0] + (x[1] - line[0][1]) * u[1], fold = state[i].up !== state[j].up, P = out.pieces[seat.get(i)];
      out.joints.push({ p: seat.get(i), q: seat.get(j), t, fold, side: Math.abs(P.b - t) < Math.abs(P.a - t) ? 1 : -1 });
    }
    stack(out);
    out.lo = Math.min(...out.pieces.map(p => p.a)); out.hi = Math.max(...out.pieces.map(p => p.b));
    out.thick = Math.max(...out.pieces.map(p => out.pieces.filter(q => q.a < p.a + 1e-4 && q.b > p.a + 1e-4).length));
    return out;
  }
  // 높이: 겹쳐 놓인 것 바로 위 칸에 놓는다. 접었다 편 선으로 이어진 조각은 한 장이므로 같은 높이로 묶는다
  function stack(c, tie = true) {
    const { pieces, joints } = c;
    const n = pieces.length, home = pieces.map((_, k) => k), find = k => home[k] === k ? k : home[k] = find(home[k]);
    if (tie) for (const j of joints) if (!j.fold) home[find(j.p)] = find(j.q);
    const over = new Map(), wait = new Map(), roots = [...new Set(pieces.map((_, k) => find(k)))]; for (const r of roots) { over.set(r, new Set()); wait.set(r, 0); }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (Math.min(pieces[a].b, pieces[b].b) - Math.max(pieces[a].a, pieces[b].a) > 1e-5) { const p = find(a), q = find(b); if (p === q) return stack(c, false); if (!over.get(p).has(q)) { over.get(p).add(q); wait.set(q, wait.get(q) + 1); } }
    const level = new Map(roots.map(r => [r, 0])), todo = roots.filter(r => !wait.get(r)); let done = 0;
    while (todo.length) { const r = todo.pop(); done++; for (const q of over.get(r)) { level.set(q, Math.max(level.get(q), level.get(r) + 1)); wait.set(q, wait.get(q) - 1); if (!wait.get(q)) todo.push(q); } }
    if (done < roots.length) return stack(c, false);        // 한 장이 다른 겹의 위와 아래에 다 놓인 때는 조각마다 따로 쌓는다
    pieces.forEach((p, k) => { p.level = level.get(find(k)); });
    c.levels = Math.max(...level.values()) + 1;
  }

  // 단면에서 움직이는 부분. polys는 peek.moved가 준 조각들이다
  function reds(c, polys) {
    const len = G.dist(...c.line), u = G.sub(c.line[1], c.line[0]).map(v => v / len), seat = new Map(c.pieces.map((p, k) => [p.i, k])), out = [];
    for (const { i, poly } of polys) { const k = seat.get(i), r = k === undefined ? null : chord(poly, c.line, u); if (r) out.push({ k, a: Math.max(r[0], c.pieces[k].a), b: Math.min(r[1], c.pieces[k].b) }); }
    return out;
  }

  // 처음에 놓아 줄 선. 움직이는 쪽을 가로지르는 선 가운데 움직이는 겹이 많이 보이는 것을 고르고, 빨간 점 바로 위는 피한다
  function propose(state, op) {
    const b = F.bbox(state), size = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], { from, to } = op ? peek.moved(state, op) : { from: [], to: [] };
    const across = (p, d) => { const l = Math.hypot(...d), v = d.map(x => x / l), k = (mid[0] - p[0]) * v[0] + (mid[1] - p[1]) * v[1], c = [p[0] + v[0] * k, p[1] + v[1] * k], h = size * .5; return [[c[0] - v[0] * h, c[1] - v[1] * h], [c[0] + v[0] * h, c[1] + v[1] * h]]; };
    const best = (list, rate) => list.map(l => [rate(l), l]).reduce((a, q) => q[0] > a[0] + 1e-9 ? q : a)[1], face = l => l[0][0] > l[1][0] + 1e-6 ? [l[1], l[0]] : l;       // 왼쪽 끝이 첫 점
    if (!from.length) { const list = []; for (const k of [.5, .42, .58, .3, .7, .18, .82]) list.push(across([mid[0], b.y0 + (b.y1 - b.y0) * k], [1, 0]), across([b.x0 + (b.x1 - b.x0) * k, mid[1]], [0, 1])); return face(best(list, l => cut(state, l).levels)); }
    const heart = polys => { let x = 0, y = 0, w = 0; for (const { poly } of polys) { const a = G.area(poly), c = G.centroid(poly); x += c[0] * a; y += c[1] * a; w += a; } return [x / w, y / w]; }, a = heart(from), z = heart(to);
    // 두 방향으로 찾는다: 접는 선과 직각인 쪽, 그리고 길쭉한 끝에서 접는 선 가운데로 가는 쪽
    const on = op.line ? from.flatMap(q => q.poly.filter(p => Math.abs(G.side(p, op.line)) < 1e-4)) : [], stem = on.length ? on.reduce((m, p) => [m[0] + p[0] / on.length, m[1] + p[1] / on.length], [0, 0]) : a;
    const ways = [op.line && [op.line[0][1] - op.line[1][1], op.line[1][0] - op.line[0][0]], op.grab && G.sub(stem, op.grab), G.sub(z, a)].filter(d => d && Math.hypot(...d) > 1e-3), pts = from.flatMap(q => q.poly), list = [];
    for (const d of ways.length ? ways.slice(0, 2) : [[1, 0]]) {
      const l = Math.hypot(...d), n = [-d[1] / l, d[0] / l], off = p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1], lo = Math.min(...pts.map(off)), hi = Math.max(...pts.map(off)), dot = op.grab ? off(op.grab) : 0;
      for (let k = 1; k < 16; k++) { const v = lo + (hi - lo) * k / 16; list.push({ line: across([a[0] + n[0] * v, a[1] + n[1] * v], d), away: Math.abs(v - dot) / Math.max(hi - lo, 1e-6) }); }
    }
    const rate = ({ line, away }) => {
      const c = cut(state, line), r = reds(c, from); if (!r.length) return 0;
      const wide = Math.max(...r.map(q => q.b - q.a)), hot = new Set(r.map(q => q.k)), both = r.some(q => q.b - q.a < c.pieces[q.k].b - c.pieces[q.k].a - 1e-4) || c.joints.some(j => hot.has(j.p) !== hot.has(j.q));      // both: 움직이는 쪽과 남는 쪽이 한 겹에 함께 보인다
      return 100 + both * 40 + r.length * 2 + Math.min(c.levels, 12) * .5 + Math.min(1, wide / size * 6) * 6 + Math.min(.25, away) * 60;
    };
    return face(list.map(q => [rate(q), q.line]).reduce((m, q) => q[0] > m[0] + 1e-9 ? q : m)[1]);
  }

  // ── 화면의 자리. 손잡이 셋: 양 끝(가, 나)과 가운데. 책상 안에 두고, 가리면 안 되는 점(dots)에서 떨어뜨린다.
  // held는 손으로 놓은 뒤의 가운데 손잡이 자리(0~1). 끄는 동안 손잡이가 손가락에서 달아나지 않게 그대로 둔다
  const INSET = 25, ROOM = 47;
  function pins({ W, H }, [p, q], dots, held = null) {
    const l = G.dist(p, q) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], into = v => [Math.max(INSET, Math.min(W - INSET, v[0])), Math.max(INSET, Math.min(H - INSET, v[1]))];
    let lo = 0, hi = l; for (const [k, m] of [[0, W], [1, H]]) if (Math.abs(u[k]) > 1e-6) { const a = (INSET - p[k]) / u[k], b = (m - INSET - p[k]) / u[k]; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
    const on = t => into([p[0] + u[0] * t, p[1] + u[1] * t]); if (held != null) { const a = on(lo), b = on(hi); return [a, b, G.lerp(a, b, held)]; }
    // 짧은 선은 책상이 허락하는 만큼 늘여서 손잡이 셋이 들어갈 자리를 만든다
    if (hi - lo < ROOM * 2.4) { const more = (ROOM * 2.4 - hi + lo) / 2; lo -= more; hi += more; for (const [k, m] of [[0, W], [1, H]]) if (Math.abs(u[k]) > 1e-6) { const a = (INSET - p[k]) / u[k], b = (m - INSET - p[k]) / u[k], x = Math.min(a, b), y = Math.max(a, b); if (lo < x) { hi = Math.min(y, hi + x - lo); lo = x; } if (hi > y) { lo = Math.max(x, lo - hi + y); hi = y; } } }
    const clear = v => Math.min(FREE, ...dots.map(d => G.dist(v, d))), pick = l => l.reduce((a, v) => clear(v) > clear(a) + 1 ? v : a), slack = Math.max(0, hi - lo - ROOM * 2.4) / 2, steps = [0, .25, .5, .75, 1].map(k => k * Math.min(slack, 90));
    const a = pick(steps.map(v => on(lo + v))), b = pick(steps.map(v => on(hi - v))), len = G.dist(a, b), room = Math.min(.5, ROOM / len);
    return [a, b, pick([.5, .42, .58, .34, .66, .26, .74, .18, .82].filter(k => k >= room && k <= 1 - room).concat(.5).map(k => G.lerp(a, b, k)))];
  }
  const FREE = 52;
  // 자르는 선은 빨간 점과 화살표 끝 둘레에서 끊어 그린다
  function gaps([a, b], dots, r = 25) {
    const l = G.dist(a, b) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let out = [[0, l]];
    for (const d of dots) { const t = (d[0] - a[0]) * u[0] + (d[1] - a[1]) * u[1], off = Math.abs((d[0] - a[0]) * u[1] - (d[1] - a[1]) * u[0]); if (off >= r) continue; const h = Math.sqrt(r * r - off * off); out = out.flatMap(([s, e]) => [[s, Math.min(e, t - h)], [Math.max(s, t + h), e]].filter(([x, y]) => y - x > 2)); }
    return out.map(q => q.map(t => [a[0] + u[0] * t, a[1] + u[1] * t]));
  }

  // 단면 창의 자리. 손잡이까지 모두 피할 수 있으면 피하고, 좁아서 안 되면 빨간 점과 화살표 끝만은 꼭 피한다(가려진 손잡이는 창 위로 올라온다)
  function seat({ W, H }, dots, pins, opt = {}) {
    const tight = W < 620 || H < 330, sizes = (tight ? [[W - 16, 176], [W - 74, 176], [300, 176], [250, 176], [234, 166], [234, 140], [186, 150], [150, 140]] : [[360, 214], [310, 200], [270, 190]]).filter(([w]) => w <= 460), ends = dots.length ? dots : [[-999, -999], [-999, -999]];
    for (const list of [pins, pins.slice(0, 2), []]) { const r = peek.place({ W, H }, sizes, { ...opt, points: [...ends, ...list], strict: list.length > 0 }); if (r) return r; }
    return peek.place({ W, H }, sizes, { ...opt, points: ends, strict: true, far: [21, 16] });        // 아주 좁은 화면: 점이 다 보이는 만큼만 비켜 선다
  }

  // ── 그림
  // 층마다의 높이(위에서 잰 화면 자리). 아주 두꺼우면 움직이지 않는 층을 촘촘하게 놓는다
  function heights(levels, red, h, most = 17) {
    const w = Array.from({ length: Math.max(0, levels - 1) }, (_, i) => levels > 24 && !red.has(i) && !red.has(i + 1) ? 1 : levels > 24 ? 2.2 : 1), all = w.reduce((a, b) => a + b, 0) || 1, step = Math.min(most, h / all), out = [(h + all * step * (levels > 1)) / 2];
    for (const v of w) out.push(out.at(-1) - v * step);
    return out;
  }
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : d;
  const reddish = c => { const [r, g, b] = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return r > 150 && r - Math.max(g, b) > 70; };
  const RED = ['#d5301b', '#f7b9ab'], INK = 'rgba(24,40,44,.62)', PLAIN = ['#5f8791', '#fffdf4'];
  // red는 reds가 준 목록, mark는 접는 선이 지나는 자리 { t, c }, span은 가로로 담을 범위
  function svg(c, { w = 320, h = 140, front, back, red = [], mark = null, span = [c.lo, c.hi], label = '' } = {}) {
    const PAD = 36, TOP = 11, k = Math.min(1800, (w - PAD * 2) / Math.max(1e-3, span[1] - span[0])), X = t => w / 2 + (t - (span[0] + span[1]) / 2) * k, f = v => v.toFixed(1);
    const hot = new Set(red.map(r => c.pieces[r.k].level)), ys = heights(c.levels, hot, h - TOP * 2), Y = q => TOP + ys[c.pieces[q].level], pitch = c.levels > 1 ? Math.min(...ys.slice(1).map((v, i) => ys[i] - v)) : 17, two = pitch >= 6.4, W = two ? Math.min(8, pitch * .62) : Math.max(1.3, pitch * .5), rim = two ? 1.6 : 0;
    // 종이가 빨가면 움직이는 겹과 헷갈리므로 가만히 있는 겹은 다른 색으로 그린다
    const sides = [hex(front, PLAIN[0]), hex(back, PLAIN[1])], still = sides.some(reddish) ? PLAIN : sides, tone = (isRed, up) => (isRed ? RED : still)[up ? 0 : 1], thin = isRed => isRed ? RED[0] : '#5b7379';
    // 접힌 모서리는 제자리(t)에서 멈춘다. 같은 자리에서 여러 겹이 돌면 안쪽 겹이 그만큼 먼저 돌아 겹치지 않는다
    const turn = new Map(), long = q => (c.pieces[q].b - c.pieces[q].a) * k, size = j => 2 + Math.abs(Y(j.p) - Y(j.q)) * .34, key = j => `${j.side}:${Math.round(j.t * 500)}`, trim = {};
    for (const j of c.joints) if (j.fold) { const g = turn.get(key(j)) ?? { r: 0, room: 34 }; g.r = Math.max(g.r, size(j)); g.room = Math.min(g.room, long(j.p) * .45, long(j.q) * .45); turn.set(key(j), g); }
    for (const j of c.joints) if (j.fold) { const g = turn.get(key(j)), r = Math.min(g.r, g.room); for (const q of [j.p, j.q]) trim[q + (j.side > 0 ? 'b' : 'a')] = r; }
    const left = q => X(c.pieces[q].a) + (trim[q + 'a'] ?? 0), right = q => X(c.pieces[q].b) - (trim[q + 'b'] ?? 0), edge = [], fill = [], stroke = (d, color, width, more = '') => `<path d="${d}" stroke="${color}" stroke-width="${f(width)}"${more}/>`;
    const inRed = (q, t) => red.some(r => r.k === q && t > r.a - 1e-4 && t < r.b + 1e-4);
    const layer = (q, a, b, isRed) => { if (b <= a) return ''; const y = Y(q), { up } = c.pieces[q], d = v => `M${f(a)} ${f(y + v)}H${f(b)}`; return two ? stroke(d(-W / 4), tone(isRed, up), W / 2 + .2) + stroke(d(W / 4), tone(isRed, !up), W / 2) : stroke(d(0), thin(isRed), W); };
    c.pieces.forEach((p, q) => {
      const a = left(q), b = right(q); edge.push(stroke(`M${f(a - .8)} ${f(Y(q))}H${f(b + .8)}`, INK, W + rim, ' data-piece=""')); fill.push(layer(q, a, b, false));
      for (const r of red) if (r.k === q) fill.push(layer(q, Math.max(a, X(r.a)), Math.min(b, X(r.b)), true));
    });
    for (const j of c.joints) {
      const [p, q] = Y(j.p) < Y(j.q) ? [j.p, j.q] : [j.q, j.p], a = Y(p), b = Y(q), hotJoint = inRed(p, j.t) && inRed(q, j.t);
      if (!j.fold) {                                               // 접었다 편 자리: 높이가 다를 때만 비스듬히 잇는다
        const x = X(j.t), s = c.pieces[p].b - j.t < .5e-3 ? 1 : -1, d = `M${f(x - 4 * s)} ${f(a)}C${f(x)} ${f(a)} ${f(x)} ${f(b)} ${f(x + 4 * s)} ${f(b)}`, bent = b - a > .5;
        edge.push(bent ? stroke(d, INK, W + rim, ' data-joint=""') : '<path data-joint="" d=""/>'); if (bent) fill.push(stroke(d, two ? tone(hotJoint, c.pieces[p].up) : thin(hotJoint), W)); continue;
      }
      const g = turn.get(key(j)), fit = Math.min(1, g.room / g.r), r = size(j) * fit, x = X(j.t) - j.side * g.r * fit, bow = (v, rr) => `M${f(x)} ${f(a + v)}C${f(x + j.side * rr * 1.33)} ${f(a + v)} ${f(x + j.side * rr * 1.33)} ${f(b - v)} ${f(x)} ${f(b - v)}`, up = c.pieces[p].up;
      edge.push(stroke(bow(0, r), INK, W + rim, ' data-joint=""')); fill.push(two ? stroke(bow(-W / 4, r + W / 4), tone(hotJoint, up), W / 2 + .2) + stroke(bow(W / 4, Math.max(.6, r - W / 4)), tone(hotJoint, !up), W / 2) : stroke(bow(0, r), thin(hotJoint), W));
    }
    const line = mark && mark.t > span[0] && mark.t < span[1] ? `<path d="M${f(X(mark.t))} 3V${h - 3}" stroke="${hex(mark.c, '#1f56b5')}" stroke-width="2" stroke-dasharray="7 5"/>` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${label.replace(/[<>&"]/g, '')}">${two ? edge.join('') : edge.join('').replace(/stroke="[^"]*"/g, 'stroke="none"')}${fill.join('')}${line}</svg>`;
  }

  root.Ori.section = { cut, reds, propose, pins, gaps, seat, heights, svg };
  if (!root.Ori.app) return;

  // ── 여기부터 화면
  const { app, ui, guide, marks: M, paper: P } = root.Ori, { $, el, button, icon } = ui, { S } = app, desk = $('desk');
  ui.addIcon('cut', 'M4 6h12.500a3 3 0 0 1 0 6h-9a3 3 0 0 0 0 6H20'); ui.addIcon('move', 'M12 4v16M4 12h16M9.500 6.500L12 4l2.500 2.500M9.500 17.500L12 20l2.500-2.500M6.500 9.500L4 12l2.500 2.500M17.500 9.500L20 12l-2.500 2.500');

  // 책상 위의 자르는 선과 손잡이 셋: 가와 나는 양 끝, 가운데는 선 전체를 옮긴다. 선 둘레는 종이를 접는 손을 막지 않는다
  const knob = (k, name, face) => el('button', { type: 'button', className: `knob k${k}`, 'aria-label': `자르는 선의 ${name}. 끌거나 방향키로 옮겨요.` }, face);
  const knobs = [knob(0, '가 쪽 끝', '가'), knob(1, '나 쪽 끝', '나'), knob(2, '가운데', icon('move'))], wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  wire.innerHTML = '<path/><path/>'; wire.setAttribute('aria-hidden', 'true');
  const knife = el('div', { id: 'knife', hidden: true, data: { airy: '1' } }, wire, ...knobs);
  const thick = el('small'), say = el('p', { role: 'status' }), sheet = el('div', { className: 'sheet' }), flip = button('접은 뒤', () => { now.after = !now.after; draw(); }, { 'aria-pressed': false });
  const shut = button('', () => { close(); btn.focus({ preventScroll: true }); }, { 'aria-label': '겹 단면 닫기' }); shut.append(icon('shut'));
  const card = el('div', { id: 'cutbox', hidden: true, role: 'group', 'aria-label': '겹 단면' }, el('div', { className: 'bar' }, el('strong', { textContent: '겹 단면' }), thick, flip, shut), sheet, say);
  desk.append(knife, card);
  const btn = ui.side.add({ id: 'cutbtn', icon: 'cut', label: '겹 단면', when: ready, onclick: () => now.open ? close() : open() });

  const now = { open: false, state: null, op: null, line: null, held: false, after: false, at: null, ends: null };
  let raf = 0, calm = 0, seen = '', back = false;
  function ready() { return S.view === 'desk' && app.cur().length > 1; }
  // 화살표를 감추고 외워서 접을 때는 움직일 겹을 알려 주지 않는다
  const op = () => S.look.arrows && app.step()?.op.line ? app.step().op : null, narrow = () => desk.clientWidth < 620 || desk.clientHeight < 330;

  function open() { back = peek.shown && narrow(); if (back) peek.close(); now.open = true; now.state = null; sync(); }
  function close() { now.open = false; sync(); if (back) { back = false; peek.open(); } }
  function sync() {
    const live = now.open && ready(); btn.setAttribute('aria-pressed', live); knife.hidden = card.hidden = !live; if (!live) { now.state = null; cancelAnimationFrame(raf); raf = 0; return; }
    const state = app.cur(), o = op(); if (state === now.state && o === now.op) { if (S.paper !== now.paper) draw(); return; }
    // 자유롭게 접을 때 손으로 놓은 선은 그대로 두고, 따라 접을 때는 단계마다 알맞은 자리로 옮긴다
    if (!now.line || !now.held || o) { now.line = propose(state, o); now.held = false; }
    Object.assign(now, { state, op: o, after: false, at: null }); seen = ''; draw(); hang(peek.soon()); lay(peek.soon()); raf ||= requestAnimationFrame(follow);
  }

  // ── 자르는 선의 자리
  const box = () => ({ W: desk.clientWidth, H: desk.clientHeight }), marksAt = map => now.op ? [now.op.grab, guide.target(now.op)].map(map.to) : [];
  function hang(map) {
    const { W, H } = box(), e = now.ends = pins({ W, H }, now.line.map(map.to), marksAt(map), now.held ? now.mid : null), d = gaps(e.slice(0, 2), marksAt(map)).map(([a, b]) => `M${a.join(' ')}L${b.join(' ')}`).join('') || 'M0 0'; wire.setAttribute('viewBox', `0 0 ${W} ${H}`); for (const w of wire.children) w.setAttribute('d', d);
    knobs.forEach((k, i) => { k.style.left = `${e[i][0]}px`; k.style.top = `${e[i][1]}px`; });
  }
  // 종이가 다가오거나 물러나면 선도 함께 움직인다. 움직임이 멎으면 창이 무엇을 가리지 않는지 다시 본다
  function follow() {
    raf = requestAnimationFrame(follow); if (document.hidden || app.board.moving()) return;
    const map = peek.live(), key = [...map.to([0, 0]), ...map.to([1, 0]), desk.clientWidth, desk.clientHeight].map(v => v.toFixed(1)).join();
    if (key !== seen) { seen = key; calm = 0; hang(map); } else if (++calm === 12 || calm % 40 === 0) check(map);
  }
  function lay(map) {
    const dots = marksAt(map), near = peek.around(map), r = now.at = seat(box(), dots, now.ends, { soft: [...near.soft, ...[.1, .2, .3, .4, .5, .6, .7, .8, .9].map(k => G.lerp(now.ends[0], now.ends[1], k))], cover: near.cover, walls: peek.walls(card), was: now.at });
    card.style.visibility = r ? '' : 'hidden'; if (!r) return; Object.assign(card.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` }); card.classList.toggle('slim', r.w < 230); draw();
  }
  function check(map) { const r = now.at; if (now.drag) return; if (!r || marksAt(map).some((p, i) => peek.gap(r, p) < (i ? 18 : 30)) || peek.walls(card).some(o => peek.hits(r, o, 0)) || r.x + r.w > desk.clientWidth || r.y + r.h > desk.clientHeight) { now.at = null; lay(map); } }

  // ── 단면 그림
  function draw() {
    if (!now.state) return; now.paper = S.paper;
    const m = now.op ? peek.moved(now.state, now.op) : null, before = cut(now.state, now.line), later = m?.from.length && now.op.t !== 'crease' ? cut(m.next, now.line) : null, after = now.after && !!later, c = after ? later : before, red = m ? reds(c, after ? m.to : m.from) : [];
    const both = [before, later].filter(q => q?.pieces.length), span = both.length ? [Math.min(...both.map(q => q.lo)), Math.max(...both.map(q => q.hi))] : [0, 1], cross = now.op && !after ? G.cross(c.line, now.op.line) : null, len = G.dist(...c.line);
    const mark = cross && { t: ((cross[0] - c.line[0][0]) * (c.line[1][0] - c.line[0][0]) + (cross[1] - c.line[0][1]) * (c.line[1][1] - c.line[0][1])) / len, c: M.sign(now.op).c }, n = new Set(red.map(r => r.k)).size, w = (now.at?.w ?? 300) - 12, h = (now.at?.h ?? 176) - 46 - 30, kind = P.colors[S.paper] ?? {};
    thick.textContent = c.thick ? `${c.thick}겹` : ''; flip.hidden = !later; flip.setAttribute('aria-pressed', after);
    say.textContent = !c.pieces.length ? '종이를 지나게 옮겨 보세요.' : !now.op ? '손잡이를 끌어 옮겨 보세요.' : !n ? '이 선에는 움직일 겹이 없어요.' : after ? '빨간 겹이 이렇게 놓여요.' : `빨간 ${n}겹이 움직여요.`;
    sheet.innerHTML = svg(c, { w, h, front: kind.front, back: kind.back, red, mark, span, label: `가에서 나까지 자른 모습. 가장 두꺼운 곳은 ${c.thick}겹${n ? `, 움직이는 것은 ${n}겹` : ''}` });
  }

  // ── 손잡이
  knobs.forEach((k, i) => {
    let grip = null;
    const take = () => { const map = peek.live(); now.mid = G.dist(now.ends[0], now.ends[2]) / (G.dist(now.ends[0], now.ends[1]) || 1); now.line = now.ends.slice(0, 2).map(map.from); now.held = true; return map; };
    const shift = (map, ends, d) => { const { W, H } = box(), hold = (v, k, m) => Math.max(INSET - Math.min(ends[0][k], ends[1][k]), Math.min(m - INSET - Math.max(ends[0][k], ends[1][k]), v)), lim = p => [Math.max(INSET, Math.min(W - INSET, p[0])), Math.max(INSET, Math.min(H - INSET, p[1]))], go = [hold(d[0], 0, W), hold(d[1], 1, H)];
      const next = i === 2 ? ends.map(p => [p[0] + go[0], p[1] + go[1]]) : ends.map((p, j) => j === i ? lim([p[0] + d[0], p[1] + d[1]]) : p); if (G.dist(...next) < ROOM * 2.1) return; now.line = next.map(map.from); hang(map); draw(); };
    k.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); k.focus({ preventScroll: true }); const map = take(); grip = { map, x: e.clientX, y: e.clientY, ends: now.ends.slice(0, 2) }; now.drag = true; try { k.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } });
    k.addEventListener('pointermove', e => { if (grip) shift(grip.map, grip.ends, [e.clientX - grip.x, e.clientY - grip.y]); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) k.addEventListener(t, () => { if (!grip) return; grip = null; now.drag = false; });
    k.addEventListener('keydown', e => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!d) return; e.preventDefault(); shift(take(), now.ends.slice(0, 2), d); });
  });
  for (const e of [card, knife]) e.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.stopPropagation(); close(); btn.focus({ preventScroll: true }); });
  // 좁은 화면에서는 두 창을 함께 띄우지 않는다
  $('peekbtn')?.addEventListener('click', () => { if (now.open && peek.shown && narrow()) { back = false; close(); } });
  new ResizeObserver(() => { if (now.open && !card.hidden) { now.at = null; hang(peek.live()); lay(peek.live()); } }).observe(desk);
  app.listen(what => { if (what === 'open') now.held = false; if (what === 'changed' || what === 'view') sync(); });
  Object.assign(root.Ori.section, { open, close }); Object.defineProperty(root.Ori.section, 'shown', { get: () => !card.hidden });
})(globalThis);
