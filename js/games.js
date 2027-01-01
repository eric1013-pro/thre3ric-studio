// GAMES: 칸 앞의 캐릭터가 커서를 따라 배경보다 앞에서 움직인다
import { $, motion } from './kit.js?v=81c21573';

// 커서가 있는 쪽의 반대로 세계가 밀리고, 캐릭터는 커서 쪽으로 온다. 멈추면 그리는 일도 멈춘다
const gate = $('.gate');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, run = 0;
  const step = () => { x += (tx - x) * .1; y += (ty - y) * .1; const near = Math.abs(tx - x) + Math.abs(ty - y) < .002; if (near) { x = tx; y = ty; } gate.style.setProperty('--mx', x.toFixed(3)); gate.style.setProperty('--my', y.toFixed(3)); run = near ? 0 : requestAnimationFrame(step); };
  const to = (a, b) => { if (motion.off) return; tx = a; ty = b; run ||= requestAnimationFrame(step); };
  gate.addEventListener('pointermove', (e) => { const r = gate.getBoundingClientRect(); to((e.clientX - r.left) / r.width * 2 - 1, Math.min(1, (e.clientY - r.top) / innerHeight * 2 - 1)); }); gate.addEventListener('pointerleave', () => to(0, 0));
}
