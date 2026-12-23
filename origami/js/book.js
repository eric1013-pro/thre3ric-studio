// 도안을 짓는 도구. 좌표는 첫 장을 놓았을 때 기준이고, 뒤집은 뒤의 자리는 자동으로 옮긴다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const R = Math.SQRT1_2;                 // 마름모로 놓은 종이의 중심에서 꼭짓점까지
  const ALL = 99;

  // draw가 돌려주는 것: 완성작에 그릴 그림의 목록, 또는 { decor, open, pose3 }
  // open은 3D에서 다시 벌릴 단계의 이름표(b.fold의 as)와 각도, pose3는 세우는 각도
  function make(info, start, draw) {
    let state = F.start(start), W = [1, 0, 0, 1, 0, 0];
    const steps = [], tags = {}, at = p => G.apply(W, p);
    const push = (op, text, group, as) => { if (as) tags[as] = steps.length; steps.push({ op, text, ...(group && { group }) }); state = F.applyOp(state, op); };
    const b = {
      fold(line, grab, text, { n = 1, dir = 'front', t = 'fold', group, as } = {}) {
        // 잡는 점은 가장 가까운 꼭짓점에 정확히 붙인다
        let g = at(grab), d = .004;
        for (const f of state) for (const p of f.poly) if (G.dist(p, g) < d) { d = G.dist(p, g); g = p; }
        push({ t, line: line.map(at), grab: g, n, dir }, text, group, as);
      },
      bring(from, to, text, o) { b.fold(G.bisector(from, to), from, text, o); },
      // 왼쪽 동작과 그 거울상. 두 단계는 어느 쪽을 먼저 접어도 된다
      pair(line, grab, left, right, o = {}) {
        const group = o.group ?? 'g' + steps.length;
        b.fold(line, grab, left, { ...o, group, ...(o.as && { as: o.as + 'L' }) });
        b.fold(line.map(flipX), flipX(grab), right, { ...o, group, ...(o.as && { as: o.as + 'R' }) });
      },
      pairBring(from, to, left, right, o) { b.pair(G.bisector(from, to), from, left, right, o); },
      // 좌우가 같은 모양이면 뒤집은 뒤에도 보이는 대로 왼쪽과 오른쪽을 쓴다
      flip(text = '뒤집기 단추를 눌러 종이를 뒤집으세요.', even = false) {
        const x = F.center(state)[0];
        push({ t: 'flip' }, text);
        if (!even) W = G.mul([-1, 0, 0, 1, 2 * x, 0], W);
      },
      get state() { return state; }
    };
    const out = draw(b) ?? [], { decor = [], open = [], ...rest } = Array.isArray(out) ? { decor: out } : out;
    return { ...info, start, steps, decor: decor.map(d => ({ ...d, pts: d.pts.map(at) })), open: open.map(({ as, ...o }) => ({ i: tags[as], ...o })), ...rest };
  }
  const flipX = ([x, y]) => [-x, y];
  const pair = (b, line, grab, left, right, o) => b.pair(line, grab, left, right, o);
  const eyes = (x, y, r, c) => [{ k: 'dot', pts: [[-x, y]], r, ...(c && { c }) }, { k: 'dot', pts: [[x, y]], r, ...(c && { c }) }];
  const glint = (x, y, r = .0075) => [-x, x].map(v => ({ k: 'dot', pts: [[v + r * 1.2, y - r * 1.3]], r, c: '#fff' }));
  const blush = (x, y, r = .042, c = 'rgba(224,72,52,.32)') => [-x, x].map(v => ({ k: 'oval', pts: [[v, y]], r, c }));
  const mouth = (x, y, w = .05, h = .03) => [{ k: 'line', pts: [[x - w, y + h], [x - w * .45, y + h * 1.25], [x, y], [x + w * .45, y + h * 1.25], [x + w, y + h]] }];
  // 수평선, 수직선, 점에서 각도로 뻗는 선(오른쪽이 0도, 아래가 90도)
  const h = y => [[-1, y], [1, y]], v = x => [[x, -1], [x, 1]];
  const ray = (p, deg) => { const r = deg * Math.PI / 180; return [p, [p[0] + Math.cos(r), p[1] + Math.sin(r)]]; };
  const DIAMOND = { deg: 45, up: false }, SQUARE = { deg: 0, up: false };

  // 학 기본형까지의 열 단계. 학과 새 도안이 함께 쓴다
  const tip = [0, R], K = [-(Math.SQRT2 - 1) / 2, R - .5];        // 주머니의 열린 끝, 꽃잎이 접히는 모서리
  function birdbase(b) {
    const side = [tip, [-Math.tan(Math.PI / 8), R - 1]];
    b.bring([0, -R], tip, '위쪽 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
    b.pairBring([-R, 0], tip, '왼쪽 끝을 두 겹 사이로 밀어 넣어 아래 꼭짓점에 맞추세요.', '오른쪽 끝도 겹 사이로 밀어 넣으세요. 사각 주머니가 됩니다.', { dir: 'in', group: 'a' });
    for (const g of ['b', 'c']) {
      if (g === 'c') b.flip('뒤집기 단추를 눌러 뒷면이 보이게 하세요.', true);
      b.pair(side, [-R / 2, R / 2], '앞쪽 주머니의 왼쪽 모서리를 겹 사이로 밀어 넣으세요.', '오른쪽 모서리도 똑같이 밀어 넣으세요.', { dir: 'in', group: g });
      b.fold(h(K[1]), tip, '앞 장의 아래 끝을 위로 올려 접으세요. 날개가 됩니다.');
    }
  }

  root.Ori.book = { birdbase, K, make, pair, eyes, glint, blush, mouth, h, v, ray, flipX, R, ALL, DIAMOND, SQUARE, COLOR: { deg: 45, up: true }, COLORSQ: { deg: 0, up: true } };
})(globalThis);
