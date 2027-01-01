// 로드맵: 세 칸에 선 캐릭터, 찜, 걷히는 줄, 관리 화면에서 연 작품과 고친 글
import { board } from './board.js?v=3a7a72df';
import { doneRow, soonCard, soonWork } from './card.js?v=d91ccc13';
import { fill, shots } from './soon.js?v=1a0b2c66';
import { $, all, motion, went } from './kit.js?v=81c21573';
import { actor, live, useAssets } from './stage.js?v=c9644da7';

const box = $('.climb'); useAssets($('.idspot').dataset.assets);
// 칸마다 한 명. 위로 갈수록 커진다
[['duck', 'flip'], ['robot', ''], ['goose', '']].forEach(([k, cls], i) => { box.querySelectorAll('.stair .on')[i].innerHTML = actor(k, { cls, style: '--from:-40vw' }); });
const pals = live(box); motion.on((y) => pals.hush(y)); pals.enter();

// ── 작품마다의 두 모습 ── 지금 서 있는 것과, 상태가 바뀌면 설 것
const making = JSON.parse($('#making').textContent), months = $('#months'), works = $('.works'), teasers = $('.teasers'), forms = {};
for (const e of document.querySelectorAll('main [data-work]')) forms[e.dataset.work] = { [e.closest('.works') ? 'make' : 'out']: e, home: e.closest('.works') ? 'make' : 'out', now: e.closest('.works') ? 'make' : 'out', date: e.dataset.date || '', at: e.nextElementSibling };
for (const e of $('#forms').content.children) forms[e.dataset.work][e.matches(':has(.about)') ? 'make' : 'out'] = e.cloneNode(true);
for (const f of Object.values(forms)) f.say = Object.fromEntries(['now', 'next'].map((k) => [k, f.make.querySelector(`[data-line=${k}] dd`).textContent]));

/** 그 달의 목록. 없으면 달의 순서에 맞게 만든다 */
const monthOf = (m) => {
  const all = [...months.querySelectorAll('[data-month]')], had = all.find((u) => u.dataset.month === m); if (had) return had;
  const h = Object.assign(document.createElement('h3'), { textContent: `${m.slice(0, 4)}년 ${+m.slice(5)}월` }), u = Object.assign(document.createElement('ul'), { className: 'rows' }); u.dataset.month = m;
  (all.find((x) => x.dataset.month < m)?.previousElementSibling || months.querySelector(':scope > .row')).before(h, u); return u;
};
const sweep = () => { for (const u of months.querySelectorAll('[data-month]')) if (!u.children.length) { u.previousElementSibling.remove(); u.remove(); } };
const inMonth = (e, date) => { e.dataset.date = date; const u = monthOf(date.slice(0, 7)); u.insertBefore(e, [...u.children].find((o) => o !== e && o.dataset.date <= date) ?? null); };

const ARROW = $('#months .arrow')?.innerHTML || ''; let first = location.hash.length > 1;
board.on(({ list, plan }) => {
  for (const [id, f] of Object.entries(forms)) {
    const p = plan[id] || {}, to = p.state ? (making.includes(p.state) ? 'make' : 'out') : f.home, day = p.day || new Date().toISOString().slice(0, 10);
    for (const k of ['now', 'next']) { const l = f.make.querySelector(`[data-line=${k}]`), t = p[k] ?? f.say[k]; l.querySelector('dd').textContent = t; l.hidden = !t; }
    if (to === f.now) { if (to === 'out' && f.home !== 'out' && f.out.dataset.date !== day) inMonth(f.out, day); continue; }
    f[f.now].remove(); f.now = to; if (to === 'make') works.insertBefore(f.make, f.home === 'make' && f.at?.isConnected ? f.at : works.firstElementChild); else inMonth(f.out, f.home === 'out' ? f.date : day);
  }
  const of = (l) => list.filter((x) => x.lane === l), idea = of('idea'), make = of('make'), out = of('out');
  fill(teasers, idea, (x) => soonCard(x)); fill(works, make, (x) => soonWork(x));
  // 공개: 달마다 나뉜 목록이라 한 달씩 채운다
  for (const m of new Set(out.map((x) => x.date.slice(0, 7)))) monthOf(m);
  for (const u of months.querySelectorAll('[data-month]')) fill(u, out.filter((x) => x.date.startsWith(u.dataset.month)), (x) => doneRow(x, ARROW)); sweep();
  const n = teasers.children.length; teasers.classList.toggle('n1', n === 1); teasers.classList.toggle('n2', n === 2); $('#idea .none').hidden = !!n; $('#make .none').hidden = !!works.children.length;
  if (first) { first = false; if (!went()) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }
});
