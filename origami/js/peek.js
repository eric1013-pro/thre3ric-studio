// 미리 보기: 책상을 떠나지 않고 이번 단계가 움직이는 모습과 접은 다음의 모습을 작은 창에서 본다. 접던 자리는 건드리지 않는다.
// 앞쪽은 화면을 모르는 셈이고 Node에서 시험한다. 겹 단면(section.js)과 순서 보기(parts.js)도 여기의 셈과 그림을 쓴다.
(root => {
  const { fold: F, geom: G, guide } = root.Ori;
  const RAD = Math.PI / 180;

  // ── 한 단계에서 자리가 바뀌는 조각. 접기의 종류를 묻지 않고 접기 전과 뒤의 자리를 견주므로 새 접기에도 그대로 쓴다.
  // from과 to는 같은 조각의 접기 전과 뒤이고 꼭짓점의 차례도 같다. i는 그때 상태에서의 번호다
  const known = new WeakMap();
  function moved(state, op) {
    let m = known.get(state); if (!m) known.set(state, m = new Map());
    if (!m.has(op)) m.set(op, compare(state, op));
    return m.get(op);
  }
  function compare(state, op) {
    const next = F.applyOp(state, op), out = { next, from: [], to: [] };
    if (next === state || op.t === 'flip' || op.t === 'turn') return out;
    // 선만 내는 접기는 제자리로 돌아오므로 자리로는 알 수 없고, 접었다 편 조각을 따로 본다
    const swung = op.t === 'crease' ? F.trail(next).moved : null;
    next.forEach((f, i) => {
      const c = G.centroid(f.src), k = state.findIndex(g => G.contains(g.src, c, 1e-7)), old = state[k]; if (!old) return;
      if (swung ? !swung.has(i) : f.m.every((v, d) => Math.abs(v - old.m[d]) < 1e-6)) return;
      out.from.push({ i: k, poly: f.src.map(p => G.apply(old.m, p)) }); out.to.push({ i, poly: f.poly });
    });
    return out;
  }

  // ── 필름: 한 단계만, 또는 방금 접은 몇 단계만
  function pair(state, op, start) { const { next } = moved(state, op); return next === state ? { start, ops: [], states: [state] } : { start, ops: [op], states: [state, next] }; }
  const strip = (states, ops, n, start) => ({ start, ops: ops.slice(-n), states: states.slice(-Math.min(n, ops.length) - 1) });

  // ── 창을 놓을 자리. points는 가리면 안 되는 점(첫째는 잡는 점), soft는 되도록 피할 점, walls는 이미 놓인 것들, cover는 종이를 가리는 정도(0~1)
  const EDGE = 8, FAR = [48, 34];
  const gap = (r, p) => Math.hypot(Math.max(r.x - p[0], 0, p[0] - r.x - r.w), Math.max(r.y - p[1], 0, p[1] - r.y - r.h));
  const hits = (a, b, m = 6) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
  function place({ W, H }, sizes, { points = [], soft = [], walls = [], cover = null, was = null, strict = false, far = FAR } = {}) {
    let last = null;
    for (const [w, h] of sizes) {
      if (w > W - EDGE * 2 || h > H - EDGE * 2) continue;
      const x1 = W - w - EDGE, y1 = H - h - EDGE, xs = [EDGE, x1], ys = [EDGE, y1], list = [];
      for (const o of walls) { xs.push(o.x - w - EDGE, o.x + o.w + EDGE); ys.push(o.y - h - EDGE, o.y + o.h + EDGE); }
      for (const k of [.25, .5, .75]) { xs.push(EDGE + (x1 - EDGE) * k); ys.push(EDGE + (y1 - EDGE) * k); }
      const add = (x, y) => { const r = { x: Math.round(x), y: Math.round(y), w, h }; if (x >= EDGE - 1 && y >= EDGE - 1 && x <= x1 + 1 && y <= y1 + 1 && !walls.some(o => hits(r, o))) list.push(r); };
      for (const x of xs) for (const y of ys) add(x, y);
      const kept = was && was.w === w && was.h === h ? { ...was } : null; if (kept) add(kept.x, kept.y);
      const clear = r => Math.min(...points.map((p, i) => gap(r, p) - (far[i] ?? far[1])), 160);
      // 넉넉히 떨어진 자리 가운데 구석이고, 종이와 화살표를 덜 가리고, 있던 자리에 가까운 곳
      const rate = r => {
        const corner = Math.min(r.x - EDGE, x1 - r.x) + Math.min(r.y - EDGE, y1 - r.y), touch = soft.filter(p => gap(r, p) < 12).length / Math.max(1, soft.length);
        return Math.min(clear(r), 90) * .5 - corner * .12 - touch * 90 - (cover ? cover(r) * 110 : 0) + (kept && r.x === kept.x && r.y === kept.y ? 45 : 0);
      };
      const best = l => l.map(r => [rate(r), r]).reduce((a, b) => b[0] > a[0] ? b : a)[1]; let free = list.filter(r => clear(r) >= 0);
      // 구석과 사분점에 자리가 없으면 촘촘히 훑는다
      if (!free.length) { for (let x = EDGE; x <= x1; x += 14) for (let y = EDGE; y <= y1; y += 14) add(x, y); free = list.filter(r => clear(r) >= 0); }
      if (free.length) return best(free);
      for (const r of list) if (!last || clear(r) > last.v) last = { v: clear(r), r };
    }
    return !strict && last && last.v > -16 ? last.r : null;        // 조금 가까워도 가리지는 않는 자리. 그것도 없거나 strict이면 자리가 없다고 답한다
  }
  // 그림 아래에 단추 줄이 붙은 창의 크기. 큰 것부터
  const FOOT = 46;
  function sizes(W, H) { const big = W < 620 || H < 330 ? 150 : Math.round(Math.min(240, H * .4)); return [1, .87, .76].map(k => { const w = Math.round(big * k); return [w, w + FOOT]; }); }

  // ── 비출 곳. 작은 조각이 움직이면 그 둘레를 키워 보여 준다
  const NEAR = 3, CLOSE = 1.7;             // 조금 키우는 것은 종이 끝만 잘려 보이게 하므로 하지 않는다
  const box = pts => ({ x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) });
  function view(state, op, w, h) {
    const { from, to, next } = moved(state, op), all = box([state, next].flatMap(s => { const b = F.bbox(s); return [[b.x0, b.y0], [b.x1, b.y1]]; }));
    const s = Math.min(w * .84 / (all.x1 - all.x0), h * .84 / (all.y1 - all.y0), Math.min(w, h) * 1.25), whole = { x: (all.x0 + all.x1) / 2, y: (all.y0 + all.y1) / 2, s, k: 1 };
    if (!from.length) return whole;
    const b = box([...from, ...to].flatMap(q => q.poly)), k = Math.min(NEAR, w * .62 / (b.x1 - b.x0) / s, h * .62 / (b.y1 - b.y0) / s);
    return k < CLOSE ? whole : { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, s: s * k, k };
  }
  // 3D 무대는 늘 종이 가운데를 본다. 무대를 창보다 크게 만들고 밀어서, 움직이는 곳이 창 가운데로 오게 한다.
  // 무대의 눈높이와 거리(stage.js)로 자리를 어림한다. 창 밖이 비지 않게 가장자리에서 멈춘다
  const LENS = { fov: 26 * RAD, pitch: 58 * RAD, room: 1.04, least: .22 };
  function crop(state, op, w, h) {
    const { from, to, next } = moved(state, op), full = { x: 0, y: 0, k: 1 }; if (!from.length) return full;
    const see = s => {
      const b = F.bbox(s), c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], d = Math.max(LENS.least, G.dist([b.x0, b.y0], [b.x1, b.y1]) / 2) * LENS.room / Math.sin(LENS.fov / 2), t = Math.tan(LENS.fov / 2);
      return ([x, y], z = 0) => { const X = x - c[0], Y = c[1] - y, deep = (d + Y * Math.cos(LENS.pitch) - z * Math.sin(LENS.pitch)) * t; return [.5 + X / deep / 2, .5 - (Y * Math.sin(LENS.pitch) + z * Math.cos(LENS.pitch)) / deep / 2]; };
    };
    const a = see(state), z = see(next), lift = op.dir === 'back' || op.dir === 'in' ? 0 : .5, pts = [];
    from.forEach(({ poly }, i) => poly.forEach((p, j) => { const q = to[i].poly[j], m = G.mid(p, q), up = G.dist(p, q) * lift; pts.push(a(p), z(q), a(m, up), z(m, up)); }));
    const b = box(pts), k = Math.min(NEAR, .74 / (b.x1 - b.x0), .74 / (b.y1 - b.y0)); if (k < CLOSE) return full;
    const slide = (mid, size) => Math.max(size - size * k, Math.min(0, size / 2 - mid * size * k));
    return { x: slide((b.x0 + b.x1) / 2, w), y: slide((b.y0 + b.y1) / 2, h), k };
  }

  // 같은 단계에서 두 번 틀리면 천천히 보기를 권한다. 화살표를 감추고 외워서 접을 때는 답이 되므로 권하지 않는다
  const helps = (n, op, look) => n >= 2 && !!op?.line && !!look?.arrows;
  const TABS = { move: '움직임', after: '다음 모습' };
  function prefs(d) { d = d && typeof d === 'object' ? d : {}; return { open: d.open === true, slow: d.slow === true, tab: Object.hasOwn(TABS, d.tab ?? '') ? d.tab : 'move' }; }

  root.Ori.peek = { moved, pair, strip, place, sizes, view, crop, helps, prefs, gap, hits, FOOT };
  if (!root.Ori.app) return;

  // ── 여기부터 화면
  const { app, ui, store, paper: P } = root.Ori, { $, el, button, icon } = ui, { S } = app, card = $('peek'), desk = $('desk');
  ui.addIcon('grow', 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'); ui.addIcon('shut', 'M6 6l12 12M18 6L6 18');

  // 종이 한 장의 그림. op를 주면 접는 선과 화살표도 그린다. spot은 비출 곳(view)이고, 없으면 종이 전체다
  function picture(x, w, h, { state, decor = [], paper, op = null, spot = null, dpr = 1 }) {
    const b = P.extent({ state, decor }), r = op?.line ? guide.room(b, [op]) : b, s = Math.min(w * .82 / (r.x1 - r.x0), h * .82 / (r.y1 - r.y0), Math.min(w, h) * 1.25), v = spot ?? { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, s }, M = root.Ori.marks, px = 1 / v.s;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.translate(w / 2, h / 2); x.scale(v.s, v.s); x.translate(-v.x, -v.y);
    P.decorate(x, decor, paper, true); P.draw(x, state, paper, { px, dpr: dpr * .5, rim: .6, one: true }); P.decorate(x, decor, paper, false);
    if (op?.line) { const thin = px * .72; for (const l of M.lines(op, state)) M.crease(x, l.line, state, l.kind, thin, .9, l.set); M.arrow(x, op, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], thin, .2); }
  }

  const film = el('canvas', { className: 'film', role: 'img' }), next = el('canvas', { className: 'next', role: 'img', hidden: true }), sorry = el('p', { textContent: '이 브라우저에서는 움직임을 볼 수 없어요.', hidden: true });
  const pace = button('천천히', () => { now.slow = !now.slow; keep(); run(); }, { className: 'pace', 'aria-pressed': false });
  const shut = button('', () => { close(); btn.focus({ preventScroll: true }); }, { className: 'shut', 'aria-label': '미리 보기 닫기' }); shut.append(icon('shut'));
  const grow = button('', () => size(now.want === 'small' ? 'big' : 'small'), { className: 'grow', 'aria-label': '크게 보기' }); grow.append(icon('grow'));
  const pane = el('div', { className: 'pane' }, film, next, sorry, pace, shut, grow), title = el('span', { className: 'title', hidden: true });
  const tabs = Object.entries(TABS).map(([id, name]) => button(name, () => { now.tab = id; keep(); draw(); }, { data: { id } }));
  card.append(pane, el('div', { className: 'foot' }, ...tabs, title)); card.setAttribute('role', 'group'); card.setAttribute('aria-label', '미리 보기');

  // brief: 천천히 보기로 잠깐 연 것. 그 단계를 접으면 저절로 닫힌다. past: 지난 단계 몇 개를 다시 보는 중. want: small, big, fit(가리지 않는 가장 큰 크기)
  const now = { ...prefs(store.get('peek')), brief: false, past: 0, want: 'small', at: null, key: null };
  let stage = null, tried = false, timer = 0;
  function ready() { return S.view === 'desk' && !!S.steps && !app.done() && S.look.arrows; }
  const btn = ui.side.add({ id: 'peekbtn', icon: 'cube', label: '미리 보기', when: ready, onclick: () => now.open ? close() : open() });
  const keep = () => { if (!now.brief && !now.past) store.set('peek', { open: now.open, slow: now.slow, tab: now.tab }); };
  const op = () => app.step()?.op ?? null;

  function open({ tab, slow, want = 'small', brief = false, past = 0 } = {}) {
    Object.assign(now, { brief: (brief && !now.open) || now.brief, open: true, past, want, key: null }, tab && { tab }, slow != null && { slow });
    keep(); sync();
  }
  function close() {
    const was = now.brief || now.past; Object.assign(now, { open: false, brief: false, past: 0, want: 'small', at: null, key: null });
    if (was) { const d = prefs(store.get('peek')); Object.assign(now, { slow: d.slow, tab: d.tab }); } else keep();
    sync();
  }
  function size(want) { now.want = want; now.at = null; lay(); draw(); }

  // 단계가 바뀌면 따라간다
  function sync() {
    const live = now.open && (ready() || (now.past && S.view === 'desk')), o = op(), key = live ? now.past ? 'past' : app.cur() : null;
    btn.setAttribute('aria-pressed', live); clearInterval(timer);
    if (!live) { card.hidden = true; stage?.show(false); now.key = null; return; }
    if (now.key && (key !== now.key || o !== now.op) && now.brief) return close();
    if (now.key && key !== now.key) now.want = 'small';
    const same = key === now.key && o === now.op && S.paper === now.paper; Object.assign(now, { key, op: o, paper: S.paper });
    card.hidden = false; lay(); if (!same) draw(); timer = setInterval(check, 350);
  }

  // ── 자리. 카메라가 이 단계로 다가간 뒤의 자리를 미리 셈하고, 다 움직인 뒤에 실제 자리로 한 번 더 살핀다
  // 미끄러져 옮겨 가는 창은 지금 보이는 곳이 아니라 닿을 곳으로 본다. 그러지 않으면 두 창이 같은 때에 비켜서다가 겹친다
  const rel = e => { const r = e.getBoundingClientRect(), d = desk.getBoundingClientRect(), to = k => /px$/.test(e.style[k]) ? parseFloat(e.style[k]) : r[k] - d[k]; return { x: to('left'), y: to('top'), w: r.width, h: r.height }; };
  const walls = me => [...desk.children].filter(e => e !== me && e.tagName !== 'CANVAS' && !e.hidden && !e.classList.contains('unseen') && !e.dataset.airy).map(rel).filter(r => r.w > 2 && r.h > 2);
  function soon() {
    const W = desk.clientWidth, H = desk.clientHeight, o = op(), whole = guide.room(P.extent({ state: app.cur(), decor: [] }), o ? [o] : []), v = guide.closeup(app.cur(), o ? [o] : [], { W, H, whole }), s = v.k > 1 ? v.s : guide.fit(W, H, whole), c = v.k > 1 ? v : { x: (whole.x0 + whole.x1) / 2, y: (whole.y0 + whole.y1) / 2 };
    return { to: p => [W / 2 + (p[0] - c.x) * s, H / 2 + (p[1] - c.y) * s], from: q => [(q[0] - W / 2) / s + c.x, (q[1] - H / 2) / s + c.y] };
  }
  function live() {
    const d = desk.getBoundingClientRect(), at = p => { const q = app.board.toScreen(p); return [q[0] - d.left, q[1] - d.top]; }, o = at([0, 0]), s = at([1, 0])[0] - o[0];
    return { to: at, from: q => [(q[0] - o[0]) / s, (q[1] - o[1]) / s] };
  }
  // 책상 위 다른 창과 함께 쓰는 셈: 가리면 안 되는 점, 되도록 피할 곳
  function around(map) {
    const o = op(), pts = o?.line ? [o.grab, guide.target(o)] : [], soft = [];
    if (pts.length) { const [a, b] = pts.map(map.to), n = [(a[1] - b[1]) * .12, (b[0] - a[0]) * .12]; for (const k of [.2, .35, .5, .65, .8]) for (const s of [-1, 0, 1]) soft.push([a[0] + (b[0] - a[0]) * k + n[0] * s, a[1] + (b[1] - a[1]) * k + n[1] * s]); }
    const state = app.cur(), cover = r => { let n = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const p = map.from([r.x + r.w * (i + .5) / 5, r.y + r.h * (j + .5) / 5]); if (state.some(f => G.contains(f.poly, p))) n++; } return n / 25; };
    return { points: pts.map(map.to), soft, cover };
  }
  function lay(map = soon()) {
    const W = desk.clientWidth, H = desk.clientHeight, small = sizes(W, H), most = Math.min(W < 620 ? 300 : 420, W - 16, H - 16 - FOOT), grown = [1, .85, .7, .58].map(k => Math.round(most * k)).filter(w => w > small[0][0]).map(w => [w, w + FOOT]);
    const want = { small, fit: [...grown, ...small], big: grown.slice(0, 2) }[now.want], opt = { ...around(map), walls: walls(card), was: now.at };
    let r = place({ W, H }, want.length ? want : small, opt);
    // 크게 보기는 스스로 누른 것이라 가려도 연다. 종이를 만지면 다시 작아진다
    if (!r && now.want === 'big') { const [w, h] = grown[0] ?? small[0]; r = { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h }; }
    now.at = r; card.classList.toggle('big', now.want !== 'small'); card.style.visibility = r ? '' : 'hidden'; if (!r) return;
    Object.assign(card.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px` }); pane.style.height = `${r.w}px`;
    grow.setAttribute('aria-label', now.want === 'small' ? '크게 보기' : '작게 보기'); frame();
  }
  function check() {
    if (card.hidden || document.hidden || now.want === 'big' || app.board.moving()) return;
    const m = live(), pts = around(m).points, r = now.at; if (!r) return lay(m);
    if (pts.some((p, i) => gap(r, p) < FAR[i] - 14) || walls(card).some(o => hits(r, o, 0)) || r.x + r.w > desk.clientWidth || r.y + r.h > desk.clientHeight) { now.at = null; lay(m); }
  }

  // ── 그림
  let turned = false;
  function frame() {
    const w = now.at?.w ?? 150, c = now.past || !now.op || turned ? { x: 0, y: 0, k: 1 } : crop(app.cur(), now.op, w, w);
    Object.assign(film.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${w * c.k}px`, height: `${w * c.k}px` });
  }
  function build() { if (!tried) { tried = true; stage = root.Ori.stage(film); } return stage; }
  function draw() {
    if (card.hidden) return;
    const moving = !!now.past || now.tab === 'move'; film.hidden = !moving; next.hidden = moving; title.hidden = !now.past; title.textContent = `지난 ${now.past}단계`; for (const t of tabs) { t.hidden = !!now.past; t.setAttribute('aria-pressed', t.dataset.id === now.tab); }
    if (moving) {
      const ok = build(); sorry.hidden = !!ok; film.hidden = !ok; pace.hidden = !ok || stage.calm(); if (!ok) return;
      turned = false; frame();
      const f = now.past ? strip(S.states, S.ops, now.past, S.start) : pair(app.cur(), now.op, S.start);
      stage.show(true); stage.load({ film: f, paper: S.paper }); run();
      film.setAttribute('aria-label', now.past ? '지난 단계를 다시 접는 모습' : '이번 단계가 접히는 모습');
    } else {
      stage?.show(false); sorry.hidden = pace.hidden = true;
      const w = now.at?.w ?? 150, dpr = Math.min(root.devicePixelRatio || 1, 2), end = app.at() + 1 >= S.steps.length, after = moved(app.cur(), now.op).next, shown = end ? P.pose(after, S.pat) : { state: after, decor: [] };
      next.width = next.height = w * dpr; picture(next.getContext('2d'), w, w, { ...shown, paper: S.paper, dpr, spot: end ? null : view(app.cur(), now.op, w, w) });
      next.setAttribute('aria-label', '이번 단계를 접은 다음의 모습');
    }
  }
  function run() { if (!stage || film.hidden) return; pace.setAttribute('aria-pressed', now.slow); stage.rate = now.slow ? .35 : 1; stage.loop(0, now.past || 1); }

  // 그림을 톡 누르면 커지고 작아진다. 끌면 돌려 본다
  let press = null;
  pane.addEventListener('pointerdown', e => { press = e.target.tagName === 'CANVAS' ? [e.clientX, e.clientY] : null; });
  pane.addEventListener('pointermove', e => { if (press && e.target === film && Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 8) { press = null; if (!turned) { turned = true; frame(); } } });
  pane.addEventListener('pointerup', () => { if (press) size(now.want === 'small' ? 'big' : 'small'); press = null; });
  $('board').addEventListener('pointerdown', () => { if (now.open && now.want === 'big') size('small'); });
  card.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.stopPropagation(); if (now.want !== 'small') return size('small'); close(); btn.focus({ preventScroll: true }); });

  // 다른 화면이 앞을 가린 동안은 멈춘다
  let veil = false;
  const cover = () => { const v = !!document.querySelector('dialog[open]') || document.body.classList.contains('hall'); if (v === veil) return; veil = v; if (card.hidden || !stage) return; if (v) stage.show(false); else draw(); };
  new MutationObserver(cover).observe(document.body, { attributes: true, attributeFilter: ['open', 'class'], subtree: true });
  new ResizeObserver(() => { if (!card.hidden) { now.at = null; lay(); draw(); } }).observe(desk);

  app.listen((what, x) => {
    if (what === 'open' && (now.brief || now.past)) close();
    else if (what === 'miss' && helps(x.n, op(), S.look)) app.offer({ id: 'slow', label: '천천히 보기', onclick: () => { open({ tab: 'move', slow: true, want: 'fit', brief: true }); app.focusBoard(); } });
    else if (what === 'step' && now.past) close();
    else if (what === 'changed' || what === 'view') sync();
  });
  Object.assign(root.Ori.peek, { open, close, picture, walls, live, soon, around, replay: n => open({ past: Math.min(n, app.at()), want: 'fit' }) });
  Object.defineProperties(root.Ori.peek, { shown: { get: () => !card.hidden }, stage: { get: () => stage } });      // 물을 때마다 지금 값을 답한다
})(globalThis);
