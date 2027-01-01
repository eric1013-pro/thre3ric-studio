// 찜. 작품마다 { on: 찜했는지, at: 때 }. 두 곳의 것을 합칠 때는 작품마다 더 늦은 쪽을 고르므로, 여러 번 합쳐도 결과가 같다.
// 로그인하지 않았으면 이 기기에만 남고, 로그인하면 ID 에 남아 다른 기기에서도 보인다.
// 기기에 있던 찜을 ID 로 옮길지는 ID 창이 묻는다(친구의 휴대폰일 수 있다). 옮긴 것이 확인되면 기기의 것을 지운다.
// 로그인해 둔 사람이 로그인 파일이 오기 전에 누른 것은 그 사람의 이름표를 붙여 따로 두었다가(WAIT), 같은 사람이 맞으면 묻지 않고 ID 에 올린다
const KEY = 'thre3ric-picks', WAIT = 'thre3ric-picks-wait', MAX = 200, fans = new Set();
const good = (p) => Object.fromEntries(Object.entries(p && typeof p === 'object' ? p : {}).filter(([k, v]) => /^[a-z0-9-]{1,40}$/.test(k) && v && Number.isFinite(v.at)).map(([k, v]) => [k, { on: !!v.on, at: v.at }]));
const both = (a, b) => { const o = { ...good(a) }; for (const [k, v] of Object.entries(good(b))) if (!o[k] || v.at > o[k].at || (v.at === o[k].at && v.on)) o[k] = v; return Object.fromEntries(Object.entries(o).sort((x, y) => y[1].at - x[1].at).slice(0, MAX)); };
let held = {};   // 저장이 막힌 브라우저에서는 이 화면을 연 동안만 여기에 남는다
const read = () => { try { return good(JSON.parse(localStorage.getItem(KEY))?.picks); } catch { return held; } };
const write = (p) => { held = p; try { if (Object.keys(p).length) localStorage.setItem(KEY, JSON.stringify({ v: 1, picks: p })); else localStorage.removeItem(KEY); } catch { /* 저장이 막힌 브라우저 */ } };

const waiting = (uid) => { try { const w = JSON.parse(localStorage.getItem(WAIT)); return uid && w?.uid === uid ? good(w.picks) : {}; } catch { return {}; } };
const wait = (uid, p) => { try { if (Object.keys(p).length) localStorage.setItem(WAIT, JSON.stringify({ uid, picks: p })); else localStorage.removeItem(WAIT); } catch { /* 이 화면에서만 남는다 */ } };

let now = read(), t3 = null, inside = false, saves = true, off = () => {}, who = '', early = {}, turn = 0;
const told = () => fans.forEach((f) => f());
const show = (p) => { const was = JSON.stringify(now); now = p; if (JSON.stringify(now) !== was) told(); };
/** ID 에 올린다. ID 는 기록을 한 번 받아 간 다음에만 올리는 것을 받는다. 그 사이 사람이 바뀌었거나 받아 간 적이 없으면 stale 이라고 하므로 새로 받아 다시 올린다.
 *  only: 방금 누른 것. 새로 받은 기록에는 이것만 얹는다. 앞 사람의 찜이 다음 사람의 ID 로 섞여 들어가지 않는다 */
const put = async (p, only) => {
  for (let i = 0; t3 && saves && i < 2; i++) {
    try { await t3.save.put({ v: 1, picks: p }); return true; } catch (e) {
      if (!e?.code) { saves = false; return false; }   // 코드가 없는 오류: 저장을 아직 열지 않은 로그인 파일
      if (e.code !== 'stale') return false;
      try { p = both((await t3.save.get())?.picks, only || p); } catch { return false; }
    }
  }
  return false;
};

export const picks = {
  /** ID 가 두 기록을 합칠 때 부른다 */
  merge: (a, b) => ({ v: 1, picks: both(a?.picks, b?.picks) }),
  has: (id) => !!now[id]?.on,
  /** 최근에 찜한 것부터 */
  list: () => Object.entries(now).filter(([, v]) => v.on).sort((a, b) => b[1].at - a[1].at).map(([k]) => k),
  toggle(id) {
    const p = { ...now, [id]: { on: !now[id]?.on, at: Math.max(Date.now(), (now[id]?.at || 0) + 1) } }; now = p; told();
    const only = { [id]: p[id] };
    if (inside && saves) put(p, only).then((ok) => { if (!ok) saves ? wait(who, both(waiting(who), only)) : write(both(read(), only)); }); else if (!inside && who) { early = both(early, only); wait(who, both(waiting(who), only)); } else { write(p); put(p, only); }
    return now[id].on;
  },
  onChange(f) { fans.add(f); return () => fans.delete(f); },
  /** 로그인 창을 열기 앞에, 기기의 찜을 창이 볼 수 있게 건넨다 */
  async offer(m) { t3 = m; if (!inside && Object.keys(now).length) await put(now); },
  /** 이 브라우저에 로그인해 둔 사람. 로그인 파일이 오면 join 이 맞는지 다시 본다 */
  expect(uid) { who = uid; show(both(now, waiting(uid))); },
  /** 로그인 상태가 바뀌었다. 기다리는 사이에 또 바뀌었으면 늦은 것은 버린다 */
  async join(m, me) {
    const my = ++turn; t3 = m; off(); off = m.save?.onChange?.((d) => { if (inside && d) show(good(d.picks)); }) || (() => {});
    if (!me) { if (Object.keys(early).length) { write(both(read(), early)); wait(who, {}); } inside = false; who = ''; early = {}; return show(read()); }   // 로그인이 끝나 있었다: 방금 누른 것은 이 기기의 찜이 된다
    let d = null; try { d = await m.save.get(); } catch { /* 아직 저장을 열지 않았거나 끊겼다 */ }
    if (my !== turn) return; const other = who && who !== me.uid, own = read(), late = both(waiting(me.uid), other ? {} : early); inside = true; who = me.uid; early = {};
    // 아직 찜이 없는 사람. 계정을 바꾼 것이면 앞 사람의 찜을 남기지 않는다
    if (!d) { show(both(other ? {} : !Object.keys(now).length || !saves ? own : now, late)); if (Object.keys(late).length && await put(now, late)) wait(who, {}); return; }
    const got = good(d.picks); if (Object.entries(own).every(([k, v]) => got[k] && got[k].at >= v.at)) write({});
    show(both(got, late)); if (Object.keys(late).length && await put(now, late)) wait(who, {});
  },
};
addEventListener('storage', (e) => { if (e.key === KEY && !inside) show(read()); });   // 다른 탭에서 찜했다

// 하트 단추: 어느 페이지에서나 같은 일을 한다
const paint = () => document.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', picks.has(b.dataset.pick)));
picks.onChange(paint); picks.paint = paint; paint();
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-pick]'); if (b) picks.toggle(b.dataset.pick); });
