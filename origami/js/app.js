// 화면 전체: 자유 접기와 따라 접기, 도안집, 저장, 펼쳐 보기
(root => {
  const { fold: F, geom: G, guide, store, paper: P, cp, patterns } = root.Ori;
  const $ = id => document.getElementById(id);
  const embedded = root.self !== root.top;

  // S.steps가 있으면 따라 접기, 없으면 자유 접기
  const S = { start: { deg: 0, up: true }, ops: [], redo: [], states: [], paper: 'dahong', pat: null, steps: null, free: null, choice: null };
  let tool = { t: 'fold', dir: 'front' };
  let saveFile = null;

  const cur = () => S.states.at(-1);
  const at = () => S.ops.length;
  const done = () => !!S.steps && at() >= S.steps.length;
  const step = () => S.steps && !done() ? S.steps[at()] : null;

  let shownFor = null, shownVal = null;
  const board = root.Ori.board($('board'), {
    state: cur,
    shown() {
      const key = cur();
      if (shownFor !== key) { shownFor = key; shownVal = done() ? P.pose(key, S.pat) : { state: key, decor: [] }; }
      return shownVal;
    },
    paper: () => S.paper,
    step: () => step()?.op ?? null,
    openOps: () => step() ? guide.open(S.steps, at()).map(j => S.steps[j].op) : [],
    busy: () => done(),
    tool: () => step()?.op.line ? { t: step().op.t, dir: step().op.dir, n: step().op.n } : { ...tool, n: tool.dir === 'back' ? 99 : 1 },
    touch() { $('layers').hidden = $('toast').hidden = true; },
    drop(op) {
      if (!S.steps) return op;
      const j = guide.match(cur(), S.steps, at(), op);
      if (j >= 0) return S.steps[j].op;
      const st = step();
      hint(!st.op.line ? st.text : guide.reason(cur(), st, op) === 'grab'
        ? '빨간 점이 있는 쪽을 잡고 화살표를 따라 끌어 보세요.' : '접는 선이 조금 어긋났어요. 화살표 끝까지 끌어 보세요.');
      return null;
    },
    commit
  });

  function load(start, ops) {
    S.start = start; S.ops = []; S.states = [F.start(start)]; S.redo = []; S.choice = null;
    for (const op of ops) {
      const next = F.applyOp(cur(), op);
      if (next === cur()) continue;
      S.ops.push(op); S.states.push(next);
    }
  }

  function commit(op, user) {
    const before = cur();
    if (S.steps) {
      const j = S.steps.findIndex((s, i) => i >= at() && s.op === op);
      if (j > at()) S.steps.splice(at(), 0, ...S.steps.splice(j, 1));      // 순서를 바꿔 접은 단계를 앞으로
    }
    const next = F.applyOp(before, op);
    if (next === before) return;
    S.ops.push(op); S.states.push(next); S.redo = []; hint('');
    const opts = (!S.steps && op.line ? F.options(before, op.line, op.grab, op.dir) : [])
      .filter(o => F.applyOp(before, { ...op, n: o.n }) !== before);
    S.choice = opts.length > 1 ? { before, op, opts } : null;
    changed();
    if (done()) board.celebrate();
  }

  function undo() {
    if (!at() || board.moving()) return;
    S.redo.push(S.ops.pop()); S.states.pop(); S.choice = null; hint(''); changed();
  }
  function redo() {
    if (!S.redo.length || board.moving()) return;
    const op = S.redo.pop();
    S.ops.push(op); S.states.push(F.applyOp(cur(), op)); S.choice = null; hint(''); changed();
  }

  // ── 자유 접기와 따라 접기 오가기
  const keepFree = () => { if (!S.steps) S.free = { start: S.start, ops: S.ops, paper: S.paper }; };
  function openFree(f = S.free ?? { start: { deg: 0, up: true }, ops: [], paper: 'dahong' }) {
    S.pat = S.steps = null; S.paper = f.paper; load(f.start, f.ops); hint(''); changed(); board.tease(!at());
  }
  function openPattern(p, n = 0, order = null) {
    keepFree();
    S.pat = p; S.paper = P.colors[p.paper] ? p.paper : 'dahong';
    S.steps = (order ?? p.steps.map((_, i) => i)).map(i => ({ ...p.steps[i], i }));
    load(p.start, S.steps.slice(0, n).map(s => s.op));
    board.tease(false); hint(''); shelf(false); changed();
  }
  function fresh() {
    const old = { start: S.start, ops: S.ops, paper: S.paper };
    openFree({ start: { deg: 0, up: true }, ops: [], paper: S.paper });
    if (old.ops.length) toast('새 종이를 꺼냈어요.', '접던 종이로', () => openFree(old));
  }

  // ── 화면 갱신
  const show = (id, on) => { $(id).hidden = !on; };
  function hint(text) { $('hint').textContent = text; }
  function changed() {
    const n = at(), g = !!S.steps, end = done(), st = step();
    document.body.dataset.mode = g ? 'guide' : 'free';
    $('what').textContent = g ? (end ? `${S.pat.name} 완성!` : S.pat.name) : '내 종이';
    $('count').textContent = g ? (end ? '' : `${n + 1} / ${S.steps.length}단계`) : n ? `${F.creases(cur()).length ? S.ops.filter(o => o.line).length : 0}번 접음` : '';
    $('say').textContent = g ? (end ? '잘 접었어요. 다른 색 종이로 바꿔 보거나, 접은 선을 펼쳐 볼 수 있어요.' : st.text)
      : n ? '모서리나 변을 끌어 계속 접으세요. 접은 순서는 자동으로 기록됩니다.' : '종이 모서리를 잡고 끌어 보세요. 놓으면 접힙니다.';
    $('bar').classList.toggle('many', g && S.steps.length > 12);
    $('bar').replaceChildren(...(g ? S.steps.map((_, i) => { const e = document.createElement('i'); e.className = i < n ? 'on' : i === n ? 'now' : ''; return e; }) : []));
    show('dirs', !g); show('fresh', !g); show('save', !g); show('auto', g && !end); show('again', g && n > 0); show('leave', g);
    $('undo').disabled = !n; $('redo').disabled = !S.redo.length; $('save').disabled = !S.ops.some(o => o.line);
    $('flip').disabled = $('turn').disabled = g && (end || (st.op.line ? true : false));
    $('flip').classList.toggle('call', st?.op.t === 'flip'); $('turn').classList.toggle('call', st?.op.t === 'turn');
    for (const b of document.querySelectorAll('.card')) b.toggleAttribute('data-now', b.dataset.id === S.pat?.id);
    for (const b of $('papers').children) b.setAttribute('aria-pressed', b.dataset.id === S.paper);
    layers(); persist(); board.refresh();
  }

  function layers() {
    const c = S.choice;
    show('layers', !!c);
    if (!c) return;
    const now = F.pick(c.opts, c.op.n), last = c.opts.at(-1);
    $('layers').replaceChildren(Object.assign(document.createElement('span'), { textContent: '몇 겹을 접을까요?' }),
      ...c.opts.map(o => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = o === last ? '모두' : `${c.op.dir === 'back' ? '뒤' : '앞'} ${o.n}겹`;
        b.setAttribute('aria-pressed', o === now);
        b.onclick = () => {
          if (board.moving()) return;
          const op = { ...c.op, n: o.n };
          S.ops[at() - 1] = op; S.states[S.states.length - 1] = F.applyOp(c.before, op); S.choice = { ...c, op }; changed();
        };
        return b;
      }));
  }

  // ── 도안집
  function card(p) {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.className = 'card'; b.dataset.id = p.id; b.append(p.id === 'plane' ? P.thumb(p, 264, 100) : p.id === 'crane' ? P.thumb(p, 264, 132) : P.thumb(p, 126, 116));
    const name = document.createElement('strong'), info = document.createElement('small');
    name.textContent = p.name; info.textContent = p.mine ? `${p.steps.length}단계` : `${p.level} · ${p.steps.length}단계`;
    b.append(name, info); b.onclick = () => { if (!board.moving()) openPattern(p); };
    li.append(b);
    if (p.mine) {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'del'; x.setAttribute('aria-label', `${p.name} 지우기`); x.textContent = '지우기';
      x.onclick = () => {
        const before = store.list();
        if (!store.remove(p.id)) return toast('지우지 못했어요.');
        mine(); toast(`'${p.name}'을(를) 지웠어요.`, '되살리기', () => { store.set('works', before); mine(); });
      };
      li.append(x);
    }
    return li;
  }
  function mine() {
    const cards = store.list().flatMap(w => { try { return [card(store.toPattern(w))]; } catch { return []; } });
    $('mine').replaceChildren(...cards); show('none', !cards.length);
  }
  function shelf(on) { document.body.classList.toggle('shelf', on); $('open').setAttribute('aria-expanded', on); }

  document.addEventListener('pointerdown', e => {
    if (document.body.classList.contains('shelf') && !e.target.closest('#shelfbox, #open, #toast')) { e.preventDefault(); e.stopPropagation(); shelf(false); }
  }, true);

  // ── 알림
  let toastTimer;
  function toast(text, label, act) {
    const t = $('toast'); clearTimeout(toastTimer);
    t.replaceChildren(Object.assign(document.createElement('span'), { textContent: text }));
    if (label) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
      b.onclick = () => { if (board.moving()) return; t.hidden = true; act(); }; t.append(b);
    }
    const above = $('tools').offsetHeight + ($('layers').hidden ? 0 : $('layers').offsetHeight + 8);
    t.style.bottom = `${above + 10}px`; t.hidden = false; toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
  }

  // ── 이어 하기
  function snapshot() {
    keepFree();
    return { free: S.free, pat: S.pat?.id ?? null, n: at(), order: S.steps?.map(s => s.i) ?? null, paper: S.paper };
  }
  function persist() { store.set('session', snapshot()); }
  function restore(d) {
    try {
      if (d?.free && store.goodStart(d.free.start) && store.goodOps(d.free.ops))
        S.free = { start: d.free.start, ops: d.free.ops, paper: P.colors[d.free.paper] ? d.free.paper : 'dahong' };
      openFree();
      const p = d?.pat && [...patterns, ...store.list().map(store.toPattern)].find(p => p.id === d.pat);
      if (p) {
        const full = p.steps.map((_, i) => i), good = Array.isArray(d.order) && [...d.order].sort((a, b) => a - b).join() === full.join();
        openPattern(p, good ? Math.min(d.n | 0, full.length) : 0, good ? d.order : full);
        if (P.colors[d.paper]) { S.paper = d.paper; changed(); }
      }
    } catch { S.free = null; openFree(); }
  }

  // ── 단추
  const on = (id, f) => { $(id).onclick = f; };
  on('undo', undo); on('redo', redo); on('fresh', () => !board.moving() && fresh());
  on('flip', () => turnOrFlip('flip')); on('turn', () => turnOrFlip('turn'));
  function turnOrFlip(t) {
    const st = step();
    if (S.steps && st?.op.t !== t) return;
    S.choice = null; $('layers').hidden = true;
    board.play(st ? st.op : t === 'flip' ? { t } : { t, deg: 45 });
  }
  on('auto', () => { hint(''); if (step()) board.play(step().op); });
  on('again', () => { if (!board.moving()) openPattern(S.pat); });
  on('leave', () => { if (!board.moving()) openFree(); });
  on('open', () => shelf(!document.body.classList.contains('shelf'))); on('shut', () => shelf(false));
  for (const r of document.querySelectorAll('[name=dir]')) r.onchange = () => {
    tool = { t: 'fold', dir: r.value };
    // 안으로 넣는 접기는 접었다 펴서 선만 남길 수 없다
    $('only').disabled = r.value === 'in';
    if (r.value === 'in') $('only').checked = false;
    if ($('only').checked) tool.t = 'crease';
  };
  $('only').onchange = e => { tool = { ...tool, t: e.target.checked ? 'crease' : 'fold' }; };

  $('papers').append(...Object.entries(P.colors).map(([id, c]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = id; b.title = c.name; b.setAttribute('aria-label', `${c.name} 색종이`);
    b.append(P.swatch(id)); b.onclick = () => { S.paper = id; changed(); };
    return b;
  }));

  on('save', () => { $('oops').textContent = ''; $('savebox').showModal(); $('workname').select(); });
  $('saveform').onsubmit = e => {
    e.preventDefault();
    const item = store.save({ name: $('workname').value, start: S.start, ops: S.ops, paper: S.paper });
    if (!item) { $('oops').textContent = '이 브라우저가 저장을 막고 있어 저장하지 못했어요. 비공개 창이라면 일반 창에서 열어 보세요.'; return; }
    $('savebox').close(); $('workname').value = ''; mine();
    toast(`'${item.name}'을(를) 도안집에 넣었어요.`, '따라 접기', () => openPattern(store.toPattern(item)));
  };
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  for (const d of document.querySelectorAll('dialog')) d.onclick = e => { if (e.target === d) d.close(); };

  on('unfold', () => {
    const n = F.creases(cur()).length;
    $('sheet').innerHTML = cp.svg(cur(), S.start);          // 숫자로만 만든 그림이라 안전하다
    $('cpname').textContent = S.pat ? `${S.pat.name} 펼친 모습` : '펼친 모습';
    $('cpsay').textContent = n ? '처음 놓았던 면을 위로 두고 펼친 종이예요. 여러 겹을 함께 접으면 겹에 따라 골과 산이 번갈아 나타납니다.' : '아직 접은 선이 없어요. 종이를 접으면 여기에 선이 나타납니다.';
    show('png', !!n && (!embedded || !!saveFile)); show('print', !!n && !embedded);
    $('cpbox').showModal();
  });
  on('print', () => { $('printout').innerHTML = $('sheet').innerHTML; root.print(); });
  on('png', async () => {
    const blob = await cp.png(cur(), S.start), filename = `${S.pat?.name ?? '종이접기'}-펼친 모습.png`;
    try {
      if (saveFile) return void await saveFile({ filename, data: blob });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch { $('cpsay').textContent = '그림을 저장하지 않았어요.'; }
  });

  root.addEventListener('keydown', e => {
    if (e.target.closest?.('input:not([type=radio],[type=checkbox]), dialog') || document.querySelector('dialog[open]')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'escape') shelf(false);
    else if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === 'y') { e.preventDefault(); redo(); }
  });

  // ── 시작
  P.texture().toBlob(b => document.documentElement.style.setProperty('--fiber', `url(${URL.createObjectURL(b)})`));
  $('basic').append(...patterns.map(card)); mine();
  const hot = root.claude?.hot;
  hot?.snapshot?.(snapshot);
  const boot = d => restore(d?.free ? d : store.get('session'));
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
  root.claude?.use?.('downloads').then(d => { if (d) saveFile = f => d.save(f); }).catch(() => {});
  root.Ori.app = { S, board, cur };
})(globalThis);
