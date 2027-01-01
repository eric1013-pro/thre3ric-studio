// THRE3RIC ID 로그인. 로그인 파일은 크므로(860KB) 누를 때 받는다. 이 브라우저에서 로그인한 적이 있으면 페이지가 다 뜬 뒤에 받는다.
// 지난번에 들어왔던 이름은 바로 보이고, 받은 다음에 맞는지 다시 본다. 받지 못하면 버튼은 내 ID 페이지로 가는 보통 링크로 남는다
import { picks } from './pick.js?v=2f9c9d7e';
const spot = document.querySelector('.idspot'), link = spot.querySelector('.btn'), HOME = link.href, OUT = link.innerHTML, assets = spot.dataset.assets, mine = spot.dataset.my;
const WORKS = ['quack', 'dko', 'weather', 'canvas', 'studio'], fans = new Set(), esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const read = (w) => { try { const m = JSON.parse(localStorage.getItem(`t3id:${w}:me`)); return m?.uid ? m : null; } catch { return null; } };
let me = read('studio'), t3 = null, loading = null, opening = null, turn = 0; if (me) picks.expect(me.uid);

const paint = () => {
  link.className = `btn ink${me ? ' me' : ''}`; link.href = me ? mine : HOME;
  link.innerHTML = me ? `<img class="tile" src="${assets}img/${esc(me.face)}.${['duck', 'goose', 'robot'].includes(me.face) ? 'svg' : 'webp'}" alt=""><span class="n">${esc(me.nick)}</span>` : OUT;
  link.setAttribute('aria-label', me ? `${me.nick}, 내 자리` : 'THRE3RIC ID로 로그인하기'); document.body.classList.toggle('in', !!me);
};
const set = (m) => { const was = JSON.stringify(me); me = m; if (JSON.stringify(me) === was) return false; paint(); fans.forEach((f) => f(me)); return true; };

const load = () => loading ??= import(`${HOME}v1/t3id.js`).then(async (m) => {
  await m.init({ work: 'studio', note: ['내 자리가 생겨요', '하던 게임을 이어서 하고, 찜한 작품을 모아 봐요.'], merge: picks.merge });
  const now = async (x) => { const my = ++turn; await picks.join(m, x); return my !== turn || set(x); };   // 잇달아 바뀌면 마지막 것만 보인다
  t3 = m; m.onChange(now); if (!await now(m.me) && me) fans.forEach((f) => f(me)); return m;   // 이름이 그대로여도 연결한 작품은 이제 ID 에서 읽을 수 있다
}).catch((e) => { loading = null; throw e; });

/** 로그인 창을 연다. 파일이 오는 동안 버튼은 눌린 채로 있고, 그사이 또 눌러도 창은 하나다. 파일을 받지 못하면 내 ID 페이지로 간다 */
const open = (el) => opening ??= (el?.setAttribute('aria-busy', 'true'), load().then(async (m) => { await picks.offer(m); Promise.resolve(m.open()).catch(() => {}); }, () => { location.href = HOME; }).finally(() => { opening = null; el?.removeAttribute('aria-busy'); }));

export const id = {
  get me() { return me; }, open, onChange(f) { fans.add(f); return () => fans.delete(f); },
  /** 연결한 작품을 최근에 한 순서로: [{ work, lastAt }]. 로그인 파일에 links() 가 아직 없으면, 이 기기에서 같은 ID 로 연 작품만 안다 */
  async links() {
    if (!me) return [];
    try { if (t3?.links) { const l = await t3.links(); if (l) return l; } } catch { /* 인터넷이 끊겼다 */ }
    return WORKS.filter((w) => w !== 'studio' && read(w)?.uid === me.uid).map((work) => ({ work }));
  },
};

paint();
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('[data-login], .idspot .btn'); if (!a || (a === link && me) || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); open(a);
});
link.addEventListener('pointerenter', () => { if (!me) load().catch(() => {}); }, { once: true });
if (WORKS.some(read)) { const go = () => setTimeout(() => load().catch(() => {}), 300); if (document.readyState === 'complete') go(); else addEventListener('load', go); }
