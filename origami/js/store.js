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

  const point = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
  const goodOp = o => o && (o.t === 'flip' || (o.t === 'turn' && Number.isFinite(o.deg)) ||
    ((o.t === 'fold' || o.t === 'crease') && point(o.grab) && Array.isArray(o.line) && o.line.length === 2 && o.line.every(point)));
  const goodOps = ops => Array.isArray(ops) && ops.every(goodOp);
  const goodStart = s => s && typeof s === 'object' && Number.isFinite(s.deg ?? 0) && typeof (s.up ?? false) === 'boolean';
  const good = w => w && goodStart(w.start) && typeof w.id === 'string' && typeof w.name === 'string' && goodOps(w.ops) && w.ops.length > 0;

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
    return { id: w.id, name: w.name, level: '내 도안', mine: true, start: w.start, paper: w.paper, decor: [],
      steps: ops.map(op => ({ op, text: describe(op) })) };
  }

  root.Ori.store = { use: b => { box = b; }, get, set, list, save, remove, toPattern, goodOps, goodStart };
})(globalThis);
