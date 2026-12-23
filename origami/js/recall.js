// 외워서 접기와 기록 재기: 화살표 없이 기억으로 접어 보고, 걸린 시간과 어긋난 거리, 틀린 횟수를 적어 둔다.
// 앞쪽은 화면을 모르는 셈이고 Node에서 시험한다. 저장은 'recall' = { [도안]: 외워서 접은 기록, ['time:' + 도안]: 화살표를 보고 접은 기록 }
(root => {
  const { geom: G, guide } = root.Ori;
  const SIDE = 150, MANY = 300;          // 한 변이 15cm인 색종이로 어림한다. 기록은 이만큼까지만 둔다

  // ── 재는 중인 기록. 바꾸지 않고 새로 만든다. on은 시계가 흐르기 시작한 때이고, 멈춰 있으면 null이다
  const begin = now => ({ on: now, ms: 0, sum: 0, n: 0, miss: 0, peek: 0, helped: false });
  const time = (r, now) => r.ms + (r.on == null ? 0 : now - r.on);
  const rest = (r, now) => r.on == null ? r : { ...r, ms: time(r, now), on: null };
  const wake = (r, now) => r.on == null ? { ...r, on: now } : r;
  const fold = (r, off) => off == null ? r : { ...r, sum: r.sum + off, n: r.n + 1 };
  const wrong = r => ({ ...r, miss: r.miss + 1 }), look = r => ({ ...r, peek: r.peek + 1 }), help = r => ({ ...r, helped: true });
  const result = (r, now) => r.helped ? null : { ms: Math.round(time(r, now)), mm: r.n ? Math.round(r.sum / r.n * SIDE * 10) / 10 : null, miss: r.miss, peek: r.peek };

  // 달라붙기 전에 손을 뗀 자리가 맞는 자리에서 얼마나 벗어났는가. 도안과 다른 모서리를 잡았을 수도 있으므로 잡은 점이 갈 자리와 견준다.
  // moved는 손가락이 움직인 거리(종이 좌표)이고, 손으로 끌지 않았으면 null이다. 그때는 재지 않는다
  function miss({ op, raw, off, auto, grab }, moved) {
    if (auto || !raw || !op.line || (!moved && !grab)) return null;
    if (op.t !== 'fold' && op.t !== 'crease') return off;
    return G.dist(raw, G.reflect(grab ?? G.sub(raw, moved), op.line));
  }

  // 덜 보고 접은 쪽이 낫고, 같으면 빠른 쪽이 낫다
  const better = (a, b) => !b || (a.peek !== b.peek ? a.peek < b.peek : a.ms < b.ms);
  function word(a, best) {
    if (!best) return '첫 기록이에요.';
    if (!better(a, best)) return `가장 좋은 기록: ${say(best.ms)}`;
    return a.peek < best.peek ? `지난번보다 ${best.peek - a.peek}번 덜 보고 접었어요.` : `${say(best.ms - a.ms)} 빨라졌어요. 새 기록이에요.`;
  }
  function say(ms) {
    const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60), part = (v, w) => v ? [v + w] : [];
    return (h ? [h + '시간', ...part(m % 60, '분')] : [...part(m, '분'), ...part(s % 60, '초')]).join(' ');
  }
  const face = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // ── 저장한 표. 망가진 것은 없는 것으로 보고, 못한 기록으로 덮지 않는다
  function read(table, id) {
    const r = Object.hasOwn(table, id) ? table[id] : null, whole = v => Number.isInteger(v) && v >= 0;
    if (!r || typeof r !== 'object' || !Number.isFinite(r.ms) || r.ms <= 0 || !whole(r.miss) || !whole(r.peek) || !(r.mm === null || (Number.isFinite(r.mm) && r.mm >= 0))) return null;
    return { ms: r.ms, mm: r.mm, miss: r.miss, peek: r.peek, at: Number.isFinite(r.at) ? r.at : 0 };
  }
  function write(table, id, rec) {
    const best = read(table, id); if (best && !better(rec, best)) return table;
    const { [id]: _, ...rest } = table; return Object.fromEntries([...Object.entries(rest), [id, rec]].slice(-MANY));
  }

  // 종이의 점과 선만 보고는 찾을 수 없는 자리에 접는 단계인가. 이런 단계는 맞는 자리 가까이에서 끌어당겨 준다
  const loose = (state, ops) => ops.some(op => op.line && (!['fold', 'crease'].includes(op.t) || !root.Ori.snap.targets(state, op.grab).some(m => G.dist(m.p, guide.target(op)) < .004)));

  root.Ori.recall = { begin, time, rest, wake, fold, wrong, look, help, result, miss, better, word, say, face, read, write, loose };
  if (!root.document?.getElementById('menu')) return;

  // ── 화면. 어떻게 접는 중인지는 S.look.rec에 둔다: 'mem' 외워서 접기, 'time' 화살표를 보며 시간 재기. app이 이어서 접기와 처음부터에서 그대로 넘겨준다
  const { store, paper: P, patterns, ui, app } = root.Ori, { $, el, button } = ui, { S } = app, now = () => performance.now();
  let run = null, left = null, last = null, seen = 0, beat = 0;
  const how = () => S.steps ? S.look.rec ?? null : null, mem = () => how() === 'mem', key = (p, h = how()) => h === 'mem' ? p.id : 'time:' + p.id;
  const best = (p, h) => read(store.table('recall'), key(p, h)), timing = () => store.get('timing') === true;

  ui.addIcon('recall', 'M4 4l16 16M9.500 5.500A9 9 0 0 1 12 5c5 0 8.500 4 9.500 7-.5 1.500-1.600 3.200-3.200 4.600M6 7.400C4.200 8.800 3 10.700 2.500 12c1 3 4.500 7 9.500 7 1.200 0 2.300-.2 3.300-.6M9.900 9.900a3 3 0 0 0 4.200 4.200');
  const clock = el('span', { id: 'clock', 'aria-hidden': 'true', hidden: true }), score = el('dl', { id: 'score', hidden: true });
  $('count').after(clock); $('say').after(score);

  // 손가락이 움직인 거리. 어느 모서리를 잡았는지는 이것으로 거꾸로 셈한다
  let down = null, up = null;
  $('board').addEventListener('pointerdown', e => { if (e.isPrimary) down = up = [e.clientX, e.clientY]; });
  $('board').addEventListener('pointermove', e => { if (e.isPrimary && down) up = [e.clientX, e.clientY]; });
  $('board').addEventListener('keydown', () => { down = null; });
  const size = () => app.board.toScreen([1, 0])[0] - app.board.toScreen([0, 0])[0], moved = () => down && G.dist(down, up) > 3 ? G.sub(up, down).map(v => v / size()) : null;
  const held = () => down && guide.open(S.steps, app.at()).some(j => { const { op } = S.steps[j]; return op.line && G.dist(app.board.toScreen(op.grab), down) < guide.GRIP; });

  // 화살표를 잠깐 보여 준다. 그 사이에 접으면 바로 감춘다
  const cover = () => { clearTimeout(seen); seen = 0; if (mem()) Object.assign(S.look, { arrows: false, text: false }); };
  function glance() {
    if (!mem() || !app.step() || seen || app.board.moving()) return;
    if (run) run = look(run); app.hint(''); $('offers').hidden = true;
    seen = setTimeout(() => { cover(); app.changed(); }, 2600); Object.assign(S.look, { arrows: true, text: true }); app.changed();
  }
  const eye = ui.side.add({ id: 'glance', icon: 'front', label: '살짝 보기', when: () => mem() && !!app.step(), onclick: glance });
  eye.append(el('span', { textContent: '살짝 보기' }));

  function start(p) {
    if (app.board.moving()) return;
    if ($('recallbox').open) $('recallbox').close();
    app.openPattern(p, 0, null, { keep: false, look: { arrows: false, text: false, magnet: false, rec: 'mem' }, paper: S.pat?.id === p.id ? S.paper : undefined }); app.focusBoard();
  }
  // 접던 것을 두고 나가면 시계를 멈추고 챙겨 둔다. 그 자리로 돌아오면 이어서 잰다
  function aside() { if (run && last?.at) left = { ...last.at, run: rest(run, now()) }; run = null; }
  function opened({ pat, n, from }) {
    aside(); clearTimeout(seen); seen = 0; last = null;
    if (!how() && timing() && !pat.drill && n === from) S.look.rec = 'time';
    if (!how()) return;
    if (mem()) Object.assign(S.look, { arrows: false, text: false, magnet: false });
    if (n > from && left?.pat.id === pat.id && left.n === n && left.how === how()) { run = wake(left.run, now()); left = null; } else if (n === from) run = begin(now());
  }
  function finish() {
    const r = run && result(run, now()), h = how(), why = run ? '대신 접은 곳이 있어' : '중간부터 접어서'; run = null; if (!h) return;
    last = { r, h, note: r ? word(r, best(S.pat)) : `${why} 기록은 남기지 않았어요.` };
    if (r && !store.set('recall', write(store.table('recall'), key(S.pat), { ...r, at: Date.now() }))) last.note = '이 브라우저가 저장을 막아 기록을 남기지 못했어요.';
    paint();
  }

  function paint() {
    if (!S.steps) aside();
    const h = how(), end = !!S.steps && app.done(), going = !!run && !end;
    if (h) document.body.dataset.recall = h; else delete document.body.dataset.recall;
    clearInterval(beat); clock.hidden = !going || S.view === 'solid';
    if (going) { const tick = () => { clock.textContent = face(time(run, now())); }; tick(); beat = setInterval(tick, 1000); last = { at: { ...app.here(), how: h } }; }
    if (mem() && !end) {
      // 손으로 고를 수 없는 접기는 기억만으로 접을 길이 없으므로 그 단계만 화살표를 보여 준다. 본 것으로 세지 않는다
      const lent = !seen && !root.Ori.practice.hand(app.step().op); if (!seen && S.look.arrows !== lent) { S.look.arrows = lent; return app.changed(); }
      if (lent && S.view === 'desk') { S.look.magnet = true; $('dirs').hidden = false; $('say').textContent = `${root.Ori.kinds.name(app.step().op)}예요. 이 단계는 화살표를 보고 접으세요.`; }
      else if (seen) $('dirs').hidden = false;                 // 잠깐 보는 동안 방향 단추가 사라지면 책상이 움직인다
      else if (S.view === 'desk') { const l = loose(app.cur(), guide.open(S.steps, app.at()).map(j => S.steps[j].op)); S.look.magnet = l; if (l) $('say').textContent = '기억나는 대로 접으세요. 맞는 자리에 가까우면 붙어요.'; }
    }
    const show = end && h && last?.note && S.view === 'desk'; score.hidden = !show || !last.r;
    if (show) {
      $('say').textContent = `${last.h === 'mem' ? '외워서 접었어요!' : '끝까지 접었어요!'} ${last.note}`;
      if (last.r) score.replaceChildren(...cells(last.r, last.h).map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
      const film = $('next').firstElementChild; $('next').replaceChildren(button(last.h === 'mem' ? '한 번 더 외워 접기' : '외워서 접기', () => start(S.pat), { className: 'tab blue' }), button('내 기록', open, { className: 'tab' }), ...(film ? [film] : [])); film?.classList.remove('blue');
    } else if (end && !h && !S.pat.drill && S.view === 'desk') $('next').append(button('외워서 접기', () => start(S.pat), { className: 'tab' }));
  }
  const cells = (r, h) => [['걸린 시간', say(r.ms)], ...(r.mm == null ? [] : [['어긋남', `${r.mm.toFixed(1)}mm`]]), ['틀림', `${r.miss}번`], ...(h === 'mem' ? [['살짝 보기', `${r.peek}번`]] : [])];

  app.listen((what, x) => {
    if (what === 'open') opened(x);
    else if (what === 'step') {
      if (!run) return; cover(); run = x.auto ? help(run) : fold(run, miss(x, moved())); down = null;
      if (x.auto && app.step()) app.hint('대신 접어서 이번에는 기록이 남지 않아요.');
    } else if (what === 'miss') {
      if (run) run = wrong(run); if (!mem()) return;
      if (x.why === 'grab' && held()) app.hint(guide.SAY.line);      // 맞는 모서리를 엉뚱한 쪽으로 끌었을 때
      if (x.n >= 2) app.offer({ id: 'glance2', label: '살짝 보기', onclick: glance });
    } else if (what === 'jump') { if (run && x.to > x.from) run = help(run); }
    else if (what === 'view') { if (x === 'solid' && run && mem() && app.step()) run = look(run); }
    else if (what === 'done') finish();
    else if (what === 'changed') paint();
  });
  $('leaf').addEventListener('click', () => { if (run && mem() && app.step()) run = look(run); });      // 접는 법 한 장을 펴 보는 것도 보는 것이다
  document.addEventListener('visibilitychange', () => { if (run) run = document.hidden ? rest(run, now()) : wake(run, now()); });

  // ── 고르는 창: 끝까지 접어 본 도안과 그 기록
  const box = el('dialog', { id: 'recallbox', className: 'big', 'aria-labelledby': 'recallname' }), list = el('div', { id: 'recalls' }), flip = el('input', { type: 'checkbox', id: 'timing' });
  box.append(el('h2', { id: 'recallname', textContent: '외워서 접기' }), el('p', { className: 'soft', textContent: '화살표와 설명 없이 기억으로만 접어요. 막히면 책상 위의 살짝 보기를 누르세요.' }), list,
    el('label', { className: 'flip' }, flip, el('span', { textContent: '따라 접을 때도 기록 재기' })), el('div', { className: 'row' }, el('button', { type: 'button', className: 'tab red', data: { close: '' }, textContent: '닫기' })));
  document.body.append(box); flip.onchange = () => store.set('timing', flip.checked);
  function tile(p) {
    const r = best(p, 'mem'), t = best(p, 'time'), line = r ? `${say(r.ms)}${r.peek ? `, ${r.peek}번 봄` : ''}` : t ? `따라 접기 ${face(t.ms)}` : '기록 없음';
    return el('button', { type: 'button', className: 'quizcard', 'aria-label': `${p.name}, ${line}`, onclick: () => start(p) }, ui.lazy(() => P.thumb(p, 84, 84)), el('strong', { textContent: p.name }), el('small', { textContent: line }));
  }
  function open() {
    const done = store.table('done'), t = store.table('recall'), at = p => Math.max(read(t, p.id)?.at ?? 0, read(t, 'time:' + p.id)?.at ?? 0);
    const all = [...app.works(), ...patterns.filter(p => done[p.id])].map((p, i) => [p, at(p), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(a => a[0]), wait = left?.how === 'mem' && app.find(left.pat.id) ? left : null;
    list.replaceChildren(...(wait ? [el('div', { className: 'row start' }, button(`${wait.pat.name} ${wait.n + 1}단계부터 이어서`, () => { box.close(); app.resume(wait); }, { className: 'tab blue' }))] : []),
      ...(all.length ? [el('div', { className: 'quizgrid' }, ...all.map(tile))] : [el('div', { className: 'nothing' }, el('p', { textContent: '아직 완성한 도안이 없어요. 도안 하나를 끝까지 접으면 여기에 모여요.' }), button('도안집 열기', () => { box.close(); app.shelf(true); }, { className: 'tab blue' }))]));
    flip.checked = timing(); if (!box.open) box.showModal();
  }
  ui.menu.add({ id: 'm-recall', icon: 'recall', label: '외워서 접기', onclick: open, before: 'leaf' });
  Object.assign(root.Ori.recall, { start, open });
})(globalThis);
