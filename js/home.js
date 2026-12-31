// 홈: 저절로 도는 무대, 로그인하면 달라지는 것, 내 자리, 관리 화면에서 연 미공개 작품
import { board } from './board.js?v=5549f28a';
import { doneCard, isNew, SECRET, shotVeil, soonCard } from './card.js?v=784984c5';
import { id } from './id.js?v=3d0e601d';
import { my, steady } from './my.js?v=c89b78fd';
import { picks } from './pick.js?v=32d62d85';
import { show } from './show.js?v=b22b4821';
import { fill, onShot, shots } from './soon.js?v=79d8cd10';
import { pressable, useAssets } from './stage.js?v=7a99363e';

const $ = (s) => document.querySelector(s), box = $('#show'), assets = $('.idspot').dataset.assets, data = JSON.parse($('#data').textContent);
useAssets(assets); box.dataset.assets = assets; pressable();
const stage = show(box), mine = my({ data, assets, links: id.links });
const welcome = async (me) => { document.querySelectorAll('[data-nick]').forEach((e) => { e.textContent = me?.nick || ''; }); stage.me(me); const last = await mine.set(me); if (id.me === me || id.me?.uid === me?.uid) stage.me(me, last); };
welcome(id.me); id.onChange(welcome);

// ── 관리 화면에서 연 작품 ── 무대에는 가장 최근 것 하나, '공개 예정'에는 여는 중인 것, '작품'에는 완성된 것
const spare = $('#t-soon'), mark = () => { const n = ul.children.length; ul.classList.toggle('n1', n === 1); ul.classList.toggle('n2', n === 2); $('#soon').hidden = !n; }, ul = $('.teasers'), fixed = { ...data.soon };
let star = '', kept = null; const plain = $('#scene-soon')?.innerHTML;   // 만들 때 넣어 둔 미공개 작품의 무대
const dress = (el, s) => {
  const out = s.lane === 'out', set = (f, v) => { el.querySelector(`[data-f=${f}]`).textContent = v; };
  set('mark', out ? '새 작품' : '공개 예정'); set('kind', s.kind); set('name', s.name || SECRET); set('text', s.text); el.querySelector('.hid')?.remove(); (el.tab || $('#go-soon')).setAttribute('aria-label', out ? s.name : '공개 예정 작품');
  el.querySelector('[data-f=pic]').innerHTML = shotVeil(s); for (const r of el.querySelectorAll('[data-when]')) r.hidden = (r.dataset.when === 'out') !== out; if (out) el.querySelector('[data-when=out] a').href = s.link; shots(el, true);
};
const hang = (s) => {
  const sig = s ? JSON.stringify(s) : ''; if (sig === star) return; star = sig;
  const el = kept || $('#scene-soon'); if (el) return stage.away('scene-soon', () => { if (s) dress(el, s); else if (spare) { stage.drop('scene-soon'); kept = null; } else el.innerHTML = plain; });
  if (!s) return; const t = spare.content.cloneNode(true); kept = t.querySelector('.scene'); kept.tab = t.querySelector('button'); dress(kept, s); stage.put(kept, kept.tab, 2);
};
let first = location.hash === '#soon' && $('#soon').hidden;
board.on(({ list }) => {
  const out = list.filter((x) => x.lane === 'out'), soon = list.filter((x) => x.lane !== 'out');
  data.soon = { ...fixed, ...Object.fromEntries(list.map((x) => [x.id, { name: x.name || SECRET, to: x.lane === 'out' ? x.link : '#soon', color: '#1F75FF' }])) };
  steady(() => { fill(ul, soon, (x) => soonCard(x)); mark(); }); fill($('.cards'), out, doneCard); mine.paint();
  hang([...out.filter((x) => isNew(x.date)), ...soon].sort((a, b) => b.date.localeCompare(a.date) || (a.lane === 'out' ? -1 : 0) - (b.lane === 'out' ? -1 : 0) || !!b.shot - !!a.shot || a.step - b.step)[0]);
  if (first && soon.length) { first = false; $('#soon').scrollIntoView(); }
});
onShot(mine.paint);
// 내 자리는 작품 카드보다 위에 있다. 찜한 것의 그림은 카드까지 내려가지 않아도 받는다
const near = () => picks.list().forEach((id) => { const e = document.querySelector(`:is(.cards, .teasers) [data-soon="${id}"]`); if (e) shots(e, true); }); picks.onChange(near); board.on(() => queueMicrotask(near));

if (document.documentElement.classList.contains('t3-wait')) addEventListener('t3:open', () => stage.begin(), { once: true }); else stage.begin();

// 메뉴의 내 이름으로 왔을 때 (다른 페이지에서 #my 로)
if (location.hash === '#my') requestAnimationFrame(() => $('#my').scrollIntoView());
