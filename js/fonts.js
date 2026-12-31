// 폰트 소개: 고쳐 쓰는 제목, 돌아가는 E, 크기에 따라 바뀌는 Sans, 크게 보는 글자
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=7a99363e';

const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
pressable();
const FONT = { rise: "'THRE3RIC Block Rise'", block: "'THRE3RIC Block'", sans: "'THRE3RIC Sans'" };
const ink = document.createElement('canvas').getContext('2d');
const width = (text, face, weight) => { ink.font = `${weight} 1000px ${FONT[face]}, 'Pretendard Variable', Pretendard, sans-serif`; return ink.measureText(text).width / 1000; };
const press = (box, sel) => { // 두께가 있는 글자는 누르는 동안 두께만큼 들어간다
  const up = () => box.querySelectorAll('[data-press]').forEach((e) => { delete e.dataset.press; });
  box.addEventListener('pointerdown', (e) => { const t = e.target.closest(sel); if (t) t.dataset.press = ''; });
  addEventListener('pointerup', () => setTimeout(up, 70)); addEventListener('pointercancel', up);
};

// ── 고쳐 쓰는 제목 ── 글자가 몇이든 자리의 폭에 꼭 맞춘다. 새로 쓴 글자만 찍히듯 들어온다
const word = $('#word'), say = $('#say'); let face = 'rise', was = [...say.value];
const KO = /[ㄱ-ㆎ가-힣]/;
const fit = () => { const em = [...word.children].reduce((n, i) => n + width(i.textContent, face, i.classList.contains('han') || face === 'sans' ? 900 : 400) * (i.classList.contains('han') ? .84 : 1), 0); word.style.setProperty('--w', Math.max(em, .5).toFixed(3)); };
const write = (first) => {
  const text = say.value.replace(/\s+/g, ' '), empty = !text.trim(), now = [...(empty ? say.placeholder : text)]; let a = 0, z = 0; word.toggleAttribute('data-empty', empty);
  if (!first) { while (a < was.length && a < now.length && was[a] === now[a]) a++; while (z < was.length - a && z < now.length - a && was[was.length - 1 - z] === now[now.length - 1 - z]) z++; }
  word.replaceChildren(...now.map((c, i) => { const e = document.createElement('i'), on = i >= a && i < now.length - z; e.textContent = c; e.className = `${KO.test(c) ? 'han ' : ''}${on && !calm ? 'fresh' : ''}`; e.style.setProperty('--k', ((first ? i : i - a) * Math.min(1, 7 / now.length)).toFixed(2)); return e; }));
  was = now; fit();
};
say.addEventListener('input', () => write(false)); say.addEventListener('keydown', (e) => { if (e.key === 'Enter') say.blur(); });
press(word, 'i');
const ready = Promise.all([...Object.values(FONT).map((f) => document.fonts.load(`400 40px ${f}`)), document.fonts.load("700 40px 'THRE3RIC Sans'"), document.fonts.load("900 40px 'THRE3RIC Sans'")]).catch(() => {});
write(true); ready.then(fit); document.fonts.addEventListener?.('loadingdone', fit);

const choose = (btn, group) => group.forEach((b) => b.setAttribute('aria-pressed', b === btn));
const heads = all('.desk [data-face]'); heads.forEach((b) => b.addEventListener('click', () => { face = b.dataset.face; choose(b, heads); word.className = `word f-${face}`; write(true); }));

// ── 만드는 법 ── 처음 보일 때 한 번: 덩어리가 갈라지고, 글자가 14도 올라간다
const make = $('#make'), seen = (el, at, fn) => new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); fn(); } }, { threshold: at }).observe(el);
if (!calm) { make.classList.add('wait'); seen(make, innerWidth > 860 ? .5 : .7, () => { make.classList.add('go'); requestAnimationFrame(() => make.classList.remove('wait')); }); }

// ── E 를 돌리면 3 ── 막대로도, 글자를 잡고 끌어도 돈다
const table = $('#table'), bar = $('#turn'); let deg = 180, run = 0;
const turn = (d) => { deg = Math.min(180, Math.max(0, d)); table.style.setProperty('--r', `${deg}deg`); bar.value = Math.round(deg); bar.style.setProperty('--at', `${deg / 1.8}%`); bar.setAttribute('aria-valuetext', deg < 20 ? 'E' : deg > 160 ? '3' : `${Math.round(deg)}도`); };
const stop = () => { cancelAnimationFrame(run); run = 0; };
const glide = (to, ms, wait = 0) => { stop(); if (calm) return turn(to); const from = deg, t0 = performance.now() + wait; const step = (t) => { const x = Math.min(1, Math.max(0, (t - t0) / ms)), e = x * x * x * (x * (x * 6 - 15) + 10); turn(from + (to - from) * e); run = x < 1 ? requestAnimationFrame(step) : 0; }; run = requestAnimationFrame(step); };
bar.addEventListener('input', () => { stop(); turn(+bar.value); });
let hold = null;
table.addEventListener('pointerdown', (e) => { stop(); hold = { x: e.clientX, deg, moved: false }; table.setPointerCapture(e.pointerId); });
table.addEventListener('pointermove', (e) => { if (!hold) return; const d = e.clientX - hold.x; if (Math.abs(d) > 4) hold.moved = true; turn(hold.deg + d / table.clientWidth * 260); });
const drop = () => { if (!hold) return; const h = hold; hold = null; glide(h.moved ? (deg > 90 ? 180 : 0) : (h.deg > 90 ? 0 : 180), h.moved ? 320 : 900); }; // 그냥 누르면 반대쪽으로 돈다
table.addEventListener('pointerup', drop); table.addEventListener('pointercancel', () => { hold = null; });
turn(180); if (!calm) { turn(0); seen($('#spin'), .55, () => { if (!hold && !deg) glide(180, 1500, 350); }); }

// ── Sans 와 Sans Text ── 24px 에서 갈린다
const size = $('#size'), sample = $('#sample');
const resize = () => { const n = +size.value, big = n >= 24; sample.style.fontSize = `${n}px`; sample.className = big ? 'f-sans' : 'f-text'; $('#px').textContent = `${n}px`; $('#which').textContent = big ? 'Sans' : 'Sans Text'; size.style.setProperty('--at', `${(n - 12) / 36 * 100}%`); size.setAttribute('aria-valuetext', `${n}px, ${big ? 'Sans' : 'Sans Text'}`); };
size.addEventListener('input', resize); resize();

// ── 글자 하나씩 ── 치수는 페이지를 만들 때 글꼴 파일에서 읽어 둔 것이다 (tools/glyphs.mjs). 1000 = 1em, 글자 양옆의 빈자리는 뺀 값
const sheet = $('#sheet'), big = $('#big'), looks = all('.onlook [data-face]'), sets = $('#sets'), kinds = all('[data-set]'), ends = JSON.parse(sets.dataset.ends); let glyph = 'R', on = 'rise';
const show = () => {
  const [left, right] = ends[on][ends.chars.indexOf(glyph)], real = right - left;
  big.textContent = glyph; sheet.dataset.face = on; sheet.style.setProperty('--gw', `${real / 1000}em`); sheet.style.setProperty('--in', `${left / 1000}em`); $('#gw').textContent = real;
  if (!calm) { sheet.classList.remove('cutting'); void sheet.offsetWidth; sheet.classList.add('cutting'); }
};
sets.querySelectorAll('button').forEach((b) => { b.innerHTML = `<span>${b.innerHTML}</span>`; b.setAttribute('aria-pressed', b.dataset.g === glyph); });
sets.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; glyph = b.dataset.g; sets.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); show(); });
looks.forEach((b) => b.addEventListener('click', () => { on = b.dataset.face; choose(b, looks); sets.className = `sets f-${on}`; show(); }));
kinds.forEach((b) => b.addEventListener('click', () => { choose(b, kinds); all('.set').forEach((s) => s.toggleAttribute('data-off', s.dataset.of !== b.dataset.set)); }));
ready.then(show);
