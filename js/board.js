// 관리 화면(THRE3RIC ID 의 '홈페이지' 칸)에서 연 미공개 작품과 로드맵의 글을 읽는다.
// 지난번에 받은 것을 먼저 보이고, 새로 받은 것이 다르면 바꾼다. 서버가 없거나 늦으면 페이지는 만들어 둔 그대로다.
// 여기에 오는 것은 모두 이미 공개한 것이다. 아직 열지 않은 이름과 글과 그림은 서버 밖으로 나오지 않는다
const KEY = 'thre3ric-board', FRESH = 60000, base = document.querySelector('.idspot')?.dataset.live || '', fans = new Set();
const text = (v, n) => (typeof v === 'string' && v.length <= n ? v : '');
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+new Date(v)), isLink = (v) => { try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password; } catch { return false; } };
const bag = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** 받은 것 가운데 아는 모양만 남긴다. 모르는 판이면 null */
export const good = (d) => {
  if (d?.v !== 1 || !Array.isArray(d.list)) return null;
  const list = d.list.filter((x) => x && /^w-[a-z0-9]{4,20}$/.test(x.id) && ['idea', 'make', 'out'].includes(x.lane) && [1, 2, 3].includes(x.step) && isDay(x.date)).filter((x, i, all) => all.findIndex((y) => y.id === x.id) === i).slice(0, 100)
    .map((x) => ({ id: x.id, lane: x.lane, step: x.step, name: text(x.name, 60), kind: text(x.kind, 40), text: text(x.text, 200), opened: [...new Set(Array.isArray(x.open) ? x.open : [])].filter((n) => [0, 1, 2].includes(n)), shot: /^s-[a-z0-9]{4,20}$/.test(x.shot) ? x.shot : '', date: x.date, link: isLink(x.link) ? x.link : '' }))
    .filter((x) => x.lane !== 'out' || (x.name && x.link)).sort((a, b) => b.date.localeCompare(a.date) || a.step - b.step);
  const plan = Object.fromEntries(Object.entries(bag(d.plan)).filter(([k]) => /^[a-z0-9-]{1,40}$/.test(k)).map(([k, v]) => [k, Object.fromEntries(['state', 'now', 'next', 'day'].filter((f) => typeof bag(v)[f] === 'string' && (f !== 'day' || isDay(v[f]))).map((f) => [f, text(v[f], 200)]))]));
  return { list, plan };
};
const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return typeof d?.json === 'string' && Number.isFinite(d.at) ? d : null; } catch { return null; } };
const open = (json) => { try { return good(JSON.parse(json)); } catch { return null; } };

let last = base ? read() : null, now = last && open(last.json); if (!now) last = null;
const got = (json) => { const same = json === last?.json; last = { json, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(last)); } catch { /* 저장이 막힌 브라우저 */ } if (!same) { now = open(json); if (now) fans.forEach((f) => f(now)); } };
const ask = async () => {
  try {
    const r = await fetch(`${base}site/now`, { signal: AbortSignal.timeout(8000) });
    if (r.status === 404) return got('{"v":1,"list":[],"plan":{}}');   // 아직 아무것도 열지 않았다
    const json = r.ok && (await r.json()).fields?.json?.stringValue; if (json && open(json)) got(json);
  } catch { /* 끊겼거나 서버가 없다. 보이던 것을 그대로 둔다 */ }
};
export const board = {
  base,
  /** 지금 있는 것으로 한 번, 바뀔 때마다 또 부른다 */
  on(f) { fans.add(f); if (now) f(now); },
};

// 작품의 상태: 어느 페이지에서나 관리 화면에서 고친 것으로 보인다
board.on(({ plan }) => document.querySelectorAll('[data-state]').forEach((e) => { e.dataset.was ??= e.textContent; e.textContent = plan[e.dataset.state]?.state || e.dataset.was; }));
// '지금' 글. data-nowbox 에 적은 상태(만드는 중)일 때만 보인다
board.on(({ plan }) => document.querySelectorAll('[data-nowbox]').forEach((box) => { const e = box.querySelector('[data-now]'), id = e.dataset.now; e.dataset.was ??= e.textContent; const t = plan[id]?.now ?? e.dataset.was, state = document.querySelector(`[data-state="${id}"]`)?.textContent; e.textContent = t; box.hidden = !t || (!!state && !box.dataset.nowbox.split(',').includes(state)); }));
// 페이지를 넘길 때마다 다시 묻지 않는다. 새로고침하면 바로 묻는다
if (base && (!last || Date.now() - last.at > FRESH || performance.getEntriesByType('navigation')[0]?.type === 'reload')) ask();
