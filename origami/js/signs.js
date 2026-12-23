// 접기의 이름표: 단계 설명 앞의 이름표, 눌러 보는 카드, '더 많은 접기'에서 고르기. 그림은 접기마다 하나인 본보기(samples.js)로 그린다.
(root => {
  // 이 단계에 붙일 이름표 { id, name, text }. 앞으로와 뒤로는 선의 색만으로 알 수 있으므로 붙이지 않는다
  // 화살표를 감추었거나 다른 글을 보이는 동안에는 답을 알려 주는 셈이므로 없다
  function label({ steps, look }, op, text) {
    if (!steps || !look.arrows || look.text !== true || !op) return null;
    const k = root.Ori.kinds.of(op); if (!k || !k.dirs.length || ['front', 'back'].includes(k.id)) return null;
    return { id: k.id, name: k.name, text: text.startsWith(k.name + ': ') ? text.slice(k.name.length + 2) : text };      // 설명이 접기 이름으로 시작하면 이름표가 그 말을 대신한다
  }
  (root.Ori ||= {}).signs = { label };
})(globalThis);

// ── 화면
(root => {
  if (!root.document) return;
  const { app, ui, kinds, marks: M, samples, solid, guide, fold: F, paper: P, store } = root.Ori, { $, el, button, icon } = ui, S = app.S;
  const calm = root.matchMedia('(prefers-reduced-motion: reduce)'), NEW = kinds.list.filter(k => !guide.plain(k)), row = id => kinds.list.find(k => k.id === id);

  // ── 그림: 본보기를 접기 전(t = 0)에는 기호와 함께, 접는 도중과 접은 뒤에는 모습만 그린다
  const rooms = {};
  function room(id) {                                              // 접기 전과 뒤가 모두 들어오는 네모
    if (!rooms[id]) { const { state, op } = samples.of(id), b = guide.room(F.bbox(state), [op]), e = F.bbox(F.applyOp(state, op)); rooms[id] = { x0: Math.min(b.x0, e.x0), x1: Math.max(b.x1, e.x1), y0: Math.min(b.y0, e.y0), y1: Math.max(b.y1, e.y1) }; }
    return rooms[id];
  }
  function draw(c, id, t = 0, { x = 0, w = c.width, dpr = 1, signs = true, pad = 34 * dpr } = {}) {
    const { state, op } = samples.of(id), b = room(id), h = c.height, ctx = c.getContext('2d'), s = Math.min((w - pad * 2) / (b.x1 - b.x0), (h - pad * 1.5) / (b.y1 - b.y0)), px = dpr / s;
    ctx.save(); ctx.translate(x + w / 2 - (b.x0 + b.x1) / 2 * s, h / 2 - (b.y0 + b.y1) / 2 * s); ctx.scale(s, s);
    P.draw(ctx, t ? solid.glance(state, op, t) : state, 'dahong', { px, dpr });
    if (!t && signs) { M.tint(ctx, op, state, px); for (const l of M.lines(op, state)) M.crease(ctx, l.line, state, l.kind, px, .9, l.set, l.over); M.push(ctx, state, op, px); M.arrow(ctx, op, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], px, .3); }
    ctx.restore();
  }
  function picture(id, w, h, t = 0, opt = {}) { const dpr = Math.min(root.devicePixelRatio || 1, 2), c = P.sheet(w * dpr, h * dpr); draw(c, id, t, { dpr, ...opt }); return c; }

  // ── 카드: 움직이는 그림과 한 문장. 접기를 처음 만나면 한 번 스스로 열린다
  let now = null, raf = 0;
  function play(t0) {
    const c = $('signpic'), id = now, dpr = c.width / 300; cancelAnimationFrame(raf);
    if (calm.matches) { c.getContext('2d').clearRect(0, 0, c.width, c.height); draw(c, id, 0, { w: c.width / 2, dpr: dpr * .8 }); draw(c, id, 1, { x: c.width / 2, w: c.width / 2, dpr: dpr * .8 }); return; }
    raf = requestAnimationFrame(function tick(at) {
      if (now !== id || !$('signbox').open) return;
      // 기호를 1.1초 보여 주고, 1.5초 동안 접고, 접은 모습을 0.9초 보여 준다
      const ms = (at - (t0 ??= at)) % 3500, k = ms < 1100 ? 0 : Math.min(1, (ms - 1100) / 1500);
      c.getContext('2d').clearRect(0, 0, c.width, c.height); draw(c, id, k * k * (3 - 2 * k), { dpr }); raf = requestAnimationFrame(tick);
    });
  }
  function card(id, op = samples.of(id).op) {
    const k = row(id), T = root.Ori.practice; now = id;
    $('signname').textContent = k.name; $('signmark').style.background = M.MARK[id].c; $('signmark').replaceChildren(icon('k-' + id));
    $('signsay').textContent = kinds.say(op); $('signwhat').textContent = k.what;
    $('signtry').hidden = !T?.start || S.pat?.drill || !T.first(store.table('drills'), id);
    if (!$('signbox').open) $('signbox').showModal(); play();
  }
  $('signtry').onclick = () => { const T = root.Ori.practice; $('signbox').close(); T.start(T.first(store.table('drills'), now), undefined, S.steps && app.at() > S.from ? app.here() : undefined); };
  $('signbox').addEventListener('close', () => { now = null; cancelAnimationFrame(raf); app.focusBoard(); });

  // ── 이름표
  function dress() {
    const op = app.step()?.op, say = $('say'), text = say.textContent, k = root.Ori.signs.label(S, op, text); if (!k) return;
    const chip = el('button', { type: 'button', className: 'chip', title: '어떤 접기인지 보기', onclick: () => card(k.id, op) }, icon('k-' + k.id), el('span', { textContent: k.name })); chip.style.setProperty('--kind', M.MARK[k.id].c);
    say.replaceChildren(chip, ' ' + k.text);
    // 쪽지의 높이는 변하지 않아야 한다. 넘치면 이름을 감추고, 그래도 넘치면 이름표를 뺀다
    const room = parseFloat(getComputedStyle(say).minHeight), over = () => say.offsetHeight > room + 2;
    if (over()) chip.classList.add('tight'); if (over()) say.textContent = text;
    meet(k.id, op);
  }
  let timer = 0; const seen = new Set();
  function meet(id, op) {
    clearTimeout(timer); if (!NEW.some(k => k.id === id) || seen.has(id) || S.pat.drill || store.table('met')[id]) return;
    const pat = S.pat, n = app.at();
    timer = setTimeout(function wait() {
      if (S.pat !== pat || app.at() !== n || seen.has(id)) return;
      // 접는 중이거나 다른 화면을 보고 있으면 돌아올 때까지 기다린다
      if (app.board.moving() || S.view !== 'desk' || document.querySelector('dialog[open]') || document.documentElement.classList.contains('intro') || document.body.matches('.hall, .shelf')) { timer = setTimeout(wait, 600); return; }
      seen.add(id); store.set('met', { ...store.table('met'), [id]: 1 }); card(id, op);
    }, 700);
  }
  app.listen(what => { if (what === 'changed') { clearTimeout(timer); dress(); } });
  root.addEventListener('resize', () => { if ($('say').querySelector('.chip')) app.changed(); });

  // ── 더 많은 접기
  function choose() {
    if (!$('folds').children.length) $('folds').append(...NEW.map(k => el('li', {}, button('', () => { $('foldbox').close(); app.use(k.id); app.focusBoard(); }, { data: { kind: k.id } }))));
    for (const b of $('folds').querySelectorAll('button')) {
      const id = b.dataset.kind, k = row(id), m = el('i', {}, icon('k-' + id)); m.style.background = M.MARK[id].c;
      b.setAttribute('aria-pressed', app.kind() === id);
      b.replaceChildren(picture(id, 92, 76, id === 'sink' ? .7 : .5, { pad: 14 }), el('span', {}, el('strong', {}, m, k.name), el('small', { textContent: k.what })));
    }
    $('plainfold').hidden = !NEW.some(k => k.id === app.kind()); $('foldbox').showModal();
  }
  $('morekinds').onclick = choose; $('plainfold').onclick = () => { $('foldbox').close(); app.use('front'); app.focusBoard(); };

  Object.assign(root.Ori.signs, { card, picture, draw, choose });
})(globalThis);
