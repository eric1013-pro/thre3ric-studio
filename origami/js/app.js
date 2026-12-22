// 작업의 중심: 자유 접기, 따라 접기, 도전의 상태와 작업대. 다른 화면은 listen으로 바뀐 때를 듣는다.
(root => {
  const { fold: F, geom: G, guide, store, sound, paper: P, patterns, ui } = root.Ori, { $, el, button, show, on, toast, josa } = ui;

  // steps가 있으면 따라 접기, quiz가 있으면 도전, 둘 다 없으면 자유 접기
  const BLANK = { deg: 0, up: true };
  const S = { start: BLANK, ops: [], redo: [], states: [F.start(BLANK)], paper: 'dahong', pat: null, steps: null, quiz: null, free: null, choice: null, both: false, view: 'desk' };
  let tool = { t: 'fold', dir: 'front' };
  const heard = [];
  const listen = f => heard.push(f), tell = (what, detail) => heard.forEach(f => { try { f(what, detail); } catch (e) { console.error(e); } });   // 한 곳이 잘못돼도 접기는 멈추지 않는다

  const cur = () => S.states.at(-1), at = () => S.ops.length;
  const done = () => S.quiz ? S.quiz.won : !!S.steps && at() >= S.steps.length;
  const step = () => S.steps && !done() ? S.steps[at()] : null;
  const works = () => store.list().flatMap(w => { try { return [store.toPattern(w)]; } catch { return []; } });
  const find = id => patterns.find(p => p.id === id) ?? works().find(p => p.id === id);

  let shownFor = null, shownVal = null;
  const board = root.Ori.board($('board'), {
    state: cur,
    shown() {
      const key = cur();
      if (shownFor !== key) { shownFor = key; shownVal = S.steps && done() ? P.pose(key, S.pat) : { state: key, decor: [] }; }
      return shownVal;
    },
    paper: () => S.paper,
    step: () => step()?.op ?? null,
    openOps: () => step() ? guide.open(S.steps, at()).map(j => S.steps[j].op) : [],
    busy: () => done() || cur().length > F.LIMIT,
    twin: op => twin(op, cur()),
    goal: () => S.quiz && !S.quiz.won ? S.quiz.path : null,
    box: () => S.quiz ? S.quiz.box : null,
    zoomed: v => show('whole', v),
    tool: () => step()?.op.line ? { t: step().op.t, dir: step().op.dir, n: step().op.n } : { ...tool, n: tool.dir === 'back' ? 99 : 1 },
    touch() { $('layers').hidden = $('toast').hidden = true; sound.pick(); },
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
    for (const op of ops) push(op);
    board.unzoom();
  }
  function push(op) {
    const next = F.applyOp(cur(), op);
    if (next === cur()) return false;
    S.ops.push(op); S.states.push(next); return true;
  }

  // 양쪽 함께: 가운데 세로선을 거울로 삼은 맞은편 접기
  function twin(op, state) {
    if (!S.both || S.steps || !op.line) return null;
    const x = 2 * F.center(state)[0], m = p => [x - p[0], p[1]], line = op.line.map(m);
    if (line.every(p => Math.abs(G.side(p, op.line)) < 1e-4)) return null;
    return { ...op, line, grab: m(op.grab) };
  }

  function commit(op) {
    const before = cur();
    if (S.steps) {
      const j = S.steps.findIndex((s, i) => i >= at() && s.op === op);
      if (j > at()) S.steps.splice(at(), 0, ...S.steps.splice(j, 1));      // 순서를 바꿔 접은 단계를 앞으로
    }
    const pair = twin(op, before), other = pair && { ...pair, pair: true }, n = at();
    if (!push(op)) return;
    if (other) push(other);
    S.redo = []; hint('');
    const opts = (!S.steps && op.line ? F.options(before, op.line, op.grab, op.dir) : []).filter(o => F.applyOp(before, { ...op, n: o.n }) !== before);
    S.choice = opts.length > 1 ? { n, before, op, other, opts } : null;
    sound[op.t === 'crease' ? 'crease' : op.line ? 'fold' : 'flip'](); tell('fold', at() - n);
    changed();
    if (S.steps && done()) { board.celebrate(); sound.done(); tell('done', S.pat); }
  }

  function undo() {
    if (!at() || board.moving() || S.quiz?.won) return;
    // 양쪽 함께 접은 것은 한 번에 되돌린다
    for (let more = true; more && at();) { const op = S.ops.pop(); more = !!op.pair && !S.steps; S.redo.push(op); S.states.pop(); }
    S.choice = null; hint(''); sound.undo(); changed();
  }
  function redo() {
    if (!S.redo.length || board.moving()) return;
    push(S.redo.pop()); if (S.redo.at(-1)?.pair && !S.steps) push(S.redo.pop());
    S.choice = null; hint(''); sound.fold(); changed();
  }

  // ── 자유 접기, 따라 접기, 도전 오가기
  const keepFree = () => { if (!S.steps && !S.quiz) S.free = { start: S.start, ops: S.ops, paper: S.paper }; };
  function openFree(f = S.free ?? { start: BLANK, ops: [], paper: 'dahong' }) {
    S.pat = S.steps = S.quiz = null; S.paper = f.paper; load(f.start, f.ops); hint(''); changed(); board.tease(!at());
  }
  function openPattern(p, n = 0, order = null) {
    keepFree();
    S.quiz = null; S.pat = p; S.paper = P.colors[p.paper] ? p.paper : 'dahong';
    S.steps = (order ?? p.steps.map((_, i) => i)).map(i => ({ ...p.steps[i], i }));
    load(p.start, S.steps.slice(0, n).map(s => s.op));
    board.tease(false); hint(''); shelf(false); view('desk'); changed();
  }
  function openQuiz(q) {
    keepFree(); S.pat = S.steps = null; S.quiz = q; S.paper = q.paper ?? S.paper;
    load(q.start, []); board.tease(false); hint(''); shelf(false); view('desk'); changed();
  }
  function fresh() {
    const old = { start: S.start, ops: S.ops, paper: S.paper };
    openFree({ start: BLANK, ops: [], paper: S.paper }); sound.flip();
    if (old.ops.length) toast('새 종이를 꺼냈어요.', '접던 종이로', () => { view('desk'); openFree(old); });
  }
  function view(name) {
    if (S.view === name) return;
    S.view = name; document.body.dataset.view = name; tell('view', name);
  }

  // ── 화면 갱신
  function hint(text) { $('hint').textContent = text; }
  function changed() {
    const n = at(), g = !!S.steps, q = S.quiz, end = done(), st = step(), solid = S.view === 'solid';
    document.body.dataset.mode = g ? 'guide' : q ? 'quiz' : 'free';
    $('what').textContent = q ? q.name : g ? (end ? `${S.pat.name} 완성!` : S.pat.name) : '내 종이';
    $('count').textContent = q ? `접기 ${S.ops.filter(o => o.line).length} / ${q.par}번` : g ? (end ? '' : `${n + 1} / ${S.steps.length}단계`) : S.ops.some(o => o.line) ? `${S.ops.filter(o => o.line).length}번 접음` : '';
    $('say').textContent = q ? q.say : g ? (end ? '잘 접었어요. 종이 색을 바꿔 보거나 3D로 돌려 보세요.' : st.text)
      : cur().length > F.LIMIT ? '종이가 너무 두꺼워져 더는 접을 수 없어요. 되돌리거나 새 종이를 꺼내세요.' : n ? '모서리나 변을 끌어 계속 접으세요. 접은 순서는 자동으로 기록됩니다.' : '종이 모서리를 잡고 끌어 보세요. 놓으면 접힙니다.';
    $('bar').classList.toggle('many', g && S.steps.length > 12);
    $('bar').replaceChildren(...(g ? S.steps.map((_, i) => el('i', { className: i < n ? 'on' : i === n ? 'now' : '' })) : []));
    show('dirs', !g && !(q && end)); show('fresh', !g && !q); show('save', !g && !q); show('auto', g && !end); show('tip', !!q && !end); show('again', (g || !!q) && n > 0); show('leave', g || !!q);
    show('turn', !q);
    $('undo').disabled = !n || !!q?.won; $('redo').disabled = !S.redo.length || !!q?.won; $('save').disabled = !S.ops.some(o => o.line);
    $('flip').disabled = $('turn').disabled = end || (g && !!st.op.line);
    $('flip').classList.toggle('call', st?.op.t === 'flip'); $('turn').classList.toggle('call', st?.op.t === 'turn');
    $('next').hidden = !end || solid; show('aim', !!q);
    layers(); persist(); board.refresh(); tell('changed');
  }

  function layers() {
    const c = S.choice;
    show('layers', !!c && S.view === 'desk' && !done());
    if (!c || done()) return;
    const now = F.pick(c.opts, c.op.n), last = c.opts.at(-1);
    $('layers').replaceChildren(el('span', { textContent: '몇 겹을 접을까요?' }), ...c.opts.map(o => button(o === last ? '모두' : `${c.op.dir === 'back' ? '뒤' : '앞'} ${o.n}겹`, () => {
      if (board.moving()) return;
      const op = { ...c.op, n: o.n }, other = c.other && { ...c.other, n: o.n };
      S.ops.length = c.n; S.states.length = c.n + 1; push(op); if (other) push(other);
      S.choice = { ...c, op, other }; sound.pick(); changed();
    }, { 'aria-pressed': o === now })));
  }

  // ── 도안집 여닫기. 좁은 화면에서는 옆에서 나온다
  function shelf(v) { document.body.classList.toggle('shelf', v); $('open').setAttribute('aria-expanded', v); if (v) tell('shelf'); }
  function menu(v) { $('menu').hidden = !v; $('more').setAttribute('aria-expanded', v); }
  document.addEventListener('pointerdown', e => {
    if (document.body.classList.contains('shelf') && !e.target.closest('#shelfbox, #open, #toast')) { e.preventDefault(); e.stopPropagation(); shelf(false); }
    if (!$('menu').hidden && !e.target.closest('#menu, #more')) menu(false);
  }, true);

  // ── 이어 하기
  function snapshot() {
    keepFree();
    return { free: S.free, pat: S.pat?.id ?? null, n: S.steps ? at() : 0, order: S.steps?.map(s => s.i) ?? null, paper: S.quiz ? S.free?.paper ?? 'dahong' : S.paper };
  }
  function persist() { store.set('session', snapshot()); }
  function restore(d) {
    try {
      if (d?.free && store.goodStart(d.free.start) && store.goodOps(d.free.ops)) S.free = { start: d.free.start, ops: d.free.ops, paper: P.colors[d.free.paper] ? d.free.paper : 'dahong' };
      openFree();
      const p = d?.pat && find(d.pat);
      if (p) {
        const full = p.steps.map((_, i) => i), good = Array.isArray(d.order) && [...d.order].sort((a, b) => a - b).join() === full.join();
        openPattern(p, good ? Math.min(d.n | 0, full.length) : 0, good ? d.order : full);
        if (P.colors[d.paper]) { S.paper = d.paper; changed(); }
      }
    } catch { S.free = null; openFree(); }
  }

  // ── 단추
  on('undo', undo); on('redo', redo); on('fresh', () => !board.moving() && fresh());
  function turnOrFlip(t) {
    const st = step();
    if (done() || S.view !== 'desk' || (S.steps && st?.op.t !== t) || (S.quiz && t === 'turn')) return;
    S.choice = null; $('layers').hidden = true;
    board.play(st ? st.op : t === 'flip' ? { t } : { t, deg: 45 });
  }
  on('flip', () => turnOrFlip('flip')); on('turn', () => turnOrFlip('turn'));
  on('auto', () => { hint(''); if (step()) board.play(step().op); });
  on('again', () => { if (!board.moving()) S.quiz ? root.Ori.quiz.start(S.quiz.id) : openPattern(S.pat); });
  on('leave', () => { if (!board.moving()) { view('desk'); openFree(); } });
  on('open', () => shelf(!document.body.classList.contains('shelf'))); on('shut', () => shelf(false));
  on('more', () => menu($('menu').hidden)); $('menu').addEventListener('click', e => { if (e.target.closest('button')) menu(false); });
  on('whole', () => board.unzoom());
  for (const r of document.querySelectorAll('[name=dir]')) r.onchange = () => {
    tool = { t: 'fold', dir: r.value };
    // 안으로 넣는 접기는 접었다 펴서 선만 남길 수 없다
    $('only').disabled = r.value === 'in';
    if (r.value === 'in') $('only').checked = false;
    if ($('only').checked) tool.t = 'crease';
  };
  $('only').onchange = e => { tool = { ...tool, t: e.target.checked ? 'crease' : 'fold' }; };
  $('both').onchange = e => { S.both = e.target.checked; };

  on('save', () => { $('oops').textContent = ''; $('savebox').showModal(); $('workname').select(); });
  $('saveform').onsubmit = e => {
    e.preventDefault();
    const item = store.save({ name: $('workname').value, start: S.start, ops: S.ops, paper: S.paper });
    if (!item) { $('oops').textContent = '이 브라우저가 저장을 막고 있어 저장하지 못했어요. 비공개 창이라면 일반 창에서 열어 보세요.'; return; }
    $('savebox').close(); $('workname').value = ''; tell('works'); sound.star();
    toast(`${josa(item.name, '을', '를')} 도안집에 넣었어요.`, '다듬기', () => root.Ori.works.edit(item.id));
  };

  root.addEventListener('keydown', e => {
    if (e.target.closest?.('input:not([type=radio],[type=checkbox],[type=range]), textarea, select, dialog') || document.querySelector('dialog[open]') || document.body.classList.contains('hall')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'escape') { shelf(false); menu(false); }
    else if (mod && k === 'z' && S.view === 'desk') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === 'y' && S.view === 'desk') { e.preventDefault(); redo(); }
    else if (!mod && !e.altKey) ({ f: () => turnOrFlip('flip'), r: () => turnOrFlip('turn'), d: () => $('solid').click() })[k]?.();
  });

  function paper(id) { S.paper = id; tell('paper', id); changed(); }
  root.Ori.app = { S, board, cur, at, done, step, works, find, listen, tell, changed, load, push, openFree, openPattern, openQuiz, view, shelf, menu, hint, paper, undo, redo, snapshot, restore };
})(globalThis);
