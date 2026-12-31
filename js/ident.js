// ID 소개: 인사하는 캐릭터, 만져 보는 카드, 둥근 모서리가 트릭 직곡선이 되는 모습
import { id } from './id.js?v=3d0e601d';
import { actor, card, live, pressable, useAssets } from './stage.js?v=2ea39e3e';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)');
useAssets($('.idspot').dataset.assets); pressable();

// ── 무대 ──
const hello = $('.hello'), pals = $('.hello .pals');
pals.innerHTML = [['robot', .24, .5, .5], ['duck', 0, .56, 0], ['goose', .42, .84, 0]].map(([k, x, s, y]) => actor(k, { cls: k === 'duck' ? 'flip' : '', style: `--x:${x};--k:${s};--y:${y}` })).join('');
live(hello).enter();

// ── 카드 ── 로그인했으면 내 이름과 캐릭터로 시작한다
let face = 'duck', me = null; const links = new Set(all('[data-link]').map((b) => b.dataset.link));
const paint = (fresh = false) => {
  const box = $('#trycard'); box.innerHTML = card({ nick: me?.nick || '', tag: me?.tag || '', face, links: [...links].map((f) => ({ face: f })) }, { raw: !me?.tag, fresh });
  all('[data-face]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.face === face)); all('[data-link]').forEach((b) => b.setAttribute('aria-pressed', links.has(b.dataset.link)));
};
const who = (m) => { me = m; if (m?.face) face = m.face; paint(); };
who(id.me); id.onChange(who);
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-face]'), l = e.target.closest('[data-link]');
  if (f) { face = f.dataset.face; paint(); }
  if (l) { const k = l.dataset.link, on = !links.has(k); if (on) links.add(k); else links.delete(k); paint(on); }
});

// ── 트릭 직곡선 ── --t: 0 둥글게, 1 트릭 직곡선. 모양은 CSS 가 셈하고 큰 그림만 여기서 그린다
const lab = $('.tryout'), bar = $('#tj'), fill = $('.corner .fill');
$('#tjcard').innerHTML = card({ nick: '', tag: '', face: 'duck', links: [{ face: 'duck' }] }, { raw: true });
const mix = (a, b, t) => a + (b - a) * t, K = 200 * .5523;
const bend = (t) => {
  lab.style.setProperty('--t', t.toFixed(3)); bar.value = Math.round(t * 100); bar.style.setProperty('--at', `${t * 100}%`);
  bar.setAttribute('aria-valuetext', t > .98 ? '트릭 직곡선' : t < .02 ? '둥글게' : `${Math.round(t * 100)}퍼센트`);
  const p = [[60, mix(260 - K, 193.33, t)], [mix(60, 126.67, t), 0], [mix(260 - K, 193.33, t), mix(60, 126.67, t)]];
  fill.setAttribute('d', `M60 400V260C${p[1][0]} ${p[0][1]} ${p[2][0]} ${p[2][1]} 260 60H400V400Z`);
};
let run = 0; const stop = () => { cancelAnimationFrame(run); run = 0; };
bar.addEventListener('input', () => { stop(); bend(bar.value / 100); });
bend(1);
// 처음 보일 때 한 번, 둥근 모서리가 곧게 펴진다
if (!calm.matches) {
  bend(0);
  new IntersectionObserver((es, o) => { if (!es.at(-1).isIntersecting) return; o.disconnect(); if (+bar.value) return; const from = performance.now() + 500; const step = (now) => { const x = Math.min(1, Math.max(0, (now - from) / 1100)); bend(1 - (1 - x) ** 3); run = x < 1 ? requestAnimationFrame(step) : 0; }; run = requestAnimationFrame(step); }, { threshold: .5 }).observe(lab);
}
