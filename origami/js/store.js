// 내 작품과 마지막 작업을 이 기기의 브라우저에 저장한다.
(root => {
  const PRE = 'origami.v1.';
  let box = null;
  try { box = root.localStorage ?? null; } catch { /* 저장이 막힌 환경 */ }

  function get(key) {
    try { return JSON.parse(box.getItem(PRE + key)); } catch { return null; }
  }
  function set(key, value) {
    try { box.setItem(PRE + key, JSON.stringify(value)); return true; } catch { return false; }
  }

  // 저장된 것이 망가졌을 때는 빈 것으로 본다
  const items = key => { const l = get(key); return Array.isArray(l) ? l : []; };
  const table = key => { const o = get(key); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
  const near = (v, m) => Number.isFinite(v) && Math.abs(v) <= m;
  const point = p => Array.isArray(p) && p.length === 2 && p.every(v => near(v, 100));
  // 이 앱이 아는 접기는 kinds.js의 표에 있다. 첫 버전이 아는 것(OLD)만 쓴 작품은 옛 앱에서도 열린다
  const kinds = root.Ori.kinds, OLD = { fold: ['front', 'back', 'in'], crease: ['front', 'back', 'in'] }, KNOWN = kinds?.dirs ?? OLD;
  const known = (o, table) => o.t === 'flip' || o.t === 'turn' || (Object.hasOwn(table, o.t) && table[o.t].includes(o.dir ?? table[o.t][0]));
  const goodOp = o => o && typeof o === 'object' && known(o, KNOWN) && (o.t === 'flip' || (o.t === 'turn' && near(o.deg, 1e4)) ||
    (Object.hasOwn(KNOWN, o.t) && point(o.grab) && Array.isArray(o.line) && o.line.length === 2 && o.line.every(point)));
  const goodOps = ops => Array.isArray(ops) && ops.every(goodOp);
  const goodStart = s => s && typeof s === 'object' && near(s.deg ?? 0, 1e4) && typeof (s.up ?? false) === 'boolean';
  const goodStick = l => l === undefined || (Array.isArray(l) && l.length <= 60 && l.every(s => s && typeof s.k === 'string' && near(s.x, 10) && near(s.y, 10) && near(s.s, 10) && s.s > .05));
  const goodWork = w => !!w && goodStart(w.start) && typeof w.name === 'string' && goodOps(w.ops) && w.ops.length > 0 && goodStick(w.stick) && (w.texts === undefined || (Array.isArray(w.texts) && w.texts.every(t => typeof t === 'string')));
  const good = w => goodWork(w) && typeof w.id === 'string';

  // 옛 앱이 끝까지 접을 수 있는 작품인가. 아는 접기만 썼어도 128조각이 넘은 종이는 더 접지 못해, 이름만 바꿔도 뒤 단계를 잘라 버린다
  function fits(w) {
    if (!w.ops.every(o => known(o, OLD))) return false; const F = root.Ori.fold; let s = F.start(w.start);
    return w.ops.every(o => { const ok = s.length <= 128; if (ok) s = F.applyOp(s, o); return ok; });
  }

  // 작품은 두 곳에 나누어 둔다. 옛 앱은 모르는 접기가 든 작품을 목록에서 지워 버리므로 옛 앱이 다 접지 못하는 것은 works2에 둔다.
  // 이 앱도 모르는 작품은 보여 주지만 않고, 저장할 때 그대로 되돌려 놓는다
  const SHELVES = ['works', 'works2'], home = w => fits(w) ? 'works' : 'works2', where = id => SHELVES.find(k => items(k).some(w => w?.id === id));
  function list() {
    const seen = new Set(), [a, b] = SHELVES.map(k => items(k).filter(w => good(w) && !seen.has(w.id) && seen.add(w.id))), out = [];
    while (a.length && b.length) out.push((b[0].at ?? 0) > (a[0].at ?? 0) ? b.shift() : a.shift());
    return [...out, ...a, ...b];
  }
  const add = w => { const k = home(w); return set(k, [w, ...items(k)]); };

  // 연달아 돌린 것은 하나로 합치고, 두 번 뒤집은 것은 없앤다
  function tidy(ops) {
    const out = [];
    for (const op of ops) {
      const last = out.at(-1);
      if (op.t === 'turn' && last?.t === 'turn') {
        out.pop();
        const deg = (last.deg + op.deg) % 360;
        if (deg) out.push({ t: 'turn', deg });
      } else if (op.t === 'flip' && last?.t === 'flip') out.pop();
      else out.push(op);
    }
    return out;
  }

  function save({ name, start, ops, paper }) {
    const id = 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const item = { id, name: (name ?? '').trim().slice(0, 30) || '이름 없는 작품', start, ops: tidy(ops), paper, at: Date.now() };
    return item.ops.length && add(item) ? item : null;              // 뒤집었다 되돌린 것뿐이면 남길 것이 없다
  }
  function change(id, part) {
    const from = where(id); if (!from) return false;
    const next = { ...items(from).find(w => w?.id === id), ...part }, to = home(next), was = items(to);
    if (to === from) return set(from, was.map(w => w?.id === id ? next : w));
    // 다른 칸으로 옮긴다. 옮긴 뒤 옛 칸에서 지우지 못하면 새 칸도 되돌려, 같은 작품이 둘이 되지 않게 한다
    const old = q => (q?.at ?? 0) < (next.at ?? 0), k = was.findIndex(old);      // 만든 차례대로 놓는다
    if (!set(to, was.toSpliced(k < 0 ? was.length : k, 0, next))) return false; if (set(from, items(from).filter(w => w?.id !== id))) return true; set(to, was); return false;
  }
  const remove = id => SHELVES.every(k => !items(k).some(w => w?.id === id) || set(k, items(k).filter(w => w?.id !== id)));
  // 지운 작품을 있던 자리로. after는 그 작품 뒤에 있던 것들의 이름표다
  function restore(w, after = []) {
    if (where(w.id)) return true;
    const k = home(w), l = items(k), at = l.findIndex(q => after.includes(q?.id)); l.splice(at < 0 ? l.length : at, 0, w); return set(k, l);
  }
  // 주고받는 코드. 받은 것은 아는 값만 골라 새로 만든다
  // 소수 아홉 자리까지 적는다. 여섯 자리로는 모서리에 꼭 맞춘 자리가 조금 어긋나, 다른 겹이 접힌 채 열리는 작품이 있었다(꼬마 유령).
  // 여섯 자리로 적힌 예전 코드는 다시 적어도 한 글자도 달라지지 않는다
  const HEAD = 'ORI1.', round = p => p.map(v => Math.round(v * 1e9) / 1e9);
  const slim = o => o.t === 'flip' ? { t: 'flip' } : o.t === 'turn' ? { t: 'turn', deg: o.deg } : { t: o.t, line: o.line.map(round), grab: round(o.grab), n: Number.isInteger(o.n) ? o.n : 1, dir: o.dir ?? KNOWN[o.t][0] };

  // 작품에 딸린 것(편집기가 적는다): 구간 이름, 순서를 바꿔도 되는 묶음, 얼굴과 3D 자세. 없어도 되는 것이라 망가진 것은 그것만 버린다.
  // 남이 준 값이 그대로 그림과 화면에 쓰이므로 아는 이름의, 알맞은 크기의 값만 골라 새로 만든다
  const within = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi, listed = (v, max) => Array.isArray(v) && v.length <= max ? v : [];
  const NEEDS = { dot: 'r', slit: 'r', oval: 'r', text: 'r', line: '', poly: '' }, TURNS = { pose3: ['rx', 'ry', 'rz', 'up'], view: ['yaw', 'pitch'] };
  function drawn(d) {
    if (!d || typeof d !== 'object' || !Object.hasOwn(NEEDS, d.k) || !listed(d.pts, 60).length || !d.pts.every(p => Array.isArray(p) && p.length === 2 && p.every(v => within(v, -10, 10)))) return [];
    if ((NEEDS[d.k] || d.r !== undefined) && !within(d.r, 1e-4, 2) || d.w !== undefined && !within(d.w, 1e-4, 1) || d.c !== undefined && !(typeof d.c === 'string' && /^(#[\da-f]{3,8}|[a-z]{3,20}|(rgb|hsl)a?\([\d\s.,%/]{3,40}\))$/i.test(d.c)) || d.k === 'text' && !(typeof d.s === 'string' && d.s && d.s.length <= 12)) return [];
    return [{ k: d.k, pts: d.pts.map(p => [...p]), ...(d.r !== undefined && { r: d.r }), ...(d.w !== undefined && { w: d.w }), ...(d.c !== undefined && { c: d.c }), ...(d.k === 'text' && { s: d.s }), ...(d.under === true && { under: true }) }];
  }
  function extras(w) {
    const n = w.ops.length, out = {}, parts = [], look = {}, l = w.look && typeof w.look === 'object' && !Array.isArray(w.look) ? w.look : {};
    for (const p of listed(w.parts, 80)) if (p && Number.isInteger(p.at) && p.at > (parts.at(-1)?.at ?? -1) && p.at < n && typeof p.name === 'string' && p.name.trim()) parts.push({ at: p.at, name: p.name.trim().slice(0, 20) });
    if (parts.length) out.parts = parts;
    if (Array.isArray(w.groups) && w.groups.length === n && w.groups.some(Boolean) && w.groups.every(g => g === null || typeof g === 'string' && /^[\w-]{1,12}$/.test(g))) out.groups = [...w.groups];
    const decor = listed(l.decor, 200).flatMap(drawn); if (decor.length) look.decor = decor;
    if (within(l.pose, -720, 720)) look.pose = l.pose;
    for (const [k, names] of Object.entries(TURNS)) { const o = l[k], e = o && typeof o === 'object' ? Object.entries(o) : []; if (e.length && e.every(([m, v]) => names.includes(m) && within(v, -720, 720))) look[k] = Object.fromEntries(e); }
    const open = listed(l.open, 40).filter(o => o && Number.isInteger(o.i) && o.i >= 0 && o.i < n && within(o.deg, -360, 360) && (o.curl === undefined || within(o.curl, -360, 360))).map(({ i, deg, curl }) => ({ i, deg, ...(curl !== undefined && { curl }) })); if (open.length) look.open = open;
    if (Object.keys(look).length) out.look = look;
    return out;
  }
  const clean = w => ({ name: w.name.slice(0, 30), start: { deg: w.start.deg ?? 0, up: !!w.start.up }, ops: w.ops.map(slim), paper: typeof w.paper === 'string' ? w.paper : 'dahong', ...(w.stick?.length && { stick: w.stick.map(({ k, x, y, s }) => ({ k, x, y, s })) }), ...(w.texts?.length && { texts: w.texts.map(t => t.slice(0, 80)) }), ...extras(w) });
  function pack(w) { return HEAD + btoa(Array.from(new TextEncoder().encode(JSON.stringify(clean(w))), c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  // 남이 준 코드는 일부러 앱을 멈추게 만든 것일 수 있다. 미리 접어 보며 드는 품을 세고, 사람이 접어서는 나올 수 없는 양이면 열지 않는다.
  // 품은 조각 수의 제곱에 견준다. 겹 사이를 찾는 접기는 더 들고, 끝내 못 찾을 때가 가장 많이 든다. 뒤집기와 돌리기는 거의 들지 않는다.
  // 접히지 않는 단계가 있다고 거절하지는 않는다: 예전에 열리던 코드는 계속 열려야 한다
  // 가장 무거운 도안(집게발 게)이 360만쯤이라 그 세 배가 넘게 잡았다
  // 끝까지 접어도 한 단계도 접히지 않으면 'broken'이다. 그런 작품은 따라 접을 것도 다듬을 것도 없다
  const WORK = 1.2e7;
  function trial({ start, ops }) {
    const F = root.Ori.fold; let s = F.start(start), work = 0, moved = false;
    for (const op of ops) {
      const n = s.length, next = F.applyOp(s, op), deep = op.dir === 'in' || !Object.hasOwn(OLD, op.t);
      if (op.line && n <= F.LIMIT) work += n * n * (!deep ? 1 : next === s ? 40 : 15);
      if (work > WORK) return 'heavy';
      moved ||= next !== s; s = next;
    }
    return moved ? null : 'broken';
  }
  function read(text) {
    try {
      const t = text.replace(/\s+/g, ''), at = t.indexOf(HEAD); if (at < 0 || t.length > 5e6) return null;
      const w = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(at + HEAD.length).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
      return goodWork(w) ? clean(w) : null;
    } catch { return null; }
  }
  // 코드를 열어 본다. 열지 않으면 work가 null이고, why는 'broken'(코드가 아니거나 잘렸다)이나 'heavy'(온전하지만 너무 길거나 무겁다)다
  function judge(text) {
    const w = read(text); if (!w) return { work: null, why: 'broken' };
    try { const why = text.replace(/\s+/g, '').length > 200000 || w.ops.length > 400 ? 'heavy' : trial(w); return { work: why ? null : w, why }; } catch { return { work: null, why: 'broken' }; }
  }
  const unpack = text => judge(text).work, refused = text => judge(text).why;
  function take(w) { const item = { ...clean(w), id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() }; return add(item) ? item : null; }

  const describe = op => kinds?.say(op) ?? '점선을 따라 접으세요.';
  function toPattern(w) {
    const F = root.Ori.fold;
    let s = F.start(w.start);
    const ops = w.ops.filter(op => { const next = F.applyOp(s, op), moved = next !== s; s = next; return moved; });
    // 접히지 않아 빠진 단계가 있으면 번호가 밀리므로, 번호에 매인 것(구간, 묶음, 다시 벌릴 접기)은 쓰지 않는다
    const whole = ops.length === w.ops.length, { parts, groups, look: { decor = [], open, ...stand } = {} } = extras(w);
    return { id: w.id, name: w.name, level: '내 도안', mine: true, start: w.start, paper: w.paper, decor: [...decor, ...root.Ori.stickers?.decor(w.stick) ?? []], ...stand, ...(whole && parts && { parts }), ...(whole && open && { open }),
      steps: ops.map((op, i) => ({ op, text: (w.texts?.length === ops.length && w.texts[i]) || describe(op), ...(whole && groups?.[i] && { group: groups[i] }) })) };
  }

  root.Ori.store = { use: b => { box = b; }, get, set, list, save, remove, restore, toPattern, describe, goodOps, goodStart, goodWork, old: w => w.ops.every(o => known(o, OLD)), change, pack, unpack, judge, refused, take, items, table };
})(globalThis);
