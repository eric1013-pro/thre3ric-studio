// 내 도안 편집기: 단계의 순서를 바꾸고, 지우고, 끼워 넣고, 글과 구간 이름을 고친다. 고칠 때마다 replay로 끝까지 다시 접어 보고 어느 단계가 달라지는지 보여 준다.
// 고치는 도안 d = { id 내 작품이면 그 이름표, key 고치던 것을 적어 두는 이름, name, start, paper, items, parts: [{ at, label: { name } }], group: Map(단계 → 묶음), look 얼굴과 3D 자세, stick 스티커, first 처음 완성 모습 }
// 단계 item = { mem 기억한 접기, text, open 3D에서 벌리는 각도, added 새로 넣음 }. d는 바꾸지 않고 새로 만든다. 글(text, label.name)만 그 자리에서 고친다: 되돌려도 쓴 글은 남아야 한다
// 작품에는 ops, texts와 함께 parts, groups, look을 적는다. 옛 앱은 이것을 모르지만 버리지도 않는다
(root => {
  const { geom: G, fold: F, store, replay } = root.Ori, KEY = 'editor', KEEP = 8;
  const list = v => Array.isArray(v) ? v : [], num = v => Number.isFinite(v), nums = o => o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every(num) ? { ...o } : undefined, isPoint = p => Array.isArray(p) && p.length === 2 && p.every(num);
  const drawn = d => d && typeof d === 'object' && typeof d.k === 'string' && Array.isArray(d.pts) && d.pts.length > 0 && d.pts.every(isPoint) && ['r', 'w'].every(k => d[k] === undefined || num(d[k])) && ['c', 's'].every(k => d[k] === undefined || typeof d[k] === 'string');


  // ── 고치는 도안 만들기. w는 내 작품일 때의 저장된 자료
  function from(p, w = null) {
    const mem = replay.remember(p.start, p.steps.map(s => s.op)), open = new Map((p.open ?? []).map(({ i, ...o }) => [i, o])), items = p.steps.map((s, i) => ({ mem: mem[i], text: s.text, ...(open.has(i) && { open: open.get(i) }) })), group = new Map();
    p.steps.forEach((s, i) => { if (s.group) group.set(items[i], s.group === p.steps[i - 1]?.group ? group.get(items[i - 1]) : i); });
    const look = w ? { decor: list(w.look?.decor).filter(drawn), pose: p.pose, pose3: p.pose3, view: p.view } : { decor: p.decor ?? [], pose: p.pose, pose3: p.pose3, view: p.view };
    return { id: w?.id ?? null, key: p.id, name: w ? p.name : `${p.name} 고친 것`.slice(0, 30), start: p.start, paper: w?.paper ?? p.paper, items, parts: (p.parts ?? []).map(({ at, name }) => ({ at, label: { name } })), group, look, stick: list(w?.stick), first: { start: p.start, ops: p.steps.map(s => s.op) } };
  }
  const fresh = mem => ({ mem, text: store.describe(mem.op), added: true });

  // ── 고치기
  function move(d, i, by) { const j = i + by; if (j < 0 || j >= d.items.length) return d; const items = [...d.items]; items.splice(j, 0, ...items.splice(i, 1)); return { ...d, items }; }
  // 구간의 경계는 제자리에 두고, 비어 버린 구간은 없앤다
  const trim = (parts, n) => parts.filter((p, i) => p.at < n && parts[i + 1]?.at !== p.at);
  function drop(d, i) { const items = d.items.toSpliced(i, 1); return { ...d, items, parts: trim(d.parts.map(p => p.at > i ? { ...p, at: p.at - 1 } : p), items.length) }; }
  // i번 단계 앞에 넣는다. tail이면 앞 단계에 이어 붙인 것이라 앞 구간에 든다
  function insert(d, i, more, tail = false) { return { ...d, items: d.items.toSpliced(i, 0, ...more), parts: d.parts.map(p => p.at > i || (tail && i > 0 && p.at === i) ? { ...p, at: p.at + more.length } : p) }; }
  // i번 단계부터 새 구간. name이 null이면 앞 구간과 합친다
  function part(d, i, name) {
    if (name == null) return { ...d, parts: d.parts.filter(p => p.at !== i) };
    const had = d.parts.find(p => p.at === i), rest = d.parts.filter(p => p.at !== i), first = i > 0 && !rest.some(p => p.at === 0) ? [{ at: 0, label: { name: '시작' } }] : [];
    return { ...d, parts: [...first, ...rest, { at: i, label: had ? { ...had.label, name } : { name } }].sort((a, b) => a.at - b.at) };
  }
  // 순서 상관없음: 바로 앞 단계와 같은 묶음인가. 묶음은 단계에 붙어 다니므로 떨어지면 풀리고 다시 이어지면 되살아난다
  const linked = (d, i) => i > 0 && i < d.items.length && d.group.has(d.items[i]) && d.group.get(d.items[i]) === d.group.get(d.items[i - 1]);
  function link(d, i) {
    if (i < 1) return d; const group = new Map(d.group), id = {}; let k = i;
    if (linked(d, i)) do group.set(d.items[k], id); while (linked(d, ++k));
    else { const g = group.get(d.items[i - 1]) ?? id; group.set(d.items[i - 1], g); do group.set(d.items[k], g); while (linked(d, ++k)); }
    return { ...d, group };
  }

  // ── 살펴보기
  const mems = d => d.items.map(i => i.mem), check = (d, was) => replay.run(d.start, mems(d), was), walk = (d, was) => replay.walk(d.start, mems(d), was);
  const dead = r => r.status.flatMap((s, i) => s === 'dead' ? [i] : []), ready = (d, r) => ({ ok: d.items.length > 0 && !dead(r).length, dead: dead(r), changed: r.status.flatMap((s, i) => s === 'changed' ? [i] : []) });
  // 뒷면에서 접게 되었는가. 앞과 뒤, 왼쪽과 오른쪽이 바뀌므로 글을 다시 보아야 한다
  const turned = (item, op) => !!op?.line && !!item.mem.op?.line && Math.sign(G.side(op.grab, op.line)) !== Math.sign(G.side(item.mem.op.grab, item.mem.op.line));
  // 손대지 않은 기본 글은 바뀐 방향을 따라간다
  const say = (item, op) => { const t = item.text.trim(); return !t || (item.mem.op && t === store.describe(item.mem.op)) ? store.describe(op ?? item.mem.op) : t; };

  function orders(n) {
    const all = Array.from({ length: n }, (_, i) => i); if (n > 4) return [[...all].reverse(), ...all.slice(1).map(k => [k, ...all.filter(i => i !== k)])];
    const mix = l => l.length < 2 ? [l] : l.flatMap((x, i) => mix(l.toSpliced(i, 1)).map(r => [x, ...r])); return mix(all).slice(1);
  }
  const still = m => [1, 0, 0, 1, 0, 0].every((v, k) => Math.abs(m[k] - v) < 1e-6);
  // a번부터 b번까지를 어떤 순서로 접어도 그 단계들과 뒤의 단계가 모두 접히는가
  function loose(r, a, b) {
    return orders(b - a + 1).every(order => {
      let s = r.states[a]; const go = op => { const t = op ? F.applyOp(s, op) : s, ok = t !== s; s = t; return ok; };
      if (!order.every(k => go(r.ops[a + k]))) return false; const same = replay.alike(r.states[b + 1], s); return same && !same.flip && still(same.m) ? true : r.ops.slice(b + 1).every(go);
    });
  }
  // 순서를 바꾸면 길이 막히는 묶음. 앞 단계와 떼어야 하는 단계의 번호를 돌려준다
  // 스물네 단계가 넘는 묶음은 순서를 하나하나 살필 수 없다. 받은 코드로 화면을 멈추게 할 수도 있으므로 거기서 끊는다
  const BUNCH = 24;
  function stuck(d, r) { const out = []; let a = 0; for (let k = 1; k < d.items.length; k++) { if (!linked(d, k)) a = k; else if (k - a >= BUNCH || !loose(r, a, k)) { out.push(k); a = k; } } return out; }

  // 완성한 모습이 처음과 같은가. 자리만 옮겨 갔으면 얼굴과 스티커도 옮기고, 모양이 다르면 뺀다
  function finish(d, r) {
    const old = d.first.state ??= F.run(d.first.start, d.first.ops), like = replay.alike(old, r.states.at(-1)), same = !!like && !like.flip, face = d.look?.decor ?? [];
    const to = p => still(like.m) ? p : G.apply(like.m, p), stick = same ? d.stick.map(s => { const [x, y] = to([s.x, s.y]); return { ...s, x, y }; }) : [];
    return { same, back: !!like?.flip, lost: !same && face.length + d.stick.length > 0, look: { ...d.look, decor: same ? face.map(f => ({ ...f, pts: f.pts.map(to) })) : [] }, stick };
  }

  // ── 저장. 접히지 않는 단계가 있으면 하지 않는다. 한 번에 적어서 반쯤 저장된 작품이 생기지 않게 한다
  const table = () => { const t = store.table(KEY), o = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}; return { drafts: o(t.drafts), was: o(t.was) }; };
  const last = (o, k, v) => { const { [k]: _, ...rest } = o; return Object.fromEntries([...Object.entries(rest), ...(v === undefined ? [] : [[k, v]])].slice(-KEEP)); };
  const find = id => store.list().find(w => w.id === id), sameWork = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function body(d, r) {
    const f = finish(d, r), bad = new Set(stuck(d, r)), join = d.items.map((_, i) => linked(d, i) && !bad.has(i)), tidy = o => { const e = Object.entries(o).filter(([, v]) => v !== undefined && v?.length !== 0); return e.length ? Object.fromEntries(e) : undefined; };
    const groups = []; let g = 0; join.forEach((on, i) => { if (!on && join[i + 1]) g++; groups.push(on || join[i + 1] ? `g${g}` : null); });
    return {
      name: d.name.trim().slice(0, 30) || '이름 없는 작품', start: d.start, paper: d.paper, ops: r.ops.map(({ pair: _, ...op }) => op), texts: d.items.map((it, i) => say(it, r.ops[i]).slice(0, 80)),
      parts: d.parts.length ? d.parts.map(p => ({ at: p.at, name: p.label.name.trim().slice(0, 20) || '이름 없는 구간' })) : undefined, groups: groups.some(Boolean) ? groups : undefined,
      look: tidy({ ...f.look, open: d.items.flatMap((it, i) => it.open ? [{ i, ...it.open }] : []) }), stick: f.stick.length ? f.stick : undefined
    };
  }
  function save(d, r, over = false) {
    if (!ready(d, r).ok) return null; const b = body(d, r), old = over && d.id ? find(d.id) : null;
    if (old) { const t = table(); if (!store.set(KEY, { ...t, was: last(t.was, old.id, old) })) return null; if (store.change(old.id, b)) return find(old.id); store.set(KEY, t); return null; }
    const w = { id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...b, at: Date.now() }; return store.restore(w, store.list().map(q => q.id)) ? find(w.id) : null;
  }
  // 덮어쓰기 전의 작품. 되돌리면 지금 것과 자리를 바꾸므로 다시 되돌릴 수도 있다
  const before = id => { const w = table().was[id]; return store.goodWork(w) && w.id === id && !sameWork(w, find(id)) ? w : null; };
  function revert(id) {
    const w = before(id), now = find(id), t = table(); if (!w) return false; if (!now) return store.restore(w, store.list().map(q => q.id));
    return store.set(KEY, { ...t, was: last(t.was, id, now) }) && (store.change(id, { ...Object.fromEntries(Object.keys(now).map(k => [k, undefined])), ...w }) || (store.set(KEY, t), false));
  }

  // ── 고치던 것 적어 두기. 처음과 다르게 접히는 단계는 원래 뜻(mem)을 적어야, 나중에 고쳤을 때 제자리로 돌아온다
  function draft(d, r) {
    const ids = new Map(), g = i => { const v = d.group.get(i); if (v === undefined) return undefined; if (!ids.has(v)) ids.set(v, ids.size); return ids.get(v); };
    return { id: d.id, key: d.key, name: d.name, start: d.start, paper: d.paper, items: d.items.map((it, i) => ({ ...(r.status[i] === 'same' ? { op: r.ops[i] } : { mem: it.mem }), text: it.text, open: it.open, added: it.added, g: g(it), turned: turned(it, r.ops[i]) || it.turned || undefined })), parts: d.parts.map(p => ({ at: p.at, name: p.label.name })), look: d.look, stick: d.stick, first: { start: d.first.start, ops: d.first.ops } };
  }
  const goodMem = m => !!m && store.goodOps([m.op]) && (!!m.lost || m.op.t === 'flip' || m.op.t === 'turn' || Array.isArray(m.ways) && m.ways.every(w => w && store.goodOps([w.op]) && isPoint(w.near)) && Array.isArray(m.parts) && m.parts.every(p => p && isPoint(p.c) && Array.isArray(p.src) && p.src.every(isPoint)));
  function thaw(t) {
    if (!t || typeof t !== 'object' || typeof t.name !== 'string' || typeof t.paper !== 'string' || !store.goodStart(t.start) || !Array.isArray(t.items) || !t.items.every(i => i && typeof i.text === 'string' && (i.op ? store.goodOps([i.op]) : goodMem(i.mem)))) return null;
    if (!Array.isArray(t.parts) || !t.parts.every(p => p && Number.isInteger(p.at) && typeof p.name === 'string') || !t.first || !store.goodStart(t.first.start) || !store.goodOps(t.first.ops)) return null;
    const mem = replay.remember(t.start, t.items.map(i => i.op ?? i.mem)), group = new Map(), items = t.items.map((i, k) => ({ mem: mem[k], text: i.text, ...(nums(i.open) && { open: i.open }), ...(i.added && { added: true }), ...(i.turned && { turned: true }) })); t.items.forEach((i, k) => { if (i.g !== undefined) group.set(items[k], i.g); });
    return { id: typeof t.id === 'string' ? t.id : null, key: String(t.key), name: t.name, start: t.start, paper: t.paper, items, parts: t.parts.filter(p => p.at < items.length).map(p => ({ at: p.at, label: { name: p.name } })), group, look: { ...t.look, decor: list(t.look?.decor).filter(drawn) }, stick: list(t.stick), first: t.first };
  }

  const editor = root.Ori.editor = { from, fresh, move, drop, insert, part, link, linked, check, walk, ready, turned, say, stuck, loose, finish, save, before, revert, draft, thaw };
  if (!root.Ori.app) return;

  // ── 화면
  const { paper: P, kinds, progress, tree, ui, app } = root.Ori, { $, el, button, icon, toast, josa, lazy } = ui, { S } = app, copy = o => o && JSON.parse(JSON.stringify(o));
  let d = null, r = null, past = [], next = [], sel = 0, turn = 0, busy = false, touched = false, sign = '', held = null, quiet = false, told = false;

  ui.addIcon('pencil', 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3M13 20h7');
  const tool = (id, label, onclick, props = {}) => el('button', { type: 'button', className: 'st-tool', onclick, ...props }, icon(id), label);
  const name = el('input', { id: 'st-title', className: 'line-in', maxLength: 30, autocomplete: 'off', 'aria-label': '작품 이름', oninput() { d.name = name.value; touch(); } }), back = tool('undo', '되돌리기', () => step(past, next)), forth = tool('redo', '다시 하기', () => step(next, past));
  const say_ = el('p', { id: 'st-say', role: 'status' }), listing = el('ol', { id: 'st-list' }), view = el('div', { id: 'st-view' }), body_ = el('div', { id: 'st-cols' }, listing, view), sure = el('div', { id: 'st-sure', hidden: true, tabIndex: -1 });
  const over = button('덮어쓰기', () => tryTo(true), { className: 'tab' }), make = button('새 작품으로 저장', () => tryTo(false), { className: 'tab red' }), foot = el('div', { className: 'row' }, el('button', { type: 'button', className: 'tab', data: { close: '' } }, '닫기'), over, make);
  const dlg = el('dialog', { id: 'studio', className: 'big', tabIndex: -1, 'aria-labelledby': 'st-name' }, el('h2', { id: 'st-name' }, '단계 고치기'), el('div', { className: 'st-head' }, name, back, forth), say_, body_, sure, foot);
  const shelf = el('dialog', { id: 'studiolist', className: 'big', 'aria-labelledby': 'sl-name' }, el('h2', { id: 'sl-name' }, '내 도안 고치기'), el('p', { className: 'soft', id: 'sl-say' }), el('ul', { id: 'sl-list' }), el('div', { className: 'row' }, el('button', { type: 'button', className: 'tab red', data: { close: '' } }, '닫기')));
  const bar = el('div', { id: 'into', role: 'group', 'aria-label': '단계 넣기', hidden: true }); $('desk').append(bar); document.body.append(dlg, shelf);

  // ── 고친 뒤 끝까지 다시 접어 보기. 긴 도안에서도 화면이 멈추지 않게 조금씩 나누어 한다
  function commit(nd, at = sel) { if (nd === d) return; past.push({ d, sel }); if (past.length > 100) past.shift(); next = []; d = nd; sel = at; touch(); again(); }
  function step(a, b) { const x = a.pop(); if (!x) return; b.push({ d, sel }); d = x.d; sel = Math.min(x.sel, d.items.length - 1); name.value = d.name; touch(); again(); }
  function again(then) {
    const my = ++turn, it = walk(d, r); busy = true; dlg.setAttribute('aria-busy', true);
    (function go() { if (my !== turn) return; const end = performance.now() + 14; for (;;) { const x = it.next(); if (x.done) { r = x.value; busy = false; dlg.removeAttribute('aria-busy'); draw(); then?.(); return; } if (performance.now() > end) break; } say_.textContent = '끝까지 다시 접어 보고 있어요…'; setTimeout(go); })();
  }

  // 고치던 것은 그때그때 적어 둔다. 창이 닫히거나 꺼져도 이어서 고칠 수 있다
  let timer = 0; const touch = () => { touched = true; clearTimeout(timer); timer = setTimeout(jot, 400); };
  function jot(extra) {
    clearTimeout(timer); if (!d || !touched) return true; const now = busy ? check(d, r) : r, t = table();
    const ok = store.set(KEY, { ...t, drafts: last(t.drafts, d.key, { ...draft(d, now), sign, at: Date.now(), ...(into && { into: { k: into.k, n: into.n, before: into.before } }), ...extra }) });
    if (!ok && !told) { told = true; toast('고치던 것을 적어 두지 못했어요. 창을 닫지 말고 저장해 주세요.'); } return ok;
  }
  function forget(key) { clearTimeout(timer); touched = false; held = null; const t = table(); store.set(KEY, { ...t, drafts: last(t.drafts, key) }); }
  root.addEventListener('pagehide', () => jot()); document.addEventListener('visibilitychange', () => { if (document.hidden) jot(); });

  // ── 열기. id는 내 작품이나 도안의 이름표. 고치던 것이 있으면 거기서 잇는다
  function open(id) {
    const p = app.find(id), w = store.list().find(q => q.id === id); if (!p) return toast('도안을 찾지 못했어요. 지운 작품인지 살펴봐 주세요.'); if (into) stop(false);
    shelf.close(); app.shelf(false); listing.replaceChildren(); view.replaceChildren(); sure.hidden = true; body_.hidden = foot.hidden = false; say_.textContent = '도안을 펼치고 있어요…'; name.value = p.name; for (const b of [back, forth, over, make]) b.disabled = true;      // 다 펼치기 전에는 저장할 것이 없다
    if (!dlg.open) dlg.showModal(); dlg.focus();
    setTimeout(() => {
      const base = from(p, w ?? null), was = table().drafts[p.id], now = progress.sig(w ?? base.first.ops), old = held?.key === p.id ? held : thaw(was); r = null; past = []; next = []; sel = 0; sign = now; d = old ?? base; touched = !!old; name.value = d.name;
      again(() => { listing.querySelector('.st-pick')?.focus({ preventScroll: true }); if (!old) return; toast(was && was.sign !== now ? '그 사이에 작품이 바뀌었어요. 전에 고치던 것을 폈어요.' : '전에 고치던 것을 이어서 고쳐요.', was && was.sign !== now ? '지금 작품으로' : '처음 상태로', () => { commit(base, 0); name.value = base.name; }); });
    }, 30);
  }
  dlg.addEventListener('close', () => { if (quiet) { quiet = false; return; } turn++; if (busy) { r = check(d, r); busy = false; } if (!d || !touched) return; held = d; const kept = jot(), key = d.key; toast(kept ? '고치던 것은 적어 두었어요.' : '고치던 것은 이 페이지를 닫기 전까지만 남아 있어요.', '이어서 고치기', () => open(key)); });

  // ── 그리기
  const color = () => P.colors[d.paper] ? d.paper : 'dahong';
  const face = (look, stick) => [...look?.decor ?? [], ...root.Ori.stickers?.decor(stick) ?? []];
  // 그림은 종이와 접기가 그대로면 다시 그리지 않는다
  const pics = new WeakMap(); function pic(i, w, h, className = 'pic') { const it = d.items[i], s = r.states[i], op = r.ops[i], key = `${w}x${h}${color()}`; let m = pics.get(it); if (!m) pics.set(it, m = {}); const had = m[key]; if (had?.s === s && had.op === op) return had.node; const node = lazy(() => replay.pic(s, color(), w, h, op), className); m[key] = { s, op, node }; return node; }
  const about = (i, edited) => { const it = d.items[i], st = r.status[i]; return st === 'dead' ? ['dead', '접히지 않아요'] : st === 'changed' ? ['changed', '다르게 접혀요'] : it.added ? ['added', '새 단계'] : edited ? ['same', '그대로'] : null; };
  const those = l => l.length > 4 ? `${l.slice(0, 3).map(i => i + 1).join(', ')}단계 외 ${l.length - 3}개가` : `${l.map(i => i + 1).join(', ')}단계가`;

  function draw() {
    if (!d || busy) return; const k = ready(d, r), edited = past.length > 0 || touched && !!d.items.length, f = k.ok ? finish(d, r) : null, focus = document.activeElement?.dataset?.f, lost = document.activeElement === back && !past.length || document.activeElement === forth && !next.length; sel = Math.max(0, Math.min(sel, d.items.length - 1));
    if (document.activeElement !== name) name.value = d.name; say_.className = k.dead.length ? 'bad' : ''; say_.replaceChildren(!d.items.length ? '단계가 하나도 없어요. 되돌리거나 새 단계를 넣어 주세요.' : k.dead.length ? `${those(k.dead)} 접히지 않아요. 옮기거나 지우거나 되돌려 주세요.` : !edited ? '단계를 누르면 옮기고, 지우고, 글을 고칠 수 있어요.' : `${k.changed.length ? `${those(k.changed)} 다르게 접혀요. ` : '모든 단계가 접혀요. '}${f.same ? '완성 모습은 그대로예요.' : '완성 모습이 달라졌어요.'}`);
    if (k.dead.length && k.dead[0] !== sel) say_.append(' ', button(`${k.dead[0] + 1}단계 보기`, () => { sel = k.dead[0]; draw(); reveal(); }));
    back.disabled = !past.length; forth.disabled = !next.length; over.hidden = !d.id || !store.list().some(w => w.id === d.id); make.disabled = over.disabled = !k.ok;
    const at = listing.scrollTop, rows = [el('li', { className: 'st-gap' }, button('맨 앞에 단계 넣기', () => insertAt(0), { data: { f: 'first' } }))];
    d.items.forEach((_, i) => { const p = d.parts.find(p => p.at === i); if (p) rows.push(heading(p)); rows.push(card(i, about(i, edited))); });
    if (d.id && before(d.id)) rows.push(el('li', { className: 'st-gap' }, button('덮어쓰기 전 작품으로 되돌리기', goBack)));
    listing.replaceChildren(...rows); listing.scrollTop = at; preview(f); if (focus || lost) (dlg.querySelector(`[data-f="${focus}"]:not(:disabled)`) ?? listing.querySelector('.st-step.on .st-pick') ?? dlg).focus({ preventScroll: true });
  }
  function heading(p) {
    return el('li', { className: 'st-part' }, el('input', { className: 'line-in', maxLength: 20, value: p.label.name, 'aria-label': `${p.at + 1}단계부터의 구간 이름`, oninput(e) { p.label.name = e.target.value; touch(); }, data: { f: `part${p.at}` } }), p.at > 0 || d.parts.length === 1 ? button(p.at ? '앞 구간과 합치기' : '구간 없애기', () => commit(part(d, p.at, null)), { className: 'st-link' }) : null);
  }
  function card(i, mark) {
    const it = d.items[i], op = r.ops[i] ?? it.mem.op, on = i === sel, text = say(it, r.ops[i]), li = el('li', { className: `st-step${on ? ' on' : ''}${mark ? ' ' + mark[0] : ''}${linked(d, i) ? ' tied' : ''}` });
    li.append(el('button', { type: 'button', className: 'st-pick', 'aria-expanded': on, 'aria-label': `${i + 1}단계 ${kinds.name(op)}. ${text}`, onclick() { sel = on ? sel : i; draw(); reveal(); }, data: { f: `s${i}` } }, on ? pic(i, 150, 130) : pic(i, 76, 66), el('b', { textContent: i + 1 }), el('span', {}, on ? el('em', { textContent: kinds.name(op) }) : text), mark ? el('small', { textContent: mark[1] }) : null));
    if (!on) return li;
    const flip = (turned(it, r.ops[i]) || it.turned) && text !== store.describe(op), input = el('textarea', { className: 'line-in', rows: 2, maxLength: 80, value: text, 'aria-label': `${i + 1}단계 설명`, enterKeyHint: 'done', onkeydown(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); } }, oninput(e) { it.text = e.target.value.replace(/\s*\n\s*/g, ' '); it.turned = false; li.querySelector('.warn')?.remove(); touch(); }, data: { f: 'text' } });
    li.append(el('div', { className: 'st-more' }, input, flip ? el('p', { className: 'warn' }, '이제 반대 면에서 접어요. 앞뒤와 좌우를 쓴 말이 맞는지 살펴보세요.') : null,
      el('div', { className: 'st-tools' }, tool('up', '위로', () => { commit(move(d, sel, -1), sel - 1); reveal(); }, { disabled: i === 0, data: { f: 'up' } }), tool('down', '아래로', () => { commit(move(d, sel, 1), sel + 1); reveal(); }, { disabled: i === d.items.length - 1, data: { f: 'down' } }), tool('plus', '뒤에 넣기', () => insertAt(sel + 1), { data: { f: 'plus' } }), tool('bin', '지우기', () => { commit(drop(d, sel), Math.min(sel, d.items.length - 2)); }, { data: { f: 'bin' } })),
      el('div', { className: 'st-flags' }, i > 0 ? button('앞 단계와 순서 상관없음', tie, { 'aria-pressed': linked(d, i), data: { f: 'tie' } }) : null, d.parts.some(p => p.at === i) ? null : button('여기부터 새 구간', () => { commit(part(d, sel, `구간 ${d.parts.filter(p => p.at < sel).length + 1 + (d.parts.length || !sel ? 0 : 1)}`)); const q = listing.querySelector(`[data-f="part${sel}"]`); q?.focus(); q?.select(); }, { data: { f: 'part' } }))));
    return li;
  }
  const reveal = () => requestAnimationFrame(() => listing.querySelector('.st-step.on')?.scrollIntoView({ block: 'nearest', behavior: root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  function preview(f) {
    if (!d.items.length) return view.replaceChildren(); const end = r.states.at(-1);
    view.replaceChildren(el('div', { className: 'st-now' }, pic(sel, 380, 330, 'pic wide')), el('p', { textContent: `${sel + 1}단계. ${say(d.items[sel], r.ops[sel])}` }), el('figure', {}, lazy(() => replay.pic(end, color(), 130, 112, null, f && face(f.look, f.stick)), 'pic'), el('figcaption', { textContent: f ? '완성 모습' : '접히는 데까지 접은 모습' })));
  }
  function tie() {
    const nd = link(d, sel); if (linked(nd, sel) && stuck(nd, r).includes(sel)) return toast('이 두 단계는 순서를 바꾸면 다음 단계가 접히지 않아요.'); commit(nd);
  }

  // ── 저장. 완성 모습이 달라졌으면 앞뒤를 나란히 보여 주고 묻는다
  function tryTo(cover) {
    if (busy) return again(() => tryTo(cover)); if (!ready(d, r).ok) return; const f = finish(d, r), bad = stuck(d, r).length; if (f.same && !bad) return write(cover);
    const show = (s, decor, cap) => el('figure', {}, (() => { const c = replay.pic(s, color(), 170, 150, null, decor); c.className = 'st-pic'; return c; })(), el('figcaption', { textContent: cap }));
    const done = () => { sure.hidden = true; body_.hidden = foot.hidden = false; };
    sure.replaceChildren(...[el('div', { className: 'st-two' }, show(d.first.state, face(d.look, d.stick), '처음 모습'), show(r.states.at(-1), face(f.look, f.stick), '고친 모습')), el('p', { textContent: f.same ? '완성 모습은 그대로예요.' : f.back ? '같은 모양이지만 반대 면이 보이게 끝나요.' : '완성 모습이 처음과 달라요.' }), f.lost ? el('p', { textContent: '자리가 맞지 않아서 얼굴과 스티커는 빼고 저장해요. 다듬기에서 다시 붙일 수 있어요.' }) : null, bad ? el('p', { textContent: `순서를 바꾸면 뒤가 접히지 않는 묶음 ${bad}개는 풀고 저장해요.` }) : null,
      el('div', { className: 'row' }, button('더 고치기', () => { done(); draw(); make.focus(); }, { className: 'tab' }), button(cover ? '이대로 덮어쓰기' : '새 작품으로 저장', () => { done(); write(cover); }, { className: 'tab red' }))].filter(Boolean));
    body_.hidden = foot.hidden = true; sure.hidden = false; sure.focus();
  }
  function write(cover) {
    const w = save(d, r, cover); if (!w) return toast('저장하지 못했어요. 이 브라우저의 저장 공간을 확인해 주세요. 고치던 것은 그대로 있어요.');
    cover &&= w.id === d.id;                                             // 다른 창에서 지운 작품이면 새 작품으로 저장된다
    forget(d.key); quiet = true; dlg.close(); app.tell('works'); app.tell('edited', 0); if (cover) follow(w); const fold = () => { app.openPattern(app.find(w.id)); app.focusBoard(); };
    toast(cover ? `${josa(w.name, '을', '를')} 고쳤어요.` : `${josa(w.name, '을', '를')} 도안집에 넣었어요.`, cover ? [['되돌리기', () => undo(w.id)], ['따라 접기', fold]] : [['따라 접기', fold]]);
  }
  // 고친 작품을 따라 접던 중이었다면 같은 데까지 접은 채로 새 순서로 바꾼다
  function follow(w) { if (S.pat?.id !== w.id || !S.steps) return; const p = app.find(w.id); let n = 0; while (n < S.ops.length && n < p.steps.length && JSON.stringify(p.steps[n].op) === JSON.stringify(S.ops[n])) n++; app.openPattern(p, n); }
  function undo(id) { if (!revert(id)) return toast('되돌리지 못했어요. 이 브라우저의 저장 공간을 확인해 주세요.'); app.tell('works'); const w = store.list().find(w => w.id === id); follow(w); toast('고치기 전 작품으로 되돌렸어요.', '다시 고친 것으로', () => undo(id)); }
  // 저장하지 않은 고침은 '되돌리기'로 다시 볼 수 있다
  function goBack() { const id = d.id, was = d; if (!revert(id)) return toast('되돌리지 못했어요. 이 브라우저의 저장 공간을 확인해 주세요.'); app.tell('works'); const w = store.list().find(q => q.id === id); follow(w); const kept = touched ? [...past, { d: was, sel }] : [], base = from(app.find(id), w); forget(was.key); sign = progress.sig(w); past = kept; next = []; r = null; sel = 0; d = base; name.value = d.name; again(() => toast('덮어쓰기 전 작품으로 되돌렸어요.', '다시 고친 것으로', goBack)); }

  // ── 끼워 넣기: 그 자리까지 접은 종이를 책상에 놓고 손으로 접게 한 뒤, 접은 만큼을 도안에 넣는다
  let into = null;
  function insertAt(k) {
    if (busy) return again(() => insertAt(k)); const ops = r.ops.slice(0, k).filter(Boolean), g = app.here(), free = S.steps || S.quiz ? S.free : { start: S.start, ops: S.ops, paper: S.paper };
    if (free) tree.keep(free); into = { k, n: ops.length, before: { free: copy(free), guide: g && { id: g.pat.id, n: g.n, order: g.order, paper: g.paper, from: g.from, keep: g.keep, look: g.look } }, quiz: S.quiz, done: S.quiz ? [...S.ops] : null, last: ops };
    touched = true; jot(); held = d; quiet = true; dlg.close(); tree.hold = true; app.view('desk'); app.openFree({ start: d.start, ops, paper: color() }); S.from = into.n; app.changed(); app.focusBoard();
  }
  // 있던 종이와 도안을 책상에 되돌려 놓는다
  function putBack({ before: b, quiz, done }) {
    into = null; tree.hold = false; paintBar(); app.openFree(b.free ?? { start: { deg: 0, up: true }, ops: [], paper: 'dahong' }); const p = b.guide && app.find(b.guide.id);
    if (p) app.openPattern(p, b.guide.n, b.guide.order, b.guide); else if (quiz) { app.openQuiz(quiz); for (const op of done) app.push(op); app.changed(); } $('toast').hidden = true;
  }
  function stop(take) {
    const was = into, more = S.ops.slice(was.n).map(({ pair: _, ...op }) => op), items = more.length ? replay.remember(d.start, [...S.ops.slice(0, was.n), ...more]).slice(was.n).map(fresh) : []; putBack(was); held = null; jot({ into: undefined }); if (!dlg.open) dlg.showModal(); dlg.focus();
    const look = () => { reveal(); listing.querySelector('.st-step.on .st-pick')?.focus({ preventScroll: true }); }, put = () => { commit(insert(d, was.k, items, true), was.k); look(); }; if (take && items.length) return put(); draw(); look(); if (items.length) toast('접은 것을 넣지 않았어요.', '넣기', put);
  }
  // 넣는 동안 다른 종이로 가면 넣기를 멈춘다. 접던 것은 나무에 남긴다
  function broke() { const { last, n } = into; into = null; tree.hold = false; paintBar(); if (last.length > n) tree.keep({ start: d.start, ops: last, paper: color() }, `${d.name}에 넣던 것`.slice(0, 30)); held = null; jot({ into: undefined }); const key = d.key; toast('단계 넣기를 멈췄어요. 고치던 도안은 그대로 있어요.', '이어서 고치기', () => open(key)); }
  function paintBar() {
    document.body.toggleAttribute('data-into', !!into); bar.hidden = !into || S.view !== 'desk'; if (!into) return; const n = S.ops.length - into.n;
    $('what').textContent = d.name; $('count').textContent = n ? `${n}번 접음` : ''; $('say').textContent = `${into.k ? `${into.k}단계 다음에` : '맨 앞에'} 넣을 접기를 하세요. 다 접으면 '여기에 넣기'를 누르세요.`;
    bar.replaceChildren(button('여기에 넣기', () => { if (!app.board.moving()) stop(true); }, { className: 'tab blue', disabled: !n }), button('그만두기', () => { if (!app.board.moving()) stop(false); }, { className: 'tab' }));
  }
  app.listen(what => {
    if (!into || (what !== 'changed' && what !== 'view')) return;
    if (what === 'changed') { const { last, n } = into; if (S.steps || S.quiz || S.ops.length < n || last.slice(0, n).some((op, i) => op !== S.ops[i])) return broke(); into.last = [...S.ops]; } paintBar();
  });
  // 넣는 도중에 창이 닫혔으면 다시 열 때 그 자리에서 잇는다
  const cut = Object.values(table().drafts).find(t => t?.into && Number.isInteger(t.into.k) && Number.isInteger(t.into.n)), wake = app.restore; if (cut) tree.hold = true;
  app.restore = x => {
    wake(x); if (!cut) return; tree.hold = false; d = thaw(cut); if (!d) return app.changed(); r = check(d); sign = cut.sign ?? ''; const { k, n, before: b } = cut.into, ops = r.ops.slice(0, k).filter(Boolean), same = !S.steps && !S.quiz && ops.length === n && JSON.stringify(ops) === JSON.stringify(S.ops.slice(0, n)); touched = true;
    if (!same) { jot({ into: undefined }); app.changed(); return toast('고치던 도안이 있어요.', '이어서 고치기', () => open(cut.key)); }
    const free = b?.free && store.goodStart(b.free.start) && store.goodOps(b.free.ops) && typeof b.free.paper === 'string' ? b.free : null; into = { k, n, before: { free, guide: b?.guide && Array.isArray(b.guide.order) ? b.guide : null }, last: S.ops.slice(0, n) }; tree.hold = true; S.from = n; app.changed();
  };

  // ── 내 작품 고르기
  function openList() {
    const works = app.works(), drafts = table().drafts, others = Object.keys(drafts).filter(k => !works.some(w => w.id === k)).flatMap(k => app.find(k) ?? []), all = [...works.filter(w => drafts[w.id]), ...others, ...works.filter(w => !drafts[w.id])];
    $('sl-say').textContent = all.length ? '고칠 도안을 고르세요. 새 작품으로 저장하면 원래 것은 그대로 남아요.' : '아직 내 도안이 없어요. 종이를 접어 저장하거나, 도안을 펼친 다음 더보기에서 내 도안으로 바꿔 보세요.';
    $('sl-list').replaceChildren(...all.map(p => el('li', {}, el('button', { type: 'button', className: 'sl-card', onclick: () => open(p.id) }, lazy(() => P.thumb(p, 96, 84)), el('strong', { textContent: p.name }), el('small', { textContent: drafts[p.id] ? '고치던 중' : `${p.steps.length}단계` }))))); if (!shelf.open) shelf.showModal();
  }
  // 도안을 펼쳐 놓았으면 그 도안을, 아니면 내 작품을 골라서 고친다
  const words = () => S.steps ? S.pat.mine ? '이 도안의 단계 고치기' : '내 도안으로 바꾸기' : '내 도안 고치기';
  let line = null; line = ui.menu.add({ id: 'm-studio', icon: 'pencil', label: words(), when: () => { if (line) line.lastChild.textContent = words(); return !S.quiz && !S.pat?.drill && !into; }, onclick: () => S.steps ? open(S.pat.id) : openList() });
  Object.assign(editor, { open, openList });
})(globalThis);
