// 도안집: 찾기, 갈래와 난이도 고르기, 즐겨찾기, 완성 도장
(root => {
  const { store, paper: P, patterns, ui, app } = root.Ori, { $, el, button, show, toast, lazy, finds, josa } = ui;
  const KINDS = { base: '기초', animal: '동물', bird: '새', sea: '바다', plant: '꽃과 열매', ride: '탈것', thing: '물건', season: '계절' };
  const now = { q: '', kind: 'all', level: '' };
  const cards = new Map();
  const favs = () => { const f = store.get('favs'); return Array.isArray(f) ? f : []; };
  const stamps = () => store.table('done');

  // 내 도안은 사라질 수 있으므로 카드를 다시 만들고, 기본 도안의 카드는 한 번만 만든다
  function card(p) {
    if (!p.mine && cards.has(p.id)) return cards.get(p.id);
    const li = el('li', { className: 'item' }), b = el('button', { type: 'button', className: 'card', data: { id: p.id, kind: p.kind ?? 'mine' }, onclick() { if (!app.board.moving()) app.openPattern(p); } },
      lazy(() => P.thumb(p, 132, 118)), el('strong', { textContent: p.name }), el('small', { textContent: p.mine ? `${p.steps.length}단계` : `${p.level} · ${p.steps.length}단계` }));
    const star = el('button', { type: 'button', className: 'fav', 'aria-label': `${p.name} 즐겨찾기`, 'aria-pressed': false, onclick() {
      const f = favs(), has = f.includes(p.id); store.set('favs', has ? f.filter(x => x !== p.id) : [...f, p.id]); marks(); if (now.kind === 'fav') draw();
    } }, ui.icon('star'));
    li.append(b, star, el('i', { className: 'stamp', hidden: true, title: '완성한 도안' }, '완성'));
    if (p.mine) li.append(el('span', { className: 'own' }, button('다듬기', () => root.Ori.works.edit(p.id), { 'aria-label': `${p.name} 다듬기` }), button('지우기', () => {
      const before = store.list(), at = before.findIndex(w => w.id === p.id); if (!store.remove(p.id)) return toast('지우지 못했어요.');
      app.tell('works'); toast(`${josa(p.name, '을', '를')} 지웠어요.`, '되살리기', () => { const l = store.list(); if (!l.some(w => w.id === p.id)) l.splice(at, 0, before[at]); store.set('works', l); app.tell('works'); });
    }, { 'aria-label': `${p.name} 지우기` })));
    li.id_ = p.id; if (!p.mine) cards.set(p.id, li);
    return li;
  }

  function marks() {
    const f = favs(), d = stamps();
    for (const li of $('cards').querySelectorAll('.item')) {
      li.querySelector('.fav').setAttribute('aria-pressed', f.includes(li.id_)); li.querySelector('.stamp').hidden = !d[li.id_];
      li.querySelector('.card').toggleAttribute('data-now', li.id_ === app.S.pat?.id);
    }
    $('total').textContent = `${patterns.filter(p => d[p.id]).length} / ${patterns.length} 완성`;
  }

  function draw() {
    const mine = app.works(), f = favs(), ok = p => finds(p.name, now.q) && (!now.level || p.level === now.level), group = (title, list) => list.length ? [el('section', {}, el('h3', {}, title, el('small', { textContent: list.length })), el('ul', {}, ...list.map(card)))] : [];
    const own = mine.filter(p => finds(p.name, now.q)), base = patterns.filter(ok);
    const parts = now.kind === 'mine' ? group('내 도안', own) : now.kind === 'fav' ? group('즐겨찾기', [...own, ...base].filter(p => f.includes(p.id)))
      : now.kind !== 'all' ? group(KINDS[now.kind], base.filter(p => p.kind === now.kind)) : [...group('내 도안', now.level ? [] : own), ...Object.entries(KINDS).flatMap(([k, name]) => group(name, base.filter(p => p.kind === k)))];
    $('cards').replaceChildren(...parts); show('none', !parts.length);
    $('none').textContent = now.q ? `'${now.q}'에 맞는 도안이 없어요.` : now.kind === 'mine' ? '자유 접기로 접은 종이를 저장하면 여기에 모입니다.' : now.kind === 'fav' ? '도안의 별을 누르면 여기에 모입니다.' : '여기에 맞는 도안이 없어요.';
    for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.k === now.kind); for (const b of $('levels').children) b.setAttribute('aria-pressed', b.dataset.k === now.level);
    marks();
  }
  function pick(part) { Object.assign(now, part); draw(); $('shelfbox').querySelector('.inner').scrollTop = 0; }

  $('kinds').append(...Object.entries({ all: '전체', fav: '즐겨찾기', mine: '내 도안', ...KINDS }).map(([k, name]) => button(name, () => pick({ kind: k }), { data: { k } })));
  $('levels').append(...['', '쉬움', '보통', '어려움'].map(k => button(k || '모든 난이도', () => pick({ level: k }), { data: { k } })));
  $('seek').oninput = e => pick({ q: e.target.value.trim() });
  app.listen(what => { if (what === 'works') draw(); else if (what === 'changed' || what === 'stamped') marks(); });

  // 다음에 접을 만한 도안: 아직 못 한 것 가운데 같은 갈래를 먼저 고른다
  function next(p) {
    const d = stamps(), rest = patterns.filter(q => q.id !== p?.id && !d[q.id]), same = rest.filter(q => q.kind === p?.kind);
    return same[0] ?? rest[0] ?? patterns[(patterns.indexOf(p) + 1) % patterns.length];
  }
  root.Ori.shelf = { draw, next, KINDS };
})(globalThis);
