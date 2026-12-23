// 작업의 중심: 자유 접기, 따라 접기, 도전의 상태와 작업대. 다른 화면은 listen으로 바뀐 때를 듣는다.
//
// ── 기능을 더하는 파일이 쓰는 고리. 이 파일은 고치지 않고 아래 것만 쓴다
//
// 단추   ui.addIcon('cut', 'M4 …')                                      24칸 그림의 선 하나. ui.icon('cut')이나 icon: 'cut'으로 쓴다
//        ui.side.add({ id, icon, label, when, onclick })                책상 오른쪽 위에 세로로 쌓이는 둥근 단추. when()이 거짓이면 숨는다
//        ui.menu.add({ id, icon, label, when, onclick, group, before })  더보기 안의 한 줄. group은 learn 배우기, play 놀기, make 만들기, send 저장하고 보내기, app 앱. before는 같은 갈래에서 앞에 놓을 줄의 id
//        둘 다 만든 단추를 돌려준다. when은 바뀔 때마다 다시 묻고, 직접 물리려면 ui.side.refresh()
//        ui.toast('글', [['단추', 할 일], …])                            알림. 6초 뒤에 사라진다
// 자리   #side(위의 단추), #peek(책상 위의 작은 창), #offers(책상 아래에 잠깐 뜨는 단추), #hint(쪽지의 빨간 글)
//        app.hint('글')          쪽지의 설명 자리에 몇 초 보였다가 설명으로 돌아온다. 쪽지의 높이는 변하지 않는다
//        app.offer({ id, label, onclick })                              지금 단계에만 보일 단추. 다음에 접거나 되돌리면 저절로 없어진다
//        app.kinds()             손으로 고를 수 있는 접기의 이름들(kinds.js의 id) · app.kind() 지금 고른 접기 · app.use('squash') 고르기. 바뀌면 'kind'를 알린다
//        app.focusBoard()        초점을 책상으로 옮긴다 · app.rescue(요소)  누른 단추가 사라져 초점을 잃었을 때만 그 요소로 옮긴다
//
// 듣기   app.listen((what, x) => …)
//        'open' { pat, n, from, keep } 도안을 펼침 · 'changed' 무엇이든 바뀜 · 'view' 'desk'|'solid' · 'paper' 색종이 · 'done' 도안 다 접음 · 'won' 도전 성공
//        'step' { i, op, raw, off, ms, auto }   따라 접기에서 한 단계를 접음. i는 접은 순서(0부터), raw는 달라붙기 전에 손을 뗀 자리(종이 좌표),
//                                               off는 raw에서 맞는 자리까지의 거리(종이 한 변이 1), ms는 화면을 보고 있던 시간, auto는 '대신 접기'인가. 단추로 뒤집은 단계는 raw, off가 null
//        'miss' { i, why, n }                   잘못 접음. why는 guide.SAY의 이름, n은 이 단계에서 몇 번째인가. 이때 app.offer로 단추를 더하면 된다
//        'jump' { from, to }                    app.jump로 옮겨 감. 되돌리기와 다시 하기는 'changed'만 온다
//
// 도안   app.openPattern(p, n, order, { from, keep, look, paper })
//        n을 빼면 접던 자리에서 잇는다. 0을 주면 처음부터다. order는 접는 순서(p.steps의 번호)
//        from  연습의 첫 단계. 되돌리기와 처음부터가 여기서 멈춘다(S.from)
//        keep  접던 자리를 기억하는가. from이 있거나 p.drill이면 기억하지 않는다. 외워서 접기처럼 따로 노는 것은 keep: false를 준다
//        p.mine이나 p.drill인 도안은 기록장에 완성으로 세지 않는다
//        app.jump(n)             접는 순서를 그대로 두고 n단계를 접은 때로 간다. 다시 하기가 이어진다
//        app.here()              지금 자리 { pat, n, order, paper, from, keep, look }, app.resume(자리)로 되돌아온다
//        app.openFree({ start, ops, paper })                            자유 접기로 연다. 그 전의 자유 종이는 S.free에 있던 것이 바뀐다
// 보기   S.look = { arrows, text, magnet }  모두 true. 도안을 새로 펼치면 되돌아온다(처음부터는 그대로). 바꾼 뒤에는 app.changed()
//        arrows  점, 화살표, 접는 선, 가까이 보기. 끄면 접는 방향 단추가 나오고 방향도 맞혀야 한다
//        text    단계 설명. 끄거나 다른 글을 주면 그 글이 보인다
//        magnet  화살표 끝이 끌어당기는가. 끄면 자유 접기처럼 종이의 점과 선에 달라붙는다
//
// 도전   app.openQuiz({ id, name, start, say, own, paper?, par?, path?, box? })
//        own: { restart(), next(), tip?() } 이 있으면 quiz.js는 채점하지 않는다. 'changed'를 듣고 스스로 채점해서,
//        맞았으면 S.quiz.won = true로 하고 app.changed()를 부른다. '처음부터'는 restart(), 다 풀면 나오는 단추는 next()를 부른다. path는 Path2D, box는 { x0, y0, x1, y1 }
//
// 책상   app.board.toScreen(점)  화면 좌표 · board.refresh() 다시 그리기 · board.nudge() 빨간 점 깜빡이기
// 무대   Ori.stage(캔버스, { time, stopped })  캔버스마다 따로 논다. load({ film, paper, decor, pose, open }, t), show(true)
//        stage.rate = .35       빠르기 · stage.loop(from, to)  멈출 때까지 되풀이 · stage.frame(t, { w, h, bg, yaw, pitch, zoom })  그 순간을 그린 새 캔버스
// 색종이 papers.colors[id] = { name, front, back, photo: 캔버스, photoBack: 캔버스 }  뒷면 그림은 앞에서 비쳐 본 자리로 그린다. 바꾼 뒤에는 paper.forget(id)
(root => {
  const { fold: F, geom: G, guide, snap, kinds, store, sound, paper: P, patterns, progress, ui } = root.Ori, { $, el, button, show, on, toast, josa } = ui;

  // steps가 있으면 따라 접기, quiz가 있으면 도전, 둘 다 없으면 자유 접기
  const BLANK = { deg: 0, up: true }, LOOK = { arrows: true, text: true, magnet: true };
  const S = { start: BLANK, ops: [], redo: [], states: [F.start(BLANK)], paper: 'dahong', pat: null, steps: null, quiz: null, free: null, choice: null, both: false, view: 'desk', look: { ...LOOK }, from: 0, keep: true, miss: null, last: null };
  let tool = { t: 'fold', dir: 'front' };                     // 고른 접기. 방향 단추나 '더 많은 접기'에서 고른다
  const heard = [];
  const listen = f => heard.push(f), tell = (what, detail) => heard.forEach(f => { try { f(what, detail); } catch (e) { console.error(e); } });   // 한 곳이 잘못돼도 접기는 멈추지 않는다

  const cur = () => S.states.at(-1), at = () => S.ops.length;
  const done = () => S.quiz ? !!S.quiz.won : !!S.steps && at() >= S.steps.length;
  const step = () => S.steps && !done() ? S.steps[at()] : null;
  // 저장한 작품을 도안으로 바꾸려면 모두 다시 접어 봐야 한다. 그대로인 작품은 전에 바꾼 것을 쓴다
  const ready = new Map();
  function asPattern(w) { const key = JSON.stringify(w), had = ready.get(w.id); if (had?.key === key) return had.p; const p = store.toPattern(w); ready.set(w.id, { key, p }); return p; }
  const works = () => store.list().flatMap(w => { try { return [asPattern(w)]; } catch { return []; } });
  function find(id) { const p = patterns.find(p => p.id === id), w = !p && store.list().find(w => w.id === id); try { return p ?? (w ? asPattern(w) : undefined); } catch { return undefined; } }

  // 지금 접어도 되는 접기들. 화살표를 감추면 눈에 보이는 것(hints)만 없어지고 판정은 그대로다
  const openOps = () => step() ? guide.open(S.steps, at()).map(j => S.steps[j].op) : [];
  const thick = () => !S.steps && cur().length > F.LIMIT;
  let shownFor = null, shownVal = null;
  let foot = 0;                                                // 겹 고르는 칸이 책상 아래에서 차지한 높이. 종이가 그 위로 비킨다
  const board = root.Ori.board($('board'), {
    state: cur,
    shown() {
      const key = cur();
      if (shownFor !== key) { shownFor = key; shownVal = S.steps && done() ? P.pose(key, S.pat) : { state: key, decor: [] }; }
      return shownVal;
    },
    paper: () => S.paper,
    openOps,
    hints: () => S.look.arrows ? openOps() : [],
    lights, foot: () => foot,
    reach: arrow => S.look.magnet ? guide.reach(arrow) : 0,
    guided: () => !!step(),
    busy: () => done() || thick(),
    twin: op => twin(op, cur()),
    goal: () => S.quiz && !S.quiz.won ? S.quiz.path ?? null : null,
    box: () => S.quiz?.box ?? null,
    zoomed: v => show('whole', v),
    mini: () => $('whole').firstElementChild,
    tool() {
      const op = step()?.op;
      if (op?.line && S.look.arrows) return { t: op.t, dir: op.dir, n: op.n };
      // 외워서 접을 때 종류가 맞으면 앞쪽인지 뒤쪽인지, 몇 번째 겹인지는 묻지 않는다
      if (!guide.plain(tool)) return { ...tool, n: 1, ...(op?.t === tool.t && { dir: op.dir, n: op.n }) };
      return { ...tool, n: op?.line && op.dir === tool.dir ? op.n : tool.dir === 'back' ? 99 : 1 };
    },
    touch() { $('layers').hidden = $('toast').hidden = true; foot = 0; offers(); sound.pick(); },
    drop(op) {
      if (!S.steps) return op;
      const j = guide.match(cur(), S.steps, at(), op);
      return j >= 0 ? S.steps[j].op : null;
    },
    miss, commit,
    refused(op, near) { const why = F.why(cur(), op); if (why) hint(why !== 'thick' && guide.GOAL[near] || guide.WHY[why]); },
    nowhere() { const l = lights(); if (l) hint(l.length ? '밝은 점을 잡고 끌어 보세요.' : guide.NONE[tool.t]); },
    tapped: () => hint(guide.SAY.tap), panned: () => hint(guide.SAY.pan),
    say: text => { $('spoken').textContent = text; }
  });

  // ── 접기 고르기
  const kind = () => kinds.of(tool).id, choices = () => kinds.list.map(k => k.id);
  // 고른 접기로 잡을 수 있는 점. 화살표를 보며 접을 때와 앞뒤로 접을 때는 null. 조각이 적으면 정말 접히는 점만 남긴다
  const lit = new WeakMap(); let asked = null;                // 할 곳이 없다는 말은 막 골랐을 때만 한다. 접고 난 뒤에는 묻지 않은 말이다
  function lights() {
    if (guide.plain(tool) || done() || thick() || (S.steps && S.look.arrows)) return null;
    const st = cur(), t = tool.t; if (!lit.has(st)) lit.set(st, {});
    const had = lit.get(st); if (had[t]) return had[t];
    const list = had[t] = snap.grabs(st, t);
    if (st.length <= 40) {
      let i = 0; const sift = () => {
        if (cur() !== st || tool.t !== t) return void delete had[t];
        if (board.moving()) return void setTimeout(sift, 200);
        if (i >= list.length) return;
        if (snap.reach(st, list[i], t).length) i++; else { list.splice(i, 1); board.refresh(); if (!list.length && asked === st) hint(guide.NONE[t]); }
        setTimeout(sift);
      };
      setTimeout(sift, 60);
    }
    return list;
  }
  function use(id) {
    const k = kinds.list.find(k => k.id === id); if (!k) return;
    tool = id === 'crease' ? { t: 'crease', dir: tool.dir === 'back' ? 'back' : 'front' } : { t: k.t, dir: k.dirs[0] };
    $('layers').hidden = true; foot = 0; asked = cur(); hint(''); handle(); board.refresh(); tell('kind', id);
    const l = lights(); if (l && !l.length) hint(guide.NONE[tool.t]); else if (l && !S.steps) hint('밝은 점을 잡고 동그라미 쪽으로 끌어 보세요.');
  }
  // 방향 단추를 고른 접기에 맞춘다
  function handle() {
    const old = guide.plain(tool), m = root.Ori.marks.MARK[kind()], b = $('morekinds');
    for (const r of document.querySelectorAll('[name=dir]')) r.checked = old && r.value === tool.dir;
    // 안으로 넣는 접기는 접었다 펴서 선만 남길 수 없다
    $('only').checked = tool.t === 'crease'; $('only').disabled = tool.dir === 'in'; $('only').closest('label').hidden = !old;
    b.classList.toggle('on', !old); b.style.setProperty('--kind', m.c);
    b.replaceChildren(ui.icon(old ? 'plus' : 'k-' + kind()), el('span', { textContent: old ? '더 많은 접기' : m.short })); b.title = old ? '더 많은 접기' : m.name; b.setAttribute('aria-label', old ? '더 많은 접기' : `${m.name} 고름. 다른 접기 고르기`);
  }

  function load(start, ops) {
    S.start = start; S.ops = []; S.states = [F.start(start)]; S.redo = []; S.choice = S.miss = null; clock();
    for (const op of ops) push(op);
    board.unzoom();
  }
  function push(op) {
    const next = F.applyOp(cur(), op);
    if (next === cur()) return false;
    S.ops.push(op); S.states.push(next); return true;
  }

  // 한 단계에 걸린 시간. 다른 창을 보는 동안은 세지 않는다
  let since = performance.now(), away = 0;
  const clock = () => { const ms = Math.round((away || performance.now()) - since); since = performance.now(); if (away) away = since; return ms; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away = performance.now(); else if (away) { since += performance.now() - away; away = 0; } });

  // 양쪽 함께: 가운데 세로선을 거울로 삼은 맞은편 접기
  function twin(op, state) {
    if (!S.both || S.steps || !op.line) return null;
    const x = 2 * F.center(state)[0], m = p => [x - p[0], p[1]], line = op.line.map(m);
    if (line.every(p => Math.abs(G.side(p, op.line)) < 1e-4)) return null;
    return { ...op, line, grab: m(op.grab) };
  }

  // raw는 달라붙기 전에 손을 뗀 자리, auto는 대신 접기인가
  function commit(op, { raw = null, auto = false } = {}) {
    const before = cur(), n = at();
    if (S.steps) {
      const j = S.steps.findIndex((s, i) => i >= n && s.op === op);
      if (j > n) S.steps.splice(n, 0, ...S.steps.splice(j, 1));      // 순서를 바꿔 접은 단계를 앞으로
    }
    const pair = twin(op, before), other = pair && { ...pair, pair: true };
    if (!push(op)) { if (S.steps) hint(guide.SAY.thick); return; }
    if (other) push(other);
    S.redo = []; S.miss = null; hint(''); offers();
    const opts = S.steps || !op.line ? [] : guide.plain(op) ? F.options(before, op.line, op.grab, op.dir).filter(o => F.applyOp(before, { ...op, n: o.n }) !== before) : others(before, op);
    S.choice = opts.length > 1 ? { n, before, op, other, opts } : null;
    sound[op.t === 'crease' ? 'crease' : op.line ? 'fold' : 'flip'](); tell('fold', at() - n);
    if (S.steps) tell('step', { i: n, op, raw, off: raw && op.line ? G.dist(raw, guide.target(op)) : null, ms: clock(), auto });
    changed();
    if (S.steps && done()) { if (!S.from && !S.pat.drill) board.celebrate(); sound.done(); tell('done', S.pat); land(); }
  }

  // 같은 자리에서 접을 수 있는 다른 주머니나 끝. n번째가 앞의 것과 같은 겹을 움직이면 빼고 센다
  function others(st, op) {
    const seen = new Set(), out = [];
    for (let n = 1; n <= 4; n++) { const m = F.moving(st, { ...op, n }).join(); if (!m) break; if (!seen.has(m)) { seen.add(m); out.push({ n }); } }
    return out;
  }

  // 잘못 접었을 때: 왜 안 되는지 말하고, 자꾸 틀리면 도울 단추를 꺼낸다
  function miss({ from, to, px, op, why: told }) {
    const st = step(), i = at(); if (!st) return;
    const why = told ? told : cur().length > F.LIMIT ? 'thick' : S.look.arrows ? guide.judge(openOps(), { from, to }, px) : guide.blind(cur(), S.steps, i, op, tool.t), n = S.miss?.i === i ? S.miss.n + 1 : 1;
    S.miss = { i, n }; offers(); hint(guide.SAY[why === 'kind' && guide.plain(st.op) ? 'swap' : why]);
    if (S.look.arrows) { if (['far', 'head'].includes(why)) board.nudge(); else if (['flip', 'turn'].includes(why)) nudge(why); }
    tell('miss', { i, why, n });
    if (n >= 3) offer({ id: 'instead', label: '대신 접기', onclick: auto });
  }
  function nudge(id) { const b = $(id); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }

  // 책상 아래에 잠깐 뜨는 단추. 접을 곳을 가리지 않게 빨간 점의 반대쪽에 놓는다
  // 알림이 가리면 안 되는 자리: 따라 접을 때는 점과 화살표 끝, 자유 접기와 도전에서는 종이의 바깥 꼭짓점
  const spots = () => {
    if (S.view !== 'desk' || document.body.classList.contains('hall')) return [];
    const op = S.look.arrows && step()?.op, b = !S.steps && F.bbox(cur()), list = op?.line ? [op.grab, guide.target(op)] : b ? cur().flatMap(f => f.poly).filter(p => [p[0] - b.x0, b.x1 - p[0], p[1] - b.y0, b.y1 - p[1]].some(d => d < 1e-4)) : [];
    return list.map(p => board.toScreen(p, true));
  };
  const offers = () => { $('offers').replaceChildren(); $('offers').hidden = true; };
  function offer({ id, label, onclick }) {
    const box = $('offers'), low = $('desk').getBoundingClientRect().bottom - 76;
    box.querySelector(`[data-id="${id}"]`)?.remove();
    box.append(button(label, () => { offers(); onclick(); }, { data: { id } })); box.hidden = false;
    box.classList.toggle('high', spots().some(p => p[1] > low));
  }

  function undo() {
    if (at() <= S.from || board.moving() || S.quiz?.won) return;
    // 양쪽 함께 접은 것은 한 번에 되돌린다
    const n = at(), was = done(); let last = null;
    for (let more = true; more && at() > S.from;) { const op = last = S.ops.pop(); more = !!op.pair && !S.steps; S.redo.push(op); S.states.pop(); }
    // 손으로 처음까지 되돌렸으면 접던 자리도 지운다
    if (S.steps && S.keep && !at()) store.set('progress', progress.drop(store.table('progress'), S.pat.id));
    after(sound.undo); if (n - at() === 1 && !was) board.recount(cur(), last, true);
  }
  function redo() {
    if (!S.redo.length || board.moving()) return;
    const st = cur(), op = S.redo.pop(); push(op); const pair = S.redo.at(-1)?.pair && !S.steps; if (pair) push(S.redo.pop());
    after(sound.fold); if (!pair && !done()) board.recount(st, op, false);
  }
  function after(noise) { S.choice = S.miss = null; hint(''); offers(); clock(); noise?.(); changed(); }
  function jump(n) {
    if (!S.steps || board.moving()) return false;
    const from = at(), to = Math.max(S.from, Math.min(S.steps.length, n | 0));
    while (at() > to) { S.redo.push(S.ops.pop()); S.states.pop(); }
    while (at() < to && push(S.steps[at()].op)) S.redo.pop();
    if (at() !== from) { after(sound.flip); tell('jump', { from, to: at() }); }
    return at() === to;
  }

  // ── 자유 접기, 따라 접기, 도전 오가기. 어디로 가든 접던 자리는 남고, 돌아오는 단추를 보여 준다
  const keepFree = () => { if (!S.steps && !S.quiz) S.free = { start: S.start, ops: S.ops, paper: S.paper }; };
  const here = () => S.steps ? { pat: S.pat, n: at(), order: S.steps.map(s => s.i), paper: S.paper, from: S.from, keep: S.keep, look: { ...S.look } } : null;
  const unfinished = () => S.steps && at() > S.from && !done() ? here() : null;
  const resume = w => { view('desk'); openPattern(w.pat, w.n, w.order, w); focusBoard(); };
  const waits = w => toast(`${josa(w.pat.name, '은', '는')} ${w.n}단계까지 접어 두었어요.`, '이어서 접기', () => resume(w));

  const plainly = () => { if (!guide.plain(tool)) use('front'); };
  function openFree(f = S.free ?? { start: BLANK, ops: [], paper: 'dahong' }) {
    S.pat = S.steps = S.quiz = null; S.from = 0; S.look = { ...LOOK }; S.paper = f.paper; plainly(); load(f.start, f.ops); hint(''); offers(); changed(); board.tease(!at());
  }
  function openPattern(p, n = null, order = null, { from = 0, keep = !p.drill && !from, look, paper } = {}) {
    const left = unfinished(), kept = n == null && keep ? progress.read(store.table('progress'), p) : null;
    keepFree(); order ??= kept?.order; if (S.pat !== p) plainly();                 // 같은 연습을 되풀이할 때는 고른 접기를 그대로 둔다
    S.quiz = S.last = null; S.pat = p; S.from = from; S.keep = keep; S.look = { ...LOOK, ...look };
    S.paper = [paper, kept?.paper, p.paper].find(id => id && P.colors[id]) ?? 'dahong';
    S.steps = (order ?? p.steps.map((_, i) => i)).map(i => ({ ...p.steps[i], i }));
    load(p.start, S.steps.slice(0, Math.max(from, n ?? kept?.n ?? 0)).map(s => s.op));
    board.tease(false); hint(''); offers(); shelf(false); view('desk'); tell('open', { pat: p, n: at(), from, keep }); changed();
    if (n != null) return;
    const other = left && left.pat.id !== p.id ? left : null;
    if (kept && at()) toast(`${at() + 1}단계부터 이어서 접어요.`, [['처음부터', again], ...(other ? [[`${other.pat.name} 접기`, () => resume(other)]] : [])]);
    else if (other) waits(other);
  }
  function openQuiz(q) {
    const left = unfinished(); keepFree(); if (left) S.last = left;
    plainly(); S.pat = S.steps = null; S.quiz = q; S.from = 0; S.look = { ...LOOK }; S.paper = q.paper ?? S.paper;
    load(q.start, []); board.tease(false); hint(''); offers(); shelf(false); view('desk'); changed();
    if (left) waits(left);
  }
  function again() {
    if (S.quiz) return S.quiz.own ? S.quiz.own.restart() : root.Ori.quiz.start(S.quiz.id);
    const was = unfinished();
    openPattern(S.pat, S.from, null, here()); focusBoard();
    if (was) toast('처음으로 돌아왔어요.', '되돌리기', () => resume(was));
  }
  function leave() {
    const left = unfinished() ?? (S.quiz && S.last); view('desk'); openFree(); S.last = null; focusBoard();
    if (left) waits(left);
  }
  function fresh() {
    const old = { start: S.start, ops: S.ops, paper: S.paper };
    openFree({ start: BLANK, ops: [], paper: S.paper }); sound.flip();
    if (old.ops.length) toast('새 종이를 꺼냈어요.', '접던 종이로', () => { view('desk'); openFree(old); });
  }
  function view(name) {
    if (S.view === name) return;
    S.view = name; document.body.dataset.view = name; tell('view', name); refresh();
  }
  const refresh = () => { ui.side.refresh(); ui.menu.refresh(); };

  // ── 초점: 누른 단추가 사라지면 다음에 쓸 곳으로 옮긴다
  const lost = () => { const a = document.activeElement; return !a || a === document.body || !a.getClientRects().length; };
  function focusBoard() { $('board').focus({ preventScroll: true }); }
  const rescue = e => { if (lost()) e.focus({ preventScroll: true }); };
  function land() { if (lost() || document.activeElement === $('board') || document.activeElement === $('auto')) $('next').querySelector('button')?.focus({ preventScroll: true }); }

  // ── 화면 갱신
  // 안내는 설명이 있던 자리에 잠깐 보인다. 쪽지가 커지면 종이가 밀려 손을 대려던 곳이 달아난다
  let fade = 0;
  function hint(text) {
    clearTimeout(fade); $('hint').textContent = text; $('note').classList.toggle('hinting', !!text);
    if (text) fade = setTimeout(() => hint(''), 3400 + text.length * 70);
  }
  function changed() {
    const n = at(), g = !!S.steps, q = S.quiz, end = done(), st = step(), solid = S.view === 'solid', { arrows, text } = S.look, all = g ? S.steps.length : 0;
    document.body.dataset.mode = g ? 'guide' : q ? 'quiz' : 'free';
    $('what').textContent = q ? q.name : g ? (end ? `${S.pat.name} 완성!` : S.pat.name) : '내 종이';
    const folds = S.ops.filter(o => o.line).length;
    $('count').textContent = q ? q.par ? `접기 ${folds} / ${q.par}번` : q.count ?? '' : g ? (end ? '' : `${n - S.from + 1} / ${all - S.from}단계`) : folds ? `${folds}번 접음` : '';
    $('say').textContent = q ? q.say : g ? (end ? '잘 접었어요. 종이 색을 바꿔 보거나 3D로 돌려 보세요.' : text === true ? st.text : text || '기억나는 대로 접어 보세요.')
      : thick() ? '종이가 너무 두꺼워져 더는 접을 수 없어요. 되돌리거나 새 종이를 꺼내세요.' : n ? '모서리나 변을 끌어 계속 접으세요. 접은 순서는 자동으로 기록됩니다.' : '종이 모서리를 잡고 끌어 보세요. 놓으면 접힙니다.';
    $('bar').replaceChildren(...(g ? S.steps.slice(S.from).map((_, k) => el('i', { className: k + S.from < n ? 'on' : k + S.from === n ? 'now' : '' })) : []));
    show('dirs', (!g || !arrows) && !end); show('fresh', !g && !q); show('save', !g && !q); show('auto', g && !end); show('tip', !!q && !end && (!q.own || !!q.own.tip)); show('again', g || !!q); show('leave', g || !!q); show('dye', g);
    // 돌리기와 뒤집기는 그 차례에만 눌린다. 외워서 접을 때는 언제나 눌리고, 틀리면 말해 준다
    const press = t => !end && (!g || (arrows ? st.op.t === t : true));
    show('turn', !q && (!g || S.steps.some(s => s.op.t === 'turn')));
    $('undo').disabled = n <= S.from || !!q?.won; $('redo').disabled = !S.redo.length || !!q?.won; $('save').disabled = !folds; $('again').disabled = n <= S.from;      // 단추가 생겼다 없어지면 도구가 두 줄이 되며 책상이 움직인다
    $('flip').disabled = !press('flip'); $('turn').disabled = !press('turn');
    for (const t of ['flip', 'turn']) $(t).classList.toggle('call', arrows && st?.op.t === t);
    $('auto').classList.toggle('call', !!st?.op.line);
    if (q?.own && end) $('next').replaceChildren(button('다음 문제', () => q.own.next(), { className: 'tab blue' }), button('다시 하기', () => q.own.restart(), { className: 'tab' }));
    $('next').hidden = !end || solid; show('aim', !!q);
    layers(); persist(); board.refresh(); refresh(); tell('changed'); park();
  }
  // 둥근 단추가 잡아야 할 모서리를 덮으면 세로 줄을 가로로 눕히거나 왼쪽으로 옮긴다. 덮지 않으면 있던 대로 둔다
  function park() {
    const side = $('side'), pts = spots(), now = side.className, ways = ['', 'row', ...($('whole').hidden ? ['left'] : [])]; if (!pts.length) return;
    const list = [...ways.filter(w => w === now), ...ways.filter(w => w !== now)], boxes = list.map(w => { side.className = w; return [...side.children].filter(b => !b.hidden).map(b => b.getBoundingClientRect()); });
    side.className = list[guide.clearest(boxes, pts)];
  }
  root.addEventListener('resize', () => requestAnimationFrame(park));

  function layers() {
    const c = S.choice;
    show('layers', !!c && S.view === 'desk' && !done()); foot = 0;
    if (!c || done()) return;
    const now = F.pick(c.opts, c.op.n), last = c.opts.at(-1);
    const old = guide.plain(c.op), name = o => !old ? `${c.opts.indexOf(o) + 1}번째` : o === last ? '모두' : `${c.op.dir === 'back' ? '뒤' : '앞'} ${o.n}겹`;
    $('layers').replaceChildren(el('span', { textContent: old ? '몇 겹을 접을까요?' : '위에서 몇 번째를 접을까요?' }), ...c.opts.map(o => button(name(o), () => {
      if (board.moving()) return;
      const op = { ...c.op, n: o.n }, other = c.other && { ...c.other, n: o.n };
      S.ops.length = c.n; S.states.length = c.n + 1; push(op); if (other) push(other);
      S.choice = { ...c, op, other }; sound.pick(); changed();
    }, { 'aria-pressed': o === now })));
    foot = $('layers').offsetHeight + 8;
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
    return { free: S.free, pat: S.pat?.id ?? null, n: S.steps ? at() : 0, order: S.steps?.map(s => s.i) ?? null, paper: S.quiz ? S.free?.paper ?? 'dahong' : S.paper, ...progress.sleep(S) };
  }
  function persist() {
    store.set('session', snapshot());
    if (!S.steps || !S.keep || !at()) return;
    const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-');
    store.set('progress', progress.write(store.table('progress'), S.pat, { n: at(), order: S.steps.map(s => s.i), paper: S.paper, day }));
  }
  function restore(d) {
    try {
      if (d?.free && store.goodStart(d.free.start) && store.goodOps(d.free.ops)) S.free = { start: d.free.start, ops: d.free.ops, paper: P.colors[d.free.paper] ? d.free.paper : 'dahong' };
      openFree();
      const p = d?.pat && find(d.pat);
      if (p) {
        const full = p.steps.map((_, i) => i), good = Array.isArray(d.order) && [...d.order].sort((a, b) => a - b).join() === full.join(), table = store.table('progress');
        const stale = table[p.id] && !progress.read(table, p);          // 그 사이에 접는 법이 바뀐 도안은 처음부터 접는다
        // 외워서 접기나 연습을 하다가 다시 연 것이면, 전에 접어 둔 자리를 덮어쓰지 않는다
        openPattern(p, good && !stale ? Math.min(d.n | 0, full.length) : 0, good ? d.order : full, { paper: d.paper, ...(!progress.wake(d).keep && { keep: false }) });
        if (progress.wake(d).mem && at() && !done()) toast('창을 새로 열어 외워서 접기는 여기서 멈췄어요. 화살표를 보며 마저 접을 수 있어요.', [['다시 외워 접기', () => root.Ori.recall.start(p)], ...(progress.read(table, p) ? [['접어 두었던 자리', () => openPattern(p)]] : [])]);
      }
    } catch { S.free = null; openFree(); }
  }

  // ── 단추
  const free = f => () => { if (!board.moving()) f(); };
  on('undo', undo); on('redo', redo); on('fresh', free(fresh));
  function turnOrFlip(t) {
    const st = step();
    if (done() || S.view !== 'desk' || (S.quiz && t === 'turn') || board.moving()) return;
    if (st && st.op.t !== t) { if (!S.look.arrows) miss({ why: 'button' }); return; }
    S.choice = null; $('layers').hidden = true; foot = 0;
    board.play(st ? st.op : t === 'flip' ? { t } : { t, deg: 45 });
  }
  function auto() { hint(''); offers(); if (step()) board.play(step().op, true); }
  on('flip', () => turnOrFlip('flip')); on('turn', () => turnOrFlip('turn'));
  on('auto', auto); on('again', free(again)); on('leave', free(leave));
  on('dye', () => $('allpapers')?.click());
  on('open', () => shelf(!document.body.classList.contains('shelf'))); on('shut', () => { shelf(false); $('open').focus(); });
  on('more', () => menu($('menu').hidden)); $('menu').addEventListener('click', e => { if (e.target.closest('button')) menu(false); });
  $('skip').onclick = e => { e.preventDefault(); focusBoard(); };
  on('whole', () => { board.unzoom(true); focusBoard(); });
  for (const r of document.querySelectorAll('[name=dir]')) r.onchange = () => {
    tool = { t: tool.t === 'crease' && r.value !== 'in' ? 'crease' : 'fold', dir: r.value };
    handle(); board.refresh(); tell('kind', kind());
  };
  $('only').onchange = e => { tool = { ...tool, t: e.target.checked ? 'crease' : 'fold' }; handle(); tell('kind', kind()); };
  for (const [id, m] of Object.entries(root.Ori.marks.MARK)) ui.addIcon('k-' + id, m.icon);
  handle();
  $('both').onchange = e => { S.both = e.target.checked; };

  on('save', () => { $('oops').textContent = ''; $('savebox').showModal(); $('workname').select(); });
  $('saveform').onsubmit = e => {
    e.preventDefault();
    const item = store.save({ name: $('workname').value, start: S.start, ops: S.ops, paper: S.paper });
    if (!item) { $('oops').textContent = '이 브라우저에 저장하지 못했어요. 저장 공간이 가득 찼거나, 비공개 창처럼 저장이 막힌 곳일 수 있어요.'; return; }
    $('savebox').close(); $('workname').value = ''; tell('works'); sound.star();
    toast(`${josa(item.name, '을', '를')} 도안집에 넣었어요.`, '다듬기', () => root.Ori.works.edit(item.id));
  };

  root.addEventListener('keydown', e => {
    if (e.target.closest?.('input:not([type=radio],[type=checkbox],[type=range]), textarea, select, dialog') || document.querySelector('dialog[open]') || document.body.classList.contains('hall')) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'escape') {
      if (!$('menu').hidden) { menu(false); $('more').focus(); }
      else if (document.body.classList.contains('shelf')) { shelf(false); $('open').focus(); }
      else if (!$('drawer').hidden) { $('drawer').querySelector('.plain.on')?.click(); ($('dye').getClientRects().length ? $('dye') : $('allpapers')).focus(); }
    }
    else if (mod && k === 'z' && S.view === 'desk') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (mod && k === 'y' && S.view === 'desk') { e.preventDefault(); redo(); }
    else if (!mod && !e.altKey) ({ f: () => turnOrFlip('flip'), r: () => turnOrFlip('turn'), d: () => $('solid').click() })[k]?.();
  });
  // 대화 상자를 닫았는데 그것을 연 단추가 숨은 뒤라면(더보기 안의 줄) 초점을 더보기에 둔다
  document.addEventListener('close', e => { if (e.target.matches?.('dialog')) setTimeout(() => { if (lost()) $('more').focus({ preventScroll: true }); }); }, true);

  listen(what => { if (what === 'won') land(); });
  function paper(id) { S.paper = id; tell('paper', id); changed(); }
  root.Ori.app = { S, board, cur, at, done, step, works, find, listen, tell, changed, load, push, openFree, openPattern, openQuiz, view, shelf, menu, hint, offer, paper, undo, redo, jump, here, resume, again, focusBoard, rescue, spots, kinds: choices, kind, use, snapshot, restore };
})(globalThis);
