// 색종이: 자주 쓰는 줄, 전체 서랍, 내 색종이 만들기
(root => {
  const { store, papers, paper: P, ui, app } = root.Ori, { $, el, button, icon, show, toast } = ui;
  const FIRST = ['dahong', 'chija', 'yeondu', 'haneul', 'jjok', 'bunhong', 'kkot', 'mulgyeol', 'saekdong', 'eunha'], GROUPS = { mine: '내 색종이', solid: '한 색', print: '무늬', twin: '앞뒤가 다른 색' };
  let row = FIRST;
  const customs = () => { const l = store.get('papers'); return Array.isArray(l) ? l.filter(papers.goodCustom) : []; };

  const swatch = id => el('button', { type: 'button', data: { id }, title: P.colors[id].name, 'aria-label': `${P.colors[id].name} 색종이`, 'aria-pressed': id === app.S.paper, onclick: () => choose(id) }, P.swatch(id));
  function choose(id) {
    if (!row.includes(id)) { row = [id, ...row].slice(0, 10); store.set('row', row); quick(); }
    root.Ori.sound.pick(); app.paper(id);
  }
  function quick() { $('papers').replaceChildren(...row.map(swatch), el('button', { type: 'button', id: 'allpapers', 'aria-label': '색종이 서랍 열기', 'aria-expanded': !$('drawer').hidden, onclick: () => open($('drawer').hidden) }, icon('grid'))); }
  function mark() { for (const b of document.querySelectorAll('#papers [data-id], #drawer [data-id]')) b.setAttribute('aria-pressed', b.dataset.id === app.S.paper); }

  function open(v) {
    show('drawer', v); $('allpapers')?.setAttribute('aria-expanded', v);
    if (v) fill();
  }
  function fill() {
    const list = Object.entries(P.colors);
    $('drawer').replaceChildren(el('div', { className: 'head' }, el('h2', { textContent: '색종이 서랍' }), button('내 색종이 만들기', make, { className: 'tab blue' }), button('닫기', () => open(false), { className: 'plain on' })),
      el('div', { className: 'racks' }, ...Object.entries(GROUPS).flatMap(([g, name]) => {
        const ids = list.filter(([id, c]) => c.group === g && id !== 'mysample').map(([id]) => id);
        return ids.length ? [el('section', {}, el('h3', { textContent: name }), el('div', { className: 'rack' }, ...ids.map(id => g === 'mine' ? el('span', { className: 'ownpaper' }, swatch(id), button('빼기', () => drop(id), { 'aria-label': `${P.colors[id].name} 빼기` })) : swatch(id))))] : [];
      })));
  }
  function drop(id) {
    const old = customs(), d = old.find(q => q.id === id); if (!d) return fill();
    if (!store.set('papers', old.filter(q => q !== d))) return toast('빼지 못했어요.');
    papers.remove(id); P.forget(id); row = row.filter(r => r !== id); store.set('row', row);
    if (app.S.paper === id) app.paper('dahong'); quick(); fill();
    toast('색종이를 뺐어요.', '되돌리기', async () => { store.set('papers', [d, ...customs().filter(q => q.id !== id)]); await papers.add(d); quick(); if (!$('drawer').hidden) fill(); });
  }

  // ── 만들기
  let photo = null, tile = '';
  const draft = () => ({ id: 'mysample', name: $('mk-name').value.trim() || '내 색종이', front: $('mk-front').value, back: $('mk-back').value, ...(tile && { tile, ink: $('mk-ink').value }), ...(photo && { photo }) });
  let turn = 0;
  async function sample() {
    const my = ++turn; try { await papers.add(draft()); } catch { return; }
    if (my !== turn) return; P.forget('mysample'); $('sample').replaceChildren(P.swatch('mysample', 132)); papers.remove('mysample');
    for (const b of $('mk-tiles').children) b.setAttribute('aria-checked', !photo && b.dataset.k === tile);
  }
  function make() { photo = null; tile = ''; $('mk-name').value = ''; $('mk-oops').textContent = ''; $('mk-photo').value = ''; $('makebox').showModal(); sample(); }
  $('mk-tiles').append(...Object.entries({ '': '민무늬', ...papers.tiles }).map(([k, name]) => el('button', { type: 'button', role: 'radio', data: { k }, onclick() { tile = k; photo = null; sample(); } }, name)));
  for (const id of ['mk-front', 'mk-back', 'mk-ink']) $(id).oninput = sample;
  // 사진은 가운데를 네모나게 잘라 작게 줄여 둔다
  $('mk-photo').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const im = new Image(), url = URL.createObjectURL(f); im.src = url; await im.decode();
      const c = P.sheet(640), x = c.getContext('2d'), k = Math.max(640 / im.width, 640 / im.height); x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 640);
      x.drawImage(im, (640 - im.width * k) / 2, (640 - im.height * k) / 2, im.width * k, im.height * k); URL.revokeObjectURL(url);
      photo = c.toDataURL('image/jpeg', .8); $('mk-oops').textContent = ''; sample();
    } catch { $('mk-oops').textContent = '이 사진은 열 수 없어요. 다른 사진을 골라 보세요.'; }
  };
  $('makeform').onsubmit = async e => {
    e.preventDefault();
    const d = { ...draft(), id: 'my' + Date.now().toString(36) }, list = customs();
    if (list.length >= 24) { $('mk-oops').textContent = '내 색종이는 24장까지 넣을 수 있어요. 안 쓰는 것을 먼저 빼 주세요.'; return; }
    if (!store.set('papers', [d, ...list])) { $('mk-oops').textContent = '저장할 자리가 모자라요. 안 쓰는 색종이를 빼거나 사진 없이 만들어 보세요.'; return; }
    await papers.add(d); $('makebox').close(); if (!$('drawer').hidden) fill(); choose(d.id); app.tell('made');
  };

  app.listen(what => { if (what === 'changed') mark(); if (what === 'view') open(false); });
  document.addEventListener('pointerdown', e => { if (!$('drawer').hidden && !e.target.closest('#drawer, #papers, #toast, dialog, #board, #stage')) open(false); }, true);
  root.Ori.drawer = { quick, customs, choose, 
    // 내 색종이를 다 읽은 뒤에 자주 쓰는 줄을 맞춘다
    async load() { await Promise.all(customs().map(d => papers.add(d).catch(() => {}))); row = [...new Set([...store.items('row').filter(id => P.colors[id]), ...FIRST])].slice(0, 10); } };
})(globalThis);
