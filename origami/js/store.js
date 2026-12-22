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
  const goodOp = o => o && (o.t === 'flip' || (o.t === 'turn' && near(o.deg, 1e4)) ||
    ((o.t === 'fold' || o.t === 'crease') && point(o.grab) && Array.isArray(o.line) && o.line.length === 2 && o.line.every(point)));
  const goodOps = ops => Array.isArray(ops) && ops.every(goodOp);
  const goodStart = s => s && typeof s === 'object' && near(s.deg ?? 0, 1e4) && typeof (s.up ?? false) === 'boolean';
  const goodStick = l => l === undefined || (Array.isArray(l) && l.length <= 60 && l.every(s => s && typeof s.k === 'string' && near(s.x, 10) && near(s.y, 10) && near(s.s, 10) && s.s > .05));
  const goodWork = w => !!w && goodStart(w.start) && typeof w.name === 'string' && goodOps(w.ops) && w.ops.length > 0 && goodStick(w.stick) && (w.texts === undefined || (Array.isArray(w.texts) && w.texts.every(t => typeof t === 'string')));
  const good = w => goodWork(w) && typeof w.id === 'string';

  function list() {
    const all = get('works');
    return Array.isArray(all) ? all.filter(good) : [];
  }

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
    return set('works', [item, ...list()]) ? item : null;
  }
  const change = (id, part) => set('works', list().map(w => w.id === id ? { ...w, ...part } : w));
  // 주고받는 코드. 받은 것은 아는 값만 골라 새로 만든다
  const HEAD = 'ORI1.', round = p => p.map(v => Math.round(v * 1e6) / 1e6);
  const slim = o => o.t === 'flip' ? { t: 'flip' } : o.t === 'turn' ? { t: 'turn', deg: o.deg } : { t: o.t, line: o.line.map(round), grab: round(o.grab), n: Number.isInteger(o.n) ? o.n : 1, dir: ['back', 'in'].includes(o.dir) ? o.dir : 'front' };
  const clean = w => ({ name: w.name.slice(0, 30), start: { deg: w.start.deg ?? 0, up: !!w.start.up }, ops: w.ops.map(slim), paper: typeof w.paper === 'string' ? w.paper : 'dahong', ...(w.stick?.length && { stick: w.stick.map(({ k, x, y, s }) => ({ k, x, y, s })) }), ...(w.texts?.length && { texts: w.texts.map(t => t.slice(0, 80)) }) });
  function pack(w) { return HEAD + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(clean(w))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unpack(text) {
    try {
      const t = text.replace(/\s+/g, ''), at = t.indexOf(HEAD); if (at < 0 || t.length > 200000) return null;
      const w = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(at + HEAD.length).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
      return goodWork(w) && w.ops.length <= 400 ? clean(w) : null;
    } catch { return null; }
  }
  function take(w) { const item = { ...clean(w), id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() }; return set('works', [item, ...list()]) ? item : null; }
  const remove = id => set('works', list().filter(w => w.id !== id));

  function describe(op) {
    if (op.t === 'flip') return '뒤집기 단추를 눌러 종이를 뒤집으세요.';
    if (op.t === 'turn') return '돌리기 단추를 눌러 종이를 돌리세요.';
    if (op.t === 'crease') return '점선을 따라 접었다 펴서 선을 내세요.';
    if (op.dir === 'in') return '점선을 따라 겹 사이로 밀어 넣으세요.';
    return op.dir === 'back' ? '점선을 따라 뒤로 접으세요.' : '점선을 따라 앞으로 접으세요.';
  }
  function toPattern(w) {
    const F = root.Ori.fold;
    let s = F.start(w.start);
    const ops = w.ops.filter(op => { const next = F.applyOp(s, op), moved = next !== s; s = next; return moved; });
    return { id: w.id, name: w.name, level: '내 도안', mine: true, start: w.start, paper: w.paper, decor: root.Ori.stickers?.decor(w.stick) ?? [],
      steps: ops.map((op, i) => ({ op, text: (w.texts?.length === ops.length && w.texts[i]) || describe(op) })) };
  }

  root.Ori.store = { use: b => { box = b; }, get, set, list, save, remove, toPattern, describe, goodOps, goodStart, goodWork, change, pack, unpack, take, items, table };
})(globalThis);
