// 상영관: 작품이 화면을 가득 채우고, 로고의 세 줄처럼 비스듬한 띠가 지나가며 다음 작품으로 바뀐다.
// 아래 이름을 누르거나, 좌우 화살표, 휴대폰에서는 옆으로 밀어 넘긴다. 화면 밖이거나 다른 창을 보거나 창이 열려 있으면 쉰다
import { $, all, calm, headline, motion, wake } from './kit.js?v=81c21573';
const T = 7500, TILT = Math.tan(14 * Math.PI / 180), ease = (x) => 1 - (1 - x) ** 4;

export function reel(box) {
  const views = $('.views', box), says = $('.says', box), strip = $('.strip ol', box), hold = $('.hold', box); let vs, ss, bs, at = 0, turn = 0, raf = 0, timer = 0, left = T, since = 0, stopped = calm, quiet = false, over = false, seen = true, begun = false, mine = '', touched = false, later = 0;
  const read = () => { vs = all('.v', views); ss = all('.say', says); bs = all('button', strip); }; read();
  const show = () => { const held = ss.find((s, j) => j !== at && s.contains(document.activeElement)); ss.forEach((s, j) => { s.classList.toggle('on', j === at); s.inert = j !== at; }); bs.forEach((b, j) => (j === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); box.classList.toggle('ink', 'ink' in vs[at].dataset); headline(); if (held) ($('a, button', ss[at]) || bs[at]).focus({ preventScroll: true }); };   // 키보드로 누르던 버튼이 사라지면 다음 작품의 버튼으로 옮긴다
  /** 띠가 가는 쪽에서 들어온다. 기울기는 로고의 E 와 같다(14도) */
  const wipe = (v, dir, done) => {
    const W = box.clientWidth, H = box.clientHeight || 1, h = H / 3, rise = W * TILT, n = Math.ceil((H + rise) / h), D = 950, t0 = performance.now();
    const step = (t) => { let d = '', end = true; for (let i = 0; i < n; i++) { const p = Math.max(0, Math.min(1, (t - t0 - i * 70) / Math.max(260, D - n * 45))); if (p < 1) end = false; if (!p) continue; const e = ease(p), x0 = dir > 0 ? W * (1 - e) : 0, x1 = dir > 0 ? W : W * e, y = (x) => i * h - x * TILT; d += `M${x0} ${y(x0) - .6}L${x1} ${y(x1) - .6}V${y(x1) + h + .6}L${x0} ${y(x0) + h + .6}Z`; }
      v.style.clipPath = d ? `path('${d}')` : 'inset(0 0 100% 0)'; if (!end) raf = requestAnimationFrame(step); else { v.style.clipPath = ''; done(); } };
    v.style.clipPath = 'inset(0 0 100% 0)'; raf = requestAnimationFrame(step);
  };
  const go = async (i, dir = i > at ? 1 : -1) => {
    i = (i + vs.length) % vs.length; const my = ++turn; if (i === at) return; const v = vs[i]; wake(v);
    try { await Promise.race([$('img', v)?.decode(), new Promise((r) => setTimeout(r, 900))]); } catch { /* 그림을 못 받아도 넘어간다 */ } if (my !== turn || !v.isConnected) return;
    const old = vs[at]; cancelAnimationFrame(raf); vs.forEach((x) => { x.classList.remove('was', 'on'); x.style.clipPath = ''; }); old.classList.add('was'); box.classList.add('moved'); v.classList.add('on'); at = vs.indexOf(v); show();
    const veil = $('.veil', v); if (veil) { veil.classList.remove('play'); void veil.offsetWidth; veil.classList.add('play'); }
    calm || quiet || document.hidden ? old.classList.remove('was') : wipe(v, dir, () => old.classList.remove('was')); left = T; tick(); wake(vs[(at + 1) % vs.length]);
  };
  const tick = () => { clearTimeout(timer); const y = begun && !stopped && !quiet && !over && seen && !document.hidden && !$('dialog[open]'); box.classList.toggle('run', !stopped && !quiet); box.classList.toggle('rest', !y); since = 0; if (y) { since = performance.now(); timer = setTimeout(() => go(at + 1, 1), left); } };
  const rest = () => { if (since) left = Math.max(600, left - (performance.now() - since)); tick(); };
  const pick = (i, dir) => { touched = true; go(i, dir); }, own = () => { const i = vs.findIndex((v) => v.dataset.id === mine); if (i > 0 && begun && !touched && !at) { touched = true; go(i, 1); } };
  strip.addEventListener('click', (e) => { const i = bs.indexOf(e.target.closest('button')); if (i >= 0) pick(i); }); strip.addEventListener('pointerover', (e) => { const i = bs.indexOf(e.target.closest('button')); if (i >= 0) wake(vs[i]); });
  // '움직임 멈추기'를 켜 두었으면 여기서도 멈춰 있다. 누르면 함께 풀린다
  const say = () => hold.setAttribute('aria-pressed', stopped || quiet); hold.hidden = calm; hold.addEventListener('click', () => { touched = true; if (quiet) { stopped = false; motion.set(false); } else stopped = !stopped; say(); left = T; tick(); }); say(); box.style.setProperty('--t', `${T}ms`);
  box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { over = true; rest(); } }); box.addEventListener('focusout', () => { if (over) { over = false; rest(); } });
  // 찾기나 플레이 창이 열리면 쉰다
  document.addEventListener('click', () => setTimeout(rest, 30)); document.addEventListener('close', () => setTimeout(rest, 30), true); addEventListener('keydown', () => setTimeout(rest, 30)); document.addEventListener('visibilitychange', rest);
  new IntersectionObserver((es) => { const y = es.at(-1).isIntersecting; if (y !== seen) { seen = y; rest(); } }, { threshold: .3 }).observe(box);
  addEventListener('keydown', (e) => { if (!seen || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, dialog, [role=slider]')) return; if (e.key === 'ArrowRight') pick(at + 1, 1); if (e.key === 'ArrowLeft') pick(at - 1, -1); });
  let x = null, y = 0; box.addEventListener('pointerdown', (e) => { x = e.pointerType === 'touch' ? e.clientX : null; y = e.clientY; }); box.addEventListener('pointerup', (e) => { if (x === null) return; const m = e.clientX - x; if (Math.abs(m) > 48 && Math.abs(m) > Math.abs(e.clientY - y)) pick(at + (m < 0 ? 1 : -1), m < 0 ? 1 : -1); x = null; });
  motion.on((off) => { quiet = off; say(); rest(); }); show();
  return {
    begin() { begun = true; left = T; tick(); setTimeout(() => wake(vs[1]), 300); setTimeout(own, calm || quiet ? 0 : 900); },
    /** 마지막에 하던 작품. 표시를 붙이고, 아직 아무것도 고르지 않았으면 그 작품부터 보인다 */
    last(id) { mine = id; for (const s of ss) { const e = $('[data-again]', s); if (e) e.hidden = s.dataset.id !== id; } own(); },
    /** 관리 화면에서 연 작품을 끼워 넣는다 */
    put(v, s, li, n) { const now = vs[at]; views.insertBefore(v, vs[n] || null); says.insertBefore(s, ss[n] || null); strip.insertBefore(li, strip.children[n] || null); read(); at = vs.indexOf(now); show(); tick(); },
    drop(v) { const i = vs.indexOf(v); if (i < 0) return; if (i === at) { go(at + 1, 1).then(() => this.drop(v)); return; } const now = vs[at]; v.remove(); ss[i].remove(); bs[i].closest('li').remove(); read(); at = vs.indexOf(now); show(); },
    /** 지금 보고 있지 않을 때 바꾼다 */
    away(v, f) { clearInterval(later); if (vs[at] !== v || !seen) return f(); later = setInterval(() => { if (vs[at] !== v || !seen) { clearInterval(later); f(); } }, 400); },   // 기다리는 일은 마지막 것 하나뿐이다
  };
}
