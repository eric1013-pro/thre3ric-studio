import { FACES, WORKS } from '../config.js';
import { CAST_ART, CAST_EYES } from './cast.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

let base = '', uid = 0;
export const useAssets = url => { base = url; };
export const asset = path => base + path;

export const LOCK = '<span class="lock" role="img" aria-label="THRE3RIC ID">THRE3RIC<b>ID</b></span>';
export const IDT = '<span class="idt" aria-hidden="true">ID</span>';
const EYE = { no: 'M58 74H88V134H58ZM122 74H152V134H122Z', shut: 'M54 98H90V112H54ZM120 98H156V112H120Z', wide: 'M50 58H92V138H50ZM118 58H160V138H118Z' };
export const I = shut => `<g class="man"><g class="cap"><path d="M0 44L44 0H166L210 44V190H0Z"/><path class="eye" d="${EYE[shut] ?? EYE.no}"/></g><path class="body" d="M0 280L56 224H154L210 280V700H0Z"/></g>`;
const IDG = `<svg class="idg" viewBox="0 0 650 700" aria-hidden="true">${I()}<path class="d" fill-rule="evenodd" d="M246 0H530L650 120V580L530 700H246ZM424 196V524L478 510V182Z"/></svg>`;
export const G = '<svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
export const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="xa" d="M1.6 5.2L5.2 1.6L22.4 18.8L18.8 22.4Z"/><path class="xb" d="M18.8 1.6L22.4 5.2L5.2 22.4L1.6 18.8Z"/></svg>';
export const STROKE = '<path pathLength="100" d="M3.25 10.75L9.5 17L20.75 5.75"/>';
export const BK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.8 12L10.8 3L14 6.2L10.45 9.75H22.5V14.25H10.45L14 17.8L10.8 21Z"/></svg>';
export const CK = `<i class="ck" aria-hidden="true"><b><svg viewBox="0 0 24 24">${STROKE}</svg></b></i>`;

const known = k => FACES.some(f => f.id === k) ? k : FACES[0].id; /* 나중에 뺀 캐릭터를 고른 사람도 카드가 보이게 */
const MARKS = Object.fromEntries(Object.values(WORKS).filter(w => w.mark).map(w => ['w-' + w.mark, w.color])); /* 캐릭터가 아닌 스티커 */
export const hue = k => MARKS[k] ?? FACES.find(f => f.id === known(k)).color;
export const pic = k => `${base}img/${MARKS[k] ? k + '.svg' : `${known(k)}.${CAST_ART[known(k)] ? 'svg' : 'webp'}`}`;
const own = art => { const n = `r${++uid}_`; return art.replaceAll('§', n); }; /* 같은 그림이 여럿이어도 clip 이 섞이지 않게 */
export const face = key => {
  const k = known(key), a = CAST_ART[k];
  if (a) return `<svg class="rig is-${k}" viewBox="${a.ava}" aria-hidden="true">${a.back}${own(a.art)}</svg>`;
  return `<img src="${esc(pic(k))}" alt="">${CAST_EYES[k] ? `<svg class="rig is-${k}" viewBox="0 0 256 256" aria-hidden="true">${own(CAST_EYES[k])}</svg>` : ''}`;
};
export const tile = (k, cls = '') => `<img class="tile ${cls}" src="${esc(pic(k))}" alt="">`;
export const cast = (k, cls) => `<div class="cast ${cls} ${k}"><svg class="rig is-${k}" viewBox="${CAST_ART[k].box}" aria-hidden="true">${own(CAST_ART[k].art)}</svg></div>`;

const MOST = 10;
const strip = `<div class="strip">${LOCK}<i></i><i></i><i></i></div>`;
const blank = cls => `<div class="f ${cls}"><div class="av"><svg viewBox="0 0 210 700">${I()}</svg></div><span class="sk"></span><span class="sk"></span><span class="sk"></span>${strip}</div>`;
export const card = (s, o = {}) => {
  if (o.blank) return `<div class="idc blank" role="img" aria-label="아직 빈 ID 카드">${blank('')}</div>`;
  const all = s.links.length + (o.next ? 1 : 0), over = all > MOST, room = over ? MOST - 1 - (o.next ? 1 : 0) : MOST;
  const show = over ? o.fresh ? s.links.slice(-room) : s.links.slice(0, room) : s.links;
  const more = over ? `<span class="more">+${s.links.length - show.length}</span>` : '';
  const set = show.map((l, i) => `<span class="set${o.fresh && i === show.length - 1 ? ' new' : ''}">${tile(l.face)}</span>`).join('');
  return `<div class="idc ${o.cls ?? ''}" style="--fc:${hue(s.face)}" role="img" aria-label="${esc(s.nick || '이름 없는')} ID 카드, ${s.staff ? '관리자, ' : ''}연결한 작품 ${s.links.length}개">${blank('rear')}<div class="f"><div class="av">${face(s.face)}</div><div class="nm${s.nick ? '' : ' no'}">${esc(s.nick) || '내 이름'}</div><div class="tg${o.raw ? ' no' : s.staff ? ' by' : ''}">#${o.raw ? '····' : esc(s.tag)}${s.staff ? '<span class="bs">관리자</span>' : ''}</div><div class="slots${all > 4 ? ' many' : all > 3 ? ' n4' : ''}">${o.fresh ? more + set : set + more}${o.next ? `<span class="next">${tile(o.next.face)}</span>` : ''}${'<u></u>'.repeat(Math.max(0, 3 - all))}</div>${strip}</div></div>`;
};
const spot = links => { /* 마지막 스티커의 가운데. 카드가 5도 돌아가 있는 것까지 셈한다 */
  const n = Math.min(links, MOST), [z, g, top, row] = n > 4 ? [28, 4, 76, 5] : n > 3 ? [36, 5, 84, 4] : [48, 6, 78, 3], i = n - 1;
  const x = 140 + z / 2 + (z + g) * (i % row) - 158, y = top + z / 2 + (z + g) * Math.floor(i / row) - 93;
  return `--z:${z};--bx:${(195 + x * .996 + y * .087).toFixed(1)};--by:${(125 - x * .087 + y * .996).toFixed(1)}`;
};
const BITS = [[-96, -70, 200], [-60, -112, -160], [-14, -124, 90], [40, -116, 240], [88, -84, -120], [112, -30, 180], [-118, -18, 140], [-88, 52, -200], [-30, 84, 160], [44, 80, -90], [96, 40, 220], [70, -128, 60]];
export const bits = (n, k) => `<div class="bits" style="${spot(n)}">${BITS.map(([x, y, q], i) => `<i style="--x:${x}px;--y:${y}px;--q:${q}deg;--b:${[hue(k), '#fff', '#0D3E9C'][i % 3]}"></i>`).join('')}${tile(k, 'fly')}</div>`;

const BANDS = [0, 1, 2, 3, 4, 5, 6].map(i => `<i style="--i:${i}"></i>`).join('');
export const stage = on => `<div class="stage"><div class="bg">${BANDS}<u></u></div><div class="on">${on}</div></div>`;
const WORD = [...'THRE3RIC'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
export const hello = s => stage(`<div class="name" role="img" aria-label="THRE3RIC ID">${WORD}</div>${IDG}${cast(s.buddy === 'robot' ? 'goose' : 'robot', 'back')}${cast('duck', 'front')}`);
const THING = {
  web: '<svg class="thing" viewBox="0 0 188 140" aria-hidden="true"><path fill="#0D3E9C" d="M0 22L14 8H174L188 22V134L174 148H14L0 134Z"/><path fill="#fff" d="M0 14L14 0H174L188 14V126L174 140H14L0 126Z"/><path fill="#0B0A16" d="M0 14L14 0H174L188 14V32H0Z"/><path fill="#fff" d="M14 12H24V22H14ZM30 12H40V22H30Z"/><path fill="#1F75FF" d="M72 112L60 100L98 62H74V46H126V98H110V74Z"/></svg>',
  pop: '<svg class="thing" viewBox="0 0 188 140" aria-hidden="true"><path fill="#0B0A16" d="M34 12L46 0H176L188 12V94L176 106H46L34 94Z"/><path fill="#0D3E9C" d="M0 46L12 34H132L144 46V136L132 148H12L0 136Z"/><path fill="#fff" d="M0 38L12 26H132L144 38V128L132 140H12L0 128Z"/><path fill="#1F75FF" d="M62 48H82V92H62ZM62 102H82V120H62Z"/></svg>',
  plug: '<svg class="thing" viewBox="0 0 188 140" aria-hidden="true"><path fill="#0D3E9C" d="M0 98H22V56L34 44H70V126H34L22 114H0ZM188 98H166V56L154 44H118V126H154L166 114H188Z"/><path fill="#fff" d="M0 78H22V48L34 36H70V118H34L22 106V94H0ZM188 78H166V48L154 36H118V118H154L166 106V94H188Z"/><path fill="#FFC91F" d="M70 54H88V66H70ZM70 88H88V100H70Z"/><path fill="#0B0A16" d="M118 52H128V68H118ZM118 86H128V102H118ZM88 0H100L96 24H88ZM66 6L78 2L82 22L76 26ZM112 6L122 10L110 28L104 24Z"/></svg>',
};
const SIDE = { duck: 1, robot: 1 }; /* 몸 전체가 있는 친구만 옆에 선다 */
export const scene = (s, k, shut) => stage(`<svg class="man ${k}" viewBox="0 0 210 700" aria-hidden="true">${I(shut)}</svg>${THING[k]}${SIDE[s.buddy] ? cast(s.buddy, 'side') : ''}`);
export const pal = s => SIDE[s.buddy] ? cast(s.buddy !== s.face ? s.buddy : s.buddy === 'duck' ? 'robot' : 'duck', 'buddy') : '';

let pen; export const ink = () => pen ??= document.createElement('canvas').getContext('2d');
const ROOM = 116;
export const fitName = (el, nick) => {
  const n = nick || '내 이름', pen = ink(); pen.font = "850 100px 'T3 Sans', 'Pretendard Variable', 'Malgun Gothic', sans-serif";
  const z = Math.min(27, ROOM / (pen.measureText(n).width / 100 - [...n].length * .04));
  el.classList.toggle('two', z < 18); el.style.setProperty('--n', Math.max(18, z).toFixed(2));
};
export const fitNames = el => { for (const n of el.querySelectorAll('.idc .nm:not(.no)')) { const t = n.textContent; fitName(n, t); document.fonts.load("850 27px 'T3 Sans'", t).then(() => fitName(n, t), () => {}); } };
