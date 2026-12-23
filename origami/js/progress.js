// 도안마다 접던 자리. 저장은 store가 하고, 여기서는 표를 읽고 고치는 셈만 한다.
// 표의 꼴: { [도안]: { n 접은 단계 수, order 접은 순서, sig 도안의 표시, paper 색종이, day 마지막으로 접은 날 } }
(root => {
  const MANY = 80;                       // 이만큼까지만 기억하고, 오래 안 접은 것부터 잊는다

  // 접는 방법을 짧은 글자로 줄인 표시. 도안이 바뀌면 달라지므로 옛 자리가 엉뚱한 단계로 이어지지 않는다
  function sig(ops) {
    const text = JSON.stringify(ops, (_, v) => typeof v === 'number' ? Math.round(v * 1e4) + 0 : v);
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36).padStart(4, '0');
  }
  const signs = new WeakMap();
  function mark(p) { if (!signs.has(p)) signs.set(p, sig(p.steps.map(s => s.op))); return signs.get(p); }

  // 책상을 저장하고 다시 열 때: 외워서 접기나 연습을 하던 중이면(keep이 거짓) 다시 열어도 접던 자리를 적지 않는다
  const sleep = S => S.steps && !S.keep ? { keep: false, mem: S.look.rec === 'mem' } : {}, wake = d => ({ keep: d?.keep !== false, mem: d?.mem === true });
  const drop = (table, id) => { const { [id]: _, ...rest } = table; return rest; };

  // 접을 때마다 고쳐 적는다. 한 단계도 안 접었으면 전에 접던 자리를 그대로 두고, 다 접으면 지운다
  function write(table, p, { n, order, paper, day }) {
    if (n <= 0) return table;
    const rest = drop(table, p.id);
    if (n >= p.steps.length) return rest;
    return Object.fromEntries([...Object.entries(rest), [p.id, { n, order, sig: mark(p), paper, day }]].slice(-MANY));
  }

  function read(table, p) {
    const d = table[p.id], all = p.steps.length;
    if (!d || typeof d !== 'object' || !Number.isInteger(d.n) || d.n <= 0 || d.n >= all || d.sig !== mark(p)) return null;
    if (!Array.isArray(d.order) || d.order.length !== all || new Set(d.order).size !== all || !d.order.every(i => Number.isInteger(i) && i >= 0 && i < all)) return null;
    const word = v => typeof v === 'string' ? v : null;
    return { n: d.n, order: d.order, paper: word(d.paper), day: word(d.day) };
  }

  (root.Ori ??= {}).progress = { sleep, wake, sig, read, write, drop };
})(globalThis);
