// 홈: 상영관, LAB 의 E 창문, 로그인하면 달라지는 것, 내 자리, 관리 화면에서 연 미공개 작품
import { board } from './board.js?v=3a7a72df';
import { doneCard, isNew, SECRET, shotVeil, soonCard } from './card.js?v=d91ccc13';
import { door } from './door.js?v=21ded33f';
import { id } from './id.js?v=6e4fd6df';
import { $, went } from './kit.js?v=81c21573';
import { my, steady } from './my.js?v=664c833a';
import { picks } from './pick.js?v=2f9c9d7e';
import { reel } from './reel.js?v=4a4e9759';
import { fill, onShot, shots } from './soon.js?v=1a0b2c66';

const data = JSON.parse($('#data').textContent), show = reel($('.reel')), mine = my({ data, assets: $('.idspot').dataset.assets, links: id.links });
if ($('.door')) door($('.door'));
const welcome = (me) => { document.querySelectorAll('[data-nick]').forEach((e) => { e.textContent = me?.nick || ''; }); mine.set(me).then((w) => { show.last(w); if (toMy && !$('#my').hidden) { toMy = false; if (!went()) $('#my').scrollIntoView(); } }); }; let toMy = location.hash === '#my';   // 다른 페이지에서 내 이름을 눌러 왔다
 welcome(id.me); id.onChange(welcome);

// ── 관리 화면에서 연 작품 ── 상영관에는 가장 최근 것 하나, '공개 예정'에는 여는 중인 것, '새로 나온 작품'에는 완성된 것
const ul = $('.teasers'), done = $('#done'), fixed = { ...data.soon }, spare = $('#t-soon'); let star = '', put = null; const own = $('.v[data-id=soon]') && { v: $('.v[data-id=soon]'), s: $('.say[data-id=soon]') }; if (own) { own.pic = own.v.innerHTML; own.say = own.s.innerHTML; }
const mark = () => { const n = ul.children.length; ul.classList.toggle('n1', n === 1); ul.classList.toggle('n2', n === 2); ul.hidden = !n; done.hidden = !done.children.length; $('#h-done').hidden = done.hidden; $('#soon').hidden = !n && done.hidden; };
const dress = ({ v, s }, x) => {
  const out = x.lane === 'out', set = (f, t) => { s.querySelector(`[data-f=${f}]`).textContent = t; }; v.innerHTML = shotVeil(x);
  set('mark', out ? '새 작품' : '공개 예정'); set('kind', x.kind); set('name', x.name || SECRET); set('text', x.text); s.querySelector('.hid')?.remove(); for (const r of s.querySelectorAll('[data-when]')) r.hidden = (r.dataset.when === 'out') !== out; if (out) s.querySelector('[data-when=out] a').href = x.link; shots(v, true);
};
const label = (x) => { const e = put?.li && $('span', put.li); if (e && x) e.textContent = x.lane === 'out' ? x.name : '공개 예정'; };
const hang = (x) => {
  const sig = x ? JSON.stringify(x) : ''; if (sig === star) return; star = sig; const it = own || put;
  if (it) return show.away(it.v, () => { if (x) { dress(it, x); label(x); } else if (own) { own.v.innerHTML = own.pic; own.s.innerHTML = own.say; } else { show.drop(put.v); put = null; } });
  if (!x) return; const t = spare.content.cloneNode(true), li = t.querySelector('li'); put = { v: t.querySelector('.v'), s: t.querySelector('.say'), li }; dress(put, x); label(x); show.put(put.v, put.s, li, 2);
};
let first = location.hash === '#soon' && $('#soon').hidden;
board.on(({ list }) => {
  const out = list.filter((x) => x.lane === 'out'), soon = list.filter((x) => x.lane !== 'out');
  data.soon = { ...fixed, ...Object.fromEntries(list.map((x) => [x.id, { name: x.name || SECRET, to: x.lane === 'out' ? x.link : '#soon', color: '#1F75FF' }])) };
  steady(() => { fill(ul, soon, (x) => soonCard(x)); fill(done, out, doneCard); mark(); }); mine.paint();
  hang([...out.filter((x) => isNew(x.date)), ...soon].sort((a, b) => b.date.localeCompare(a.date) || (a.lane === 'out' ? -1 : 0) - (b.lane === 'out' ? -1 : 0) || !!b.shot - !!a.shot || a.step - b.step)[0]);
  if (first && soon.length) { first = false; if (!went()) $('#soon').scrollIntoView(); }
});
onShot(mine.paint);
// 내 자리는 그림보다 위에 있다. 찜한 것의 그림은 카드까지 내려가지 않아도 받는다
const near = () => picks.list().forEach((i) => { const e = document.querySelector(`:is(.teasers, #done) [data-soon="${i}"]`); if (e) shots(e, true); }); picks.onChange(near); board.on(() => queueMicrotask(near));

const gate = document.documentElement.classList; if (gate.contains('t3-wait') && !gate.contains('t3-in')) addEventListener('t3:open', () => show.begin(), { once: true }); else show.begin();

