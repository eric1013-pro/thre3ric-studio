// 따라 접기 판정: 손으로 접은 것이 도안의 단계와 같은지 보고, 틀리면 까닭을 고른다. 화면을 모르는 셈만 둔다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const LAND = .07, NEAR = .03;   // 접힌 자리와 잡은 점이 이만큼까지 어긋나도 맞게 접은 것으로 본다

  const target = op => G.reflect(op.grab, op.line);
  const same = (a, b) => a.size === b.size && [...a].every(i => b.has(i));

  // 도안의 선에서 움직여야 하는 겹
  const wanted = (state, op) => F.pick(F.options(state, op.line, op.grab, op.dir), op.n)?.set;

  // 한 선으로 접는 옛 접기는 겹과 자리를 여기서 견주고, 여러 선이 함께 접히는 새 접기는 엔진에 묻는다
  const plain = op => op.t === 'fold' || op.t === 'crease';
  // 선만 내는 단계는 어느 쪽에서 접어도 결과가 같다. 나머지는 도안과 같은 쪽을 잡아야 한다
  const across = (op, user) => op.t !== 'crease' && G.side(op.grab, op.line) * G.side(user.grab, op.line) <= 0;

  function sameLayers(state, op, user) {
    if (across(op, user)) return false;
    if (!plain(op)) { const a = F.moving(state, op), b = F.moving(state, { ...op, grab: user.grab }); return a.length > 0 && a.join() === b.join(); }
    // 선만 낼 때는 선이 지나가는 겹만 같으면 된다. 선 바깥에 통째로 놓인 겹은 쪽마다 다르다
    const cut = set => op.t === 'fold' ? set : new Set([...set].filter(i => { const d = state[i].poly.map(p => G.side(p, op.line)); return Math.min(...d) < -1e-6 && Math.max(...d) > 1e-6; }));
    const w = wanted(state, op);
    return !!w && F.options(state, op.line, user.grab, op.dir).some(o => same(cut(o.set), cut(w)));
  }

  function sameLanding(state, op, user) {
    // 가늘고 긴 조각은 잡은 점이 거의 맞아도 먼 끝이 크게 벌어지므로, 잡은 점이 제자리에 닿으면 맞는 것으로 본다
    if (G.dist(G.reflect(op.grab, user.line), target(op)) < NEAR) return true;
    // 여러 선이 함께 접히는 접기에서는 먼 끝이 한 선으로 움직이지 않으므로 여기서 더 견주지 않는다
    if (!plain(op)) return false;
    const s = Math.sign(G.side(op.grab, op.line));
    for (const i of wanted(state, op) ?? []) for (const p of state[i].poly) {
      if (G.side(p, op.line) * s <= 0) continue;
      if (G.dist(G.reflect(p, op.line), G.reflect(p, user.line)) > LAND) return false;
    }
    return true;
  }

  // 지금 접어도 되는 단계들: 현재 단계와, 순서를 바꿔도 되는 같은 묶음의 단계
  function open(steps, index) {
    const out = [index], g = steps[index]?.group;
    for (let j = index + 1; g && steps[j]?.group === g; j++) out.push(j);
    return out;
  }

  function match(state, steps, index, user) {
    for (const j of open(steps, index)) {
      const op = steps[j].op;
      if (op.t !== user.t) continue;
      if (!op.line) return j;
      if (op.dir === user.dir && sameLayers(state, op, user) && (sameLanding(state, op, user) || (!plain(op) && F.same(state, op, user)))) return j;
    }
    return -1;
  }

  // 틀렸을 때 알려줄 이유: 잡은 곳이 다른가, 접는 선이 다른가
  const reason = (state, step, user) => sameLayers(state, step.op, user) ? 'line' : 'grab';

  // ── 틀린 까닭
  const GRIP = 46, SIDE = 42, PULL = 42;      // 화면 픽셀: 점을 잡았다고 보는 거리, 옆으로 벗어났다고 보는 거리, 끝에서 달라붙는 거리
  const SAY = {
    far: '빨간 점을 잡아 주세요.', head: '화살표가 시작하는 빨간 점부터 끌어 주세요.',
    opposite: '반대쪽이에요. 화살표가 가리키는 쪽으로 끌어 주세요.', short: '조금 더 가야 해요. 화살표 끝까지 끌어 주세요.',
    over: '조금 지나쳤어요. 화살표 끝에서 놓아 주세요.', side: '옆으로 벗어났어요. 화살표 끝의 동그라미에 놓아 주세요.',
    flip: '이번에는 아래의 뒤집기 단추를 누르세요.', turn: '이번에는 아래의 돌리기 단추를 누르세요.',
    tap: '빨간 점을 누른 채로 화살표를 따라 끄세요.', pan: '종이를 옮겼어요. 접으려면 빨간 점을 잡으세요.', thick: '종이가 너무 두꺼워 이 단계를 접지 못했어요.',
    other: '지금은 접을 차례가 아니에요. 단추를 살펴보세요.', button: '지금은 그 단추를 누를 차례가 아니에요.',
    grab: '여기를 접을 차례가 아니에요. 다른 곳을 접어 보세요.', line: '접는 자리가 조금 달라요. 다시 맞춰 보세요.', dir: '접는 방향이 달라요. 방향 단추를 살펴보세요.',
    kind: '여기서는 다른 접기를 해요. 새 접기는 + 단추 안에 있어요.', swap: '여기서는 다른 접기를 해요. 접는 방법을 바꿔 보세요.'
  };
  // 끈 자취(from에서 to까지)와 화살표만 견준다. px는 화면 1픽셀의 종이 길이
  function judge(ops, { from, to }, px) {
    const folds = ops.filter(o => o.line), close = p => G.dist(from, p) <= GRIP * px;
    if (!folds.length) return ops[0]?.t === 'turn' ? 'turn' : 'flip';
    const near = folds.filter(o => close(o.grab));
    if (!near.length) return folds.some(o => close(target(o))) ? 'head' : 'far';
    const way = G.sub(to, from).map(v => v / px);
    const { l, along, side } = near.map(o => {
      const d = G.sub(target(o), o.grab).map(v => v / px), l = Math.hypot(...d), along = (way[0] * d[0] + way[1] * d[1]) / l, side = Math.abs(way[0] * d[1] - way[1] * d[0]) / l;
      return { l, along, side, off: Math.hypot(along - l, side) };
    }).reduce((a, b) => b.off < a.off ? b : a);
    if (side > SIDE && (side > Math.abs(along) * 1.2 || side > Math.abs(along - l))) return 'side';
    return along < 0 ? 'opposite' : along < l * .9 ? 'short' : along > l * 1.1 ? 'over' : 'side';
  }
  // ── 여러 선이 함께 접히는 접기는 화살표를 따라 당긴 만큼 접힌다
  // 손가락이 at에 있을 때 접힌 정도 k(0~1)와, 지금 놓아도 되는가(ok). 옆으로 크게 벗어나면 접지 않는다
  const ENOUGH = .65, WIDE = .45;
  function pull(op, at, px) {
    const d = G.sub(target(op), op.grab), l = Math.hypot(...d) || 1e-9, v = G.sub(at, op.grab), along = (v[0] * d[0] + v[1] * d[1]) / l, side = Math.abs(v[0] * d[1] - v[1] * d[0]) / l;
    const near = Math.hypot(along - l, side) < reach(l / px) * px, k = along > l - 1e-9 ? 1 : Math.max(0, along / l);
    return { k, ok: near || (along >= l * ENOUGH && along < l * 1.6 && side < Math.max(SIDE * px, l * WIDE)) };
  }
  // 자유 접기에서 갈 수 있는 자리들(marks) 가운데 손가락이 향하는 곳. 그쪽에 자리가 없으면 null. was는 앞서 고른 자리로, 비슷하면 그대로 둔다
  function lead(marks, at, px, was = null) {
    let best = null;
    for (const m of marks) {
      if (!m.op) continue; const to = target(m.op), d = G.sub(to, m.op.grab), l = Math.hypot(...d) || 1e-9, v = G.sub(at, m.op.grab), along = (v[0] * d[0] + v[1] * d[1]) / l, side = Math.abs(v[0] * d[1] - v[1] * d[0]) / l;
      if (along <= 0 || side > Math.max(SIDE * px * .5, along * .8)) continue;
      const far = G.dist(to, at) * (m === was ? .8 : 1); if (!best || far < best.far) best = { m, far, went: along / l };
    }
    if (!best) return null; const p = pull(best.m.op, at, px);
    return { m: best.m, ...p, why: p.ok ? null : best.went < ENOUGH ? 'short' : best.went < 1.6 ? 'side' : 'over' };
  }
  // 자유 접기에서 향하는 자리(lead)의 접기를 쓸 것인가. 쓰지 않으면 null이고, 손가락 자리에서 접힌 것(op)을 그대로 둔다.
  // 눌러 접기나 가라앉혀 접기는 어디에 놓아도 뜻이 있지만, 꽃잎은 끝까지 가야 꽃잎이다. 덜 갔다고 어중간하게 접지 않는다.
  // 도안을 따라 접거나 외워서 접을 때(guided)는 끼어들지 않는다
  const settle = ({ t, guided, lead, op }) => guided || !lead || (op && !(t === 'petal' && lead.ok)) ? null : { ...lead, op: lead.ok ? lead.m.op : null };
  // 단추를 놓는 여러 방법(네모들의 목록) 가운데 점을 가장 덜 덮는 첫째 것의 번호
  function clearest(ways, pts, M = 20) {
    const hits = ways.map(l => l.reduce((n, r) => n + pts.filter(([x, y]) => x > r.left - M && x < r.right + M && y > r.top - M && y < r.bottom + M).length, 0)); return hits.indexOf(Math.min(...hits));
  }
  // 접힌 정도 k를 그림의 순간 t로 바꾸는 함수. 종이 끝이 들려 돌아가므로 t만큼 접어도 끝은 다른 데 있다. 끝의 자리를 재어 두고 거꾸로 찾는다
  function track(state, op) {
    const to = target(op), d = G.sub(to, op.grab), l2 = d[0] ** 2 + d[1] ** 2 || 1e-9, N = 24, list = [[0, 0]], glance = root.Ori.solid?.glance;
    const src = state.flatMap((f, i) => f.poly.map((p, k) => G.dist(p, op.grab) < 2e-3 ? f.src[k] : null)).filter(Boolean), of = q => src.some(s => G.dist(s, q) < 1e-6);
    if (glance && src.length) for (let i = 1; i < N; i++) {
      // 잡은 끝에는 가만히 있는 겹의 꼭짓점도 놓여 있다. 가장 멀리 간 것이 움직이는 끝이다
      let a = 0; for (const f of glance(state, op, i / N)) f.src.forEach((q, k) => { if (of(q)) a = Math.max(a, ((f.poly[k][0] - op.grab[0]) * d[0] + (f.poly[k][1] - op.grab[1]) * d[1]) / l2); });
      if (a > list.at(-1)[1] + 1e-4 && a < 1) list.push([i / N, a]);
    }
    if (list.length < 4) return k => Math.acos(1 - 2 * k) / Math.PI;
    list.push([1, 1]);
    return k => { const j = Math.max(1, list.findIndex(q => q[1] >= k)), [a, b] = [list[j - 1], list[j]]; return k >= 1 ? 1 : a[0] + (b[0] - a[0]) * (k - a[1]) / (b[1] - a[1]); };
  }
  // 자유 접기에서 접히지 않은 까닭(F.why의 이름마다)과, 고른 접기를 할 곳이 없을 때의 말
  const WHY = {
    miss: '접는 선이 종이에 닿지 않아요. 더 멀리 끌어 보세요.', edge: '접힌 모서리가 없는 곳이에요. 밝은 점을 잡으세요.', hinge: '돌아갈 축이 없는 쪽이에요. 다른 쪽으로 끌어 보세요.',
    layers: '겹이 모자라요. 두 겹이 이어진 끝을 잡으세요.', shape: '이쪽으로는 모양이 맞지 않아요. 조금 옮겨 보세요.', through: '종이가 종이에 걸려요. 다른 쪽으로 접어 보세요.', thick: '종이가 너무 두꺼워 더는 접을 수 없어요.'
  };
  // 갈 곳(동그라미)이 있는데 거기까지 가지 않았거나 다른 쪽으로 끌었을 때
  const GOAL = { short: '조금 더 가야 해요. 동그라미 쪽으로 더 끌어 주세요.', over: '조금 지나쳤어요. 동그라미에서 놓아 주세요.', side: '옆으로 벗어났어요. 동그라미 쪽으로 끌어 주세요.', away: '그쪽으로는 접히지 않아요. 동그라미 쪽으로 끌어 보세요.' };
  const NONE = {
    squash: '여기에는 눌러 접을 주머니가 없어요.', petal: '여기에는 꽃잎처럼 들어 올릴 끝이 없어요.', ear: '여기에는 토끼 귀로 모을 끝이 없어요.', out: '여기에는 밖으로 뒤집을 두 겹 끝이 없어요.', sink: '여기에는 가라앉힐 막힌 끝이 없어요.'
  };

  // 화살표를 감추고 외워서 접을 때의 까닭. 답을 알려 주지 않고 무엇이 다른지만 말한다
  // user는 접으려던 접기(접히지 않았으면 null), tool은 고른 접기의 종류
  function blind(state, steps, index, user, tool = user?.t) {
    const ops = open(steps, index).map(j => steps[j].op).filter(o => o.line), turned = { ...user };
    if (!ops.length) return 'other';
    const other = o => o.t !== tool && !(plain(o) && plain({ t: tool }));
    if (!user) return tool && ops.every(other) ? 'kind' : 'grab';
    for (const op of ops) { Object.assign(turned, { t: op.t, dir: op.dir }); if (match(state, steps, index, turned) >= 0) return other(op) ? 'kind' : 'dir'; }
    return ops.some(op => sameLayers(state, op, { ...user, t: op.t })) ? 'line' : 'grab';
  }
  // 화살표 끝이 끌어당기는 거리. 짧은 화살표에서 조금만 끌어도 접혀 버리지 않게 길이에 맞춘다
  const reach = arrow => Math.min(PULL, arrow * .45);

  // ── 가까이 보기: 작은 단계는 종이를 키워 보여 준다
  const NEED = { arrow: 90, crease: 32 }, MAX = 3, MIDDLE = .6, NEAR_PX = 40;
  // 모양 전체와 화살표가 닿는 곳이 들어오는 네모
  function room(b, ops) {
    const out = { ...b };
    for (const op of ops) if (op.line) { const [x, y] = target(op); out.x0 = Math.min(out.x0, x); out.x1 = Math.max(out.x1, x); out.y0 = Math.min(out.y0, y); out.y1 = Math.max(out.y1, y); }
    return out;
  }
  const fit = (W, H, b) => Math.max(40, Math.min(W * .8 / (b.x1 - b.x0), H * .8 / (b.y1 - b.y0), Math.min(W, H) * .84 / Math.SQRT2 * 1.75));
  // 화살표와 접는 선이 손가락으로 다룰 만해지는 배율. 봐야 할 곳(spots)은 늘 화면 가운데 쪽에 남긴다
  function view({ W, H, whole, spots, arrow, crease }) {
    const s = fit(W, H, whole), x = spots.map(p => p[0]), y = spots.map(p => p[1]), lo = [Math.min(...x), Math.min(...y)], hi = [Math.max(...x), Math.max(...y)], half = [W, H].map(v => v * MIDDLE / 2);
    const want = Math.max(NEED.arrow / (arrow * s), NEED.crease / (crease * s)), fits = Math.min(...[0, 1].map(d => half[d] * 2 / Math.max(1e-6, hi[d] - lo[d]) / s));
    const k = Math.max(1, Math.min(MAX, want, fits)), mid = [(whole.x0 + whole.x1) / 2, (whole.y0 + whole.y1) / 2];
    if (k < 1.02) return { x: mid[0], y: mid[1], s, k: 1 };
    // 꼭 필요한 만큼만 옮겨서 나머지 종이도 되도록 많이 보이게 한다
    const [cx, cy] = [0, 1].map(d => Math.max(hi[d] - half[d] / (s * k), Math.min(lo[d] + half[d] / (s * k), mid[d])));
    return { x: cx, y: cy, s: s * k, k };
  }
  // 접으면 생기는 선들. 그릴 때마다 물으므로 상태와 접기마다 한 번만 구한다
  const known = new WeakMap();
  function creases(state, op) {
    if (!known.has(state)) known.set(state, new WeakMap());
    const of = known.get(state); if (!of.has(op)) of.set(op, F.lines(state, op)); return of.get(op);
  }
  // 한 단계에서 봐야 할 곳: 잡는 점, 닿는 곳, 접는 선, 넘어가서 놓일 자리
  function closeup(state, ops, { W, H, whole }) {
    const op = ops.find(o => o.line); if (!op) return { ...view({ W, H, whole, spots: [[0, 0]], arrow: 9, crease: 9 }) };
    const lines = creases(state, op).map(l => l.line), to = target(op), arrow = G.dist(op.grab, to), crease = Math.max(0, ...lines.map(l => G.dist(...l))) || 9, land = F.landing(state, op).flat();
    const v = view({ W, H, whole, spots: [op.grab, to, ...land, ...lines.flat()], arrow, crease });
    if (arrow * v.s >= NEED.arrow - 1 || v.k >= MAX) return v;
    // 긴 변을 좁게 접는 단계는 선을 다 담느라 화살표가 작아진다. 화살표 곁의 선 40픽셀과 닿는 곳 둘레만 담고 나머지는 화면 밖으로 보낸다
    const near = NEAR_PX / Math.min(NEED.arrow / arrow, MAX * v.s / v.k), mid = G.mid(op.grab, to), clip = (p, c) => { const d = G.dist(p, c); return d > near ? G.lerp(c, p, near / d) : p; };
    const by = lines.map(([a, b]) => { const l = G.dist(a, b) || 1, t = Math.max(0, Math.min(1, ((mid[0] - a[0]) * (b[0] - a[0]) + (mid[1] - a[1]) * (b[1] - a[1])) / (l * l))), c = G.lerp(a, b, t); return { d: G.dist(c, mid), ends: [clip(a, c), clip(b, c)] }; });
    const first = Math.min(...by.map(q => q.d)), tight = view({ W, H, whole, spots: [op.grab, to, ...land.map(p => clip(p, to)), ...by.filter(q => q.d < first + near).flatMap(q => q.ends)], arrow, crease });
    return tight.k > v.k ? tight : v;
  }

  // ── 키보드: 방향키를 누른 쪽에서 가장 가까운 점. 없으면 맞은편 끝으로 돈다
  const WAY = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function walk(points, from, key) {
    const [ux, uy] = WAY[key], a = points[from];
    const list = points.map((p, i) => { const dx = p[0] - a[0], dy = p[1] - a[1]; return { i, go: dx * ux + dy * uy, off: Math.abs(dx * uy - dy * ux) }; }).filter(q => q.i !== from);
    const ahead = list.filter(q => q.go > 1e-6), best = (l, f) => l.reduce((m, q) => f(q) < f(m) ? q : m);
    return ahead.length ? best(ahead, q => q.go + q.off * 2).i : list.length ? best(list, q => q.go + q.off * 2).i : from;
  }

  root.Ori.guide = { target, match, reason, open, judge, blind, SAY, WHY, GOAL, NONE, plain, pull, lead, settle, clearest, track, GRIP, reach, room, fit, view, creases, closeup, walk };
})(globalThis);
