// 모든 페이지가 쓰는 기능: 머리줄, 빠른 찾기(/ 나 Ctrl+K), 제자리 플레이, 보이는 영상만 돌리기, 끌어서 장면 넘기기, 크게 보기, 휴대폰 메뉴, 움직임 멈추기
import { picks } from './pick.js?v=2f9c9d7e';
export const $ = (s, e = document) => e.querySelector(s), all = (s, e = document) => [...e.querySelectorAll(s)], root = document.documentElement, UP = root.dataset.up || '';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 861px)'), lean = navigator.connection?.saveData;
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }, esc = (s) => String(s ?? '').replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`, X = line('M5 5L19 19M19 5L5 19'), FIND = line('M10.5 3.5h0a7 7 0 1 1 0 14a7 7 0 0 1 0-14ZM15.8 15.8L21 21');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };

// ── 움직임 멈추기 ── 맨 아래 글이나 화면 속 멈춤 단추로 저절로 도는 것을 모두 멈춘다. 다른 페이지에서도 그대로다
const KEY = 'thre3ric-still', still = new Set(); let off = store(KEY) === '1';
export const motion = { get off() { return off || calm; }, /** 바뀔 때마다 부른다. 처음에도 한 번 */ on(f) { still.add(f); f(this.off); }, set(y) { off = y; store(KEY, y ? '1' : ''); told(); } };
const told = () => { all('[data-calm]').forEach((b) => { b.setAttribute('aria-pressed', off); b.classList.toggle('off', off); }); root.classList.toggle('still', off); still.forEach((f) => f(motion.off)); };
if (calm) all('[data-calm]').forEach((b) => { b.hidden = true; }); else { document.addEventListener('click', (e) => { if (e.target.closest?.('[data-calm]')) motion.set(!off); }); }

// ── 머리줄 ── 첫 화면의 그림 위에서는 비치고, 지나가면 바탕이 깔린다. 밝은 그림 위에서는 먹색
const bar = $('.top-bar'); export const headline = () => { const first = $('[data-first]'), clear = all('[data-clear]').some((e) => { const r = e.getBoundingClientRect(); return r.top <= 8 && r.bottom > 80; }), y = !clear && scrollY > (first ? Math.max(60, first.offsetHeight - innerHeight * .5) : 8); bar.classList.toggle('solid', y); bar.classList.toggle('ink', !y && !clear && !!$('[data-first].ink')); bar.classList.toggle('mono', clear || (!y && !!$('[data-first].ground'))); };
addEventListener('scroll', headline, { passive: true }); addEventListener('resize', headline); headline();

// ── 누름 ── 톡 치면 :active 가 너무 짧아 보이지 않는다. 적어도 0.11초는 눌러 둔다
{
  const down = new Set(), of = (e) => e.target.closest?.('.btn, .pickit, .chip, .calm, .wake, .rest, .card a.go, .stair, .cart, .stp, .set button'), lift = () => { for (const b of down) setTimeout(() => delete b.dataset.press, Math.max(0, 110 - performance.now() + b.downAt)); down.clear(); };
  document.addEventListener('touchstart', () => {}, { passive: true }); document.addEventListener('pointerdown', (e) => { const b = e.button ? null : of(e); if (b) { b.dataset.press = ''; b.downAt = performance.now(); down.add(b); } }); for (const t of ['pointerup', 'pointercancel', 'dragstart']) document.addEventListener(t, lift);
}

// ── 빠른 찾기 ── 작품, 실험, 소식, 페이지를 한 칸에서 찾는다. 위아래로 고르고 Enter 로 연다
let index = null; const fetchIndex = () => (index ??= fetch(root.dataset.index).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).catch(() => { index = null; return null; }));
{
  let d, input, hits, at = 0, data = { works: [], news: [], pages: [] }, how = 'wait', born = 0; const flat = (s) => s.toLowerCase().replace(/\s/g, ''), has = (q, ...t) => t.some((x) => flat(x || '').includes(q)), url = (to) => esc(/^https?:/.test(to) ? to : UP + to);
  const mark = (move = true) => { const a = all('a', hits); a.forEach((x, i) => { x.id = `hit-${i}`; x.setAttribute('aria-selected', i === at); }); if (a[at]) { input.setAttribute('aria-activedescendant', `hit-${at}`); if (move) a[at].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant'); };
  const draw = () => {
    const q = flat(input.value), works = data.works.filter((x) => !q || has(q, x.name, x.ko, x.kind, x.state, x.tab, x.text)).sort((a, b) => (q ? has(q, b.name, b.ko) - has(q, a.name, a.ko) : 0)), news = data.news.filter((x) => q && has(q, x.t)).slice(0, 4), pages = data.pages.filter((x) => !q || has(q, x.t));
    const sec = (t, l) => (l.length ? `<div role="group" aria-label="${t}"><h3 aria-hidden="true">${t}</h3><ul role="presentation">${l.join('')}</ul></div>` : ''), slim = (x, r = '') => `<li role="presentation"><a class="slim" role="option" href="${url(x.to)}">${esc(x.t)}<small>${r}</small></a></li>`, row = (x) => `<li role="presentation"><a role="option" href="${url(x.to)}"><span class="th" style="--c1:${x.color};--at:${x.at}">${x.pic ? `<img src="${esc(UP + x.pic)}" alt="" loading="lazy"${x.fit ? ' style="object-fit:contain;padding:8px"' : ''}>` : ''}</span><b>${esc(x.name)}</b><small>${esc(x.kind)}</small></a></li>`, mine = q ? [] : works.filter((x) => picks.has(x.id));
    hits.innerHTML = sec('찜한 작품', mine.map(row)) + sec('작품', works.filter((x) => !mine.includes(x)).map(row)) + sec('소식', news.map((x) => slim(x, `${+x.d.slice(5, 7)}월 ${+x.d.slice(8)}일`))) + sec('페이지', pages.map((x) => slim(x))) || `<p class="none">${{ wait: '목록을 받는 중입니다.', lost: '목록을 받지 못했습니다. <button type="button" class="lnk" data-again>다시 받기</button>' }[how] || '찾는 말이 들어간 것이 없습니다.'}</p>`; at = 0; mark();
  };
  const get = async () => { how = 'wait'; draw(); const x = await fetchIndex(); how = x ? 'here' : 'lost'; if (x) data = x; draw(); };
  const open = async () => {
    if (!d) {
      d = document.body.appendChild(el(`<dialog class="finder" aria-label="찾기"><div class="box"><div class="ask">${FIND}<input type="text" placeholder="작품이나 소식 찾기" aria-label="작품이나 소식 찾기" autocomplete="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="true" aria-controls="hits"><button class="x" type="button" aria-label="닫기">${X}</button></div><div class="hits" id="hits" role="listbox" aria-label="찾은 것"></div></div></dialog>`)); input = $('input', d); hits = $('.hits', d);
      input.addEventListener('input', draw); d.addEventListener('click', (e) => { if ((e.target === d && performance.now() - born > 350) || e.target.closest('.x, .hits a')) d.close(); if (e.target.closest('[data-again]')) { input.focus(); get(); } });   // 두 번 빠르게 눌렀을 때 둘째가 막 열린 창을 닫지 않게
      hits.addEventListener('pointermove', (e) => { const i = all('a', hits).indexOf(e.target.closest('a')); if (i >= 0 && i !== at) { at = i; mark(false); } });
      input.addEventListener('keydown', (e) => { const n = all('a', hits).length; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : n - 1)) % (n || 1); mark(); } if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); all('a', hits)[at]?.click(); } });
    }
    if (d.open || $('dialog[open]')) return; input.value = ''; draw(); born = performance.now(); d.showModal(); input.focus(); if (how !== 'here') get();
  };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-find]')) open(); }); $('[data-find]')?.addEventListener('pointerenter', fetchIndex, { once: true });
  addEventListener('keydown', (e) => { if ((e.key === '/' && !e.target.closest?.('input, textarea, select, [contenteditable]')) || (e.key?.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); open(); } });
}

// ── 제자리 플레이 ── 페이지를 떠나지 않고 연다. 닫으면 보던 자리 그대로다. <a data-play="이름" href>
{
  let d; const shut = () => { $('iframe', d)?.remove(); if (d.open) d.close(); root.style.overflow = ''; all('video[data-big]').forEach(roll); };
  const play = (name, href) => {
    if (!d) { d = document.body.appendChild(el(`<dialog class="player"><header><b></b><a class="own" target="_blank" rel="noopener">새 창으로</a><button type="button" class="full">전체 화면</button><button type="button" class="x" aria-label="닫기">${X}</button></header><div class="stage" tabindex="-1"><p class="wait">여는 중입니다</p></div></dialog>`)); $('.x', d).addEventListener('click', shut); d.addEventListener('close', shut); $('.own', d).addEventListener('click', () => setTimeout(shut)); $('.full', d).addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : $('.stage', d).requestFullscreen?.().catch(() => {}); }); if (!document.fullscreenEnabled) $('.full', d).hidden = true; }
    $('b', d).textContent = name; d.setAttribute('aria-label', name); $('.own', d).href = href; const f = Object.assign(document.createElement('iframe'), { src: href, title: name, allow: 'autoplay; fullscreen; gamepad; clipboard-write' }); f.style.visibility = 'hidden'; $('.stage', d).append(f); root.style.overflow = 'hidden'; d.showModal(); $('.stage', d).focus(); all('video[data-big]').forEach(roll);   // 초점을 화면에 둔다. Enter 를 길게 눌러도 '새 창으로'가 눌리지 않는다
     f.addEventListener('load', () => { f.style.visibility = ''; f.focus(); });
  };
  // 다른 사이트를 안에 띄울 수 없는 곳(비공개 페이지)에서는 새 창으로 연다
  const inside = /^(localhost|127\.0\.0\.1|eric1013-pro\.github\.io)$/.test(location.hostname);
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a[data-play]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; if (!inside) { a.target = '_blank'; a.rel = 'noopener'; return; } e.preventDefault(); play(a.dataset.play, a.href); });
}

// ── 영상 ── 보이는 것만 소리 없이 돈다. <video data-big data-small>. data-off 가 있으면 쉬는 것
const seen = new WeakSet(); const roll = (v) => { if (motion.off || lean || !seen.has(v) || 'off' in v.dataset || v.closest('.busy') || document.hidden || $('dialog.player[open]')) return v.pause(); if (!v.src) { v.src = innerWidth < 700 && v.dataset.small ? v.dataset.small : v.dataset.big; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); } v.play().catch(() => {}); };
const watch = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: y }) => { y ? seen.add(v) : seen.delete(v); roll(v); }), { threshold: .2 }); export const films = (r = document) => all('video[data-big]', r).forEach((v) => watch.observe(v)); export { roll }; films(); const again = () => all('video[data-big]').forEach(roll); motion.on(again); document.addEventListener('visibilitychange', again);

// ── 끌어서 장면 넘기기 ── 뽑아 둔 장면들을 캔버스에 그린다. 손을 놓으면 살짝 더 가다 멈춘다
export function scrub(box, { base, n, start = 0, onmove, blend = true }) {
  const c = $('canvas', box), g = c.getContext('2d'), im = []; let at = start, to = start, raf = 0, from = null;
  const load = (i) => (im[i] ||= Object.assign(new Image(), { src: `${base}${String(i).padStart(2, '0')}.webp`, onload() { if (Math.abs(i - at) < 1.01) paint(); }, onerror() { setTimeout(() => { im[i] = null; }, 1500); } })), ok = (i) => (load(i).naturalWidth ? im[i] : null), cap = (v) => Math.max(0, Math.min(n - 1, v));
  const put = (p, al) => { const W = c.width, H = c.height, s = Math.max(W / p.naturalWidth, H / p.naturalHeight); g.globalAlpha = al; g.drawImage(p, (W - p.naturalWidth * s) / 2, (H - p.naturalHeight * s) / 2, p.naturalWidth * s, p.naturalHeight * s); };
  // 두 장면 사이는 겹쳐 그려서 칸이 튀지 않는다
  const paint = () => { const i = blend ? Math.floor(at) : Math.round(at), f = blend ? at - i : 0, p = ok(i), q = f > .02 && i + 1 < n ? ok(i + 1) : null; if (p) put(p, 1); if (q) put(q, p ? f : 1); g.globalAlpha = 1; onmove?.(at / (n - 1)); };
  const tick = () => { raf = 0; const d = to - at; at += d * .16; if (Math.abs(d) < .03) at = to; paint(); if (at !== to) raf = requestAnimationFrame(tick); }, go = (v) => { to = cap(v); if (calm) { at = to = Math.round(to); paint(); } else raf ||= requestAnimationFrame(tick); };
  const fit = () => { const r = box.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); if (!r.width) return; c.width = Math.round(Math.min(1920, r.width * k)); c.height = Math.round(c.width * r.height / r.width); paint(); }; new ResizeObserver(fit).observe(box);
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); if (!lean) [...Array(n).keys()].sort((x, y) => (x % 6 > 0) - (y % 6 > 0) || Math.abs(x - start) - Math.abs(y - start)).forEach((i, j) => setTimeout(() => load(i), j * 14)); } }, { rootMargin: '300px' }).observe(box);
  box.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a, button')) return; from = [e.clientX, to]; }); box.addEventListener('pointermove', (e) => { if (!from) return; if (!e.buttons) return let_go(); if (!box.classList.contains('held')) { if (Math.abs(e.clientX - from[0]) < 8) return; from = [e.clientX, at]; try { box.setPointerCapture(e.pointerId); } catch { } box.classList.add('held', 'used'); } go(from[1] + (e.clientX - from[0]) / box.clientWidth * n * 1.15); }); const let_go = () => { if (!from) return; from = null; if (box.classList.contains('held')) { box.classList.remove('held'); go(Math.round(to)); } }; for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, let_go);
  box.addEventListener('keydown', (e) => { const k = { ArrowRight: 2, ArrowLeft: -2, Home: -n, End: n }[e.key]; if (k) { e.preventDefault(); box.classList.add('used'); go(Math.round(to) + k); } });
  return { go, jump(v) { at = to = cap(v); paint(); }, get at() { return at; }, get ready() { return !!im[Math.round(at)]?.naturalWidth; }, n };
}
// 지나가는 동안 저절로 움직이고, 한 번 만지면 그때부터는 손만 따른다
all('[data-scrub]:not([data-own])').forEach((b) => {
  const s = scrub(b, { base: b.dataset.scrub, n: +b.dataset.n, start: +b.dataset.start, blend: !b.dataset.scrub.includes('origami'), onmove: (v) => b.setAttribute('aria-valuenow', Math.round(v * 100)) }); let q = 0;
  const f = () => { q = 0; if (b.classList.contains('used') || motion.off) return; const r = b.getBoundingClientRect(); if (r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return; s.go(Math.round(Math.max(0, Math.min(1, (innerHeight * .72 - r.top) / (r.height + innerHeight * .1))) * (s.n - 1))); }; addEventListener('scroll', () => { q ||= requestAnimationFrame(f); }, { passive: true }); f();
});

// ── 장면 크게 보기 ── <button data-view="그림" data-say="글">
{
  const list = all('[data-view]'); let d, at = 0, born = 0;
  const show = (i, dir = 0) => { at = (i + list.length) % list.length; const b = list[at]; $('.im', d).innerHTML = ''; const im = Object.assign(new Image(), { src: b.dataset.view, alt: $('img', b)?.alt || '' }); im.style.setProperty('--d', `${dir * 40}px`); $('.im', d).append(im); $('p', d).innerHTML = `${esc(b.dataset.say)}<span>${at + 1} / ${list.length}</span>`; };
  const make = () => {
    const ar = (p, t, c) => `<button type="button" class="${c}" aria-label="${t}">${line(p)}</button>`; d = document.body.appendChild(el(`<dialog class="viewer" aria-label="장면 크게 보기"><div class="im"></div><footer><p aria-live="polite"></p>${ar('M19 12H4M10.5 5.5L4 12L10.5 18.5', '앞 장면', 'pv')}${ar('M4 12H19M12.5 5.5L19 12L12.5 18.5', '다음 장면', 'nx')}${ar('M5 5L19 19M19 5L5 19', '닫기', 'x')}</footer></dialog>`));
    d.addEventListener('click', (e) => { if (e.target.closest('.pv')) show(at - 1, -1); else if (e.target.closest('.nx')) show(at + 1, 1); else if (e.target.closest('.x') || (e.target.matches('.im') && performance.now() - born > 350)) d.close(); }); d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1, 1); if (e.key === 'ArrowLeft') show(at - 1, -1); }); d.addEventListener('close', () => list[at].focus({ preventScroll: true }));
    let x = null, y = 0; d.addEventListener('pointerdown', (e) => { x = e.pointerType === 'touch' ? e.clientX : null; y = e.clientY; }); d.addEventListener('pointercancel', () => { x = null; }); d.addEventListener('pointerup', (e) => { if (x === null) return; const m = e.clientX - x; x = null; if (Math.abs(m) > 50 && Math.abs(m) > Math.abs(e.clientY - y)) show(at + (m < 0 ? 1 : -1), m < 0 ? 1 : -1); });
  };
  list.forEach((b, i) => b.addEventListener('click', () => { if (!d) make(); show(i); born = performance.now(); d.showModal(); }));
}

// ── 휴대폰 메뉴 ──
$('[data-menu]')?.addEventListener('click', () => {
  let d = $('dialog.menu'); if (!d) { const a = (x) => `<a href="${esc(x.getAttribute('href'))}"${x.hasAttribute('aria-current') ? ' aria-current="page"' : ''}>${esc(x.textContent)}</a>`; d = document.body.appendChild(el(`<dialog class="menu" aria-label="메뉴"><button type="button" class="x" aria-label="닫기">${X}</button><nav class="m" aria-label="주 메뉴">${all('.top-bar nav a').map(a).join('')}</nav><nav class="s" aria-label="더 보기">${all('.foot [data-more] a').map(a).join('')}</nav></dialog>`)); d.addEventListener('click', (e) => { if (e.target.closest('a, .x')) d.close(); }); wide.addEventListener('change', () => { if (d.open) d.close(); }); } d.showModal();
});

/** 페이지를 연 뒤 사용자가 스스로 움직였는지. 늦게 온 내용이 읽던 자리를 끌어가지 않게 묻는다 */
let gone = false; for (const t of ['wheel', 'touchmove', 'keydown']) addEventListener(t, () => { gone = true; }, { once: true, passive: true }); export const went = () => gone;

/** 미뤄 둔 그림을 받는다 */
export const wake = (r) => all('img[data-src], [data-srcset]', r).forEach((i) => { if (i.dataset.srcset) { i.srcset = i.dataset.srcset; i.removeAttribute('data-srcset'); } if (i.dataset.src) { i.src = i.dataset.src; i.removeAttribute('data-src'); } });
// ── 옆으로 넘기는 줄 ── <section data-rail> 안의 화살표가 그 안의 .rail 을 넘긴다
all('[data-rail]').forEach((r) => { const s = $('.rail', r), bs = all('[data-by]', r), set = () => { bs[0].disabled = s.scrollLeft < 8; bs[1].disabled = s.scrollLeft > s.scrollWidth - s.clientWidth - 8; $('.ar', r).hidden = s.scrollWidth < s.clientWidth + 8; }; bs.forEach((b) => b.addEventListener('click', () => s.scrollBy({ left: b.dataset.by * s.clientWidth * .72, behavior: calm ? 'auto' : 'smooth' }))); s.addEventListener('scroll', set, { passive: true }); new ResizeObserver(set).observe(s); set(); });
told();
