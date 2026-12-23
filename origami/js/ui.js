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

  let timer;
  function toast(text, label, act) {
    const t = $('toast'), home = document.querySelector('dialog[open]') ?? document.body;
    clearTimeout(timer);
    if (t.parentNode !== home) home.append(t);                // 열린 대화 상자 위에도 보이게 한다
    t.replaceChildren(el('span', { textContent: text }), ...(label ? [button(label, () => { if (root.Ori.app?.board.moving()) return; t.hidden = true; act(); })] : []));
    const above = home === document.body && !document.body.classList.contains('hall') ? $('tools').offsetHeight + ($('layers').hidden ? 0 : $('layers').offsetHeight + 8) : home === document.body ? 78 : 74;
    t.style.bottom = `${above + 10}px`; t.hidden = false; timer = setTimeout(() => { t.hidden = true; }, 6000);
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
  const jobs = new Map();
  const eye = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting && jobs.has(e.target)) { eye.unobserve(e.target); const draw = jobs.get(e.target); jobs.delete(e.target); queue.push(() => e.target.replaceChildren(draw())); pump(); } }, { rootMargin: '240px' });
  const queue = []; let busy = false;
  // 인트로가 앞을 가린 동안에는 뒤쪽 그림을 미룬다. 함께 그리면 인트로가 끊긴다
  const veiled = () => document.documentElement.classList.contains('veil');
  root.addEventListener('unveil', () => pump());
  function pump() { if (busy || veiled()) return; busy = true; requestAnimationFrame(() => { busy = false; const end = performance.now() + 9; while (queue.length && performance.now() < end) queue.shift()(); if (queue.length) pump(); }); }
  function lazy(draw, className = 'pic') { const box = el('span', { className }); jobs.set(box, draw); eye.observe(box); return box; }

  // 초성으로도 찾는다: ㄱㅇㅇ → 강아지
  const HEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const heads = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? HEAD[Math.floor(k / 588)] : c; }).join('');
  function finds(name, q) { q = q.replace(/\s+/g, '').toLowerCase(); name = name.replace(/\s+/g, '').toLowerCase(); return !q || name.includes(q) || ([...q].every(c => HEAD.includes(c)) && heads(name).includes(q)); }

  // 받침에 맞는 조사
  const josa = (w, a, b) => { const k = w.charCodeAt(w.length - 1) - 0xac00; return w + (k >= 0 && k < 11172 ? k % 28 ? a : b : `${a}(${b})`); };

  root.Ori.ui = { $, el, button, icon, show, on, toast, dialogs, canSave, save, print, embedded, lazy, veiled, finds, josa };
})(globalThis);
