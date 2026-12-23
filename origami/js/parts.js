// 구간: 긴 도안을 네 단계에서 여덟 단계쯤으로 나누어 보여 주고, 순서 보기에서 앞뒤로 옮겨 다닌다.
// 앞쪽은 화면을 모르는 셈이고 Node에서 시험한다. 구간은 { at 첫 단계, end 다음 구간의 첫 단계, n 단계 수, name 끝나면 만들어져 있는 것 }
(root => {
  const { fold: F } = root.Ori;
  const FEW = 9, MIN = 4, MAX = 8;           // 이보다 짧은 도안은 나누지 않는다. 저절로 나눌 때 한 구간의 길이

  // 적어 둔 구간(b.part)이 있으면 그대로, 없으면 뒤집는 자리를 골라 나눈다
  function split(p) {
    const steps = p.steps, n = steps.length; if (!n) return [];
    const seen = new Map();
    for (const q of Array.isArray(p.parts) ? p.parts : []) if (q && Number.isInteger(q.at) && q.at >= 0 && q.at < n && !seen.has(q.at)) seen.set(q.at, typeof q.name === 'string' ? q.name : '');
    if (seen.size && !seen.has(0)) seen.set(0, '');
    const cuts = seen.size ? [...seen.keys()].sort((a, b) => a - b) : n < FEW ? [0] : best(steps);
    return cuts.map((at, i) => { const end = cuts[i + 1] ?? n; return { at, end, n: end - at, name: seen.get(at) ?? '' }; });
  }
  // 나누는 자리마다 값을 매겨 가장 싼 길을 찾는다. 뒤집기로 시작하는 구간이 가장 좋고, 순서를 바꿔도 되는 묶음은 가르지 않는다
  function best(steps) {
    const n = steps.length, tied = c => steps[c].group && steps[c].group === steps[c - 1].group;
    const toll = c => !c ? 0 : tied(c) ? 1e3 : steps[c].op.t === 'flip' ? 0 : steps[c].op.t === 'turn' ? 1 : steps[c - 1].op.t === 'flip' ? 5 : 3;
    const cost = Array(n + 1).fill(Infinity), from = []; cost[0] = 0;
    for (let e = MIN; e <= n; e++) for (let k = MIN; k <= Math.min(MAX, e); k++) { const v = cost[e - k] + toll(e - k) + (k - 6) ** 2 * .35; if (v < cost[e]) { cost[e] = v; from[e] = e - k; } }
    const out = []; for (let e = n; e > 0; e = from[e]) out.unshift(from[e]);
    return out;
  }

  // n단계를 접었을 때 몇째 구간(i)의 몇 단계(k)를 접었는가
  function where(list, n) { let i = list.length - 1; while (i > 0 && list[i].at > n) i--; return { i, k: n - list[i].at }; }
  const label = (part, i) => part.name || `${i + 1}구간`;

  // 진행 막대. 지금 구간만 칸으로 나눈다
  function bars(list, n) {
    const { i: now } = where(list, n), all = list.at(-1).end;
    return list.map((q, i) => ({ n: q.n, state: n >= q.end ? 'done' : i === now ? 'now' : 'next', ...(i === now && n < all && { cells: Array.from({ length: q.n }, (_, k) => q.at + k < n ? 'on' : q.at + k === n ? 'now' : '') }) }));
  }

  // ── 글
  const tail = (w, a, b) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return w + (k >= 0 && k < 11172 && k % 28 ? a : b); };
  function said(list, n) { const i = list.findIndex(q => q.end === n); return i < 0 || i === list.length - 1 ? null : `${label(list[i], i)} 완성! 다음은 ${tail(label(list[i + 1], i + 1), '이에요', '예요')}.`; }
  function ago(day, today) {
    const at = d => /^\d{4}-\d\d-\d\d$/.test(d ?? '') ? Date.parse(d + 'T00:00:00Z') : NaN, n = Math.round((at(today) - at(day)) / 864e5);
    return n === 0 ? null : n === 1 ? '어제' : n === 2 ? '그저께' : n > 2 && n <= 60 ? `${n}일 전에` : '지난번에';
  }
  function recap(list, n, day, today) {
    const when = ago(day, today); if (!when || n <= 0 || n >= list.at(-1).end) return null;
    if (list.length === 1) return `${when} ${n}단계까지 접었어요.`;
    const { i, k } = where(list, n), name = j => list[j].name ? `${j + 1}구간 ${list[j].name}` : `${j + 1}구간`;
    return k ? `${when} ${tail(name(i), '을', '를')} ${k}단계까지 접었어요.` : `${when} ${name(i - 1)}까지 접었어요.`;
  }

  // 손으로 끝까지 접어 본 구간의 수. 이름이 같은 구간(학 기본형처럼)은 다른 도안에서 건너뛸 수 있다
  const MANY = 200;
  function credit(table, name) { if (!name) return table; const { [name]: had, ...rest } = table; return Object.fromEntries([...Object.entries(rest), [name, (Number.isInteger(had) && had > 0 ? had : 0) + 1]].slice(-MANY)); }

  // k단계를 접은 뒤의 상태. 물을 때마다 필요한 데까지만 접는다
  function looker(start, ops) { const states = [F.start(start)]; return k => { while (states.length <= k) states.push(F.applyOp(states.at(-1), ops[states.length - 1])); return states[k]; }; }

  root.Ori.parts = { split, where, label, bars, said, recap, credit, looker };
  if (!root.Ori.app) return;
  // ── 여기부터 화면
  const { app, ui, store, sound, peek } = root.Ori, { $, el, button, icon, toast } = ui, { S } = app, desk = $('desk');
  ui.addIcon('order', 'M4 5h4v4H4zM4 15h4v4H4zM12 7h8M12 17h8');
  const kept = new WeakMap(), chapters = () => { if (!kept.has(S.pat)) kept.set(S.pat, split(S.pat)); return kept.get(S.pat); };
  // 외워서 접거나 연습할 때는 순서가 답이 되므로 막대만 보여 준다
  const openable = () => !!S.steps && S.look.arrows && !S.from;

  // ── 쪽지의 막대. app.js가 그리는 #bar 대신 놓는다
  const track = el('span', { className: 'track' }), way = el('button', { type: 'button', id: 'way', onclick: open, 'aria-live': 'off' }, track, icon('order')), named = el('span', { id: 'partname' });
  $('bar').hidden = true; $('bar').after(way); $('count').after(named);
  function bar() {
    const on = !!S.steps?.length && S.view === 'desk'; way.hidden = !on; named.hidden = true; if (!on) return;
    const list = S.from ? [{ at: 0, end: S.steps.length - S.from, n: S.steps.length - S.from, name: '' }] : chapters(), n = app.at() - S.from, { i } = where(list, n), many = list.length > 1;
    track.replaceChildren(...bars(list, n).map(q => el('span', { className: `seg ${q.state}`, style: `--n:${q.n}` }, ...(q.cells ?? []).map(c => el('i', { className: c })))));
    named.hidden = !many || app.done(); named.textContent = list[i].name ? `${i + 1}. ${list[i].name}` : label(list[i], i);
    way.disabled = !openable(); way.title = way.disabled ? '' : '순서 보기';
    way.setAttribute('aria-label', `순서 보기. ${many ? `${list.length}구간 가운데 ${i + 1}째, ` : ''}${list.at(-1).end}단계 가운데 ${Math.min(n + 1, list.at(-1).end)}째`);
  }

  // ── 순서 보기
  const orders = el('div', { id: 'orders' }), sum = el('p', { className: 'soft' }), pick = el('div', { className: 'row pick' });
  const box = el('dialog', { id: 'orderbox', className: 'big', 'aria-labelledby': 'ordername' }, el('h2', { id: 'ordername', textContent: '순서 보기' }), sum, orders, pick);
  document.body.append(box);
  let look = null, chosen = -1;
  const still = (state, o, w, h) => { const c = el('canvas', { width: w * 2, height: h * 2 }); peek.picture(c.getContext('2d'), w, h, { state, paper: S.paper, dpr: 2, ...o }); return c; };
  // 마지막 단계 뒤는 스티커까지 붙인 완성한 모습이다
  const after = k => k >= S.steps.length ? root.Ori.paper.pose(look(k), S.pat) : { state: look(k) };

  function open() {
    if (!openable() || app.board.moving()) return;
    const list = chapters(), at = app.at(), all = S.steps.length; look = looker(S.start, S.steps.map(s => s.op));
    sum.textContent = `${S.pat.name} · ${app.done() ? `${all}단계를 모두 접었어요.` : `${all}단계 가운데 ${at + 1}단계를 접을 차례예요.`}`;
    orders.replaceChildren(...list.map((q, i) => {
      const done = at >= q.end, now = !done && at >= q.at, state = done ? '다 접음' : now ? `${at - q.at} / ${q.n}단계` : `${q.n}단계`, name = label(q, i);
      const go = now && at === q.at ? null : button(done ? '다시 접기' : now ? '이 구간 처음부터' : '여기부터 접기', () => move(q.at), { 'aria-label': `${name} ${done ? '다시 접기' : now ? '처음부터 접기' : '여기부터 접기'}` });
      const head = list.length > 1 ? el('div', { className: 'head' }, ui.lazy(() => { const o = after(q.end); return still(o.state, { decor: o.decor }, 64, 60); }, 'pic'), el('h3', {}, q.name ? `${i + 1}. ${q.name}` : name, el('small', { textContent: state })), go) : null;
      return el('section', { className: done ? 'done' : now ? 'now' : 'next' }, head, el('div', { className: 'cards' }, ...S.steps.slice(q.at, q.end).map((s, j) => {
        const k = q.at + j, kind = k < at ? 'done' : k === at ? 'now' : 'next';
        return el('button', { type: 'button', className: `one ${kind}`, 'aria-pressed': false, 'aria-label': `${k + 1}단계, ${{ done: '접음', now: '지금', next: '아직' }[kind]}`, data: { k }, onclick: () => choose(k) }, ui.lazy(() => still(look(k), { op: s.op }, 104, 96), 'pic'), el('b', { textContent: k + 1 }));
      })));
    }));
    chosen = -1; choose(Math.min(at, all - 1)); box.showModal();
    orders.querySelector(`[data-k="${chosen}"]`)?.scrollIntoView({ block: 'center' }); orders.querySelector(`[data-k="${chosen}"]`)?.focus({ preventScroll: true });
  }
  function choose(k) {
    if (k === chosen) return; chosen = k;
    for (const b of orders.querySelectorAll('.one')) b.setAttribute('aria-pressed', +b.dataset.k === k);
    const at = app.at(), s = S.steps[k], o = after(k + 1), now = k === at;
    const act = now ? button('접으러 가기', () => { box.close(); app.focusBoard(); }, { className: 'tab red' }) : button(k < at ? `${k + 1}단계로 돌아가기` : `${k + 1}단계부터 접기`, () => move(k), { className: 'tab red' });
    pick.replaceChildren(el('figure', {}, still(o.state, { decor: o.decor }, 92, 84), el('figcaption', { textContent: '접은 다음' })),
      el('div', { className: 'what' }, el('strong', { textContent: `${k + 1}단계` }), el('small', { textContent: now ? '지금 접을 차례' : k < at ? '접은 단계' : '미리 보기' }), el('p', { textContent: s.text })),
      el('div', { className: 'do' }, button('닫기', () => box.close(), { className: 'tab' }), button('3D로 보기', () => solid(k), { className: 'tab' }), act));
  }
  // 있던 자리로 돌아오는 단추를 늘 함께 준다
  function move(k) {
    const was = app.here(); box.close();
    if (!app.jump(k)) return toast('지금은 옮길 수 없어요. 잠시 뒤에 다시 해 보세요.');
    toast(k < was.n ? `${k + 1}단계로 돌아왔어요.` : `${k}단계까지 대신 접었어요.`, was.n >= S.steps.length ? '완성한 모습으로' : `${was.n + 1}단계로`, () => app.resume(was)); app.focusBoard();
  }
  function solid(k) { box.close(); $('solid').click(); const st = root.Ori.film?.stage; if (S.view === 'solid' && st) { st.seek(k); $('nextstep').click(); } }
  ui.menu.add({ id: 'm-order', icon: 'order', label: '순서 보기', when: openable, onclick: open, before: 'leaf' });

  // ── 책상 위에 잠깐 놓이는 쪽지: 구간을 마쳤을 때(stamp)와 다른 날 돌아왔을 때(back)
  const stamp = el('p', { id: 'stamp', role: 'status', hidden: true, data: { airy: '1' } }), back = el('div', { id: 'back', role: 'status', hidden: true });
  desk.append(stamp, back);
  let fade = 0;
  function praise(text) {
    const H = desk.clientHeight, ys = peek.around(peek.soon()).points.map(p => p[1]), room = y => Math.min(...ys.map(v => Math.abs(v - y)), 999);
    clearTimeout(fade); stamp.hidden = true; stamp.replaceChildren(...text.split(/(?<=!) /).map(t => el('span', { textContent: t }))); stamp.classList.toggle('low', room(H - 34) > room(34)); void stamp.offsetWidth; stamp.hidden = false; sound.star();
    fade = setTimeout(() => { stamp.hidden = true; }, 2600);
  }
  const leave = () => { back.hidden = true; };
  function welcome(text) {
    back.replaceChildren(el('p', { textContent: text }), button('지난 단계 보기', () => { leave(); peek.replay(3); app.focusBoard(); }, { className: 'tab' }), button('이어서 접기', () => { leave(); app.focusBoard(); }, { className: 'tab blue' }));
    back.hidden = false;
    // 도안을 펼 때 뜨는 알림과 같은 말이 겹치지 않게 하나만 남긴다
    setTimeout(() => { if (!back.hidden && /이어서 접어요/.test($('toast').textContent)) $('toast').hidden = true; });
    // 오른쪽 위에 쌓이는 단추를 가리지 않는 너비
    const W = desk.clientWidth, H = desk.clientHeight, w = Math.min(W - 74, 440); back.style.width = `${w}px`;
    const h = back.offsetHeight, r = peek.place({ W, H }, [[w, h]], { ...peek.around(peek.soon()), walls: peek.walls(back) }) ?? { x: 8, y: 8 };
    Object.assign(back.style, { left: `${r.x}px`, top: `${r.y}px` });
  }
  $('board').addEventListener('pointerdown', leave);
  back.addEventListener('keydown', e => { if (e.key !== 'Escape') return; e.stopPropagation(); leave(); app.focusBoard(); });

  // 손으로 끝까지 접은 구간만 센다. 접어 본 구간이 다른 도안에 또 나오면 건너뛰기를 권한다
  let helped = false;
  function offer() {
    const pat = S.pat, at = app.at(), q = chapters().find(c => c.at === at); if (!openable() || !q?.name || q.n < MIN || !(store.table('parts')[q.name] > 0)) return;
    // 종이가 이 단계의 자리로 옮겨 간 뒤에 띄워야 빨간 점을 피해 놓인다
    setTimeout(() => { if (S.pat === pat && app.at() === at && back.hidden && !app.board.moving() && S.view === 'desk') app.offer({ id: 'skip', label: `${q.name} 건너뛰기`, onclick: () => move(q.end) }); }, 900);
  }
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'); };
  app.listen((what, x) => {
    if (what === 'changed' || what === 'view') { bar(); if (S.view !== 'desk' || !S.steps) { leave(); stamp.hidden = true; } }
    else if (what === 'open') {
      leave(); stamp.hidden = true; helped = false;
      const day = store.table('progress')[x.pat.id]?.day, text = x.keep && day && !app.done() ? recap(chapters(), x.n, day, today()) : null;
      if (text) welcome(text); else if (!x.from && x.n < S.steps.length) offer();
    } else if (what === 'step') {
      leave(); helped ||= x.auto; if (S.from) return;
      const list = chapters(), at = app.at(), i = list.findIndex(q => q.end === at); if (i < 0) return;
      if (!helped && list[i].name) store.set('parts', credit(store.table('parts'), list[i].name)); helped = false;
      const text = said(list, at); if (text) { praise(text); offer(); }
    } else if (what === 'jump') { leave(); helped = true; }
  });
  Object.assign(root.Ori.parts, { open, chapters });
})(globalThis);
