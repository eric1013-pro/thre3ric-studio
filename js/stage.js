// 무대의 캐릭터: 커서와 서로를 쳐다보고, 깜박이고, 6~10초마다 한 번 움직인다. 톡 누르면 바로 움직인다.
// 생각은 ID 의 life.js 와 같고, 몇 명이 서든 되게 다시 썼다. 화면에 보이지 않으면 아무 일도 하지 않는다
import { cast, face, hue, pic, useAssets } from './t3-1649ce50/ui/art.js';
export { card, esc, face, hue, tile, useAssets } from './t3-1649ce50/ui/art.js';

const BODY = { duck: 'leap', goose: 'stomp', robot: 'wave' };                  // 온몸 그림이 있는 친구와 그 친구가 하는 짓
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const any = (a) => a[Math.floor(Math.random() * a.length)];
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** 한 명의 그림. 온몸이 없는 캐릭터는 얼굴 블록 */
export const actor = (k, { cls = '', style = '' } = {}) => `<div class="actor ${cls}" data-who="${k}" style="${style}">${BODY[k] ? cast(k, '') : `<div class="bust" style="--fc:${hue(k)}"><div class="av">${face(k)}</div></div>`}</div>`;

export function live(box) {
  const jobs = new Set(); let idle = 0, beat = 0, hold = 0, seen = 0, awake = false, last = '';
  const later = (ms, fn) => { const t = setTimeout(() => { jobs.delete(t); fn(); }, ms); jobs.add(t); };
  const all = () => [...box.querySelectorAll('.actor')].filter((a) => a.offsetParent && !a.closest('[hidden]'));
  const pic = (a) => a.querySelector('.cast, .av');
  const eye = (a) => a.querySelector('.face, .eo') || a;
  const aim = (a, to) => {
    const p = pic(a); let x = 0, y = 0;
    if (to) { const [ax, ay] = mid(eye(a)), [bx, by] = Array.isArray(to) ? to : mid(to.matches?.('.actor') ? eye(to) : to), l = Math.hypot(bx - ax, by - ay) || 1, k = Math.min(1, l / 120) / l; x = (bx - ax) * k; y = (by - ay) * k; }
    const far = Math.hypot(x - (a.gx || 0), y - (a.gy || 0)); a.gx = x; a.gy = y;
    p.style.setProperty('--gx', x.toFixed(2)); p.style.setProperty('--gy', y.toFixed(2)); return far;
  };
  const feel = (a, how, ms, mouth) => { if (calm.matches) return; const p = pic(a); clearTimeout(p.t); p.dataset.eye = how; if (mouth) p.dataset.mouth = 'o'; p.t = setTimeout(() => { delete p.dataset.eye; delete p.dataset.mouth; }, ms); };
  const blink = (a) => { const p = pic(a); if (p.dataset.eye) return; const go = (e, ms, then) => { p.dataset.eye = e; p.t = setTimeout(then, ms); }; go('half', 45, () => go('shut', 85, () => go('half', 50, () => delete p.dataset.eye))); };
  const act = (a, name, ms) => { clearTimeout(a.at); delete a.dataset.in; delete a.dataset.act; void a.offsetWidth; a.dataset.act = name; a.at = setTimeout(() => delete a.dataset.act, ms); };

  /** 한 명이 움직이면 모두 쳐다보고, 거위왕이 발을 구르면 놀란다 */
  const scene = (a) => {
    if (calm.matches || box.querySelector('[data-act]')) return;
    const who = a.dataset.who, pals = all().filter((b) => b !== a), name = BODY[who] || 'nod'; last = who; hold = performance.now() + 2400;
    act(a, name, name === 'wave' ? 2050 : 1550); aim(a, null); feel(a, name === 'stomp' ? 'wide' : 'happy', name === 'nod' ? 1300 : 1500, true);
    pals.forEach((b, i) => { later(90 + i * 60, () => aim(b, a)); later(700, () => aim(b, a)); });
    if (name === 'stomp') pals.forEach((b, i) => later(410 + i * 70, () => { feel(b, 'wide', 640, true); if (b.dataset.who === 'duck') act(b, 'start', 800); if (!BODY[b.dataset.who]) act(b, 'nod', 750); }));
    else pals.forEach((b, i) => later(620 + i * 130, () => feel(b, 'happy', 850)));
    later(2100, () => pals.forEach((b) => aim(b, null)));
  };
  const rest = () => { clearTimeout(beat); if (!calm.matches && awake) beat = setTimeout(() => { const a = all(); if (a.length) scene(any(a.filter((b) => b.dataset.who !== last || a.length < 2))); rest(); }, 6000 + Math.random() * 4000); };
  const look = () => {
    clearTimeout(idle); if (calm.matches || !awake) return;
    idle = setTimeout(() => {
      const a = all();
      if (a.length && performance.now() > hold) {
        const me = any(a), pals = a.filter((b) => b !== me), to = Math.random() < .42 ? null : pals.length ? any(pals) : null;
        if (aim(me, to) > .6) blink(me);
        if (to && Math.random() < .6) later(280, () => { if (aim(to, me) > .6) blink(to); });
        if (Math.random() < .35) { me.dataset.do = ''; later(900, () => delete me.dataset.do); }
      }
      a.forEach((b) => { if (Math.random() < .3) later(100 + Math.random() * 500, () => blink(b)); });
      look();
    }, 800 + Math.random() * 1500);
  };
  const wake = (on) => { awake = on; box.classList.toggle('asleep', !on); box.classList.toggle('live', !calm.matches); if (on) { look(); rest(); } else { clearTimeout(idle); clearTimeout(beat); jobs.forEach(clearTimeout); jobs.clear(); } if (document.hidden) all().forEach((a) => delete a.dataset.in); }; // 가려진 창에서는 움직임이 멈춘다. 들어오다 말고 화면 밖에 서 있지 않게 제자리에 세운다
  let near = false, hush = false; const set = () => wake(near && !hush && !document.hidden);
  new IntersectionObserver((es) => { near = es.at(-1).isIntersecting; set(); }).observe(box);
  document.addEventListener('visibilitychange', set);
  addEventListener('pointermove', (e) => { const t = performance.now(); if (!awake || calm.matches || t - seen < 70 || e.pointerType === 'touch' || box.querySelector('[data-act]')) return; seen = t; hold = t + 1600; for (const a of all()) if (aim(a, [e.clientX, e.clientY]) > 1) blink(a); }, { passive: true });
  box.addEventListener('click', (e) => { const a = e.target.closest('.actor'); if (a) scene(a); });
  return {
    aim, all, feel,
    /** a 가 없으면 아무나 하나 */
    scene(a) { const l = all(); if (awake && (a || l.length)) scene(a || any(l)); },
    /** 사용자가 움직임을 멈췄다 */
    hush(on) { if (hush !== on) { hush = on; set(); } },
    /** 다 들어온 다음: 서로 쳐다보고 보는 사람을 본다 */
    enter() {
      if (calm.matches || document.hidden) return; const a = all(); hold = performance.now() + 2600;
      a.forEach((b, i) => { b.style.setProperty('--in', `${.12 + i * .13}s`); b.dataset.in = ''; });
      later(1350, () => a.forEach((b, i) => aim(b, a[(i + 1) % a.length] === b ? null : a[(i + 1) % a.length]))); later(1500, () => a.forEach(blink)); later(1650, () => a.forEach((b) => feel(b, 'happy', 700)));
      later(2400, () => a.forEach((b) => { aim(b, null); delete b.dataset.in; }));
    },
  };
}

/** 누름: 톡 치면 :active 가 너무 짧아 보이지 않는다. 적어도 0.11초는 눌러 둔다 */
export function pressable(root = document) {
  const down = new Set(), of = (e) => e.target.closest?.('.btn, .pickit, .calm, .wake, .rest, .bar nav a, .card a.go, .choose button, .sub a, .stair, .door, .cart, .chip, .set button');
  const lift = () => { for (const b of down) setTimeout(() => delete b.dataset.press, Math.max(0, 110 - performance.now() + b.downAt)); down.clear(); };
  root.addEventListener('touchstart', () => {}, { passive: true });
  root.addEventListener('pointerdown', (e) => { const b = e.button ? null : of(e); if (b) { b.dataset.press = ''; b.downAt = performance.now(); down.add(b); } });
  for (const t of ['pointerup', 'pointercancel', 'dragstart']) root.addEventListener(t, lift);
}
