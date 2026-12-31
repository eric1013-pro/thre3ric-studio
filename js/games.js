// GAMES: 문 앞의 캐릭터가 커서를 따라 배경보다 앞에서 움직이고, 관리 화면에서 고친 '지금'을 보인다
import { board } from './board.js?v=5549f28a';
import './id.js?v=3d0e601d';
import { pressable } from './stage.js?v=2ea39e3e';

pressable();
// '지금'은 만드는 중인 게임에만 있다 (로드맵과 같다). 상태는 board.js 가 먼저 바꿔 둔다
const making = JSON.parse(document.querySelector('#making').textContent);
board.on(({ plan }) => document.querySelectorAll('[data-now]').forEach((e) => { e.dataset.was ??= e.textContent; const now = plan[e.dataset.now]?.now ?? e.dataset.was; e.textContent = now; e.closest('dl').hidden = !now || !making.includes(e.closest('.room').querySelector('[data-state]').textContent); }));

// 커서가 있는 쪽의 반대로 세계가 밀리고, 캐릭터는 커서 쪽으로 온다. 멈추면 그리는 일도 멈춘다
const gate = document.querySelector('.gate'), calm = matchMedia('(prefers-reduced-motion: reduce)');
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, run = 0;
  const step = () => { x += (tx - x) * .1; y += (ty - y) * .1; const near = Math.abs(tx - x) + Math.abs(ty - y) < .002; if (near) { x = tx; y = ty; } gate.style.setProperty('--mx', x.toFixed(3)); gate.style.setProperty('--my', y.toFixed(3)); run = near ? 0 : requestAnimationFrame(step); };
  const to = (a, b) => { if (calm.matches) return; tx = a; ty = b; run ||= requestAnimationFrame(step); };
  gate.addEventListener('pointermove', (e) => { const r = gate.getBoundingClientRect(); to((e.clientX - r.left) / r.width * 2 - 1, Math.min(1, (e.clientY - r.top) / innerHeight * 2 - 1)); });
  gate.addEventListener('pointerleave', () => to(0, 0));
  calm.addEventListener('change', () => { if (calm.matches) { cancelAnimationFrame(run); run = x = y = tx = ty = 0; gate.style.removeProperty('--mx'); gate.style.removeProperty('--my'); } });
}
