// 저절로 도는 무대: 스튜디오의 파란 무대에서 시작해 작품마다의 무대로 넘어가고, 다 돌면 처음으로 돌아와 계속 돈다.
// 넘어갈 때는 다음 무대의 색을 한 세 줄이 로고의 기울기로 들어와 화면을 덮고, 그대로 다음 무대가 된다.
// 멈추는 때: 멈춤 단추, 버튼에 마우스를 올렸을 때, 키보드로 무대 안을 고를 때, 무대가 화면 밖이거나 창이 가려졌을 때.
// 직접 고르면 그 무대에 더 오래 머문 다음 다시 돈다. 움직임 줄이기를 켠 기기에서는 저절로 넘어가지 않는다
import { actor, face, hue, live } from './stage.js?v=2ea39e3e';

const STAY = 7000, PICKED = 14000, SLOPE = .24934;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 860px)'), saving = !!navigator.connection?.saveData;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function show(box) {
  const scenes = [...box.querySelectorAll('.scene')], tabs = [...box.querySelectorAll('[role=tab]')], sweep = box.querySelector('.sweep'), hold = box.querySelector('.hold');
  const why = new Set(), lives = new Map();
  let now = 0, busy = false, want = null, clock = null, order = scenes.map((_, i) => i), me = null, begun = false, recent = '', held = null; const later = [];

  for (const t of tabs) if (t.dataset.face) { const av = t.querySelector('.av'), k = t.dataset.face; av.style.setProperty('--fc', hue(k)); av.innerHTML = k.startsWith('w-') ? `<img src="${box.dataset.assets}img/${k}.svg" alt="">` : `<span class="fc" style="background:${hue(k)}">${face(k)}</span>`; }

  // ── 누가 어디에 서는가 ── 한 무대에 셋까지. 파란 무대에서는 로그인하면 내 캐릭터가 가운데로 온다
  const place = (s) => {
    if (!s.matches('.studio')) return [['goose', '--k:1;--x:0%'], ['duck', small.matches ? '--k:.56;--x:55%' : '--k:.6;--x:61%']];
    return small.matches
      ? [['goose', '--k:1;--x:-3%'], me ? [me.face, '--k:.72;--x:44%;--y:.02'] : ['robot', '--k:.86;--x:42%;--y:.2'], ['duck', '--k:.64;--x:70%']]
      : [['goose', '--k:1;--x:6%'], me ? [me.face, '--k:.9;--x:42%'] : ['robot', '--k:.94;--x:42%;--y:.1'], ['duck', '--k:.66;--x:77%']];
  };
  const stand = (s, enter) => {
    const el = s.querySelector('.pals'); if (!el) return;
    el.innerHTML = place(s).map(([k, style]) => actor(k, { style })).join('');
    if (!lives.has(s)) lives.set(s, live(s)); if (enter) lives.get(s).enter();
  };

  // ── 영상이 있는 무대 ── 보이는 동안만 돈다
  const film = (s, on) => {
    const v = s.querySelector('video'); if (!v) return;
    if (!on || calm.matches || saving || why.has('hold')) return v.pause();
    if (!v.src) { v.src = (small.matches && v.dataset.small) || v.dataset.src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); }
    v.play().catch(() => {});
  };

  // ── 다음 무대의 그림을 미리 받는다 ── 늦으면 기다리지 않고 넘어간다
  const fetchArt = (s) => Promise.all([...s.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));

  // ── 시계 ── 고른 칸의 두께에 남은 시간이 차오른다. 그 움직임이 끝나는 때가 넘어가는 때다
  const next = () => order[(order.indexOf(now) + 1) % order.length];
  const sync = () => {
    if (clock && clock.playState !== 'finished') why.size ? clock.pause() : clock.play();
    const off = why.has('hold'); hold.classList.toggle('off', off); hold.setAttribute('aria-label', off ? '무대 넘기기 시작' : '무대 넘기기 멈춤');
    for (const l of lives.values()) l.hush(off); film(scenes[now], !why.has('away'));
  };
  const run = (ms) => {
    clock?.cancel(); const c = clock = tabs[now].querySelector('.t').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, fill: 'both' });
    c.onfinish = () => { if (c === clock) go(next()); }; sync();
    setTimeout(() => { if (c === clock) fetchArt(scenes[next()]); }, 1200);
  };

  const mark = (n) => tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; });
  const pass = async (s, way) => {
    const w = box.clientWidth * 1.03; sweep.style.setProperty('--c', getComputedStyle(s).getPropertyValue('--c')); sweep.hidden = false;
    const runs = [...sweep.children].map((i, k) => i.animate([{ transform: `translate(${way * w}px, ${-way * w * SLOPE}px) skewY(-14deg)` }, { transform: 'translate(0, 0) skewY(-14deg)' }], { duration: 440, delay: (way > 0 ? k : 2 - k) * 60, easing: 'cubic-bezier(.35, .1, .15, 1)', fill: 'both' }));
    await Promise.all(runs.map((r) => r.finished)).catch(() => {}); return () => { sweep.hidden = true; runs.forEach((r) => r.cancel()); };
  };

  /** n 번째 무대로. way 1 이면 오른쪽에서, -1 이면 왼쪽에서 들어온다 */
  async function go(n, { picked = false, way = 1 } = {}) {
    n = (n + scenes.length) % scenes.length;
    if (busy) { want = [n, { picked, way }]; return; }
    if (n === now) { run(picked ? PICKED : STAY); return; }
    busy = true; clock?.cancel(); clock = null; const old = scenes[now], s = scenes[n];
    if (picked) mark(n);
    await Promise.race([fetchArt(s), wait(picked ? 700 : 4000)]);
    const quiet = calm.matches || document.hidden, done = quiet ? () => {} : await pass(s, way);
    if (!picked) mark(n);
    now = n; film(old, false); old.hidden = true; s.hidden = false;
    const v = s.querySelector('.veil'); if (!quiet) { s.dataset.enter = ''; v?.classList.add('play'); setTimeout(() => { delete s.dataset.enter; v?.classList.remove('play'); }, 1500); }
    done(); stand(s, !quiet); busy = false;
    const l = lives.get(s); if (l) setTimeout(() => { if (scenes[now] === s && !why.size) l.scene(); }, 3900);   // 무대마다 한 번은 크게 움직인다
    if (want) { const w = want; want = null; if (w[0] !== now) return go(...w); }
    later.splice(0).forEach(change); if (held && held[0] !== s.id) { const f = held[1]; held = null; change(f); } run(picked ? PICKED : STAY);
  }

  // ── 멈추는 까닭 ──
  const stop = (k, on) => { if (on === why.has(k)) return; on ? why.add(k) : why.delete(k); sync(); };
  if (calm.matches) why.add('hold');
  hold.addEventListener('click', () => stop('hold', !why.has('hold')));
  const rest = (root) => { for (const el of root.querySelectorAll('.choose, .row')) { el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && stop('over', true)); el.addEventListener('pointerleave', () => stop('over', false)); } }; rest(box);
  box.addEventListener('focusin', (e) => stop('key', e.target.matches(':focus-visible') && e.target !== hold)); box.addEventListener('focusout', () => stop('key', false));
  let near = true; const away = () => stop('away', !near || document.hidden);
  new IntersectionObserver((es) => { near = es.at(-1).intersectionRatio > .4; away(); }, { threshold: [0, .4, .6] }).observe(box); document.addEventListener('visibilitychange', away);

  // ── 직접 고르기 ── 누르기, 화살표 키, 휴대폰에서는 옆으로 밀기
  const pick = (n) => go(n, { picked: true, way: (n + scenes.length) % scenes.length >= now ? 1 : -1 });
  const wire = (t) => {
    t.addEventListener('click', () => pick(tabs.indexOf(t)));
    t.addEventListener('keydown', (e) => { const i = tabs.indexOf(t), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const to = (n + tabs.length) % tabs.length; tabs[to].focus(); pick(to); });
  }; tabs.forEach(wire);
  let from = null;
  box.addEventListener('touchstart', (e) => { const t = e.touches[0]; from = e.touches.length === 1 && !e.target.closest('.choose') ? [t.clientX, t.clientY] : null; }, { passive: true });
  box.addEventListener('touchend', (e) => { if (!from) return; const t = e.changedTouches[0], x = t.clientX - from[0], y = t.clientY - from[1]; from = null; if (Math.abs(x) > 46 && Math.abs(x) > Math.abs(y) * 1.6) { const way = x < 0 ? 1 : -1; go(now + way, { picked: true, way }); } }, { passive: true });
  small.addEventListener('change', () => stand(scenes[now]));

  // ── 차례와 무대의 수 ── 마지막에 하던 작품이 파란 무대 바로 다음에 온다
  const line = () => { const r = scenes.findIndex((s) => recent && s.id === `scene-${recent}`); scenes.forEach((s, i) => s.classList.toggle('recent', i === r)); order = scenes.map((_, i) => i); if (r > 0) order = [0, r, ...order.filter((i) => i && i !== r)]; };
  /** 무대를 넣거나 뺀다. 넘어가는 중이면 끝난 다음에 하고, 보고 있는 무대는 그대로 둔다 */
  function change(fn) { if (busy) { later.push(fn); return; } const cur = scenes[now]; fn(); now = scenes.indexOf(cur); mark(now); line(); }
  const pull = (i) => { scenes.splice(i, 1)[0].remove(); tabs.splice(i, 1)[0].remove(); };

  return {
    /** 첫 무대를 세우고 돌기 시작한다 */
    begin() { if (begun) return; begun = true; stand(scenes[now], !calm.matches); run(STAY + 1500); },
    /** 로그인한 사람과 마지막에 하던 작품. 그 작품의 무대가 바로 다음에 오고 버튼이 '이어서 하기'가 된다 */
    me(who, last = '') {
      const same = me?.uid === who?.uid && me?.face === who?.face; me = who;
      recent = last; line();
      if (begun && !same && now === 0) stand(scenes[0], !calm.matches);
    },
    /** 늦게 도착한 무대를 at 번째에 넣는다. 휴대폰에서도 칸이 누르기 좋은 크기로 남게 무대는 여섯까지라, 넘치면 맨 뒤의 것을 뺀다 */
    put(scene, tab, at) { rest(scene); change(() => { at = Math.min(at, scenes.length); scenes[at - 1].after(scene); tabs[at - 1].after(tab); scenes.splice(at, 0, scene); tabs.splice(at, 0, tab); wire(tab); if (scenes.length > 6) pull(scenes.length - 1 === now + (at <= now) ? scenes.length - 2 : scenes.length - 1); }); },
    /** 그 무대를 고치거나 뺄 때. 보고 있는 중이면 다음 무대로 넘어간 다음에 한다. 다시 부르면 기다리던 것은 잊는다 */
    away(id, fn) { held = null; change(() => { if (scenes[now].id === id) held = [id, fn]; else fn(); }); },
    /** 무대를 뺀다. away 안에서 부른다 */
    drop(id) { const i = scenes.findIndex((s) => s.id === id); if (i > 0) pull(i); },
    get now() { return now; }, go, why,
  };
}
