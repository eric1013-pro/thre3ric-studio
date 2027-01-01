// 미공개 작품: 새로 열린 줄을 알리고, 카드가 보일 때 연 줄이 걷힌다. 관리 화면에서 연 것을 받아 그리는 일도 한다. 홈과 로드맵이 같이 쓴다
import { board } from './board.js?v=3a7a72df';
import { isNew } from './card.js?v=d91ccc13';
import { picks } from './pick.js?v=2f9c9d7e';

// 새 작품: 올린 지 21일 안
for (const b of document.querySelectorAll('.newtag[data-date]')) b.hidden = !isNew(b.dataset.date);

// ── 새로 열림 ── 지난번에 왔을 때보다 줄이 더 열린 미공개 작품. 처음 온 사람에게는 모두 처음이므로 붙이지 않는다
const KEY = 'thre3ric-soon', seen = {}; let was = null; try { was = JSON.parse(localStorage.getItem(KEY)); } catch { /* 저장이 막힌 브라우저 */ }
const look = (root, whole) => {
  for (const e of root.querySelectorAll('[data-soon]')) { const { soon, step } = e.dataset; if (was && +step > (was[soon] || 0)) e.querySelector('.newtag:not([data-date])')?.removeAttribute('hidden'); seen[soon] = +step; }
  try { localStorage.setItem(KEY, JSON.stringify(whole ? seen : { ...was, ...seen })); } catch { /* 위와 같다 */ }
};

// ── 걷히는 줄 ── 카드가 화면에 들어올 때 한 번
const lift = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('play'); lift.unobserve(e.target); } }), { threshold: .45 });
document.querySelectorAll(':is(.teasers, .works) .veil').forEach((v) => lift.observe(v));

// ── 관리 화면에서 올린 그림 ── 보일 때가 되면 받는다. 그림의 번호는 바뀔 때마다 새것이라, 한 번 받은 것은 다시 받지 않는다
const BOX = 'thre3ric-shots', held = new Map(), told = new Set(), box = () => (globalThis.caches ? caches.open(BOX).catch(() => null) : null);
const bring = (id) => { if (!held.has(id)) held.set(id, (async () => {
  const url = `${board.base}shots/${id}`, b = await box(); let r = await b?.match(url);
  const had = !!r; if (!had) { r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error(r.status); }
  const copy = had ? null : r.clone(), at = URL.createObjectURL(new Blob([Uint8Array.from(atob((await r.json()).fields.b.bytesValue), (c) => c.charCodeAt(0))], { type: 'image/webp' }));
  if (copy) b?.put(url, copy).catch(() => {}); return at;   // 제대로 읽힌 것만 남긴다
})().catch((e) => { held.delete(id); throw e; })); return held.get(id); };
const show = async (img) => {
  if (img.busy) return; img.busy = true;
  const wide = (img.closest('.veil, .pic')?.clientWidth || innerWidth * (innerWidth > 860 ? .46 : .92)) * Math.min(devicePixelRatio, innerWidth > 860 ? 2 : 1.75);   // 아직 보이지 않는 무대는 폭을 잴 수 없다
  try { img.src = await bring(img.dataset.shot + (wide <= 650 ? 's' : '')); await img.decode(); } catch { img.busy = false; return; }   // 못 받으면 세 줄이 닫힌 채로 남는다
  img.hidden = false; const v = img.closest('.veil');
  if (v) { v.querySelectorAll('[data-at]').forEach((i) => i.classList.add('up')); if (v.closest('.scene')) { v.classList.add('play'); setTimeout(() => v.classList.remove('play'), 1500); } else lift.observe(v); }
  told.forEach((f) => f());
};
const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { near.unobserve(e.target); show(e.target.querySelector('[data-shot]')); } }), { rootMargin: '400px' });
/** root 안의 그림을 받을 준비를 한다. now 면 보이지 않아도 바로 받는다 */
export const shots = (root, now) => root.querySelectorAll('[data-shot]').forEach((i) => (now ? show(i) : near.observe(i.closest('.pic, .veil'))));
/** 그림이 하나 도착할 때마다 */
export const onShot = (f) => told.add(f);

// ── 목록에 넣기 ── 바뀐 것만 새로 그린다. 만들어 둔 카드와 날짜 순서로 섞인다. draw: 작품 하나의 HTML
export const fill = (ul, list, draw) => {
  const have = new Map([...ul.children].filter((e) => e.sig).map((e) => [e.dataset.soon, e])), turn = new Map(list.map((x, i) => [x.id, i]));
  for (const x of list) {
    const sig = JSON.stringify(x), old = have.get(x.id); have.delete(x.id); if (old?.sig === sig) continue; old?.remove();
    const t = document.createElement('template'); t.innerHTML = draw(x); const e = t.content.firstElementChild; e.sig = sig;
    const late = (o) => o.sig && turn.get(o.dataset.soon) > turn.get(x.id), day = (o) => o.dataset.date || '';   // 같은 날이면 만들어 둔 카드 다음에, 받은 차례대로
    ul.insertBefore(e, [...ul.children].find((o) => (ul.dataset.sort === 'end' ? late(o) : day(o) < x.date || (day(o) === x.date && late(o)))) ?? null); look(ul); shots(e);
  }
  have.forEach((e) => e.remove()); picks.paint();
};
look(document);
board.on(({ list }) => queueMicrotask(async () => {
  look(document, true); const keep = new Set(list.flatMap((x) => (x.shot ? [`${board.base}shots/${x.shot}`, `${board.base}shots/${x.shot}s`] : []))), b = await box();   // 닫은 작품의 그림은 이 기기에서도 지운다
  for (const q of (await b?.keys()) ?? []) if (!keep.has(q.url)) b.delete(q);
}));
