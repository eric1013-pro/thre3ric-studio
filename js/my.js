// 내 자리: 로그인하면 내 ID 카드, 이어서 하기, 찜한 작품. 로그인하지 않아도 찜한 것이 있으면 나온다.
import { card, esc, useAssets } from './stage.js?v=c9644da7';
import { picks } from './pick.js?v=2f9c9d7e';

const STICKER = { quack: 'duck', dko: 'robot', weather: 'w-weather', canvas: 'w-canvas' }, FACE = { quack: 'duck', weather: 'w-weather', gemflip: 'gem', origami: 'crane', dko: 'robot', canvas: 'w-canvas' };
const src = (assets, k) => `${assets}img/${k}.${k.startsWith('w-') || ['duck', 'goose', 'robot'].includes(k) ? 'svg' : 'webp'}`;
const ago = (t) => { if (!t) return ''; const n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return n < 1 ? '오늘' : n === 1 ? '어제' : n < 31 ? `${n}일 전` : n < 365 ? `${Math.floor(n / 30.4)}달 전` : '오래전'; };
/** 위의 내용이 늘거나 줄어도 보고 있던 자리는 그대로 둔다 */
export const steady = (fn) => { const el = document.querySelector('#works'), y = el.getBoundingClientRect().top; fn(); const d = el.getBoundingClientRect().top - y; if (d && scrollY > innerHeight * .6 && y < innerHeight * .5) scrollBy({ top: d, behavior: 'instant' }); };

export function my({ data, assets, links }) {
  useAssets(assets); const all = () => ({ ...data.works, ...data.soon }), $ = (s) => document.querySelector(s), box = $('#my'); let me = null, list = [], turn = 0; const fill = (e, h) => { if (e.was !== h) { e.was = h; e.innerHTML = h; } };   // 그대로인 것은 다시 쓰지 않는다. 키보드로 고른 자리가 풀리지 않게
  const row = (id, when) => { const w = data.works[id]; return `<li class="card"><div class="f"><img class="tile" src="${src(assets, FACE[id] || 'w-studio')}" alt=""><a class="go" href="${esc(w.play)}"${w.app ? '' : ` data-play="${esc(w.name)}"`}>${esc(w.name)}</a><span class="when">${esc(when)}</span><i class="arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.5L20.5 12L5 21.5Z"/></svg></i></div></li>`; };
  const paint = () => {
    const every = all(), favs = picks.list().filter((id) => every[id]); box.hidden = !me && !favs.length;
    if (me) {
      fill($('#mycard'), card({ nick: me.nick, tag: me.tag || '', face: me.face, links: list.filter((l) => STICKER[l.work]).map((l) => ({ face: STICKER[l.work] })) }, { raw: !me.tag }));
      const mine = list.filter((l) => data.works[l.work]?.play).slice(0, 3);
      $('#h-next').textContent = mine.length ? '이어서 하기' : '이런 작품부터 해 봐요'; fill($('#next'), (mine.length ? mine.map((l) => row(l.work, ago(l.lastAt))) : data.first.map((id) => row(id, ''))).join(''));
    }
    $('#nofav').hidden = !!favs.length;
    fill($('#favs'), favs.map((id) => { const w = every[id], pic = !w.img && $(`:is(#done, .teasers) [data-pic="${id}"]`); return `<li class="card"><div class="f"><span class="pic" style="--c:${w.color};--at:${w.at || '50% 50%'}">${w.img ? `<img${w.fit ? ' class="whole"' : ''} src="${esc(w.img)}" alt="">` : pic?.innerHTML.replace('veil play', 'veil') || ''}</span><a class="go" href="${esc(w.to)}">${esc(w.name)}</a></div></li>`; }).join(''));
  };
  picks.onChange(() => steady(paint)); steady(paint);
  return {
    /** 찜할 수 있는 작품이 늘거나 그림이 도착했다 */
    paint: () => steady(paint),
    /** 마지막에 하던 작품을 돌려준다 */
    async set(who) { const my = ++turn; if (me?.uid !== who?.uid) list = []; me = who; steady(paint); if (!who) return ''; const l = await links(); if (my !== turn) return ''; list = l; steady(paint); return list.find((x) => data.works[x.work]?.play)?.work || ''; },
  };
}
