// LAB 의 입구: 파란 바탕에 난 E 가 창문이다. 스크롤하면 창문이 커지며 서울로 들어가고, 들어간 다음에는 끌어서 하루를 넘긴다.
// 아래의 이름에 손을 올리면 뒤의 화면이 그 실험으로 바뀐다. 휴대폰에서는 한 번 누르면 바뀌고, 한 번 더 누르면 들어간다
import { $, all, calm, lean, motion, roll, scrub, wide } from './kit.js?v=81c21573';
const E = [[0, 134.64], [540, 0], [540, 210], [183.6, 298.86], [183.6, 338.86], [506, 258.48], [378, 488.39], [183.6, 536.86], [183.6, 576.86], [540, 488], [540, 700], [0, 834.64]], FX = 92, FY = 470;

export function door(box) {
  const pin = $('.pin', box), sc = $('.scrub', box), v = $('video', sc), veil = $('.cover', box), path = $('path', veil), hi = $('.hi', box), inn = $('.inn', box), fits = all('.fit', box), names = all('a[data-lab]', box);
  const s = scrub(sc, { base: sc.dataset.scrub, n: +sc.dataset.n, onmove: (x) => sc.setAttribute('aria-valuenow', Math.round(x * 100)) }), last = s.n - 1; let f0 = 0, inside = false;
  let now = 0, ask1 = 0; const live = (n = 0) => { clearTimeout(ask1); if (!inside || sc.classList.contains('live')) return; if (s.ready) return sc.classList.add('live'); if (n > 30) s.jump(s.at); if (n < 60) ask1 = setTimeout(live, n > 30 ? 1600 : 60, n + 1); };   // 그림을 못 받았으면 천천히 몇 번 더 받아 본다
  const draw = () => {
    const W = pin.clientWidth, H = pin.clientHeight, m = W <= 860, range = Math.max(1, box.offsetHeight - H), y = Math.max(0, Math.min(1, (scrollY - box.offsetTop) / range)); let p = Math.min(1, y / .6); if (calm) p = p > .3 ? 1 : 0; now = p; const e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    const h0 = m ? Math.min(H * .6, W * 1.18, H - 14 - hi.offsetTop - hi.offsetHeight) : Math.min(H * .84, W * .58), s0 = h0 / 834.64, s1 = Math.max(W / 168, H / 300) * 1.04, k = s0 * (s1 / s0) ** e, x0 = m ? (W - 540 * s0) / 2 : W - 540 * s0 - Math.min(56, Math.max(20, W * .034)), y0 = m ? H - h0 - 26 : (H - h0) / 2 + 14, fx = x0 + FX * s0, fy = y0 + FY * s0, q = Math.min(1, e * 1.5), cx = fx + (W / 2 - fx) * q, cy = fy + (H / 2 - fy) * q;
    veil.style.visibility = p >= 1 ? 'hidden' : ''; if (p < 1) path.setAttribute('d', `M0 0H${W}V${H}H0ZM${E.map(([a, b]) => `${(cx + (a - FX) * k).toFixed(1)} ${(cy + (b - FY) * k).toFixed(1)}`).join('L')}Z`);
    hi.style.opacity = Math.max(0, 1 - p * 3.4); hi.style.pointerEvents = p > .3 ? 'none' : ''; hi.style.transform = calm ? '' : `translateY(${-p * 90}px)`; inn.classList.toggle('on', p >= 1); sc.style.pointerEvents = p >= 1 ? '' : 'none';
    const on = p > .02; if (on !== inside) { inside = on; if (on) { f0 = v.duration && v.currentTime ? v.currentTime / v.duration * last : 0; s.jump(f0); v.dataset.off = ''; v.pause(); live(); } else { sc.classList.remove('used'); show('seoul'); if (v.duration) v.currentTime = s.at / last * v.duration; delete v.dataset.off; setTimeout(() => { if (!inside) { sc.classList.remove('live'); roll(v); } }, 120); } }
    if (on && !sc.classList.contains('used') && !motion.off) s.go(Math.round(f0 + ((f0 < last * .64 ? last : 0) - f0) * Math.max(0, (y - .56) / .44)));
  };
  // 키보드나 화면 낭독기로 들어오면 그것이 보이는 자리로 옮긴다
  const at = (y) => scrollTo({ top: box.offsetTop + y * (box.offsetHeight - pin.clientHeight), behavior: 'instant' });
  hi.addEventListener('focusin', () => { if (now > .3) at(0); }); for (const e of [inn, sc]) e.addEventListener('focusin', () => { if (now < 1) at(.62); });
  let raf = 0; const ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; draw(); }); };
  const show = (id) => { names.forEach((a) => a.classList.toggle('on', a.dataset.lab === id)); fits.forEach((f) => { const y = f.dataset.lab === id, film = $('video', f); f.classList.toggle('on', y); if (y) delete film.dataset.off; else film.dataset.off = ''; roll(film); }); inn.classList.toggle('far', id !== 'seoul'); };
  names.forEach((a) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(a.dataset.lab); }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) show(a.dataset.lab); }); let on = false; a.addEventListener('pointerdown', () => { on = a.classList.contains('on'); }); a.addEventListener('click', (e) => { if (!on && !wide.matches && e.detail) { e.preventDefault(); show(a.dataset.lab); } }); });
  fits.forEach((f) => { $('video', f).dataset.off = ''; }); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw(); if (!motion.off && !lean) roll(v);
}
