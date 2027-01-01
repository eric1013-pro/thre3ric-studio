// 2020년과 2027년의 로고를 밀어서 비교하기, 인트로를 장면마다 멈춰 보기, 인트로 세 가지 재생
import { all, $, motion } from './kit.js?v=81c21573';

{
  const box = $('.swap'), bar = $('input', box); let held = null;
  const to = (v) => { bar.value = v; box.style.setProperty('--x', `${v}%`); }, at = (e) => { const r = box.getBoundingClientRect(); return Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)); };
  bar.addEventListener('input', () => to(+bar.value));
  box.addEventListener('pointerdown', (e) => { if (e.button) return; held = e.pointerId; box.setPointerCapture(held); box.classList.add('held'); if (e.pointerType === 'mouse') { e.preventDefault(); bar.focus({ preventScroll: true }); to(at(e)); } });
  box.addEventListener('pointermove', (e) => { if (held === e.pointerId) to(at(e)); }); for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => { held = null; box.classList.remove('held'); });
  // 처음 보일 때 한 번 슬쩍 밀어 보인다
  if (!motion.off) new IntersectionObserver((es, o) => { if (!es.some((e) => e.isIntersecting)) return; o.disconnect(); const t0 = performance.now(); const go = (t) => { const k = Math.min(1, (t - t0) / 1500); if (held !== null) return; to(50 + Math.sin(k * Math.PI * 2) * 22 * (1 - k * .5)); if (k < 1) requestAnimationFrame(go); else to(50); }; requestAnimationFrame(go); }, { threshold: .6 }).observe(box);
}
{
  const T = window.THRE3RIC || {}, END = 4250;
  const frames = JSON.parse($('#frames').textContent);
  /** 돌고 있는 인트로를 소리까지 멈춘다. 멈춰 둔 그림에는 아무 일도 없다 */
  const hush = (list) => list.forEach((o) => o.dispatchEvent(new PointerEvent('pointerdown')));
  /** 정한 시각의 화면을 그려 넣고 앞의 것은 치운다 */
  const still = async (play, box, ms) => {
    const old = [...box.querySelectorAll('[data-thre3ric-splash]')];
    const r = await play({ parent: box, freezeAt: ms, sound: false, skippable: false, reducedMotion: false });
    r.overlay.style.cursor = 'inherit';
    hush(old); old.forEach((o) => o.remove());
  };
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
  const small = () => cells.forEach((c) => still(T.playBarsSplash, c.querySelector('.shot'), +c.dataset.ms));
  bar.addEventListener('input', () => go(+bar.value));
  cells.forEach((c) => c.addEventListener('click', () => go(+c.dataset.ms)));
  $('#run').addEventListener('click', async () => {
    const id = ++playing, t0 = performance.now();
    want = null;
    hush(all('.motion [data-thre3ric-splash]'));
    stage.querySelectorAll('[data-thre3ric-splash]').forEach((o) => o.remove());
    const tick = () => {
      if (id !== playing) return;
      const ms = Math.min(performance.now() - t0, END);
      bar.value = ms; label(ms);
      if (ms < END) requestAnimationFrame(tick);
    };
    tick();
    await T.playBarsSplash({ parent: stage, reducedMotion: false });
    if (id === playing) go(2700);
  });

  const trio = all('.trio .stage').map((box) => {
    const play = T[box.dataset.intro], rest = () => still(play, box, +box.dataset.ms);
    let on = false;
    box.addEventListener('click', async () => {
      if (on) return;
      on = true;
      hush(all('.motion [data-thre3ric-splash]'));
      box.querySelectorAll('[data-thre3ric-splash]').forEach((o) => o.remove());
      await play({ parent: box, reducedMotion: false });
      await rest();
      on = false;
    });
    return rest;
  });
  const paint = () => { go(+bar.value); small(); trio.forEach((x) => x()); };
  // 화면에 가까워졌을 때 처음 그린다
  let shown = false;
  new IntersectionObserver((es, ob) => { if (es.some((e) => e.isIntersecting)) { ob.disconnect(); shown = true; paint(); } }, { rootMargin: '600px' }).observe($('.motion'));
  let wide = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === wide || !shown) return;
    wide = innerWidth; clearTimeout(paint.t); paint.t = setTimeout(paint, 200);
  });
}
