// ARCADE: 카트리지를 고르고, 동전을 넣으면 화면이 켜지고 그 자리에서 게임이 열린다. 좁은 화면에서는 동전이 들어간 다음 게임 주소로 간다
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=54e0cab0';

pressable();
const $ = (s) => document.querySelector(s), tube = $('.tube'), pay = $('.pay'), go = pay.querySelector('.go'), stop = pay.querySelector('.stop'), full = pay.querySelector('.full'), slot = pay.querySelector('.slot'), tip = tube.querySelector('.tip'), says = $('.cab [role=status]'), carts = [...document.querySelectorAll('.cart')];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), roomy = matchMedia('(min-width: 861px) and (min-height: 480px)'), wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
const WIDE = 880, INVITE = tip.textContent;          // 게임은 적어도 이 폭으로 그리고, 화면이 작으면 줄여서 보인다
let now = carts[0], game = null, turn = 0, start = 0, busy = false;
addEventListener('load', () => tube.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));   // 숨은 화면의 그림은 첫 그림을 다 받은 다음에

/** 화면 속 게임의 크기 */
const fit = () => { const w = tube.clientWidth, h = tube.clientHeight; if (!game || !w || !h) return; const v = Math.max(w, WIDE), k = w / v; Object.assign(game.style, { width: `${v}px`, height: `${Math.ceil(h / k)}px`, transform: k < 1 ? `scale(${k})` : '' }); };
new ResizeObserver(fit).observe(tube);
const films = () => tube.querySelectorAll('.film').forEach((v) => v.dispatchEvent(new Event('film:check')));
const tell = (t = INVITE) => { tip.textContent = t; tip.classList.toggle('bad', t !== INVITE); says.textContent = t === INVITE ? '' : t; };

/** 게임을 하는 동안 바뀌는 것. 같은 자리의 버튼이 서로 바뀌므로 크기는 그대로다 */
const playing = (on) => { pay.classList.toggle('playing', on); go.hidden = on; stop.hidden = !on; const big = on && !!tube.requestFullscreen && document.fullscreenEnabled; full.hidden = !big; slot.hidden = big; tip.hidden = on; tube.querySelectorAll('.hold').forEach((e) => { e.inert = on; }); };
/** 처음 모습으로. start 를 올려 두면 아직 기다리던 앞의 시작은 그만둔다 */
const off = (film = true) => { start++; busy = false; pay.classList.remove('drop'); if (document.fullscreenElement === tube) document.exitFullscreen(); game?.remove(); game = null; delete tube.dataset.on; playing(false); tell(); tube.classList.remove('busy'); if (film) films(); };

/** 카트리지를 바꾼다: 줄 셋이 덮는 사이에 그림이 바뀐다 */
const pick = async (c) => {
  if (c === now || (busy && !game)) return;
  if (game) off(false); tell(); now = c; const mine = ++turn, id = c.dataset.id;
  for (const x of carts) { const on = x === c; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(`#p-${x.dataset.id}`).toggleAttribute('data-off', !on); }
  go.href = c.dataset.href; go.setAttribute('aria-label', `${c.dataset.name}, 동전 넣고 시작`);
  tube.classList.remove('change'); void tube.offsetWidth; if (!calm.matches) tube.classList.add('change'); await wait(250); if (mine !== turn) return;
  for (const x of carts) $(`#s-${x.dataset.id}`).hidden = x.dataset.id !== id;
  await wait(330); if (mine === turn) tube.classList.remove('change');
};
// 게임을 하는 동안에는 화살표로 초점만 옮긴다. 하던 판이 꺼지지 않게 Enter 를 눌러야 바뀐다
carts.forEach((c, i) => { c.addEventListener('click', () => pick(c)); c.addEventListener('keydown', (e) => { const at = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: carts.length - 1 }[e.key]; if (at === undefined) return; e.preventDefault(); const n = carts[(at + carts.length) % carts.length]; n.focus(); if (!busy) pick(n); }); });

/** 게임이 열린 다음. 주소의 출처가 같을 때만 안쪽의 글쇠를 볼 수 있다 */
const inside = (g) => { try {
  const w = g.contentWindow, d = w.document, idle = () => !d.activeElement || d.activeElement === d.body || d.activeElement.tagName === 'CANVAS';
  const leave = (e) => { e.preventDefault(); stop.focus({ preventScroll: true }); };
  // Shift+Tab 으로 게임에서 나온다. 게임이 Tab 을 제 글쇠로 쓰면 키보드로는 나올 길이 없다
  w.addEventListener('keydown', (e) => { if (e.key === 'Tab' && e.shiftKey && idle()) { e.stopImmediatePropagation(); leave(e); } }, true);
  w.addEventListener('keydown', (e) => { if (e.key === 'Tab' && e.shiftKey && e.defaultPrevented) leave(e); else if (/^(Arrow|Page|Home|End| )/.test(e.key) && idle()) e.preventDefault(); });   // 게임의 화살표에 홈페이지가 따라 움직이지 않게
} catch { /* 출처가 다르다 */ } };

/** 게임이 첫 장면을 그릴 때까지. 먼저 걷으면 까만 화면이 보인다 */
const drawn = async (g) => { try { for (let i = 0; i < 3; i++) await Promise.race([new Promise((r) => g.contentWindow.requestAnimationFrame(r)), new Promise((r) => setTimeout(r, 1500))]); } catch { /* 출처가 다르다 */ } };

/** 동전 → 켜짐 → 게임 */
go.addEventListener('click', async (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;          // 새 탭으로 여는 것은 그대로 둔다
  e.preventDefault(); if (busy) return; busy = true; tell(); const c = now, here = roomy.matches, mine = ++start, gone = () => mine !== start;
  const url = new URL(c.dataset.href, location.href); url.searchParams.set('intro', '0');
  const alive = here && fetch(url, { method: 'HEAD', signal: AbortSignal.timeout?.(12000) }).then((r) => r.ok, () => false);
  await wait(90); if (gone()) return; pay.classList.add('drop'); await wait(400); if (gone()) return;
  tube.dataset.on = 'boot'; tube.classList.add('busy'); films(); says.textContent = '불러오는 중';
  if (!here) { await wait(300); if (gone()) return; location.href = c.dataset.href; setTimeout(() => { if (!gone()) off(); }, 9000); return; }   // 가다가 멈추면 처음 모습으로
  const r = tube.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight) tube.scrollIntoView({ block: 'center' });
  const g = game = Object.assign(document.createElement('iframe'), { src: url.href, title: `${c.dataset.name} 게임. Shift와 Tab을 함께 누르면 밖으로 나옵니다`, allow: 'autoplay; fullscreen; gamepad' }); tube.append(g); fit(); playing(true); stop.focus({ preventScroll: true });
  const open = new Promise((ok) => g.addEventListener('load', ok, { once: true }));
  alive.then((ok) => { if (ok || gone()) return; const held = document.activeElement === stop; off(); tell('게임을 열지 못했습니다'); if (held) go.focus({ preventScroll: true }); });
  await Promise.all([open, wait(620), alive]); if (gone()) return; await drawn(g); if (gone()) return;
  tube.dataset.on = 'play'; says.textContent = ''; inside(g);
  if ([stop, full, document.body].includes(document.activeElement)) { g.focus({ preventScroll: true }); g.contentWindow?.focus(); }   // 그사이 다른 곳을 고른 사람의 초점은 뺏지 않는다
});
stop.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });      // 시작을 길게 누른 Enter 가 이어서 그만하기를 누르지 않게
stop.addEventListener('click', () => { off(); go.focus({ preventScroll: true }); });
full.addEventListener('click', () => { tube.requestFullscreen().then(() => game?.contentWindow?.focus(), () => {}); });
addEventListener('pagehide', () => { start++; });
addEventListener('pageshow', (e) => { if (e.persisted) off(); });       // 게임에서 뒤로 돌아왔다
