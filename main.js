// 인트로 다시 보기, 장면별로 멈춰 보기, 인트로 세 가지 재생
{
  const T = window.THRE3RIC || {};
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const frames = JSON.parse($('#frames').textContent);
  const END = 4150;

  /** 정한 시각의 화면을 그려 넣고 앞의 것은 치운다 */
  const still = async (play, box, ms) => {
    const old = [...box.querySelectorAll('[data-thre3ric-splash]')];
    const r = await play({ parent: box, freezeAt: ms, sound: false, skippable: false, reducedMotion: false });
    r.overlay.style.cursor = 'inherit';
    old.forEach((o) => o.remove());
  };

  $('#replay').addEventListener('click', () => T.playBarsSplash());

  // 장면별로 멈춰 보기
  const stage = $('#stage'), bar = $('#scrub'), cells = all('.cell');
  let want = null, busy = false, playing = 0;
  const label = (ms) => {
    let i = 0;
    frames.forEach((f, n) => { if (ms >= f[0] - 60) i = n; });
    $('#sec').textContent = (ms / 1000).toFixed(2) + '초';
    $('#capt').textContent = frames[i][1];
    $('#desc').textContent = frames[i][2];
    bar.style.setProperty('--at', (ms / END) * 100 + '%');
    bar.setAttribute('aria-valuetext', (ms / 1000).toFixed(2) + '초, ' + frames[i][1]);
    cells.forEach((c, n) => c.setAttribute('aria-pressed', n === i));
  };
  const draw = async () => {
    if (busy) return;
    busy = true;
    while (want !== null) { const ms = want; want = null; await still(T.playBarsSplash, stage, ms); }
    busy = false;
  };
  const go = (ms) => { playing++; bar.value = ms; label(ms); want = Math.min(ms, END - 20); draw(); };
  bar.addEventListener('input', () => go(+bar.value));
  cells.forEach((c, i) => {
    still(T.playBarsSplash, c.querySelector('.shot'), frames[i][0]);
    c.addEventListener('click', () => go(frames[i][0]));
  });
  go(+bar.value);
  $('#run').addEventListener('click', async () => {
    const id = ++playing, t0 = performance.now();
    stage.querySelectorAll('[data-thre3ric-splash]').forEach((o) => o.remove());
    const tick = () => {
      if (id !== playing) return;
      const ms = Math.min(performance.now() - t0, END);
      bar.value = ms; label(ms);
      if (ms < END) requestAnimationFrame(tick);
    };
    tick();
    await T.playBarsSplash({ parent: stage, skippable: false, reducedMotion: false });
    if (id === playing) go(2700);
  });
  let wide = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === wide) return;
    wide = innerWidth;
    clearTimeout(draw.t);
    draw.t = setTimeout(() => { go(+bar.value); trio.forEach((x) => x()); }, 200);
  });

  // 인트로 세 가지
  const kinds = [[T.playSplash, 1900], [T.playSymbolSplash, 1900], [T.playBarsSplash, 2700]];
  const trio = all('.trio .stage').map((box, i) => {
    const [play, ms] = kinds[i];
    const rest = () => still(play, box, ms);
    let on = false;
    box.addEventListener('click', async () => {
      if (on) return;
      on = true;
      box.querySelectorAll('[data-thre3ric-splash]').forEach((o) => o.remove());
      await play({ parent: box, skippable: false, reducedMotion: false });
      await rest();
      on = false;
    });
    rest();
    return rest;
  });
}
