// 내 작품 다듬기와 주고받기. 완성작에 붙이는 스티커도 여기 있다
(root => {
  const { store, fold: F, paper: P, cp, ui, app } = root.Ori, { $, el, button, on, toast, josa } = ui;

  // ── 스티커: 가운데를 0으로 잡은 작은 그림. s로 키우고 x, y로 옮긴다
  const dot = (x, y, r, c) => ({ k: 'dot', pts: [[x, y]], r, ...(c && { c }) }), both = (x, y, r, c) => [dot(-x, y, r, c), dot(x, y, r, c)], line = (pts, c, w = .012) => ({ k: 'line', pts, w, ...(c && { c }) });
  const arc = (x, y, r, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
  const heart = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832; return [.06 * Math.sin(a) ** 3, -.06 / 16 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; });
  const star = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? .028 : .065; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const PI = Math.PI, KIND = {
    eyes: ['까만 눈', () => [...both(.1, 0, .028), ...both(.092, -.009, .008, '#fff').map((d, i) => ({ ...d, pts: [[(i ? .11 : -.09), -.01]] }))]], round: ['동그란 눈', () => [...both(.1, 0, .055, '#fff'), ...both(.095, .004, .032), dot(-.085, -.01, .01, '#fff'), dot(.105, -.01, .01, '#fff')]],
    happy: ['웃는 눈', () => [line(arc(-.1, .012, .034, PI, 2 * PI)), line(arc(.1, .012, .034, PI, 2 * PI))]], sleepy: ['졸린 눈', () => [line(arc(-.1, -.01, .034, 0, PI)), line(arc(.1, -.01, .034, 0, PI))]],
    nose: ['코', () => [{ k: 'oval', pts: [[0, 0]], r: .042 }]], beak: ['부리', () => [{ k: 'poly', c: '#ef8a2e', pts: [[-.05, -.03], [.05, -.03], [0, .05]] }]],
    smile: ['웃는 입', () => [line(arc(0, -.03, .06, .35, PI - .35))]], cat: ['고양이 입', () => [line([[-.055, .012], [-.03, .03], [0, 0], [.03, .03], [.055, .012]])]], open: ['벌린 입', () => [{ k: 'poly', c: '#8c2f3a', pts: arc(0, -.015, .045, 0, PI) }, { k: 'oval', c: '#f08a92', pts: [[0, .014]], r: .022 }]],
    blush: ['볼', () => [-.16, .16].map(x => ({ k: 'oval', pts: [[x, 0]], r: .042, c: 'rgba(224,72,52,.36)' }))], whisk: ['수염', () => [-1, 1].flatMap(s => [-.014, .02].map(d => line([[s * .07, d * .4], [s * .21, d - .006]], null, .009)))], beard: ['콧수염', () => [{ k: 'poly', c: '#5a3820', pts: [[0, -.012], [.05, -.026], [.12, .012], [.06, .024], [0, .01], [-.06, .024], [-.12, .012], [-.05, -.026]] }]],
    heart: ['하트', () => [{ k: 'poly', c: '#e0452c', pts: heart }]], star: ['별', () => [{ k: 'poly', c: '#f3c23c', pts: star }]], ribbon: ['리본', () => [{ k: 'poly', c: '#e0597c', pts: [[0, 0], [-.09, -.05], [-.09, .05]] }, { k: 'poly', c: '#e0597c', pts: [[0, 0], [.09, -.05], [.09, .05]] }, dot(0, 0, .022, '#c23d62')]], button: ['단추', () => [dot(0, 0, .035, '#fffdf2'), ...both(.011, 0, .006, '#46595a')]]
  };
  const decor = list => (Array.isArray(list) ? list : []).filter(s => Object.hasOwn(KIND, s.k)).flatMap(s => KIND[s.k][1]().map(d => ({ ...d, pts: d.pts.map(([x, y]) => [s.x + x * s.s, s.y + y * s.s]), ...(d.r && { r: d.r * s.s }), ...(d.w && { w: d.w * s.s }) })));
  root.Ori.stickers = { decor, KIND };

  // ── 다듬기
  const c = $('face'), x = c.getContext('2d'); let work = null, state = null, face = [], list = [], chosen = -1, view = null, drag = null;
  function paint() {
    const r = c.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(root.devicePixelRatio || 1, 2); c.width = r.width * dpr; c.height = r.height * dpr;
    const b = F.bbox(state), k = Math.min(r.width * .84 / (b.x1 - b.x0), r.height * .84 / (b.y1 - b.y0)); view = { k, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: r.width, h: r.height };
    x.setTransform(k * dpr, 0, 0, k * dpr, c.width / 2 - view.x * k * dpr, c.height / 2 - view.y * k * dpr); P.draw(x, state, work.paper, { px: 1 / k, dpr, rim: .8 }); P.decorate(x, [...face, ...decor(list)], work.paper, false);
    const s = list[chosen]; if (s) { const [w, h] = reach(s); x.strokeStyle = '#22272b'; x.lineWidth = 1.6 / k; x.setLineDash([6 / k, 4 / k]); x.strokeRect(s.x - w, s.y - h, w * 2, h * 2); x.setLineDash([]); }
    $('faceacts').querySelectorAll('button').forEach(b => { b.disabled = !s; });
  }
  const reach = s => { const p = KIND[s.k][1]().flatMap(d => d.pts.map(([a, b]) => [Math.abs(a) + (d.r ?? 0), Math.abs(b) + (d.r ?? 0)])); return [Math.max(...p.map(q => q[0])) * s.s + .012, Math.max(...p.map(q => q[1])) * s.s + .012]; };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left - r.width / 2) / view.k + view.x, (e.clientY - r.top - r.height / 2) / view.k + view.y]; };
  // 빠르게 끌고 손을 떼면 브라우저가 화면을 미는 줄 알고 다음 누르기 하나를 삼킨다
  c.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  c.addEventListener('pointerdown', e => { const p = at(e), m = 14 / view.k; chosen = list.findLastIndex(s => { const [w, h] = reach(s); return Math.abs(p[0] - s.x) < w + m && Math.abs(p[1] - s.y) < h + m; }); if (chosen >= 0) { const s = list[chosen]; drag = [s.x - p[0], s.y - p[1]]; try { c.setPointerCapture(e.pointerId); } catch { /* 이미 떨어진 손가락 */ } } paint(); });
  c.addEventListener('pointermove', e => {
    if (!drag || chosen < 0) return; const p = at(e), s = list[chosen]; s.x = p[0] + drag[0]; s.y = p[1] + drag[1];
    if (Math.abs(s.x - view.x) * view.k < 7) s.x = view.x;                      // 가운데 가까이 가면 가운데에 붙는다
    s.x = Math.max(-1.5, Math.min(1.5, s.x)); s.y = Math.max(-1.5, Math.min(1.5, s.y)); paint();
  });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, () => { drag = null; });
  c.addEventListener('keydown', e => { const s = list[chosen], k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!s) return; if (k) { e.preventDefault(); s.x += k[0] * .01; s.y += k[1] * .01; paint(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); list.splice(chosen, 1); chosen = -1; paint(); } });
  new ResizeObserver(() => { if ($('editbox').open) paint(); }).observe(c);
  $('stickers').append(...Object.entries(KIND).map(([k, [name, draw]]) => {
    const t = P.sheet(96), g = t.getContext('2d'); g.translate(48, 48); g.scale(200, 200); P.decorate(g, draw(), 'dahong', false);
    return el('button', { type: 'button', title: name, 'aria-label': `${name} 붙이기`, onclick() { if (list.length >= 40) return toast('스티커는 40개까지 붙일 수 있어요.'); const b = F.bbox(state), o = { eyes: -.12, round: -.12, happy: -.12, sleepy: -.12, nose: 0, beak: 0, blush: .02 }[k] ?? .1; list.push({ k, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 + o * (b.y1 - b.y0), s: 1 }); chosen = list.length - 1; paint(); } }, t);
  }));
  const act = f => () => { const s = list[chosen]; if (s) { f(s); paint(); } };
  $('faceacts').append(button('크게', act(s => { s.s = Math.min(4, s.s * 1.18); })), button('작게', act(s => { s.s = Math.max(.3, s.s / 1.18); })), button('떼기', act(() => { list.splice(chosen, 1); chosen = -1; })));

  function edit(id) {
    work = store.list().find(w => w.id === id); if (!work) return;
    const p = store.toPattern(work); if (!p.steps.length) return toast('접힌 단계가 없는 작품이라 다듬을 수 없어요.');
    // 접히지 않는 단계가 빠지면 번호가 밀리므로, 번호에 매인 것은 함께 뺀다
    if (p.steps.length < work.ops.length) work = { ...work, parts: undefined, groups: undefined, look: work.look && { ...work.look, open: undefined } };
    face = store.toPattern({ ...work, stick: [] }).decor; state = F.run(p.start, p.steps.map(s => s.op)); list = (work.stick ?? []).filter(s => Object.hasOwn(KIND, s.k)).map(s => ({ ...s })); chosen = -1; work = { ...work, ops: p.steps.map(s => s.op) };
    $('ed-name').value = work.name; $('ed-steps').replaceChildren(...p.steps.map((s, i) => el('li', {}, el('input', { className: 'line-in', maxLength: 80, value: s.text, 'aria-label': `${i + 1}단계 설명` }))));
    app.shelf(false); $('editbox').showModal(); paint();
  }
  $('editform').onsubmit = e => {
    e.preventDefault();
    const texts = [...$('ed-steps').querySelectorAll('input')].map((q, i) => q.value.trim() || store.describe(work.ops[i])), name = $('ed-name').value.trim() || work.name;
    const { parts, groups, look } = work; if (!store.change(work.id, { name, ops: work.ops, texts, stick: list, parts, groups, look })) return toast('저장하지 못했어요. 이 브라우저의 저장 공간을 확인해 주세요.');
    $('editbox').close(); app.tell('works'); app.tell('edited', list.length);
    if (app.S.pat?.id === work.id) app.openPattern(app.find(work.id), app.at()); toast(`${josa(name, '을', '를')} 다듬었어요.`, '따라 접기', () => app.openPattern(app.find(work.id)));
  };

  // ── 주고받기
  on('code', () => {
    const l = store.list(); $('cd-which').replaceChildren(...(app.S.ops.some(o => o.line) && !app.S.steps && !app.S.quiz ? [el('option', { value: '' }, '지금 접고 있는 종이')] : []), ...l.map(w => el('option', { value: w.id }, w.name)));
    const none = !$('cd-which').options.length; if (none) $('cd-which').append(el('option', { value: '-' }, '아직 작품이 없어요')); $('cd-which').disabled = $('cd-copy').disabled = none; $('cd-text').value = ''; $('cd-oops').textContent = ''; $('codebox').showModal();
  });
  on('cd-copy', async () => {
    const id = $('cd-which').value, w = id ? store.list().find(q => q.id === id) : { name: '받은 작품', start: app.S.start, ops: app.S.ops, paper: app.S.paper }; if (!w) { $('cd-oops').textContent = '다른 창에서 지운 작품이에요. 창을 닫았다가 다시 열어 주세요.'; return; }
    const code = store.pack(w);
    if (store.refused(code)) { $('cd-oops').textContent = "이 작품은 단계가 너무 많거나 종이가 너무 두꺼워 코드로 옮길 수 없어요. '사진 저장'이나 '접는 법 한 장'으로 나눠 보세요."; return; }
    $('cd-oops').textContent = '';
    try { await navigator.clipboard.writeText(code); toast('코드를 복사했어요. 친구에게 붙여 넣어 보내세요.'); } catch { $('cd-text').value = code; $('cd-text').select(); $('cd-oops').textContent = '바로 복사하지 못해 아래 칸에 적어 두었어요. 직접 복사해 주세요.'; }
  });
  on('cd-take', () => {
    const { work: w, why } = store.judge($('cd-text').value); if (!w) { $('cd-oops').textContent = why === 'heavy' ? '코드는 온전하지만, 단계가 너무 많거나 종이가 너무 두꺼운 작품이라 열지 않았어요. 앱이 멈출 수 있어서예요.' : '작품 코드가 아니에요. ORI1. 부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.'; return; }
    if (!P.colors[w.paper]) w.paper = 'dahong';
    const item = store.take(w); if (!item) { $('cd-oops').textContent = '이 브라우저에 저장하지 못해 넣지 못했어요. 저장 공간이 가득 찼거나 저장이 막혀 있을 수 있어요.'; return; }
    $('codebox').close(); app.tell('works'); toast(`${josa(item.name, '을', '를')} 도안집에 넣었어요.`, '따라 접기', () => app.openPattern(app.find(item.id)));
  });
  // ── 펼쳐 보기: 지금까지 접은 자리를 한 장에
  on('unfold', () => {
    const s = app.cur(), n = F.creases(s).length; $('sheet').innerHTML = cp.svg(s, app.S.start);      // 숫자로만 만든 그림이라 안전하다
    $('cpname').textContent = app.S.pat ? `${app.S.pat.name} 펼친 모습` : '펼친 모습';
    $('cpsay').textContent = n ? '처음 놓았던 면을 위로 두고 펼친 종이예요. 여러 겹을 함께 접으면 겹에 따라 골과 산이 번갈아 나타납니다.' : '아직 접은 선이 없어요. 종이를 접으면 여기에 선이 나타납니다.';
    ui.show('png', !!n && ui.canSave()); ui.show('print', !!n && !ui.embedded); $('cpbox').showModal();
  });
  on('print', () => ui.print($('sheet').firstElementChild.cloneNode(true)));
  on('png', async () => ui.save(await cp.png(app.cur(), app.S.start), `${app.S.pat?.name ?? '종이접기'}-펼친 모습.png`));
  root.Ori.works = { edit };
})(globalThis);
