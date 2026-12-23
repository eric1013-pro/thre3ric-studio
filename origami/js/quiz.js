// 도전: 점선 모양과 똑같아지도록 접기. 늘 있는 문제(어려운 것은 quiz-hard.js)와 날마다 바뀌는 오늘의 도전
(root => {
  const { geom: G, fold: F, book, paper: P, store, quizHard: HARD } = root.Ori, { h, v, ray, R, ALL, COLOR, COLORSQ } = book;
  const O = [0, 0], TL = [-.5, -.5], TR = [.5, -.5], BL = [-.5, .5], BR = [.5, .5], T = [0, -R], B = [0, R], L = [-R, 0], Q = [R, 0];
  const WIN = .9;

  // [이름, 놓는 모양, 접는 법, 색까지 맞추는가]
  const two = (b, from, to, o) => b.pairBring(from, to, '', '', o);
  const SETS = [
    ['첫걸음', [
      ['반으로 접기', COLORSQ, b => b.bring(TL, BL)], ['큰 세모', COLORSQ, b => b.bring(TL, BR)], ['지붕', COLORSQ, b => two(b, TL, O)], ['작은 네모', COLORSQ, b => { b.bring(TL, BL); b.bring(BL, BR, '', { n: ALL }); }],
      ['작은 세모', COLORSQ, b => { b.bring(TL, BR); b.bring(BL, TR, '', { n: ALL }); }], ['가오리연', COLOR, b => b.pair(ray(T, 112.5), L, '', '')], ['나룻배', COLOR, b => { b.bring(T, B); b.bring(B, O, '', { n: ALL }); }],
      ['오두막', COLORSQ, b => { two(b, TL, O); b.bring(BL, [-.5, 0], '', { n: ALL }); }], ['마름모', COLORSQ, b => { two(b, TL, O); two(b, BL, O); }], ['가는 마름모', COLOR, b => { b.pair(ray(T, 112.5), L, '', ''); b.pair(ray(B, -112.5), [1 - Math.SQRT2, 1 - R], '', '', { n: ALL }); }]
    ]],
    ['색까지 맞추기', [
      ['귀 접기', COLORSQ, b => b.bring(TL, O), 1], ['하얀 띠', COLORSQ, b => b.bring(TL, [-.5, 0]), 1], ['사탕', COLORSQ, b => { b.bring(TL, O); b.bring(BR, O); }, 1], ['봉우리', COLOR, b => { b.bring(B, T); b.bring(T, O); }, 1],
      ['겹주름', COLORSQ, b => { b.bring(TL, BL); b.bring(BL, [-.5, 0]); }, 1], ['편지 봉투', COLOR, b => { two(b, L, O); b.bring(B, O, '', { n: ALL }); }, 1], ['고깔', COLOR, b => { b.pair(ray(B, -112.5), L, '', ''); b.fold(h(R - 1), T, ''); }, 1],
      ['두 쪽 창', COLORSQ, b => { b.bring(TL, [0, -.5]); b.bring([0, -.5], [0, .5], '', { n: 1 }); }, 1], ['옷깃', COLORSQ, b => { two(b, TL, O); b.bring([0, -.5], [0, .5], '', { n: ALL }); }, 1], ['바람개비', COLORSQ, b => { b.bring(TL, O); b.bring(BR, O); b.bring(TR, O, '', { dir: 'back' }); b.bring(BL, O, '', { dir: 'back' }); }, 1]
    ]],
    ['솜씨 자랑', [
      ['네모 주머니', COLOR, b => { b.bring(T, B); two(b, L, B, { n: ALL }); }, 1], ['화살촉', COLORSQ, b => { two(b, TL, O); b.pair(ray([0, -.5], 112.5), [-.5, 0], '', '', { n: ALL }); }, 1], ['꽃봉오리', COLOR, b => { b.bring(B, T); two(b, L, T); b.bring(O, [0, -R / 2], '', { n: ALL }); }, 1],
      ['가면', 3310, 4, 1], ['종이컵', COLOR, b => { const s = Math.SQRT2 - 1, q = R - s; b.bring(B, T); b.bring(L, [q, -s]); b.bring(Q, [-q, -s]); b.fold([[-1, -s], [1, -s]], T, '', { n: 1 }); }, 1],
      ['작은 봉투', COLORSQ, b => { two(b, TL, O); two(b, BL, O); two(b, [-.5, 0], O, { n: ALL }); }, 1], ['산과 골짜기', 4127, 3, 1], ['날개', 9034, 4, 1], ['퍼즐 조각', 5520, 4, 1], ['마지막 시험', 7781, 5, 1]
    ]]
  ];

  // 어려운 묶음은 뒤에 붙인다. 별을 자리(q0-3)로 적어 두므로 앞의 것은 옮기지도 빼지도 않는다
  const OLD = SETS.length; for (const s of HARD?.SETS ?? []) SETS.push([s.name, s.list]);

  // ── 모양 견주기: 작은 격자에 앞면과 뒷면을 다른 색으로 칠해 겹치는 만큼을 센다
  const N = 150;
  let pad;
  function raster(state, box) {
    pad ??= Object.assign(document.createElement('canvas'), { width: N, height: N }).getContext('2d', { willReadFrequently: true });
    const k = N / Math.max(box.x1 - box.x0, box.y1 - box.y0);
    pad.setTransform(1, 0, 0, 1, 0, 0); pad.clearRect(0, 0, N, N); pad.setTransform(k, 0, 0, k, -box.x0 * k, -box.y0 * k);
    for (const f of state) { pad.beginPath(); f.poly.forEach((p, i) => i ? pad.lineTo(...p) : pad.moveTo(...p)); pad.closePath(); pad.fillStyle = f.up ? '#f00' : '#00f'; pad.fill(); }
    const d = pad.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] < 128 ? 0 : d[i * 4] > d[i * 4 + 2] ? 1 : 2;
    return out;
  }
  // 어려운 문제의 견주기: 칸을 더 잘게 나누고 색을 섞지 않고 칠한다. 그래서 미리 재어 둔 통과 점수가 어느 기기에서나 같다
  const FINE = 240;
  function cells(state, box, n = FINE) {
    const k = n / Math.max(box.x1 - box.x0, box.y1 - box.y0), out = new Uint8Array(n * n);
    for (const f of state) {
      const P = f.poly.map(([x, y]) => [(x - box.x0) * k - .5, (y - box.y0) * k - .5]), ys = P.map(p => p[1]), end = Math.min(n - 1, Math.floor(Math.max(...ys)));
      for (let y = Math.max(0, Math.ceil(Math.min(...ys))); y <= end; y++) {
        let a = Infinity, b = -Infinity;            // 이 가로줄이 조각을 지나는 구간. 조각은 늘 볼록하다
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [x0, y0] = P[j], [x1, y1] = P[i]; if (Math.min(y0, y1) > y || Math.max(y0, y1) < y) continue;
          for (const x of y0 === y1 ? [x0, x1] : [x0 + (x1 - x0) * (y - y0) / (y1 - y0)]) { if (x < a) a = x; if (x > b) b = x; }
        }
        const l = Math.max(0, Math.ceil(a - 1e-9)), r = Math.min(n - 1, Math.floor(b + 1e-9)); if (l <= r) out.fill(f.up ? 1 : 2, y * n + l, y * n + r + 1);
      }
    }
    return out;
  }
  function score(a, b, tone) { let both = 0, any = 0; for (let i = 0; i < a.length; i++) if (a[i] || b[i]) { any++; if (tone ? a[i] === b[i] : a[i] && b[i]) both++; } return any ? both / any : 0; }

  // 지금 접은 모양이 문제와 얼마나 같은가. 견주는 칸 밖으로 튀어나온 종이는 세지 못하므로 따로 본다
  function grade(state, q) { const b = F.bbox(state), k = score(q.fine ? cells(state, q.box) : raster(state, q.box), q.map, q.tone); return Math.max(q.box.x0 - b.x0, q.box.y0 - b.y0, b.x1 - q.box.x1, b.y1 - q.box.y1) > .02 ? Math.min(k, q.pass - .02) : k; }

  // 겹친 조각들의 바깥 테두리. 변을 서로 만나는 곳에서 자르고, 한쪽만 종이인 토막을 모아 잇는다
  function outline(state) {
    const edges = state.flatMap(f => f.poly.map((p, i) => [f.poly.at(i - 1), p])).filter(([a, b]) => G.dist(a, b) > 1e-5), seen = new Set(), segs = [], key = p => p.map(c => Math.round(c * 1e4)).join();
    const inside = p => state.some(f => G.contains(f.poly, p, -1e-7));
    for (const [a, b] of edges) {
      const cuts = [0, 1], l = G.dist(a, b);
      for (const [c, d] of edges) for (const t of [cross(a, b, c, d), ...[c, d].filter(p => Math.abs(G.side(p, [a, b])) < 1e-6).map(p => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)]) if (t > 1e-5 && t < 1 - 1e-5) cuts.push(t);
      cuts.sort((x, y) => x - y);
      for (let i = 1; i < cuts.length; i++) {
        if (cuts[i] - cuts[i - 1] < 1e-5) continue;
        const p = G.lerp(a, b, cuts[i - 1]), q = G.lerp(a, b, cuts[i]), m = G.mid(p, q), n = [-(b[1] - a[1]) / l * 1e-4, (b[0] - a[0]) / l * 1e-4], id = [key(p), key(q)].sort().join('|');
        if (seen.has(id) || inside([m[0] + n[0], m[1] + n[1]]) === inside([m[0] - n[0], m[1] - n[1]])) continue;
        seen.add(id); segs.push([p, q]);
      }
    }
    const loops = [];
    while (segs.length) {
      const loop = segs.pop();
      for (let i; (i = segs.findIndex(s => s.some(p => G.dist(p, loop.at(-1)) < 2e-4))) >= 0;) { const [s] = segs.splice(i, 1); loop.push(G.dist(s[0], loop.at(-1)) < 2e-4 ? s[1] : s[0]); }
      if (G.dist(loop[0], loop.at(-1)) < 2e-4) loop.pop();
      loops.push(loop);
    }
    // 한 줄로 이어진 점은 뺀다
    return loops.map(l => l.filter((p, i) => { const a = l.at(i - 1), b = l[(i + 1) % l.length]; return G.dist(p, a) > 1e-6 && (G.dist(a, b) < 1e-6 || Math.abs(G.side(p, [a, b])) > 1e-5); }));
  }
  function cross(a, b, c, d) { const r = G.sub(b, a), s = G.sub(d, c), k = r[0] * s[1] - r[1] * s[0]; if (Math.abs(k) < 1e-9) return -1; const q = G.sub(c, a), t = (q[0] * s[1] - q[1] * s[0]) / k, u = (q[0] * r[1] - q[1] * r[0]) / k; return u > -1e-6 && u < 1 + 1e-6 ? t : -1; }

  // ── 저절로 만드는 문제: 꼭짓점을 다른 꼭짓점이나 변의 가운데로 가져가는 접기만 쓴다
  function invent(seed, folds) {
    let r = seed * 7919 % 2147483647 || 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, any = l => l[Math.floor(rnd() * l.length)];
    const found = [];
    for (let tries = 0; tries < 60 && found.length < 7; tries++) {
      const start = rnd() < .5 ? COLORSQ : COLOR, ops = []; let s = F.start(start);
      for (let k = 0; k < 30 && ops.length < folds; k++) {
        const top = s.at(-1), all = s.flatMap(f => f.poly), g = any(all), goals = [...all, ...s.flatMap(f => f.poly.map((p, i) => G.mid(f.poly.at(i - 1), p))), F.center(s)], to = any(goals);
        if (G.dist(g, to) < .22 || !top) continue;
        const op = { t: 'fold', line: G.bisector(g, to), grab: g, n: rnd() < .6 ? 1 : ALL, dir: rnd() < .8 ? 'front' : 'back' }, next = F.applyOp(s, op), b = F.bbox(next);
        if (next === s || !F.valid(next) || Math.min(b.x1 - b.x0, b.y1 - b.y0) < .42 || next.some(f => G.area(f.poly) < .004)) continue;
        s = next; ops.push(op);
      }
      if (ops.length < folds) continue;
      const loops = outline(s); if (loops.length !== 1) continue;
      found.push({ start, ops, s, was: F.run(start, ops.slice(0, -1)), shape: Math.abs(loops[0].length - 7) });
    }
    // 테두리가 알맞게 복잡한 넷만 골라, 두 색이 고루 보이고 덩치가 있는 것을 고른다
    let best = null;
    for (const c of found.sort((a, b) => a.shape - b.shape)) {
      const a = F.bbox(c.was), b = F.bbox(c.s), px = raster(c.s, { x0: b.x0 - .02, y0: b.y0 - .02, x1: b.x1 + .02, y1: b.y1 + .02 }), wide = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }, all = px.filter(Boolean).length, tone = px.filter(v => v === 1).length / all;
      const good = -c.shape * .12 - Math.abs(tone - .5) * 1.6 + all / px.length;
      if (score(raster(c.was, wide), raster(c.s, wide), true) > .82) continue;          // 마지막 접기가 티 나지 않으면 문제가 되지 않는다
      if (!best || good > best.good) best = { good, start: c.start, ops: c.ops };
    }
    return best ?? invent(seed + 1, folds);
  }

  const ready = new Map(), spot = id => id.slice(1).split('-').map(Number), isHard = id => id[0] === 'q' && spot(id)[0] >= OLD;
  function level(id) {
    if (ready.has(id)) return ready.get(id);
    if (isHard(id)) return hard(id);
    let name, start, ops, tone, set = null;
    if (id[0] === 'd') { const n = +id.slice(1); ({ start, ops } = invent(n, 3 + n % 3 % 2)); name = '오늘의 도전'; tone = 1; } else {
      const [a, b] = id.slice(1).split('-').map(Number), item = SETS[a][1][b]; set = SETS[a][0]; name = item[0];
      if (typeof item[1] === 'number') { ({ start, ops } = invent(item[1], item[2])); tone = item[3]; } else { const p = book.make({}, item[1], q => { item[2](q); }); start = p.start; ops = p.steps.map(s => s.op); tone = item[3]; }
    }
    const goal = F.run(start, ops), a = F.bbox(F.start(start)), g = F.bbox(goal), box = { x0: Math.min(a.x0, g.x0) - .03, y0: Math.min(a.y0, g.y0) - .03, x1: Math.max(a.x1, g.x1) + .03, y1: Math.max(a.y1, g.y1) + .03 };
    const q = { id, name, set, start, ops, tone: !!tone, par: ops.filter(o => o.line).length, given: 0, pass: WIN, goal, box, loops: outline(goal), map: raster(goal, box) };
    ready.set(id, q); return q;
  }
  // 접어 둔 모양에서 시작하는 문제. 칸은 접는 동안의 모양이 모두 들어오게 잡고, ops의 앞쪽 given개는 미리 접어 둔 것이다
  function hard(id) {
    const [a, b] = spot(id), item = SETS[a][1][b], { start, ops, given } = HARD.build(item), states = [F.run(start, ops.slice(0, given))]; for (const o of ops.slice(given)) states.push(F.applyOp(states.at(-1), o));
    const goal = states.at(-1), l = states.map(F.bbox), box = { x0: Math.min(...l.map(b => b.x0)) - .03, y0: Math.min(...l.map(b => b.y0)) - .03, x1: Math.max(...l.map(b => b.x1)) + .03, y1: Math.max(...l.map(b => b.y1)) + .03 };
    const q = { id, name: item[0], set: SETS[a][0], base: HARD.BASES[item[1]][0], start, ops, given, tone: true, fine: true, pass: item[3] ?? WIN, par: HARD.folds(item[2]), goal, box, loops: outline(goal), map: cells(goal, box) };
    ready.set(id, q); return q;
  }
  // 정답의 앞쪽 n번까지. 미리 접어 둔 것은 세지 않고 함께 돌려준다
  function upTo(q, n) { let k = 0, i = q.given ?? 0; while (i < q.ops.length && k < n) if (q.ops[i++].line) k++; return q.ops.slice(0, i); }
  // 이름과 횟수만 필요할 때는 문제를 만들지 않는다
  function info(id) {
    if (id[0] === 'd') return { name: '오늘의 도전', par: 3 + +id.slice(1) % 3 % 2 };
    const [a, b] = spot(id), item = SETS[a][1][b]; if (a >= OLD) return { name: item[0], par: HARD.folds(item[2]), base: HARD.BASES[item[1]][0] };
    return typeof item[1] === 'number' ? { name: item[0], par: item[2] } : level(id);
  }
  const all = () => SETS.flatMap(([, list], a) => list.map((_, b) => `q${a}-${b}`));
  const starsFor = (folds, par, hints) => Math.min(hints ? 2 : 3, folds <= par ? 3 : folds <= par + 2 ? 2 : 1);
  root.Ori.quiz = { SETS, all, level, info, invent, outline, raster, cells, score, grade, upTo, starsFor, WIN };
  if (!root.document?.getElementById('quizbox')) return;

  // ── 화면
  const { ui, app, kinds } = root.Ori, { $, el, button, on } = ui, { S } = app;
  const today = () => { const d = new Date(); return 'd' + (d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); };
  const got = () => store.table('stars');
  const badge = n => el('span', { className: 'stars', 'aria-label': `별 ${n}개` }, ...[1, 2, 3].map(k => { const s = ui.icon('star'); if (k <= n) s.classList.add('on'); return s; }));
  // 목표 그림
  function picture(q, size) {
    const c = P.sheet(size * 2), x = c.getContext('2d'), b = F.bbox(q.goal), k = size * 2 * .8 / Math.max(b.x1 - b.x0, b.y1 - b.y0);
    x.translate(size, size); x.scale(k, k); x.translate(-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2);
    if (q.tone) P.draw(x, q.goal, plain(mine()), { px: 1.4 / k, dpr: .7, rim: .5 });
    else { x.beginPath(); for (const l of q.loops) { l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); } x.fillStyle = '#2b4a4d'; x.fill(); }
    return c;
  }
  // 도면 접기처럼 제 규칙이 있는 문제는 선이 그려진 종이를 쓴다. 그때는 자유 접기에서 쓰던 색종이로 그리고 접는다
  const mine = () => S.quiz?.own ? S.free?.paper ?? 'dahong' : S.paper;
  // 앞뒤 색이 같은 종이로는 색 맞추기를 할 수 없다
  const plain = id => { const c = P.get(id), n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), d = n(c.front).reduce((s, v, i) => s + Math.abs(v - n(c.back)[i]), 0); return d < 90 ? 'dahong' : id; };

  function start(id) {
    const l = level(id), path = new Path2D(); for (const loop of l.loops) { loop.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); path.closePath(); }
    if ($('quizbox').open) $('quizbox').close();
    app.openQuiz({ ...l, path, hints: 0, won: false, paper: l.tone ? plain(mine()) : null, say: l.base ? `${l.base}에서 시작해요. 색까지 그림과 똑같이 접으세요.` : l.tone ? '점선 모양과 색이 그림과 같아지게 접으세요.' : '점선 모양에 꼭 맞게 접으세요.' });
    // 접어 둔 모양에서 시작하는 문제: 되돌리기와 처음부터가 여기서 멈춘다(S.from)
    if (l.given) { app.load(l.start, l.ops.slice(0, l.given)); S.from = l.given; app.changed(); }
  }
  const label = id => id[0] === 'd' ? '' : String(all().indexOf(id) + 1);
  function meter(k) { $('aim').replaceChildren(picture(S.quiz, 76), el('b', { textContent: `${Math.min(S.quiz.won ? 100 : 99, Math.round(k * 100))}%` })); }

  app.listen(what => {
    if (what !== 'changed' || !S.quiz) return;
    if (S.quiz.own) return;                                  // 제 규칙이 있는 문제(도면 접기 …)는 그쪽에서 'changed'를 듣고 스스로 채점한다
    const q = S.quiz, folds = S.ops.slice(q.given).filter(o => o.line).length; if (q.given) $('count').textContent = `접기 ${folds} / ${q.par}번`;
    const k = grade(app.cur(), q); meter(k);
    if (q.won || app.at() <= q.given || k < q.pass) return;
    const n = starsFor(folds, q.par, q.hints), was = got();
    const well = k >= .985 ? '꼭 맞아요!' : '맞아요!';
    q.won = true; q.say = `${well} ${n === 3 ? '가장 적게 접었어요.' : q.hints ? '힌트 없이 다시 하면 별 세 개를 받을 수 있어요.' : `${q.par}번 만에 접으면 별 세 개를 받아요.`}`;
    store.set('stars', { ...was, [q.id]: Math.max(was[q.id] ?? 0, n) });
    const list = all(), i = list.indexOf(q.id), next = list[(i + 1) % list.length];
    $('next').replaceChildren(badge(n), button(i < 0 ? '다른 도전' : `다음: ${info(next).name}`, () => i < 0 ? open() : start(next), { className: 'tab blue' }), button('목록', open, { className: 'tab' }));
    app.changed(); app.board.celebrate(); root.Ori.sound.star(); app.tell('won', { id: q.id, n });
  });

  on('tip', () => {
    const q = S.quiz; if (!q || q.won || app.board.moving()) return;
    if (q.own) return q.own.tip?.();
    q.hints = Math.min(q.par, q.hints + 1);
    if (q.hints >= q.par && q.par > 1) q.hints = q.par - 1;
    if (q.par === 1) { app.hint(`${q.start.deg ? '꼭짓점' : '모서리나 변'}을 맞은편에 맞춰 한 번만 접으면 됩니다.`); return; }
    const ops = upTo(q, q.hints), next = q.ops[ops.length]; app.load(q.start, ops); app.changed();
    app.hint(`처음 ${q.hints}번을 접어 두었어요. ${next.t === 'flip' ? '이제 뒤집어 보세요.' : next.t === 'fold' ? '이어서 접어 보세요.' : `다음은 ${kinds.name(next)}예요.`}`);
  });

  // ── 목록. 문제가 많으므로 다 푼 묶음은 접어 두고, 맨 위의 단추로 원하는 묶음에 바로 간다
  const LOOK = '#levelsbox nav{position:sticky;top:-22px;z-index:3;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:10px 0 0;padding:10px 0 8px;background:var(--fiber),var(--sheet);box-shadow:-22px 0 var(--sheet),22px 0 var(--sheet)}#levelsbox nav button{flex:none}' +
    '#levelsbox details{scroll-margin-top:66px}#levelsbox summary{display:flex;align-items:center;min-height:48px;cursor:pointer;list-style:none}#levelsbox summary::-webkit-details-marker{display:none}#levelsbox summary::after{content:"";flex:none;width:11px;height:11px;margin:0 8px 6px auto;border:solid var(--ink);border-width:0 3px 3px 0;transform:rotate(45deg)}#levelsbox [open]>summary::after{transform:rotate(225deg);margin-bottom:-6px}' +
    '#levelsbox summary h3{margin:8px 0;display:flex;flex-wrap:wrap;align-items:center;gap:0 10px}#levelsbox summary small{margin:0}#levelsbox .hard{opacity:1;padding:2px 9px;color:#fff;background:var(--red);font-size:14px}#levelsbox details>.soft{margin:0 0 10px}#levelsbox .quizcard{align-content:start}#levelsbox .quizcard strong{word-break:keep-all;text-align:center}';
  document.head?.append(el('style', { textContent: LOOK }));
  const folded = new Map();                                 // 손으로 접거나 편 묶음은 다음에 열 때도 그대로 둔다
  // 묶음: { id, name, got, all, make() } 그리고 어려운 묶음의 표시(level), 한 줄 설명(say), 처음에 접어 둘지(shut), 볼 때마다 새로 만들지(fresh)
  function groups() {
    const s = got(), own = SETS.map(([name, list], a) => {
      const ids = list.map((_, b) => `q${a}-${b}`), { level, say } = HARD?.SETS[a - OLD] ?? {};
      return { id: 'q' + a, name, level, say, unit: '별 ', got: ids.reduce((t, id) => t + (s[id] ?? 0), 0), all: ids.length * 3, shut: ids.every(id => s[id]), make: () => el('div', { className: 'quizgrid' }, ...ids.map(id => tile(id, s[id] ?? 0))) };
    });
    // 도면 놀이(sheetplay.js)는 나중에 불리고, 없거나 잘못돼도 도전은 열려야 한다
    try { return [...own, ...(root.Ori.sheetplay?.sections?.() ?? []).map(m => ({ ...m, shut: true, fresh: true }))]; } catch (e) { console.error(e); return own; }
  }
  function tile(id, n) {
    const q = info(id), no = label(id);
    return el('button', { type: 'button', className: 'quizcard', 'aria-label': `${q.name}, ${q.base ? q.base + '에서 ' : ''}${q.par}번 접기, 별 ${n}개`, onclick: () => start(id) }, ui.lazy(() => picture(level(id), 76)), el('strong', { textContent: no ? `${no}. ${q.name}` : q.name }), el('small', { textContent: `${q.par}번 접기` }), badge(n));
  }
  function open() {
    const d = new Date(), day = today(), list = groups(), here = S.quiz && !S.quiz.own && S.quiz.id[0] === 'q' ? S.quiz.id.split('-')[0] : null, boxes = new Map();
    for (const g of list) {
      const body = el('div'), fill = () => { if (!body.childNodes.length) body.append(g.make()); }, on = g.id === here || !(folded.get(g.id) ?? g.shut);
      const box = el('details', { open: on, ontoggle: () => { if (box.open) fill(); else if (g.fresh) body.replaceChildren(); } },
        el('summary', { onclick: () => folded.set(g.id, box.open) }, el('h3', {}, g.name, g.level ? el('small', { className: 'hard', textContent: g.level }) : null, el('small', { textContent: `${g.unit ?? ''}${g.got} / ${g.all}` }))), g.say ? el('p', { className: 'soft', textContent: g.say }) : null, body);
      if (on) fill(); boxes.set(g.id, { box, fill });
    }
    const go = id => { const { box, fill } = boxes.get(id); folded.set(id, false); box.open = true; fill(); box.scrollIntoView({ block: 'start' }); box.querySelector('summary')?.focus({ preventScroll: true }); };
    $('levelsbox').replaceChildren(el('section', { className: 'daily' }, el('h3', { textContent: `${d.getMonth() + 1}월 ${d.getDate()}일` }), el('div', { className: 'quizgrid' }, tile(day, got()[day] ?? 0))),
      el('nav', { className: 'chips', 'aria-label': '묶음으로 가기' }, ...list.map(g => button(g.name, () => go(g.id)))), ...[...boxes.values()].map(b => b.box));
    if (!$('quizbox').open) $('quizbox').showModal();
    if (here) boxes.get(here).box.scrollIntoView({ block: 'start' }); else $('quizbox').scrollTop = 0;
  }
  on('quiz', open); on('m-quiz', open);
  root.Ori.quiz.start = start; root.Ori.quiz.open = open;
})(globalThis);
