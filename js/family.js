// 계열사 소개: 창 안의 두 눈이 바라보고, 조직도가 위에서부터 이어진다
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=2ea39e3e';

const $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
pressable();

// ── 두 눈 ── 커서나 손가락을 바라보고, 한참 가만히 있으면 앞을 본다. 6~10초에 한 번 깜박인다
const eco = $('.eco svg'), eyes = $('.eco .eyes'); let rest = 0, seen = true;
const lookAt = (x, y) => {
  const r = eco.getBoundingClientRect(), one = r.height, dx = x - (r.left + one / 2), dy = y - (r.top + one / 2), far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / (one * 1.6));
  eyes.style.setProperty('--ex', (dx / far * k * 128).toFixed(1)); eyes.style.setProperty('--ey', (dy / far * k * 104).toFixed(1));
  clearTimeout(rest); rest = setTimeout(() => { eyes.style.setProperty('--ex', 0); eyes.style.setProperty('--ey', 0); }, 3200);
};
if (!calm) {
  addEventListener('pointermove', (e) => { if (seen) lookAt(e.clientX, e.clientY); }, { passive: true }); addEventListener('pointerdown', (e) => { if (seen) lookAt(e.clientX, e.clientY); }, { passive: true });
  new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; }).observe(eco);
  const blink = () => { if (seen && !document.hidden) { eyes.classList.add('blink'); setTimeout(() => eyes.classList.remove('blink'), 240); } setTimeout(blink, 6000 + Math.random() * 4000); }; setTimeout(blink, 3600);
  // ── 조직도 ── 휴대폰에서는 길어서 한 화면에 다 들어오지 않으므로 그냥 펼쳐 둔다
  const tree = $('#tree'); if (innerWidth > 860) { tree.classList.add('wait');
  new IntersectionObserver((es, o) => { if (!es.at(-1).isIntersecting) return; o.disconnect(); tree.classList.add('go'); requestAnimationFrame(() => tree.classList.remove('wait')); setTimeout(() => tree.classList.remove('go'), 2200); }, { rootMargin: '0px 0px -28% 0px' }).observe(tree); }
}
