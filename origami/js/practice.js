// 연습장: 접기 하나만 골라 네 단계로 익힌다. 보기 → 화살표 보고 → 화살표 없이 → 세 번 연달아.
// 앞쪽은 화면을 모르는 셈이고 Node에서 시험한다. 연습 문제는 drills.js에 있다.
// 기록은 drills = { [연습의 id]: { level, best, n } }. level은 마친 단계의 수(0~4)라 올라가기만 하고, best는 가장 길게 이어서 성공한 횟수다.
// 도안에서 손으로 접어 본 접기는 'k:접기' = { n }으로 적어 두고 다시 권하지 않는다
(root => {
  const { drills } = root.Ori, STAGES = ['보기', '화살표 보고', '화살표 없이', '세 번 연달아'], NEED = 3, BASIC = ['front', 'back', 'crease'];
  const count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  const read = (t, id) => { const r = t?.[id]; return { level: Math.min(STAGES.length, count(r?.level)), best: count(r?.best), n: count(r?.n) }; };
  function gain(t, id, { level = 0, streak = 0, n = 0 }) { const r = read(t, id); return { ...t, [id]: { level: Math.max(r.level, level), best: Math.max(r.best, streak), n: r.n + n } }; }

  // 연습 한 판 { stage, streak }. 접으면 마친 단계의 수(level)를 붙여 돌려준다. 대신 접은 것은 본 것으로만 친다
  function fold({ stage, streak }, auto = false) {
    if (auto) return { stage, streak: 0, level: stage < 2 ? 1 : 0 };
    if (stage < 3) return { stage, streak: 0, level: Math.max(2, stage + 1) };
    return { stage, streak: streak + 1, level: streak + 1 >= NEED ? 4 : 3 };
  }
  const miss = r => ({ ...r, streak: 0 });
  const stage = r => Math.min(STAGES.length - 1, r.level);

  // 다음에 할 연습: 같은 접기의 다음 것, 그다음 접기의 차례. 다 익혔으면 null
  function next(t, id) { const i = drills.findIndex(d => d.id === id), all = [...drills.slice(i + 1), ...drills.slice(0, i + 1)].filter(d => read(t, d.id).level < 4); return all.find(d => d.kind === drills[i]?.kind) ?? all[0] ?? null; }
  function first(t, kind) { const own = drills.filter(d => d.kind === kind); return own.find(d => read(t, d.id).level < 4) ?? own[0] ?? null; }
  const known = (t, kind) => BASIC.includes(kind) || count(t?.['k:' + kind]?.n) > 0 || drills.some(d => d.kind === kind && read(t, d.id).level >= 2);

  root.Ori.practice = { STAGES, NEED, read, gain, fold, miss, stage, next, first, known };
})(globalThis);

// ── 화면
(root => {
  if (!root.document) return;
  const { app, ui, drills, practice: T, fold: F, kinds, patterns, store, peek } = root.Ori, { $, el, button, josa } = ui, S = app.S;
  const SIZE = ['큰 종이', '작은 자리', '두꺼운 종이'], kind = id => kinds.list.find(k => k.id === id), table = () => store.table('drills');
  // 화살표를 감추어도 손으로 고를 수 있는 접기인가. 고를 수 없는 접기는 화살표를 보며 익힌다. 외워서 접기와 도면 접기도 여기에 묻는다
  const HAND = ['front', 'back', 'in', 'crease'], blind = id => app.kinds ? app.kinds().includes(id) : HAND.includes(id), hand = op => { const k = kinds.of(op); return !k?.dirs.length || blind(k.id); };
  const before = new Map(), prior = d => before.get(d) ?? (before.set(d, F.run(d.p.start, d.p.steps.slice(0, d.from).map(s => s.op))), before.get(d)), goal = d => d.p.steps[d.from].op;

  // now = { d, stage, streak, auto, back } 지금 하는 연습. back은 연습하러 오기 전에 접던 자리
  let now = null, timer = 0;
  const live = () => !!now && S.pat === now.d.p, track = el('ol', { id: 'stages', hidden: true, 'aria-label': '연습 단계' }); $('say').before(track);

  function start(d, stage = T.stage(T.read(table(), d.id)), back = now?.back ?? waiting()) {
    if (stage === 2 && !blind(d.kind)) stage = 3;
    document.querySelector('dialog[open]')?.close(); now = { d, stage, streak: 0, auto: false, back }; lay(); app.focusBoard();
  }
  const waiting = () => S.steps && !S.pat.drill && !app.done() && app.at() > S.from ? app.here() : null;
  function lay() {
    const { d, stage } = now, op = goal(d), hide = stage >= 2 && blind(d.kind), k = kind(d.kind); now.auto = false; clearTimeout(timer);
    const text = hide ? `기억나는 대로 접어 보세요. ${josa(k.name, '이에요', '예요')}.` : stage ? kinds.say(op) : k.what;
    app.openPattern(d.p, d.from, null, { from: d.from, look: { arrows: !hide, text, magnet: !hide || root.Ori.recall.loose(prior(d), [op]) } });
    if (!stage && live()) { peek.open({ tab: 'move', slow: true, want: 'fit', brief: true }); invite(); settle(); }
  }
  const invite = () => { app.offer({ id: 'try', label: '접어 볼래요', onclick: () => go(1) }); put(); };
  // 권하는 단추의 자리: 잡는 점과 화살표 끝에서 손가락 하나만큼 떨어진 첫 구석. 그런 곳이 없으면 가장 먼 구석
  function put() {
    const box = $('offers'), op = app.step()?.op; if (!op?.line || box.hidden) return; const pts = [op.grab, root.Ori.guide.target(op)].map(p => app.board.toScreen(p, true)); let best = -1, spot;
    for (const s of ['right', 'left', 'top']) {
      box.dataset.spot = s; const r = box.getBoundingClientRect(), d = Math.min(...pts.map(([x, y]) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))));
      if (d > best) { best = d; spot = s; } if (d >= 44) break;
    }
    box.dataset.spot = spot;
  }
  // 화면을 돌리거나 창의 크기를 바꾸면 빨간 점의 자리도 달라지므로 단추를 놓을 곳을 다시 고른다
  let turned = 0;
  const settle = () => { clearTimeout(turned); turned = setTimeout(() => { if ($('offers').querySelector('[data-id=try], [data-id=learn]')) put(); }, 350); };
  root.addEventListener('resize', settle);
  function go(stage) { now.stage = stage; now.streak = 0; lay(); app.focusBoard(); }
  const write = r => store.set('drills', T.gain(table(), now.d.id, r));

  // ── 끝낸 뒤의 말과 단추
  function finish() {
    const { d, stage, streak, auto, back } = now, more = [button('한 번 더', () => go(now.stage), { className: 'tab' })], later = T.next(table(), d.id);
    const jump = later && button(later.kind === d.kind ? `${SIZE[later.size]}로 연습` : `${kind(later.kind).name} 연습`, () => start(later), { className: 'tab blue' });
    const home = back && button(`${back.pat.name} 이어서 접기`, () => { const b = back; now = null; app.resume(b); }, { className: 'tab' });
    if (auto) return ['접는 모습을 보았어요. 이번에는 손으로 접어 보세요.', button('손으로 접기', () => go(Math.max(1, stage)), { className: 'tab blue' })];
    if (stage < 2) return blind(d.kind) ? ['잘 접었어요. 이제 화살표 없이 접어 볼까요?', button('화살표 없이 접기', () => go(2), { className: 'tab blue' }), ...more, home] : ['잘 접었어요. 이제 세 번 연달아 성공해 보세요.', button('세 번 연달아 접기', () => go(3), { className: 'tab blue' }), ...more, home];
    if (stage === 2) return ['기억만으로 접었어요. 이제 세 번 연달아 성공해 보세요.', button('세 번 연달아 접기', () => go(3), { className: 'tab blue' }), ...more, home];
    if (streak < T.NEED) return [`${streak}번 연달아 성공! ${T.NEED - streak}번 남았어요.`, button('계속', lay, { className: 'tab blue' })];
    return [streak === T.NEED ? '세 번 연달아 성공! 이 접기를 익혔어요.' : `${streak}번 연달아 성공했어요!`, home, jump, button('더 이어 가기', lay, { className: 'tab' }), button('연습장', open, { className: 'tab' })];
  }
  function paint() {
    const on = live(); track.hidden = !on; if (on) document.body.dataset.drill = now.stage; else delete document.body.dataset.drill;
    if (!on) {
      clearTimeout(timer); offer(); const b = now?.back; now = null;
      // 연습하러 오기 전에 접던 도안이 있으면 어디로 나가든 돌아갈 길을 보여 준다
      if (b && b.pat.id !== S.pat?.id) ui.toast(`${josa(b.pat.name, '은', '는')} ${b.n}단계까지 접어 두었어요.`, '이어서 접기', () => app.resume(b));
      return;
    }
    const { d, stage, streak } = now, end = app.done(), list = T.STAGES.map((name, i) => [name, i]).filter(([, i]) => i !== 2 || blind(d.kind)), won = T.read(table(), d.id).level;
    track.replaceChildren(...list.map(([name, i]) => el('li', { className: i === stage && !(end && won > i) ? 'now' : i < won ? 'on' : '', ...(i === stage && { 'aria-current': 'step' }) }, name)));
    $('what').textContent = d.p.name; $('count').textContent = stage === 3 ? `연달아 ${streak}번` : SIZE[d.size];
    if (!end) return;
    const [text, ...acts] = finish(); $('say').textContent = text; $('next').replaceChildren(...acts.filter(Boolean));
    // 연달아 접을 때는 손을 떼지 않고 이어 가게 새 종이를 곧 놓아 준다
    clearTimeout(timer); if (stage === 3 && !now.auto && streak < T.NEED) timer = setTimeout(() => { if (live() && app.done() && S.view === 'desk' && !document.querySelector('dialog[open]')) lay(); }, 1500);
  }

  // ── 도안에 처음 보는 접기가 나오면 먼저 연습하기를 권한다. 한 번이라도 손으로 접어 본 접기는 권하지 않는다
  const asked = new Map();
  function seen(id) {
    if (T.known(table(), id)) return true;
    // 접는 법을 알려면 도안을 접어 만들어 봐야 하므로, 금방 만들어지는 쉬운 도안 몇 개만 살핀다
    const finished = store.table('done'), done = patterns.filter(p => finished[p.id] && !root.Ori.isHard(p.level)).slice(0, 12); if (asked.get(id) === done.length) return false; asked.set(id, done.length);
    if (!done.some(p => p.steps.some(s => kinds.of(s.op)?.id === id))) return false;
    store.set('drills', T.gain(table(), 'k:' + id, { n: 1 })); return true;
  }
  function offer() {
    const k = S.view === 'desk' && !S.pat?.drill && S.look.arrows && !S.look.rec && kinds.of(app.step()?.op); if (!k || !k.dirs.length || seen(k.id)) return;
    app.offer({ id: 'learn', label: '먼저 연습하기', onclick: () => start(T.first(table(), k.id), undefined, app.here()) }); put(); settle();
  }

  app.listen((what, x) => {
    if (what === 'step') {
      if (live()) { const r = T.fold(now, x.auto); Object.assign(now, { streak: r.streak, auto: !!x.auto }); write({ level: r.level, streak: r.streak, n: x.auto ? 0 : 1 }); }
      else if (S.steps && !x.auto && !S.pat.drill) { const k = kinds.of(x.op); if (k?.dirs.length && !T.known(table(), k.id)) store.set('drills', T.gain(table(), 'k:' + k.id, { n: 1 })); }
    } else if (what === 'miss') {
      if (!live()) return x.n < 3 ? offer() : undefined;
      now.streak = 0; if (now.stage === 3) $('count').textContent = '연달아 0번';
      if (now.stage >= 2 && x.n >= 2 && blind(now.d.kind)) app.offer({ id: 'arrow', label: '화살표 보기', onclick: () => go(1) });
    } else if (what === 'changed') paint();
  });

  // ── 고르는 창
  const box = el('dialog', { id: 'practicebox', className: 'big', 'aria-labelledby': 'practicename' }), sum = el('p', { className: 'soft' }), list = el('div', { id: 'practices' });
  box.append(el('h2', { id: 'practicename', textContent: '연습장' }), sum, list, el('div', { className: 'row' }, el('button', { type: 'button', className: 'tab red', data: { close: '' }, textContent: '닫기' }))); document.body.append(box);
  function draw(d) {
    const w = 96, dpr = Math.min(root.devicePixelRatio || 1, 2), c = el('canvas', { width: w * dpr, height: w * dpr });
    peek.picture(c.getContext('2d'), w, w, { state: prior(d), paper: d.p.paper, op: goal(d), dpr }); return c;
  }
  function tile(d) {
    const { level, best } = T.read(table(), d.id), say = level === 4 ? `익혔어요${best > T.NEED ? `, 최고 ${best}번` : ''}` : level ? `${T.STAGES[level]} 차례` : '처음이에요';
    return el('button', { type: 'button', className: `quizcard${level === 4 ? ' won' : ''}`, 'aria-label': `${kind(d.kind).name}, ${SIZE[d.size]}, ${say}`, onclick: () => start(d), data: { id: d.id } }, ui.lazy(() => draw(d)), el('strong', { textContent: SIZE[d.size] }),
      el('span', { className: 'pips' }, ...T.STAGES.map((_, i) => el('i', { className: i < level ? 'on' : '' }))));
  }
  function open() {
    const t = table(), n = drills.filter(d => T.read(t, d.id).level === 4).length;
    sum.textContent = `접기 하나만 골라 네 번에 걸쳐 익혀요. ${drills.length}개 가운데 ${n}개를 익혔어요.`;
    list.replaceChildren(...kinds.list.filter(k => drills.some(d => d.kind === k.id)).map(k => el('section', {}, el('h3', { textContent: k.name }), el('p', { className: 'soft', textContent: k.what }), el('div', { className: 'trio' }, ...drills.filter(d => d.kind === k.id).map(tile)))));
    if (!box.open) box.showModal(); box.scrollTop = 0; if (live()) box.querySelector(`[data-id="${now.d.id}"]`)?.focus();      // 연습하다 열면 그 연습이 보이는 곳에서 시작한다
  }
  ui.addIcon('drill', 'M4 5h10M4 12h7M4 19h7M14 16.5l2.7 2.7L21 13.500M18 3v6M15 6h6');
  ui.menu.add({ id: 'm-practice', icon: 'drill', label: '연습장', onclick: open, before: 'leaf' });
  Object.assign(T, { open, start, hand });
})(globalThis);
