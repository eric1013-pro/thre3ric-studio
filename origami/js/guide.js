// 따라 접기 판정: 손으로 접은 것이 도안의 단계와 같은지 본다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const LAND = .07, NEAR = .03;   // 접힌 자리와 잡은 점이 이만큼까지 어긋나도 맞게 접은 것으로 본다

  const target = op => G.reflect(op.grab, op.line);
  const same = (a, b) => a.size === b.size && [...a].every(i => b.has(i));

  // 도안의 선에서 움직여야 하는 겹
  const wanted = (state, op) => F.pick(F.options(state, op.line, op.grab, op.dir), op.n)?.set;

  function sameLayers(state, op, user) {
    // 선만 내는 단계는 어느 쪽에서 접어도 결과가 같다
    if (op.t === 'fold' && G.side(op.grab, op.line) * G.side(user.grab, op.line) <= 0) return false;
    // 선만 낼 때는 선이 지나가는 겹만 같으면 된다. 선 바깥에 통째로 놓인 겹은 쪽마다 다르다
    const cut = set => op.t === 'fold' ? set : new Set([...set].filter(i => { const d = state[i].poly.map(p => G.side(p, op.line)); return Math.min(...d) < -1e-6 && Math.max(...d) > 1e-6; }));
    const w = wanted(state, op);
    return !!w && F.options(state, op.line, user.grab, op.dir).some(o => same(cut(o.set), cut(w)));
  }

  function sameLanding(state, op, user) {
    // 가늘고 긴 조각은 잡은 점이 거의 맞아도 먼 끝이 크게 벌어지므로, 잡은 점이 제자리에 닿으면 맞는 것으로 본다
    if (G.dist(G.reflect(op.grab, user.line), target(op)) < NEAR) return true;
    const s = Math.sign(G.side(op.grab, op.line));
    for (const i of wanted(state, op) ?? []) for (const p of state[i].poly) {
      if (G.side(p, op.line) * s <= 0) continue;
      if (G.dist(G.reflect(p, op.line), G.reflect(p, user.line)) > LAND) return false;
    }
    return true;
  }

  // 지금 접어도 되는 단계들: 현재 단계와, 순서를 바꿔도 되는 같은 묶음의 단계
  function open(steps, index) {
    const out = [index], g = steps[index]?.group;
    for (let j = index + 1; g && steps[j]?.group === g; j++) out.push(j);
    return out;
  }

  function match(state, steps, index, user) {
    for (const j of open(steps, index)) {
      const op = steps[j].op;
      if (op.t !== user.t) continue;
      if (!op.line) return j;
      if (op.dir === user.dir && sameLayers(state, op, user) && sameLanding(state, op, user)) return j;
    }
    return -1;
  }

  // 틀렸을 때 알려줄 이유: 잡은 곳이 다른가, 접는 선이 다른가
  const reason = (state, step, user) => sameLayers(state, step.op, user) ? 'line' : 'grab';

  root.Ori.guide = { target, match, reason, open };
})(globalThis);
