// 도면 접기와 도면 맞히기 화면. 셈은 sheet.js가 하고, 채점은 app.openQuiz의 own으로 스스로 한다.
// 도전 창에 끼워 넣을 때: Ori.sheetplay.sections() → [{ id, name, say, got, all, make() }]
//   name 묶음 이름, say 한 줄 설명, got와 all 받은 별과 모든 별(맞히기는 맞힌 도안 수와 모든 도안 수), make() 그 묶음의 화면을 새로 만든 요소. 문제를 고르면 열린 창은 스스로 닫는다
// 별은 'stars' 표에 둔다: 'c:' + 도안 이름표 = 도면 접기의 별 1~3, 'g:' + 도안 이름표 = 도면 맞히기에서 맞힌 도안(1). 가장 길게 이어 맞힌 수는 'guess' = { best }
(root => {
  if (!root.document?.getElementById('menu')) return;
  const { sheet: T, solid: D, geom: G, papers, paper: P, kinds, store, ui, app, sound, LEVELS } = root.Ori, { $, el, button, toast, josa } = ui, { S } = app;
  const ID = 'domyeon', FACE = '#f5d77e', BACK = '#fffdf4', GLOW = '#7be3ea';
  const got = id => { const v = store.table('stars')[id]; return Number.isFinite(v) ? Math.max(0, Math.min(3, v | 0)) : 0; }, badge = n => el('span', { className: 'stars', 'aria-label': `별 ${n}개` }, ...[1, 2, 3].map(k => { const s = ui.icon('star'); if (k <= n) s.classList.add('on'); return s; }));
  ui.addIcon('puzzle', 'M4 4h16v16H4zM4 13l9-9M4 20l7-7M13 20l7-7M16.500 8.500v.010M11 13h9');

  // ── 그림
  // 도면이 그려진 색종이. 뒷면에는 골과 산이 바뀐 선을 그려, 어느 쪽에서 보아도 파란 선은 앞으로 접는 선이다. glow는 힌트로 칠할 선, dot은 손으로 잡을 곳
  function print(g, glow = [], dot = null) {
    const side = up => { const c = P.sheet(1024), x = c.getContext('2d'); x.fillStyle = up ? FACE : BACK; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.scale(1024, 1024); T.draw(x, glow, { w: .036, solid: true, ink: GLOW }); T.draw(x, g.lines, { w: .0085, swap: !up, halo: 'rgba(255,255,255,.75)' }); if (dot) { x.beginPath(); x.arc(...dot, .026, 0, 7); x.fillStyle = GLOW; x.fill(); x.lineWidth = .01; x.strokeStyle = '#14606a'; x.stroke(); } return c; };
    // 색종이 서랍에는 나오지 않게 숨겨 둔다
    Object.defineProperty(papers.colors, ID, { value: { name: '도면 종이', front: FACE, back: BACK, group: 'sheet', photo: side(true), photoBack: side(false) }, configurable: true, enumerable: false }); P.forget(ID);
  }
  // 펼친 종이의 작은 그림. 책상에 처음 놓이는 방향 그대로이고, hit는 이미 접은 선
  function picture(lines, start, size, hit = null) {
    const c = P.sheet(size * 2), x = c.getContext('2d'), a = (start.deg ?? 0) * Math.PI / 180, k = size * 2 * .9 / (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))), w = 2.6 / k;
    x.translate(size, size); x.rotate(a); x.scale(k, k); x.fillStyle = BACK; x.fillRect(-.5, -.5, 1, 1); x.strokeStyle = '#3a3632'; x.lineWidth = w * .8; x.strokeRect(-.5, -.5, 1, 1);
    T.draw(x, lines, { w, swap: !start.up }); if (hit) T.draw(x, hit, { w: w * 1.9, solid: true, ink: '#1f9d57', halo: BACK }); return c;
  }

  // ── 도면 접기
  let now = null;
  const SAY = '파란 선은 앞으로, 빨간 선은 뒤로 접으세요.', mine = () => S.quiz?.own === own;
  const label = p => got('c:' + p.id) ? p.name : `도면 ${T.list().indexOf(p) + 1}`;
  // 손으로 고를 수 없는 접기가 든 도안은 도면만 보고는 접을 수 없다. 도안을 접어 만들어 봐야 알 수 있으므로 필요할 때만 묻는다
  const can = p => p.steps.every(s => root.Ori.practice.hand(s.op));
  function start(p) {
    if (app.board.moving()) return; if (!can(p)) return ui.toast('손으로 고를 수 없는 접기가 있어 아직 못 푸는 도면이에요.');
    document.querySelector('dialog[open]')?.close();
    const g = T.goal(p); print(g); now = { p, g, seen: null, hints: 0, glow: null, extra: 0 };
    app.openQuiz({ id: 'c:' + p.id, name: label(p), start: p.start, paper: ID, par: g.par, say: SAY, own, won: false }); app.focusBoard();
  }
  const own = {
    grade() {
      const q = S.quiz, s = app.cur(); if (now.seen === s) return; now.seen = s;
      const r = T.judge(s, now.g), extra = r.extra.reduce((t, c) => t + G.dist(c.a, c.b), 0);
      $('aim').replaceChildren(q.won ? P.thumb(now.p, 76, 76) : picture(now.g.lines, now.p.start, 76, r.hit), el('b', { textContent: `${q.won ? 100 : r.rate}%` }));
      if (now.glow != null && T.next(s, now.g)?.i !== now.glow) { now.glow = null; print(now.g); }
      if (q.won || !app.at()) return;
      if (r.ok) return win(q);
      if (extra > now.extra + .02 && !T.onWay(s, now.g)) app.hint('도면에 없는 선이 생겼어요. 되돌려 볼까요?');
      now.extra = extra;
    },
    // 다음에 접을 선을 종이 위에 칠해 준다
    tip() {
      const n = T.next(app.cur(), now.g); if (!n) return app.hint('그려진 선은 다 접었어요. 남는 선이 없는지 보세요.');
      const { op, page } = now.p.steps[n.i], h = T.onWay(app.cur(), now.g) ? T.handle(now.g.states[n.i], op) : null, side = h ? T.shown(app.cur(), h) : 0, special = op.t !== 'fold' || op.dir === 'in' ? kinds?.name(op) : '';
      if (now.glow !== n.i) { now.hints++; now.glow = n.i; print(now.g, n.lines, side ? h.src : null); app.board.refresh(); }
      if (side < 0) return app.hint('먼저 뒤집기 단추를 누르세요. 접을 곳은 뒷면에 있어요.');
      const how = page ? '하늘색 점을 잡고 책장처럼 옆으로 넘기세요.' : side ? '하늘색 점을 잡고 하늘색 선대로 접으세요.' : '하늘색으로 칠한 선을 접을 차례예요.';
      app.hint(special ? `${how.replace('하늘색 선', '선')} ${special}예요.` : how);
    },
    restart() { start(now.p); },
    next() { const all = T.list(), i = all.indexOf(now.p), rest = [...all.slice(i + 1), ...all.slice(0, i)]; start(rest.find(p => !got('c:' + p.id) && can(p)) ?? rest.find(can) ?? now.p); }
  };
  // 책상은 종이를 잡을 때마다 달라붙을 자리를 snap에 묻는다. 도면을 접는 동안에만 그려진 선의 자석을 더해 준다. 다른 때는 snap이 준 것을 그대로 돌려준다
  const { snap } = root.Ori, { targets, reach } = snap, plus = (state, grab, op, usual) => mine() && !S.quiz.won ? T.sift(state, T.pulls(state, now.g.lines, grab, op), usual) : usual;
  snap.targets = (state, grab) => plus(state, grab, { t: 'fold' }, targets(state, grab));
  snap.reach = (state, grab, kind) => { const k = typeof kind === 'string' ? kinds.list.find(k => k.id === kind) : kind, usual = reach(state, grab, kind); return ['fold', 'crease'].includes(k.t) ? usual : plus(state, grab, { t: k.t, dir: k.dir ?? k.dirs?.[0], n: k.n ?? 1 }, usual); };
  function win(q) {
    const id = 'c:' + now.p.id, folds = S.ops.filter(o => o.line && o.t !== 'crease').length, n = T.stars(folds, q.par, now.hints), was = store.table('stars');
    Object.assign(q, { won: true, stars: n, name: now.p.name, say: `${josa(now.p.name, '이었어요', '였어요')}! ${n === 3 ? '힌트 없이 가장 적게 접었어요.' : now.hints ? '힌트 없이 접으면 별이 늘어요.' : `${q.par}번 만에 접으면 별이 셋이에요.`}` });
    store.set('stars', { ...was, [id]: Math.max(got(id), n) }); now.seen = null;
    app.changed(); app.board.celebrate(); sound.star(); app.tell('won', { id, n });
  }
  app.listen(what => {
    if (what !== 'changed') return;
    if (mine()) document.body.dataset.own = 'sheet'; else { delete document.body.dataset.own; if (S.paper === ID) { S.paper = S.free?.paper ?? 'dahong'; app.board.refresh(); } return; }
    own.grade(); if (S.quiz.won && $('next').children.length && !$('next').querySelector('.stars')) $('next').prepend(badge(S.quiz.stars));
  });

  let level = null;
  function tiles() {
    const all = T.list(), s = store.table('stars'), names = LEVELS.filter(l => all.some(p => p.level === l)), grid = el('div', { className: 'quizgrid' }), chips = el('div', { className: 'chips', role: 'group', 'aria-label': '난이도' });
    if (!names.includes(level)) level = names.find(l => all.some(p => p.level === l && !s['c:' + p.id])) ?? names[0];
    const draw = () => {
      for (const b of chips.children) b.setAttribute('aria-pressed', b.dataset.l === level);
      grid.replaceChildren(...all.filter(p => p.level === level).map(p => { const n = got('c:' + p.id), name = label(p), folds = p.steps.filter(s => s.op.line && s.op.t !== 'crease').length; return el('button', { type: 'button', className: 'quizcard', 'aria-label': `${name}, 접기 ${folds}번, 별 ${n}개`, onclick: () => start(p) }, ui.lazy(() => { if (!can(p)) lock(p); return picture(T.final(p), p.start, 84); }), el('strong', { textContent: name }), el('small', { textContent: `접기 ${folds}번` }), badge(n)); }));
      // 아직 손으로 고를 수 없는 접기가 든 문제는 눌러도 풀 수 없으므로 까닭을 적고 막아 둔다
      function lock(p) { const b = grid.children[all.filter(q => q.level === level).indexOf(p)], k = p.steps.map(s => s.op).find(op => !root.Ori.practice.hand(op)); if (!b) return; b.disabled = true; b.querySelector('small').textContent = `${kinds.name(k)}가 있어 아직 못 풀어요`; b.querySelector('.stars').remove(); }
    };
    chips.append(...names.map(l => button(l, () => { level = l; draw(); }, { data: { l } }))); draw(); return el('div', { className: 'sheets' }, chips, grid);
  }

  // ── 도면 맞히기: 선만 보고 접은 모양을 고른다. 고르면 종이가 스스로 접혀 답을 보여 준다
  const play = { streak: 0, seed: Math.floor(Math.random() * 1e9), recent: [], q: null, picked: null, later: null };
  const best = () => { const v = store.table('guess').best; return Number.isInteger(v) && v > 0 ? v : 0; };
  let stage = null, tried = false; const film = el('canvas', { className: 'gfilm', 'aria-label': '도면대로 접히는 모습. 끌면 돌아가요.' });
  const make = streak => T.ask(play.seed = (play.seed * 31 + 17) % 1e9, streak, play.recent);
  function fresh() { play.q = play.later ?? make(play.streak); play.later = play.picked = null; play.recent = [...play.recent, play.q.options[play.q.right].p.id].slice(-20); }
  const title = o => o.full ? o.p.name : `접다 만 ${o.p.name}`;
  // 실루엣. 답을 고른 뒤에는 색종이로 접은 모습
  function shape(o, bare) {
    const c = P.sheet(240), x = c.getContext('2d'), v = o.full ? P.pose(o.state, o.p) : { state: o.state, decor: [] }, b = P.extent(bare ? { state: v.state, decor: [] } : v), k = Math.min(240 * .82 / Math.max(b.x1 - b.x0, b.y1 - b.y0), 330);
    x.translate(120, 120); x.scale(k, k); x.translate(-(b.x0 + b.x1) / 2, -(b.y0 + b.y1) / 2);
    if (!bare) { P.decorate(x, v.decor, o.p.paper, true); P.draw(x, v.state, o.p.paper, { px: 1.6 / k, dpr: .8, rim: .6 }); P.decorate(x, v.decor, o.p.paper, false); return c; }
    x.fillStyle = x.strokeStyle = '#2b4a4d'; x.lineWidth = 1.5 / k; x.lineJoin = 'round'; for (const f of v.state) { x.beginPath(); f.poly.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.stroke(); } return c;
  }
  function stop() { stage?.pause(); stage?.show(false); film.remove(); }
  function guess() {
    stop(); if (!play.q) fresh();
    const box = el('div', { className: 'guess' }), q = play.q, a = q.options[q.right], say = el('p', { className: 'gsay', role: 'status' }), sheet = el('div', { className: 'gsheet' }, picture(a.lines, a.p.start, 200)), opts = el('div', { className: 'gopts' }), foot = el('div', { className: 'gfoot' }), score = el('p', { className: 'gscore' });
    const cells = q.options.map((o, i) => { const name = el('small'), b = el('button', { type: 'button', className: 'gopt', 'aria-label': `보기 ${i + 1}`, onclick: () => pick(i) }, shape(o, true), name); b.name_ = name; return b; }); opts.append(...cells);
    const count = () => { score.replaceChildren(el('span', {}, '연달아 ', el('b', { textContent: `${play.streak}번` })), el('small', { textContent: `가장 길게 ${best()}번` })); };
    function pick(i) {
      if (play.picked != null) return; play.picked = i;
      const ok = i === q.right; play.streak = ok ? play.streak + 1 : 0; sound[ok ? 'star' : 'undo']();
      if (ok) { if (play.streak > best()) store.set('guess', { best: play.streak }); if (a.full && !got('g:' + a.p.id)) store.set('stars', { ...store.table('stars'), ['g:' + a.p.id]: 1 }); }
      reveal(true);
    }
    function reveal(live) {
      const i = play.picked, ok = i === q.right; count();
      cells.forEach((b, j) => { const o = q.options[j]; b.disabled = true; b.firstChild.replaceWith(shape(o, false)); b.name_.textContent = title(o); b.setAttribute('aria-label', `${title(o)}${j === q.right ? ', 맞는 모양' : j === i ? ', 고른 모양' : ''}`); b.classList.toggle('good', j === q.right); b.classList.toggle('bad', j === i && !ok); });
      say.textContent = ok ? `맞았어요! ${josa(title(a), '이에요', '예요')}.` : `아쉬워요. 답은 ${josa(title(a), '이에요', '예요')}.`;
      const more = button('다음 문제', () => { fresh(); const n = guess(); box.replaceWith(n); n.querySelector('.gopt').focus({ preventScroll: true }); }, { className: 'tab blue' });
      foot.replaceChildren(more, button('이 도안 접기', () => { document.querySelector('dialog[open]')?.close(); app.openPattern(a.p); app.focusBoard(); }, { className: 'tab' })); if (live) { more.focus({ preventScroll: true }); foot.scrollIntoView({ block: 'nearest' }); }
      show();
    }
    // 답이 접히는 모습. 단계가 많으면 빨리 돌려 일곱 초쯤에 끝낸다
    function show() {
      sheet.append(film); if (!tried) { tried = true; stage = root.Ori.stage(film); } if (!stage) return film.remove();
      const ops = a.p.steps.slice(0, a.n).map(s => s.op), o = a.full ? root.Ori.film.reel(a.p) : { film: D.film(a.p.start, ops), paper: a.p.paper, decor: [], open: [] };
      stage.show(true); stage.load(o, 0); stage.rate = Math.max(1, ops.length * 1.3 / 6.5); if (stage.calm()) stage.seek(stage.end()); else stage.play();
    }
    say.textContent = '이 선대로 접으면 어떤 모양이 될까요?'; count(); box.append(say, sheet, opts, el('div', { className: 'gend' }, score, foot));
    if (play.picked != null) requestAnimationFrame(() => box.isConnected && reveal(false));
    // 다음 문제는 보는 동안 미리 만들어 둔다
    else setTimeout(() => { if (play.q === q && play.picked == null && box.isConnected) play.later = make(play.streak + 1); }, 700);
    return box;
  }
  document.addEventListener('close', stop, true);

  function sections() {
    const all = T.list(), s = store.table('stars');
    return [
      { id: 'sheets', name: '도면 접기', say: '종이에 그려진 선을 모두 접으면 어떤 작품이 될까요?', got: all.reduce((t, p) => t + got('c:' + p.id), 0), all: all.length * 3, make: () => { stop(); return tiles(); } },
      { id: 'guess', name: '도면 맞히기', say: '펼친 종이의 선만 보고 접은 모양을 골라요.', got: all.filter(p => s['g:' + p.id]).length, all: all.length, make: guess }
    ];
  }

  // ── 더보기에서 여는 창
  const box = el('dialog', { id: 'sheetbox', className: 'big', 'aria-labelledby': 'sheetname' }), tabs = el('div', { className: 'chips two', role: 'group', 'aria-label': '놀이 고르기' }), say = el('p', { className: 'soft' }), body = el('div', { id: 'sheetbody' });
  box.append(el('h2', { id: 'sheetname', textContent: '도면 놀이' }), tabs, say, body, el('div', { className: 'row' }, el('button', { type: 'button', className: 'tab red', data: { close: '' }, textContent: '닫기' }))); document.body.append(box);
  let tab = 'sheets';
  function show(id = tab) {
    tab = id; const list = sections(), sec = list.find(s => s.id === id);
    tabs.replaceChildren(...list.map(s => button(s.name, () => { show(s.id); [...tabs.children].find(b => b.dataset.id === s.id).focus({ preventScroll: true }); }, { data: { id: s.id }, 'aria-pressed': s.id === id })));
    say.textContent = sec.say; say.hidden = id === 'guess'; body.replaceChildren(sec.make());
  }
  function open(id) { show(id); if (!box.open) box.showModal(); box.scrollTop = 0; }
  ui.menu.add({ id: 'm-sheet', icon: 'puzzle', label: '도면 놀이', onclick: () => open(), before: 'leaf' });
  root.Ori.sheetplay = { sections, open, start };
})(globalThis);
