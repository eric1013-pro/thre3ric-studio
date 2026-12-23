// 화면 곳곳에서 함께 쓰는 작은 도구: 요소 만들기, 알림, 대화 상자, 파일 저장
(root => {
  const $ = id => document.getElementById(id);
  const embedded = root.self !== root.top;
  let saver = null;

  // el('button', { type: 'button', 'aria-pressed': true, onclick }, ...자식)
  function el(tag, props = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k.includes('-') || k === 'role' ? e.setAttribute(k, v) : k === 'data' ? Object.assign(e.dataset, v) : e[k] = v;
    e.append(...kids.filter(k => k != null));
    return e;
  }
  const button = (text, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, text);
  const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.setAttribute('aria-hidden', 'true'); s.append(u); return s; };
  const show = (id, on) => { $(id).hidden = !on; };
  const on = (id, f) => { $(id).onclick = f; };

  // 알림. 단추는 toast('글', '이름', 할 일) 하나이거나 toast('글', [['이름', 할 일], …]) 여럿이다
  // 단추 위에서 시작해 그 자리에서 끝난 것만 누른 것으로 본다. 종이를 끌던 손이 알림의 단추를 스쳐도 다른 화면이 열리지 않는다
  function tapped(b, act) {
    let from = null, still = false;
    b.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; still = false; });
    b.addEventListener('pointerup', e => { still = !!from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 12; from = null; });
    b.onclick = e => { const ok = still || !e.detail; still = false; if (ok) act(e); };      // detail이 0이면 키보드로 누른 것이다
    return b;
  }
  let timer;
  function toast(text, label, act) {
    const t = $('toast'), home = document.querySelector('dialog[open]') ?? document.body, acts = Array.isArray(label) ? label : label ? [[label, act]] : [];
    clearTimeout(timer);
    if (t.parentNode !== home) home.append(t);                // 열린 대화 상자 위에도 보이게 한다
    t.replaceChildren(el('span', { textContent: text }), ...acts.map(([name, act]) => tapped(button(name), () => { if (root.Ori.app?.board.moving()) return; t.hidden = true; act(); })));
    const above = home === document.body && !document.body.classList.contains('hall') ? $('tools').offsetHeight + ($('layers').hidden ? 0 : $('layers').offsetHeight + 8) : home === document.body ? 78 : 74;
    t.style.top = ''; t.style.bottom = `${above + 10}px`; t.hidden = false;
    // 접을 곳을 가리면 책상 위쪽으로 비킨다
    const r = t.getBoundingClientRect(), spots = home === document.body ? root.Ori.app?.spots() ?? [] : [];
    if (spots.some(([x, y]) => x > r.left - 30 && x < r.right + 30 && y > r.top - 30)) Object.assign(t.style, { bottom: 'auto', top: `${$('desk').getBoundingClientRect().top + 10}px` });
    timer = setTimeout(() => { t.hidden = true; }, 6000);
  }

  // ── 다른 파일이 단추를 더하는 곳. 쓰는 법은 app.js 맨 위에 있다
  const extra = [];
  const refresh = () => { for (const { b, when } of extra) b.hidden = !!when && !when(); tidy(); };
  // 더보기의 갈래. 새 줄은 group으로 정하고, 적지 않으면 여기 적힌 곳이나 '만들기'에 들어간다. 보일 줄이 없는 갈래는 제목도 숨는다
  const GROUP = { 'm-practice': 'learn', 'm-recall': 'learn', 'm-order': 'learn', 'm-sheet': 'play', 'm-tree': 'make', 'm-loose': 'make', 'm-studio': 'make', 'm-movie': 'send' };
  const tidy = () => { for (const s of $('menu').querySelectorAll('section')) s.hidden = ![...s.children].some(c => c.tagName !== 'H3' && !c.hidden); };
  function extend(home, b, when, before = null) { home.insertBefore(b, before); extra.push({ b, when }); b.hidden = !!when && !when(); return b; }
  const side = { add: ({ id, icon: pic, label, when, onclick }) => extend($('side'), el('button', { type: 'button', id, className: 'disc', title: label, 'aria-label': label, onclick }, icon(pic)), when), refresh };
  const menu = { add({ id, icon: pic = 'star', label, when, onclick, group = GROUP[id] ?? 'make', before }) {
    const home = $('menu').querySelector(`[data-group="${group}"]`), next = before && $(before), b = extend(home, el('button', { type: 'button', id, onclick }, icon(pic), label), when, next?.parentNode === home ? next : null); tidy(); return b;
  }, refresh };
  function addIcon(id, path) {
    if ($('i-' + id)) return;
    const make = (tag, props) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); return e; };
    const s = make('symbol', { id: 'i-' + id, viewBox: '0 0 24 24' }); s.append(make('path', { d: path })); document.querySelector('svg defs').append(s);
  }

  // 대화 상자: 바깥을 누르거나 닫기를 누르면 닫힌다
  function dialogs() {
    for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => b.closest('dialog').close());
    for (const d of document.querySelectorAll('dialog')) {
      let from = null;
      d.addEventListener('pointerdown', e => { from = e.target; });
      d.addEventListener('click', e => { if (e.target === d && from === d) d.close(); });
    }
  }

  // 그림이나 파일 내려받기. 페이지 안에 끼워진 곳에서는 저장 기능을 받아야 쓸 수 있다
  root.claude?.use?.('downloads').then(d => { if (d) saver = f => d.save(f); }).catch(() => {});
  const canSave = () => !embedded || !!saver;
  async function save(data, filename) {
    if (!canSave()) { toast('이 화면에서는 파일로 저장할 수 없어요.'); return false; }
    try {
      if (saver) { await saver({ filename, data }); return true; }
      const a = el('a', { href: URL.createObjectURL(data), download: filename });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
    } catch { toast('저장하지 않았어요.'); return false; }
  }
  async function print(...nodes) { $('printout').replaceChildren(...nodes); await Promise.all(nodes.map(n => n.decode?.().catch(() => {}))); root.print(); }

  // 눈에 들어올 때 그리는 그림. 도안이 많아도 처음에 멈추지 않는다
  const jobs = new WeakMap();                                // 그리기 전에 화면에서 빠진 것은 저절로 잊는다
  const eye = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting && jobs.has(e.target)) { eye.unobserve(e.target); const draw = jobs.get(e.target); jobs.delete(e.target); queue.push(() => e.target.replaceChildren(draw())); pump(); } }, { rootMargin: '240px' });
  const queue = []; let busy = false;
  // 인트로가 앞을 가린 동안에는 뒤쪽 그림을 미룬다. 함께 그리면 인트로가 끊긴다
  const veiled = () => document.documentElement.classList.contains('veil');
  root.addEventListener('unveil', () => pump());
  function pump() { if (busy || veiled()) return; busy = true; requestAnimationFrame(() => { busy = false; const end = performance.now() + 9; try { while (queue.length && performance.now() < end) queue.shift()(); } finally { if (queue.length) pump(); } }); }
  function lazy(draw, className = 'pic') { const box = el('span', { className }); jobs.set(box, draw); eye.observe(box); return box; }

  // 초성으로도 찾는다: ㄱㅇㅇ → 강아지
  const HEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const heads = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? HEAD[Math.floor(k / 588)] : c; }).join('');
  function finds(name, q) { q = q.replace(/\s+/g, '').toLowerCase(); name = name.replace(/\s+/g, '').toLowerCase(); return !q || name.includes(q) || ([...q].every(c => HEAD.includes(c)) && heads(name).includes(q)); }

  // 받침에 맞는 조사
  const josa = (w, a, b) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return w + (k >= 0 && k < 11172 ? k % 28 ? a : b : `${a}(${b})`); };

  root.Ori.ui = { $, el, button, icon, show, on, toast, dialogs, canSave, save, print, embedded, lazy, veiled, finds, josa, side, menu, addIcon };
})(globalThis);
