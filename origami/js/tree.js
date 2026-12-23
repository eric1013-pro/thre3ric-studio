// 접기 나무. 자유롭게 접은 것을 모두 가지로 남긴다. 되돌리고 다르게 접어도 앞서 접은 길이 없어지지 않는다.
// 나무 { id, start, paper, name?, at 마지막으로 접은 때, here 지금 마디(-1은 빈 종이), nodes: [{ p 앞 마디, op }] }. 앞 마디는 늘 목록의 앞쪽에 있다
(root => {
  const { store } = root.Ori, TREES = 10, NODES = 300;

  const names = new WeakMap(), key = op => { if (!names.has(op)) names.set(op, Object.keys(op).sort().map(k => k + JSON.stringify(op[k])).join()); return names.get(op); };
  const path = (t, i) => { const out = []; for (; i >= 0; i = t.nodes[i].p) out.unshift(t.nodes[i].op); return out; };
  const kid = (nodes, p, op) => nodes.findIndex((n, i) => i > p && n.p === p && key(n.op) === key(op));
  // ops를 따라 갈 수 있는 데까지 간다. k는 지나온 접기의 수
  function locate(t, ops) { let node = -1, k = 0; for (; k < ops.length; k++) { const i = kid(t.nodes, node, ops[k]); if (i < 0) break; node = i; } return { node, k }; }
  function grow(t, node, ops) { const nodes = [...t.nodes], ids = []; for (const op of ops) { nodes.push({ p: node, op }); ids.push(node = nodes.length - 1); } return { t: { ...t, nodes, here: node }, ids }; }

  // i번 마디와 그 아래를 모두 떼어 낸다. 지금 자리가 잘리면 갈라진 곳으로 물러난다
  function cut(t, i) {
    const to = [], nodes = []; let here = t.here;
    t.nodes.forEach((n, k) => { if (k === i || (n.p >= 0 && to[n.p] < 0)) { to[k] = -1; return; } to[k] = nodes.push({ p: n.p < 0 ? -1 : to[n.p], op: n.op }) - 1; });
    while (here >= 0 && to[here] < 0) here = t.nodes[here].p;
    return { ...t, nodes, here: here < 0 ? -1 : to[here] };
  }
  // b의 길 가운데 a에 없는 것을 a에 이어 붙인다. 지금 자리와 이름은 a의 것이 남는다
  function join(a, b) { const nodes = [...a.nodes], to = []; b.nodes.forEach((n, i) => { const p = n.p < 0 ? -1 : to[n.p], had = kid(nodes, p, n.op); to[i] = had >= 0 ? had : nodes.push({ p, op: n.op }) - 1; }); return { ...a, nodes }; }

  // a의 마디마다 b의 어느 마디와 같은 길인가. 없으면 -1
  function match(a, b) { const to = []; a.nodes.forEach((n, i) => { to[i] = n.p < 0 ? kid(b.nodes, -1, n.op) : to[n.p] < 0 ? -1 : kid(b.nodes, to[n.p], n.op); }); return to; }
  // 셋을 견주어 합친다. was는 마지막으로 함께 본 나무, mine은 이쪽, theirs는 저쪽이다. 저쪽에서 자른 가지는 이쪽에서도 자르되,
  // 이쪽에서 새로 접은 것이 달린 가지와 지금 접고 있는 길(live)은 남긴다
  function meld(was, mine, theirs, live) {
    const old = match(mine, was), now = match(mine, theirs), keep = new Set(); if (live) for (let i = mine.here; i >= 0; i = mine.nodes[i].p) keep.add(i);
    mine.nodes.forEach((n, i) => { if (old[i] < 0 || now[i] >= 0) for (let k = i; k >= 0 && !keep.has(k); k = mine.nodes[k].p) keep.add(k); });
    let t = mine; for (let i = mine.nodes.length - 1; i >= 0; i--) if (!keep.has(i)) t = cut(t, i); return join(t, theirs);
  }

  const good = t => !!t && typeof t.id === 'string' && store.goodStart(t.start) && typeof t.paper === 'string' && Number.isFinite(t.at) && (t.name === undefined || typeof t.name === 'string')
    && Array.isArray(t.nodes) && t.nodes.length > 0 && t.nodes.length <= 2000 && t.nodes.every((n, i) => n && Number.isInteger(n.p) && n.p >= -1 && n.p < i && store.goodOps([n.op])) && Number.isInteger(t.here) && t.here >= -1 && t.here < t.nodes.length;
  // 읽을 수 없는 나무(새 버전이 적은 것일 수도 있다)는 보여 주지 않고 따로 두었다가 저장할 때 그대로 되돌려 놓는다
  function parse(raw) {
    if (raw == null) return { trees: [], others: [], broken: false };
    let list; try { list = JSON.parse(raw); } catch { /* 깨진 글 */ } if (!Array.isArray(list)) return { trees: [], others: [], broken: true };
    const trees = [], others = []; for (const t of list) good(t) && !trees.some(q => q.id === t.id) ? trees.push(t) : others.push(t); return { trees, others, broken: false };
  }

  // io: read() 저장된 글, write(글) 성공했는가, park(글) 깨진 글을 다른 곳에 옮겨 두기, tell(무엇, 나무) 사람에게 할 말, now()
  function recorder(io) {
    let trees = null, others = [], last = null, broken = false, cur = null, ops = null, made = null, want = null, dirty = false, told = false; const gone = new Set(), doomed = new Set();
    const load = () => { if (!trees) { last = io.read(); ({ trees, others, broken } = parse(last)); } }, find = id => trees.find(t => t.id === id) ?? null, set = t => { trees = trees.map(q => q.id === t.id ? t : q); dirty = true; };
    function plant(start, paper, name) {
      // 넘치면 가장 오래 안 접은 것을 치운다. 정말 치우는 것은 저장에 성공한 다음이다
      if (trees.length - doomed.size >= TREES) { const old = trees.filter(t => t.id !== cur && !doomed.has(t.id)).sort((a, b) => a.at - b.at)[0]; if (old) doomed.add(old.id); }
      const at = io.now(), t = { id: 't' + at.toString(36) + Math.random().toString(36).slice(2, 6), start, paper, ...(name && { name }), at, here: -1, nodes: [] }; trees.push(t); dirty = true; return t;
    }
    const best = (list, f) => list.reduce((m, x) => !m || f(x) > f(m) ? x : m, null), spots = (start, list) => trees.filter(t => key(t.start) === key(start)).map(t => ({ id: t.id, at: t.at, k: locate(t, list).k }));
    // 이 길이 이미 있는 나무. 여럿이면 마지막에 접은 것
    const exact = (start, list) => best(spots(start, list).filter(s => s.k === list.length), s => s.at)?.id ?? null;

    function follow({ start, ops: list, paper, choice }) {
      load();
      // 접고 되돌리는 동안에는 app이 같은 목록을 고친다. 목록이 바뀌었으면 다른 종이를 펼친 것이다. 마지막 한두 번을 못 적고 닫혔을 수도 있다
      if (list !== ops) { ops = list; made = null; const t = want && find(want); want = null; cur = t && key(t.start) === key(start) && locate(t, list).k === list.length ? t.id : list.length ? exact(start, list) ?? best(spots(start, list).filter(s => s.k > 0 && s.k >= list.length - 2), s => s.k * 1e14 + s.at)?.id ?? null : null; }
      let t = cur && find(cur), was = t; if (!t && !list.length) return;
      if (!t) { t = plant(start, paper); cur = t.id; }
      doomed.delete(cur);
      // 몇 겹을 접을지 고르는 동안에는 방금 접은 것을 바꾼 것으로 본다
      if (made && choice?.before === made.before && made.ids.length) t = cut(t, made.ids[0]);
      let { node, k } = locate(t, list); const need = list.length - k;
      if (need && t.nodes.length + need > Math.max(NODES, list.length + 100)) { set(t); io.tell('full', t); t = plant(start, paper, t.name); cur = t.id; node = -1; k = 0; }
      const forked = need > 0 && t.nodes.some(n => n.p === node), more = grow(t, node, list.slice(k)); made = choice?.before ? { before: choice.before, ids: more.ids } : null;
      if (was === t && !need && t.here === node && t.paper === paper) return;
      set({ ...more.t, here: more.ids.at(-1) ?? node, paper, at: io.now() }); return { forked };
    }
    // 책상의 종이는 그대로 두고, 이 길이 어느 나무에도 없으면 새 나무로 남긴다
    function keep({ start, ops: list, paper }, name) { load(); if (!list.length || exact(start, list)) return; const { t } = grow(plant(start, paper, name), -1, list); set(t); }

    // 다른 창에서 그 사이에 적은 것을 받아들인다. 내가 지운 것은 되살리지 않고, 저쪽에서 지운 나무는 여기서 손대지 않았으면 함께 지운다
    function meet() {
      const raw = io.read(); if (raw === last) return; const was = new Map(parse(last).trees.map(t => [t.id, t])), got = parse(raw); last = raw; broken = got.broken; if (broken) return;
      others = got.others; const have = new Set(got.trees.map(t => t.id)), same = t => was.has(t.id) && JSON.stringify(was.get(t.id)) === JSON.stringify(t);
      trees = trees.filter(t => have.has(t.id) || t.id === cur || !same(t));
      for (const t of got.trees) {
        const mine = find(t.id); if (!mine) { if (!gone.has(t.id)) trees.push(t); continue; }
        const next = t.id !== cur && same(mine) ? t : was.has(t.id) ? meld(was.get(t.id), mine, t, t.id === cur) : join(mine, t); if (t.id === cur && next.nodes.length !== mine.nodes.length) made = null; trees = trees.map(q => q.id === t.id ? next : q);
      }
    }
    function stuck() { if (!told) { told = true; io.tell('blocked'); } return false; }
    function flush() {
      load(); if (!dirty) return true;
      meet();
      if (broken) { if (!io.park(last)) return stuck(); broken = false; }
      const out = trees.filter(t => doomed.has(t.id)), rest = trees.filter(t => !doomed.has(t.id) && t.nodes.length), text = JSON.stringify([...rest, ...others]);
      if (!io.write(text)) return stuck();
      last = text; trees = rest; dirty = told = false; doomed.clear(); for (const t of out) { gone.add(t.id); io.tell('dropped', t); } return true;
    }
    return {
      follow, keep, flush, fresh: () => { load(); meet(); }, aim: id => { want = id; }, list: () => { load(); return [...trees]; }, now: () => { load(); return cur && find(cur); }, get dirty() { return dirty; },
      remove(id) { load(); const t = find(id); trees = trees.filter(q => q.id !== id); gone.add(id); doomed.delete(id); if (cur === id) { cur = null; made = null; } dirty = true; return t; },
      prune(id, node) { load(); const t = find(id); set(cut(t, node)); made = null; return t; },
      // 치우거나 지운 것을 되살린다. 그 사이에 접은 것과 합친다
      put(t) { load(); gone.delete(t.id); doomed.delete(t.id); const had = find(t.id); if (had) set(join(had, t)); else { trees.push(t); dirty = true; } }
    };
  }

  // 나무를 위에서 아래로 늘어놓은 줄. 갈라지지 않은 길은 한 줄(nodes)로 묶는다. 지금 자리로 가는 길이 큰 줄기이고 lane은 옆으로 물러난 정도,
  // up은 이어져 온 줄기의 자리, through는 옆을 그냥 지나가는 줄기들, on은 지금 자리로 가는 길인가, here는 지금 자리가 든 줄인가
  function rows(t) {
    const kids = new Map(), on = new Set(), out = []; t.nodes.forEach((n, i) => kids.has(n.p) ? kids.get(n.p).push(i) : kids.set(n.p, [i])); for (let i = t.here; i >= 0; i = t.nodes[i].p) on.add(i);
    const main = list => list.find(i => on.has(i)) ?? list.at(-1);
    function lay(first, lane, up, through) {
      for (;;) {
        const nodes = first == null ? [] : [first]; let next = kids.get(first ?? -1) ?? []; while (first != null && next.length === 1) { nodes.push(next[0]); next = kids.get(next[0]) ?? []; }
        out.push({ nodes, lane, up, through, on: first == null || nodes.some(i => on.has(i)), here: first == null ? t.here < 0 : nodes.includes(t.here), more: next.length > 0 });
        if (!next.length) return; const go = main(next); for (const i of next) if (i !== go) lay(i, lane + 1, lane, [...through, lane]); first = go; up = lane;
      }
    }
    const roots = kids.get(-1); lay(roots.length > 1 ? null : roots[0], 0, null, []); return out;
  }

  const tree = root.Ori.tree = { TREES, NODES, recorder, rows, path, cut, join, good, hold: false };
  if (!root.Ori.app) return;

  // ── 화면
  const { fold: F, kinds, paper: P, replay, ui, app } = root.Ori, { $, el, button, toast, josa, lazy } = ui, { S } = app, KEY = 'origami.v1.trees', MAX = 5;
  // 깨진 글까지 있는 그대로 보아야 하므로 저장소를 직접 읽는다. 저장이 아예 막힌 곳에서는 창을 닫기 전까지만 남는다
  const box = (() => { try { return root.localStorage ?? null; } catch { return null; } })();
  const rec = recorder({
    read: () => { try { return box.getItem(KEY); } catch { return null; } }, write: t => { try { box.setItem(KEY, t); return true; } catch { return false; } }, park: t => { try { box.setItem(`${KEY}-old-${Date.now().toString(36)}`, t); return true; } catch { return false; } }, now: () => Date.now(),
    tell(what, t) {
      if (what === 'dropped') toast(`접던 종이가 ${TREES}장을 넘어 가장 오래된 나무를 치웠어요.`, '되살리기', () => { rec.put(t); soon(); if (dlg.open) draw(); });
      else if (what === 'full') toast('가지가 아주 많아져서 새 나무에 이어 적어요.', '나무 보기', open);
      else if (box) toast('접기 나무를 저장하지 못했어요. 창을 닫지 말고, 필요 없는 작품이나 나무를 지워 주세요.', '나무 보기', open);
    }
  });
  let timer = 0; const flush = () => { clearTimeout(timer); timer = 0; return rec.flush(); }, soon = () => { clearTimeout(timer); timer = setTimeout(flush, 350); };
  root.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

  // 마디의 종이. 앞 마디의 종이에 한 번 더 접은 것이라 이어서 셈하고 기억한다
  const steps = new WeakMap(), begin = new WeakMap();
  function state(t, i) {
    const list = path(t, i); let s = begin.get(t.start); if (!s) begin.set(t.start, s = F.start(t.start));
    for (const op of list) { let m = steps.get(s); if (!m) steps.set(s, m = new Map()); if (!m.has(op)) m.set(op, F.applyOp(s, op)); s = m.get(op); } return s;
  }
  const color = t => P.colors[t.paper] ? t.paper : 'dahong', pic = (t, i, w, h) => lazy(() => replay.pic(state(t, i), color(t), w, h));
  const day = at => { const d = new Date(at), gap = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5); return gap <= 0 ? '오늘' : gap === 1 ? '어제' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  const title = t => t.id === rec.now()?.id && free() ? '지금 종이' : t.name ?? `${day(t.at)} 접은 종이`, free = () => !S.steps && !S.quiz;

  const papers = el('div', { id: 'tr-papers', role: 'group', 'aria-label': '접던 종이' }), list = el('ol', { id: 'tr-rows' }), say = el('p', { className: 'soft', id: 'tr-say' }), none = el('div', { id: 'tr-none' }, el('p', {}, '자유 접기로 종이를 접으면 여기에 나무가 자라요. 되돌리고 다르게 접어도 앞서 접은 길이 가지로 남아요.'), button('종이 접으러 가기', () => { dlg.close(); if (!free()) $('leave').click(); app.view('desk'); app.focusBoard(); }, { className: 'tab blue' }));
  const fell = button('이 나무 지우기', () => { const t = rec.remove(shown); if (!t) return; soon(); shown = null; draw(); toast(`${josa(t.name ?? `${day(t.at)} 접은 종이`, '을', '를')} 지웠어요.`, '되살리기', () => { rec.put(t); soon(); shown = t.id; if (dlg.open) draw(); }); dlg.focus(); }, { className: 'tab' });
  const dlg = el('dialog', { id: 'treebox', tabIndex: -1, 'aria-labelledby': 'tr-name' }, el('h2', { id: 'tr-name' }, '접기 나무'), say, papers, list, none, el('div', { className: 'row' }, fell, el('button', { type: 'button', className: 'tab red', data: { close: '' } }, '닫기')));
  document.body.append(dlg);
  let shown = null, opened = null;                                    // 보고 있는 나무, 펼친 줄의 첫 마디

  function draw() {
    const all = rec.list().sort((a, b) => b.at - a.at), now = free() ? rec.now()?.id : null, t = all.find(t => t.id === shown) ?? all.find(t => t.id === now) ?? all[0]; shown = t?.id ?? null;
    none.hidden = !!t; list.hidden = !t; papers.hidden = all.length < 2; fell.hidden = !t || t.id === now;
    say.textContent = !t ? '' : !box || rec.dirty && !rec.flush() ? '그림을 누르면 그때의 종이로 가요. 지금은 저장이 막혀 있어 창을 닫으면 없어져요.' : `그림을 누르면 그때의 종이로 가요. ${TREES}장까지 모으고, 넘치면 오래된 것부터 치워요.`;
    if (!t) return;
    const at = papers.scrollLeft; papers.replaceChildren(...all.map(q => el('button', { type: 'button', 'aria-pressed': q.id === shown, onclick: () => { shown = q.id; opened = null; draw(); papers.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } }, pic(q, q.here, 66, 58), el('span', { textContent: title(q) })))); papers.scrollLeft = at;
    const all_ = rows(t); list.replaceChildren(...all_.map((r, i) => row(t, r, l => all_.slice(i + 1).find(q => q.lane === l)?.on, t.id === now)));
  }
  // 줄기와 갈래를 긋는 왼쪽 칸. 가지가 너무 깊으면 다섯째 칸에 모은다
  function rail(r, goes) {
    const at = l => Math.min(l, MAX), line = (l, cls, on) => el('i', { className: `${cls}${on ? ' on' : ''}`, style: `--l:${at(l)}` });
    return el('span', { className: 'rail', 'aria-hidden': 'true' }, ...r.through.filter(l => at(l) !== at(r.lane)).map(l => line(l, 'bar', goes(l))), r.up == null ? null : r.up === r.lane ? line(r.lane, 'bar rise', r.on) : Object.assign(line(r.up, 'arm', r.on), { style: `--l:${at(r.up)};--w:${at(r.lane) - at(r.up)}` }), r.more ? line(r.lane, 'bar fall', r.on && goes(r.lane)) : null, line(r.lane, 'knot', r.on));
  }
  function row(t, r, goes, here) {
    const first = r.nodes[0] ?? -1, end = r.nodes.at(-1) ?? -1, depth = r.nodes.length ? path(t, first).length : 0, name = !r.nodes.length ? '빈 종이' : r.nodes.length === 1 ? `${depth}번째` : `${depth}~${depth + r.nodes.length - 1}번째`, wide = opened === first && r.nodes.length > 0, mark = here && r.here;
    const li = el('li', { className: 'twig', style: `--lane:${Math.min(r.lane, MAX)}` }, rail(r, goes), el('div', { className: `leafy${mark ? ' here' : ''}` },
      el('button', { type: 'button', className: 'go', 'aria-label': `${name} 접은 종이로 가기`, onclick: () => go(t, end) }, pic(t, end, 92, 78)),
      el('span', { className: 'txt' }, el('strong', { textContent: name }), el('small', { textContent: r.nodes.length ? r.nodes.length > 1 ? `${r.nodes.filter(i => t.nodes[i].op.line).length}번 접음` : kinds.name(t.nodes[end].op) : '처음' }), mark ? el('b', {}, '지금 여기') : null),
      r.nodes.length ? button(wide ? '닫기' : '펼치기', () => { opened = wide ? null : first; draw(); list.querySelector(`[data-first="${first}"]`)?.focus({ preventScroll: true }); }, { className: 'fold', 'aria-expanded': wide, 'aria-label': `${name} ${wide ? '닫기' : '자세히 보기'}`, data: { first } }) : null,
      wide ? more(t, r, depth, here) : null));
    return li;
  }
  // 펼친 줄: 묶인 길의 한 장 한 장과, 저장하고 지우는 단추
  function more(t, r, depth, here) {
    const end = r.nodes.at(-1), now = here && r.on, form = el('form', { hidden: true, onsubmit(e) { e.preventDefault(); keepAs(t, end, name.value); } }), name = el('input', { className: 'line-in', maxLength: 30, placeholder: '예: 꼬마 여우', autocomplete: 'off', 'aria-label': '작품 이름' });
    form.append(name, el('button', { className: 'tab red' }, '저장'));
    return el('div', { className: 'more' }, r.nodes.length > 1 ? el('div', { className: 'strip' }, ...r.nodes.map((i, k) => el('button', { type: 'button', 'aria-label': `${depth + k}번째까지 접은 종이로 가기`, className: here && i === t.here ? 'here' : '', onclick: () => go(t, i) }, pic(t, i, 60, 52), el('span', { textContent: depth + k })))) : null,
      el('div', { className: 'acts2' }, button('작품으로 저장', () => { form.hidden = !form.hidden; if (!form.hidden) name.focus(); }, { className: 'tab' }), now ? el('small', { textContent: '지금 접고 있는 길이라 지울 수 없어요.' }) : depth > 1 || rows(t).length > 1 && t.nodes.some((n, i) => n.p === -1 && i !== r.nodes[0]) ? button('가지 지우기', () => saw(t, r.nodes[0]), { className: 'tab' }) : null), form);
  }
  function keepAs(t, i, name) {
    const item = store.save({ name, start: t.start, ops: path(t, i), paper: color(t) }); if (!item) return toast('저장하지 못했어요. 이 브라우저의 저장 공간을 확인해 주세요.');
    app.tell('works'); opened = null; draw(); dlg.focus(); toast(`${josa(item.name, '을', '를')} 도안집에 넣었어요.`, '다듬기', () => { dlg.close(); root.Ori.works.edit(item.id); });
  }
  function saw(t, i) { const was = rec.prune(t.id, i); opened = null; soon(); draw(); dlg.focus(); toast('가지를 지웠어요.', '되살리기', () => { rec.put(was); soon(); if (dlg.open) draw(); }); }
  // 그 마디의 종이를 책상에 놓는다. 있던 곳으로 돌아오는 단추를 함께 보여 준다
  function go(t, i) {
    const guide = app.here(), was = { start: S.start, ops: S.ops, paper: S.paper }, mine = rec.now()?.id; if (app.board.moving()) return;
    dlg.close(); app.view('desk'); rec.aim(t.id); app.openFree({ start: t.start, ops: path(t, i), paper: color(t) }); app.focusBoard();
    toast(i < 0 ? '빈 종이로 왔어요.' : `${path(t, i).length}번째까지 접은 종이로 왔어요.`, '되돌아가기', () => { if (guide) return app.resume(guide); app.view('desk'); if (mine) rec.aim(mine); app.openFree(was); app.focusBoard(); });
  }
  function open() { flush(); rec.fresh(); shown = opened = null; draw(); if (!dlg.open) dlg.showModal(); list.querySelector('.here')?.scrollIntoView({ block: 'center' }); }

  // 따라 접던 종이를 그 자리부터 자유롭게 접는다. 전에 자유롭게 접던 종이도 나무로 남긴다
  function loose() {
    const back = app.here(); if (!back || app.board.moving()) return; const f = { start: S.start, ops: [...S.ops], paper: S.paper };
    if (S.free) rec.keep(S.free); rec.keep(f, app.done() ? S.pat.name : `${S.pat.name} ${app.at()}단계에서`); app.view('desk'); app.openFree(f); app.focusBoard();
    toast('여기서부터 자유롭게 접어요.', '도안으로 돌아가기', () => app.resume(back));
  }

  let hints = 0; try { hints = store.get('treehint') | 0; } catch { /* 처음 */ }
  app.listen(what => {
    if (what !== 'changed' || !free() || tree.hold) return;
    const r = rec.follow(S); if (rec.dirty) soon();
    if (r?.forked && hints < 2) { store.set('treehint', ++hints); toast('앞서 접은 길은 접기 나무에 남아 있어요.', '나무 보기', open); }
  });
  ui.addIcon('tree', 'M7 21V3M7 17c0-6 9-4 9-10M16 1.500L19 4.500 16 7.500 13 4.500zM7 13c0-2-3-2-3-4'); ui.addIcon('free', 'M3 15c3-9 6-9 8-3s5 6 8-3M15 9h4v4');
  ui.side.add({ id: 'treebtn', icon: 'tree', label: '접기 나무', when: () => free() && S.view === 'desk' && !tree.hold && (rec.now()?.nodes.length ?? 0) > 0, onclick: open });
  ui.menu.add({ id: 'm-loose', icon: 'free', label: '여기서 자유롭게 접기', when: () => !!S.steps && app.at() > 0, onclick: loose });
  ui.menu.add({ id: 'm-tree', icon: 'tree', label: '접기 나무', when: () => !S.quiz && !tree.hold, onclick: open });
  Object.assign(tree, { open, loose, flush, keep: (f, name) => { rec.keep(f, name); soon(); }, list: rec.list, now: rec.now });
})(globalThis);
