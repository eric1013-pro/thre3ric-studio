// 기록장, 배지, 소리와 풍경 설정, 기호 설명
(root => {
  const { store, patterns, marks: M, kinds, signs, sound, ui, app, badges, hang } = root.Ori, { $, el, on, toast } = ui;
  const log = () => { const l = store.table('log'), n = v => Number.isFinite(v) ? v : 0; return { folds: n(l.folds), shots: n(l.shots), made: n(l.made), days: Array.isArray(l.days) ? l.days : [] }; };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const streak = days => { let n = 0; const d = new Date(); if (!days.includes(day(d))) d.setDate(d.getDate() - 1); while (days.includes(day(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
  function facts() {
    const l = log();
    return badges.facts({ patterns, done: store.table('done'), stars: store.table('stars'), quizzes: root.Ori.quiz.all(), log: l, works: store.list(), hung: hang.count(), streak: streak(l.days) });
  }
  let queue = 0;
  function check() {
    cancelAnimationFrame(queue); queue = requestAnimationFrame(() => {
      const f = facts(), had = store.items('badges'), now = badges.list(f).filter(b => b[2](f)).map(b => b[0]), fresh = now.filter(n => !had.includes(n));
      if (!fresh.length || !store.set('badges', [...new Set([...had, ...now])])) return;      // 적지 못했으면 알리지 않는다. 접을 때마다 같은 배지를 다시 알리게 된다
      setTimeout(() => toast(`배지를 받았어요: ${fresh.join(', ')}`, '기록장 보기', open), 900);
    });
  }
  const add = part => { const l = log(); for (const [k, v] of Object.entries(part)) l[k] += v; const d = day(); if (!l.days.includes(d)) l.days = [...l.days, d].slice(-400); store.set('log', l); };
  app.listen((what, x) => {
    if (what === 'fold') add({ folds: x }); else if (what === 'done') { if (!x.mine && !x.drill) { const d = store.table('done'); store.set('done', { ...d, [x.id]: (d[x.id] ?? 0) + 1 }); app.tell('stamped'); } }
    else if (what === 'shot') add({ shots: 1 }); else if (what === 'made') add({ made: 1 }); else if (!['won', 'works', 'hung', 'edited'].includes(what)) return;
    if (what !== 'fold' || log().folds % 100 < 2) check();
  });
  function open() {
    const f = facts(), had = store.items('badges');
    $('stats').replaceChildren(...[['완성한 도안', `${f.count} / ${f.total}`], ['접은 횟수', f.folds.toLocaleString('ko')], ['도전 별', `${f.stars} / ${f.allStars}`], ['오늘의 도전', `${f.daily}번`], ['내 작품', f.works], ['이어서 접은 날', `${f.streak}일`]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
    $('badges').replaceChildren(...badges.list(f).map(([name, how], i) => el('li', { className: had.includes(name) ? 'on' : '', style: `--hue:${['#e0452c', '#f3b230', '#2c5ba6', '#3fae96', '#ee8ca2', '#7a5bb0'][i % 6]}` }, el('i', { 'aria-hidden': 'true' }, ui.icon(had.includes(name) ? 'star' : 'medal')), el('strong', { textContent: name }), el('small', { textContent: had.includes(name) ? '받았어요' : how }))));
    if (!$('logbox').open) $('logbox').showModal();
  }
  on('log', open);

  // ── 설정
  $('noise').checked = sound.on; $('noise').onchange = e => sound.set(e.target.checked);
  const season = v => { document.documentElement.dataset.season = v; for (const r of document.querySelectorAll('[name=season]')) r.checked = r.value === v; };
  season(['summer', 'spring', 'autumn', 'winter'].includes(store.get('season')) ? store.get('season') : 'summer');
  for (const r of document.querySelectorAll('[name=season]')) r.onchange = () => { store.set('season', r.value); season(r.value); };
  on('again-intro', () => root.Ori.intro.play());

  // ── 기호 설명: 실제 도안에 쓰는 그림을 그대로 쓴다
  on('help', () => {
    if (!$('signs').children.length) $('signs').append(...kinds.list.map(k => el('li', {}, signs.picture(k.id, 220, 170), el('strong', { textContent: k.name }), el('small', { textContent: M.MARK[k.id].how }))));
    $('helpbox').showModal();
  });
  root.Ori.log = { facts, check, open };
})(globalThis);
