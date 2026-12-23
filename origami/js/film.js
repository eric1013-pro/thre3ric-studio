// 3D로 보기: 접는 과정을 필름처럼 넘겨 보고, 다 접은 작품을 돌려 본다
(root => {
  const { solid: D, store, paper: P, ui, app } = root.Ori, { $, icon, show, on, toast } = ui, { S } = app;
  let stage, tried = false, texts = [], wide = false;

  // 도안이나 내 종이를 무대에 올릴 꼴로 바꾼다. 따라 접으며 순서를 바꾼 단계도 이름표를 따라간다
  function reel(p, steps = p.steps, paper = p.paper) {
    return { film: D.film(p.start, steps.map(s => s.op)), paper, decor: p.decor ?? [], pose: p.pose3, view: p.view, open: (p.open ?? []).map(o => ({ ...o, i: steps.findIndex((s, i) => (s.i ?? i) === o.i) })).filter(o => o.i >= 0) };
  }
  const now = () => S.steps ? reel(S.pat, S.steps, S.paper) : { film: D.film(S.start, S.ops), paper: S.paper, decor: [], open: [] };

  function build() {
    if (tried) return stage;
    tried = true;
    stage = root.Ori.stage($('stage'), { time: moved, stopped: face });
    return stage;
  }
  function face() { const p = stage.playing; $('play').replaceChildren(icon(p ? 'pause' : 'play')); $('play').setAttribute('aria-label', p ? '멈춤' : '재생'); }
  function moved(t, n) {
    if (S.view !== 'solid') return;
    $('time').value = t; $('time').style.setProperty('--at', `${stage && stage.end() ? t / stage.end() * 100 : 0}%`);
    const over = t >= n - .001, k = Math.min(n - 1, Math.floor(t + .001)), say = !n ? '아직 접지 않은 종이예요. 접은 뒤에 다시 와 보세요.' : over ? '다 접은 모습이에요. 끌어서 돌려 보고, 두 손가락이나 휠로 키워 보세요.' : texts[k];
    if ($('say').textContent !== say) $('say').textContent = say;
    $('count').textContent = !n ? '' : over ? `모두 ${n}단계` : `${k + 1} / ${n}단계`;
    $('time').setAttribute('aria-valuetext', !n ? '접지 않은 종이' : over ? '다 접은 모습' : `${k + 1}단계`);
    $('prev').disabled = t < .001; $('nextstep').disabled = !stage || t >= stage.end() - .001;
  }

  // 3D에 들어오면 지금 접은 데까지 보여 준다. 다 접었으면 마지막에 세우는 동작부터 돌린다
  function enter() {
    const o = now(), n = o.film.ops.length, at = S.steps ? app.at() : n;
    texts = S.steps ? S.steps.map(s => s.text) : o.film.ops.map(store.describe);
    wide = false; $('spread').setAttribute('aria-pressed', false); $('spin').setAttribute('aria-pressed', stage.spin(false)); stage.spread(1);
    app.hint(''); $('bar').replaceChildren(); $('what').textContent = S.pat?.name ?? S.quiz?.name ?? '내 종이';
    stage.load(o, at); $('time').max = stage.end() || 1; $('time').disabled = $('play').disabled = !n;
    stage.show(true); if (n && at >= n) stage.play(); moved(stage.time, n); face();
  }

  app.listen((what, x) => {
    if (what === 'view') {
      const v = x === 'solid'; show('stage', v); show('board', !v);
      $('solid').setAttribute('aria-pressed', v); $('solid').querySelector('.long').textContent = v ? '접기로 돌아가기' : '3D로 보기'; $('solid').querySelector('.short').textContent = v ? '접기' : '3D';
      if (v) { show('shot', ui.canSave()); show('glb', ui.canSave()); app.changed(); enter(); app.rescue($('play').disabled ? $('stage') : $('play')); } else { stage?.show(false); app.changed(); }
    } else if (what === 'changed' && S.view === 'solid' && stage) moved(stage.time, stage.end() ? stage.end() - 1 : 0);
    else if (what === 'paper' && S.view === 'solid') stage?.paper(x);
  });

  on('solid', () => {
    if (S.view === 'solid') return app.view('desk');
    if (app.board.moving()) return;
    show('stage', true);
    if (!build()) { show('stage', false); return toast('이 브라우저에서는 3D 화면을 열 수 없어요.'); }
    app.view('solid');
  });
  on('play', () => { stage.playing ? stage.pause() : stage.play(); face(); });
  on('prev', () => { stage.seek(Math.max(0, Math.ceil(stage.time - .001) - 1)); face(); });
  on('nextstep', () => { stage.play(Math.min(stage.end(), Math.floor(stage.time + .001) + 1)); face(); });
  $('time').oninput = e => { stage.seek(+e.target.value); face(); };
  on('spin', () => {
    const v = $('spin').getAttribute('aria-pressed') !== 'true', turning = stage.spin(v); $('spin').setAttribute('aria-pressed', turning);
    if (v && !turning) toast('움직임 줄이기를 켜 두어서 돌리지 않아요. 손으로 끌어 돌려 보세요.');
  });
  on('spread', () => { wide = !wide; stage.spread(wide ? 6 : 1); $('spread').setAttribute('aria-pressed', wide); });
  on('front', () => stage.view());
  const name = () => S.pat?.name ?? '내 종이';
  on('shot', async () => {
    // 뒤가 비어 있는 그림이라 풍경의 바탕색을 깔아 준다
    const im = await createImageBitmap(await stage.shot()), c = P.sheet(im.width, im.height), x = c.getContext('2d');
    x.fillStyle = getComputedStyle(document.body).getPropertyValue('--desk').trim() || '#a9d8cc'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
    if (await ui.save(await new Promise(ok => c.toBlob(ok, 'image/png')), `${name()}-3D.png`)) app.tell('shot');
  });
  on('glb', async () => { if (await ui.save(await stage.glb(), `${name()}.glb`)) app.tell('shot'); });
  on('exhibit', () => root.Ori.hall.put({ pat: S.steps ? S.pat : null, start: S.start, ops: S.ops, paper: S.paper, yaw: stage.cam.yaw, pitch: stage.cam.pitch }));
  root.addEventListener('keydown', e => { if (S.view === 'solid' && e.key === ' ' && !e.target.closest('button, input, dialog') && !document.querySelector('dialog[open]')) { e.preventDefault(); $('play').click(); } });

  // 다 접은 뒤의 단추
  app.listen(what => {
    if (what !== 'changed' || !S.steps || !app.done() || S.view === 'solid') return;
    const n = root.Ori.shelf.next(S.pat);
    $('next').replaceChildren(ui.button('3D로 보기', () => $('solid').click(), { className: 'tab blue' }), ui.button('전시장에 놓기', () => root.Ori.hall.put({ pat: S.pat, paper: S.paper }), { className: 'tab' }), ui.button(`다음: ${n.name}`, () => { app.openPattern(n); app.focusBoard(); }, { className: 'tab' }));
  });

  // 전시장에 놓을 그림. 화면의 무대와는 따로 쓰는 작은 무대에서 찍는다
  let studio, none = false;
  function shoot(p, paper, at, size = 640) {
    if (!studio && !none) { studio = root.Ori.stage(document.createElement('canvas')); none = !studio; }
    if (none) return P.thumb({ ...p, paper }, size / 2, size / 2);
    return studio.snap(reel(p, p.steps, paper), size, size, at?.yaw == null ? null : { yaw: at.yaw, pitch: at.pitch, zoom: 1 });
  }
  root.Ori.film = { reel, shoot, get stage() { return stage; } };
})(globalThis);
