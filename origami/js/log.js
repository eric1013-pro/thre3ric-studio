// 기록장, 배지, 소리와 풍경 설정, 기호 설명
(root => {
  const { store, patterns, fold: F, marks: M, paper: P, book, sound, ui, app } = root.Ori, { $, el, on, toast } = ui;
  const log = () => { const l = store.table('log'), n = v => Number.isFinite(v) ? v : 0; return { folds: n(l.folds), shots: n(l.shots), made: n(l.made), days: Array.isArray(l.days) ? l.days : [] }; };
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const streak = days => { let n = 0; const d = new Date(); if (!days.includes(day(d))) d.setDate(d.getDate() - 1); while (days.includes(day(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
  function facts() {
    const l = log(), done = store.table('done'), stars = store.table('stars'), main = Object.entries(stars).filter(([k]) => k[0] === 'q');
    return { ...l, done, kinds: new Set(patterns.filter(p => done[p.id]).map(p => p.kind)).size, count: patterns.filter(p => done[p.id]).length, hard: patterns.filter(p => done[p.id] && p.level === '어려움').length, stars: main.reduce((s, [, v]) => s + v, 0), daily: Object.keys(stars).filter(k => k[0] === 'd').length, works: store.list().length, faces: store.list().some(w => w.stick?.length), hung: store.get('hall')?.items?.length ?? 0, streak: streak(l.days) };
  }
  const BADGES = [['첫 완성', '도안 하나 완성하기', f => f.count >= 1], ['열 가지', '도안 10가지 완성하기', f => f.count >= 10], ['서른 가지', '도안 30가지 완성하기', f => f.count >= 30], ['도안 박사', '모든 도안 완성하기', f => f.count >= patterns.length], ['학이 날다', '학 접기', f => f.done.crane], ['두루두루', '여덟 갈래를 하나씩 완성하기', f => f.kinds >= 8], ['어려워도 좋아', '어려운 도안 3가지 완성하기', f => f.hard >= 3],
    ['백 번 접기', '종이 100번 접기', f => f.folds >= 100], ['천 번 접기', '종이 1000번 접기', f => f.folds >= 1000], ['첫 작품', '내 도안 저장하기', f => f.works >= 1], ['얼굴을 그려요', '작품에 스티커 붙이기', f => f.faces], ['종이 장인', '내 색종이 만들기', f => f.made >= 1],
    ['도전 시작', '별 하나 받기', f => f.stars >= 1], ['별 서른 개', '도전에서 별 30개 받기', f => f.stars >= 30], ['별 아흔 개', '도전에서 별 90개 받기', f => f.stars >= 90], ['오늘도 한 문제', '오늘의 도전 5번 풀기', f => f.daily >= 5], ['전시 시작', '전시장에 작품 5개 놓기', f => f.hung >= 5], ['찰칵', '사진 저장하기', f => f.shots >= 1], ['사흘 연속', '사흘 이어서 접기', f => f.streak >= 3], ['일주일 연속', '이레 이어서 접기', f => f.streak >= 7]];
  let queue = 0;
  function check() {
    cancelAnimationFrame(queue); queue = requestAnimationFrame(() => {
      const f = facts(), had = store.items('badges'), now = BADGES.filter(b => b[2](f)).map(b => b[0]), fresh = now.filter(n => !had.includes(n));
      if (!fresh.length) return; store.set('badges', [...new Set([...had, ...now])]);
      setTimeout(() => toast(`배지를 받았어요: ${fresh.join(', ')}`, '기록장 보기', open), 900);
    });
  }
  const add = part => { const l = log(); for (const [k, v] of Object.entries(part)) l[k] += v; const d = day(); if (!l.days.includes(d)) l.days = [...l.days, d].slice(-400); store.set('log', l); };
  app.listen((what, x) => {
    if (what === 'fold') add({ folds: x }); else if (what === 'done') { if (!x.mine) { const d = store.table('done'); store.set('done', { ...d, [x.id]: (d[x.id] ?? 0) + 1 }); app.tell('stamped'); } }
    else if (what === 'shot') add({ shots: 1 }); else if (what === 'made') add({ made: 1 }); else if (!['won', 'works', 'hung', 'edited'].includes(what)) return;
    if (what !== 'fold' || log().folds % 100 < 2) check();
  });
  function open() {
    const f = facts(), had = store.items('badges');
    $('stats').replaceChildren(...[['완성한 도안', `${f.count} / ${patterns.length}`], ['접은 횟수', f.folds.toLocaleString('ko')], ['도전 별', `${f.stars} / 90`], ['오늘의 도전', `${f.daily}번`], ['내 작품', f.works], ['이어서 접은 날', `${f.streak}일`]].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v }))));
    $('badges').replaceChildren(...BADGES.map(([name, how], i) => el('li', { className: had.includes(name) ? 'on' : '', style: `--hue:${['#e0452c', '#f3b230', '#2c5ba6', '#3fae96', '#ee8ca2', '#7a5bb0'][i % 6]}` }, el('i', { 'aria-hidden': 'true' }, ui.icon(had.includes(name) ? 'star' : 'medal')), el('strong', { textContent: name }), el('small', { textContent: had.includes(name) ? '받았어요' : how }))));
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
  const { COLORSQ } = book, SIGN = [['앞으로 접기', '파란 점선과 까만 화살표', { t: 'fold', dir: 'front' }], ['뒤로 접기', '빨간 점선과 속이 빈 화살표', { t: 'fold', dir: 'back' }], ['안으로 넣기', '보라 점선. 끝을 겹 사이로 밀어 넣기', { t: 'fold', dir: 'in' }], ['선만 내기', '양쪽 화살표. 접었다가 다시 펴기', { t: 'crease', dir: 'front' }]];
  on('help', () => {
    if (!$('signs').children.length) $('signs').append(...SIGN.map(([name, how, o]) => {
      const inn = o.dir === 'in'; let s = F.start(COLORSQ); if (inn) s = F.applyOp(s, { t: 'fold', line: [[-1, 0], [1, 0]], grab: [-.5, -.5], n: 1, dir: 'back' });
      const op = { ...o, n: 99, grab: inn ? [-.5, 0] : [-.5, -.5], line: inn ? [[-.5, .4], [-.1, 0]] : [[-.5, .3], [.3, -.5]] }, c = P.sheet(220, 170), x = c.getContext('2d'); x.translate(110, inn ? 40 : 88); x.scale(130, 130); P.draw(x, s, 'chija', { px: 1.6 / 130, dpr: .7 }); M.crease(x, op.line, s, op.dir, 1.6 / 130); M.arrow(x, op, [0, .1], 1.6 / 130);
      return el('li', {}, c, el('strong', { textContent: name }), el('small', { textContent: how }));
    }));
    $('helpbox').showModal();
  });
  root.Ori.log = { facts, check, open };
})(globalThis);
