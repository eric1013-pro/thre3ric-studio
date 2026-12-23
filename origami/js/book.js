// 도안을 짓는 도구. 좌표는 첫 장을 놓았을 때 기준이고, 뒤집은 뒤의 자리는 자동으로 옮긴다.
(root => {
  const { geom: G, fold: F } = root.Ori;
  const R = Math.SQRT1_2;                 // 마름모로 놓은 종이의 중심에서 꼭짓점까지
  const ALL = 99;

  // draw가 돌려주는 것: 완성작에 그릴 그림의 목록, 또는 { decor, open, pose3 }
  // open은 3D에서 다시 벌릴 단계의 이름표(b.fold의 as)와 각도, pose3는 세우는 각도
  // 도안이 많아도 첫 화면이 느려지지 않게, 접어 만드는 일은 처음 쓸 때 한다. info.n은 미리 적어 두는 단계 수
  const LATE = ['steps', 'decor', 'open', 'parts', 'pose', 'pose3', 'view'];
  function make(info, start, draw) {
    const { n, ...plain } = info; let built = null; const get = () => built ??= build(start, draw), p = { ...plain, start };
    for (const k of LATE) Object.defineProperty(p, k, { enumerable: true, get: () => get()[k] ?? info[k] });
    return Object.defineProperty(p, 'count', { enumerable: true, get: () => n ?? get().steps.length });
  }
  function build(start, draw) {
    let state = F.start(start), W = [1, 0, 0, 1, 0, 0];
    const steps = [], parts = [], tags = {}, at = p => G.apply(W, p);
    // 종이의 자리를 보이는 좌표로 되돌린다
    const back = ([x, y]) => { const d = W[0] * W[3] - W[1] * W[2]; return [(W[3] * (x - W[4]) - W[2] * (y - W[5])) / d, (W[0] * (y - W[5]) - W[1] * (x - W[4])) / d]; };
    const push = (op, text, group, as, page) => { if (as) tags[as] = steps.length; steps.push({ op, text, ...(group && { group }), ...(page && { page }) }); state = F.applyOp(state, op); };
    const b = {
      fold(line, grab, text, { n = 1, dir = 'front', t = 'fold', group, as, page } = {}) {
        // 잡는 점은 가장 가까운 꼭짓점에 정확히 붙인다
        let g = at(grab), d = .004;
        for (const f of state) for (const p of f.poly) if (G.dist(p, g) < d) { d = G.dist(p, g); g = p; }
        push({ t, line: line.map(at), grab: g, n, dir }, text, group, as, page);
      },
      bring(from, to, text, o) { b.fold(G.bisector(from, to), from, text, o); },
      // 왼쪽 동작과 그 거울상. 두 단계는 어느 쪽을 먼저 접어도 된다
      pair(line, grab, left, right, o = {}) {
        const group = o.group ?? 'g' + steps.length;
        b.fold(line, grab, left, { ...o, group, ...(o.as && { as: o.as + 'L' }) });
        b.fold(line.map(flipX), flipX(grab), right, { ...o, group, ...(o.as && { as: o.as + 'R' }) });
      },
      pairBring(from, to, left, right, o) { b.pair(G.bisector(from, to), from, left, right, o); },
      // 글이 [왼쪽, 오른쪽]이면 거울상까지 두 단계, 하나면 한 단계
      side(line, grab, text, o) { Array.isArray(text) ? b.pair(line, grab, ...text, o) : b.fold(line, grab, text, o); },
      // 새 접기. 선의 뜻은 저마다 다르다: 눌러 접기는 남는 겹에 생기는 선, 꽃잎 접기는 들어 올리는 축, 토끼 귀는 [귀 밑동 C, 이등분선 위의 점]
      squash(line, grab, text, o) { b.side(line, grab, text, { ...o, t: 'squash' }); },
      petal(line, grab, text, o) { b.side(line, grab, text, { ...o, t: 'petal' }); },
      ear(line, grab, text, o) { b.side(line, grab, text, { ...o, t: 'ear' }); },
      out(line, grab, text, o) { b.side(line, grab, text, { ...o, t: 'out' }); },
      sink(line, grab, text, o) { b.side(line, grab, text, { ...o, t: 'sink', dir: 'in' }); },
      tuck(line, grab, text, o) { b.side(line, grab, text, { ...o, dir: 'in' }); },
      // 가운데 선에서 왼쪽 앞의 leaves장을 오른쪽으로 넘긴다. 접기로 세지 않는다. 잡는 곳은 넘어가는 장의 바깥 모서리
      page(text = '왼쪽 앞 장을 책장처럼 오른쪽으로 넘기세요.', { leaves = 1, ...o } = {}) {
        const line = v(0).map(at), left = p => back(p)[0] < -1e-4, top = state.findLast(f => f.poly.some(left)), g = top && G.centroid([...top.poly.filter(left), ...top.poly.filter(p => Math.abs(back(p)[0]) < 1e-4)].slice(0, 3));
        const set = g && F.options(state, line, G.lerp(g, top.poly.find(left), .5), 'front')[leaves - 1]?.set, grab = o.grab ?? b.corner(-1, set);
        // 잡는 점에서 세면 겹의 번호가 달라지므로, 넘길 장이 같은 번호를 다시 찾는다
        const same = set && F.options(state, line, at(grab), 'front').find(q => q.set.size === set.size);
        b.fold(v(0), grab, text, { ...o, n: same?.n ?? 1, page: true });
      },
      // 좌우가 같은 모양이면(true) 뒤집은 뒤에도 보이는 대로 왼쪽과 오른쪽을 쓴다
      // 'seen'은 가운데 선 x=0은 그대로인데 한쪽이 무거워 뒤집을 때 자리가 밀리는 모양에 쓴다. 이때도 보이는 대로 쓴다
      flip(text = '뒤집기 단추를 눌러 종이를 뒤집으세요.', even = false) {
        const M = [-1, 0, 0, 1, 2 * F.center(state)[0], 0];
        push({ t: 'flip' }, text);
        if (even === 'seen') W = G.mul(G.mul(M, W), [-1, 0, 0, 1, 0, 0]); else if (!even) W = G.mul(M, W);
      },
      // 지금 보이는 모양에서 맨 왼쪽(-1)이나 맨 오른쪽(1) 꼭짓점. 여럿이면 위에 놓인 겹
      corner(side = -1, set) {
        let best = null; state.forEach((f, i) => { if (!set || set.has(i)) for (const p of f.poly) { const q = back(p); if (!best || (q[0] - best[0]) * side > -1e-6) best = q; } });
        return best;
      },
      get count() { return steps.length; },
      // 여기서부터 새 구간. 이름은 이 구간이 끝나면 만들어져 있는 것으로 짓는다
      part(name) { parts.push({ at: steps.length, name }); },
      get state() { return state; }
    };
    const out = draw(b) ?? [], { decor = [], open = [], ...rest } = Array.isArray(out) ? { decor: out } : out;
    return { steps, parts, decor: decor.map(d => ({ ...d, pts: d.pts.map(at) })), open: open.map(({ as, ...o }) => ({ i: tags[as], ...o })), ...rest };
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
    b.part('사각 주머니');
    b.bring([0, -R], tip, '위쪽 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
    b.pairBring([-R, 0], tip, '왼쪽 끝을 두 겹 사이로 밀어 넣어 아래 꼭짓점에 맞추세요.', '오른쪽 끝도 겹 사이로 밀어 넣으세요. 사각 주머니가 됩니다.', { dir: 'in', group: 'a' });
    b.part('학 기본형');
    for (const g of ['b', 'c']) {
      if (g === 'c') b.flip('뒤집기 단추를 눌러 뒷면이 보이게 하세요.', true);
      b.pair(side, [-R / 2, R / 2], '앞쪽 주머니의 왼쪽 모서리를 겹 사이로 밀어 넣으세요.', '오른쪽 모서리도 똑같이 밀어 넣으세요.', { dir: 'in', group: g });
      b.fold(h(K[1]), tip, '앞 장의 아래 끝을 위로 올려 접으세요. 날개가 됩니다.');
    }
  }

  // ── 새 접기로 짓는 기본형. 모두 가운데 선이 x=0이고, 뒤집은 뒤에도 보이는 대로 좌표를 쓴다
  // 사각 주머니: 닫힌 끝 (0,0), 열린 끝 (0,R), 옆 모서리 (±R/2, R/2)
  function prelim(b) {
    b.bring([0, -R], tip, '위쪽 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
    b.tuck(G.bisector([-R, 0], tip), [-R, 0], ['왼쪽 끝을 두 겹 사이로 넣어 아래 꼭짓점에 맞추세요.', '오른쪽 끝도 넣으세요. 사각 주머니가 됩니다.']);
  }
  // 삼각 주머니(색종이를 네모로 놓고 시작): 닫힌 끝 (0,0), 밑변 (±.5, .5)
  function water(b) {
    b.bring([-.5, -.5], [-.5, .5], '위쪽 변을 아래쪽 변에 맞춰 반으로 접으세요.');
    b.tuck(G.bisector([-.5, 0], [0, .5]), [-.5, 0], ['왼쪽 위 모서리를 겹 사이로 밀어 넣으세요.', '오른쪽도 밀어 넣으세요. 삼각 주머니가 됩니다.']);
  }
  // 학 기본형: 다리 끝 (0,R) 둘, 날개 끝 WING이 앞뒤로 하나씩
  const WING = [0, 2 * K[1] - R];
  function bird(b, name = '학 기본형') {
    if (name) b.part(name);
    prelim(b);
    b.petal(h(K[1]), tip, '꽃잎 접기: 앞 장의 아래 끝을 위로 쭉 올리세요.');
    b.flip('뒤집으세요. 아직 접지 않은 주머니가 보여요.', 'seen');
    b.petal(h(K[1]), tip, '이쪽도 아래 끝을 위로 올려 꽃잎 접기를 하세요.');
  }
  // 개구리 기본형: 닫힌 끝 (0,0), 다리 끝 (0,R) 넷, 옆 모서리 KNEE. 다리가 좌우에 둘씩 갈라진 채로 끝나야 따로 꺾을 수 있다
  const KNEE = [-(1 - R) / 2, R / 2];
  function frog(b, names = ['개구리 기본형 앞쪽', '개구리 기본형']) {
    const e = [-R / 2, R / 2], face = (s, p) => { b.squash(G.bisector(e, [0, .5]), e, s); b.petal(h(R / 2), [0, .5], p); };
    if (names) b.part(names[0]);
    prelim(b);
    face('눌러 접기: 왼쪽 날개를 벌려 가운데로 누르세요.', '꽃잎 접기: 가운데 모서리를 위로 올리세요.');
    b.page();
    face('새로 나온 왼쪽 날개도 가운데로 눌러 접으세요.', '여기도 가운데 모서리를 올려 꽃잎 접기를 하세요.');
    if (names) b.part(names[1]);
    b.flip('뒤집으세요. 뒷면에도 날개 둘이 남아 있어요.', 'seen');
    face('뒷면의 왼쪽 날개를 가운데로 눌러 접으세요.', '가운데 모서리를 위로 올려 꽃잎 접기를 하세요.');
    b.page('뒷면에서도 앞 장을 책장처럼 오른쪽으로 넘기세요.');
    face('마지막 날개도 가운데로 눌러 접으세요.', '마지막 꽃잎 접기예요. 모서리를 위로 올리세요.');
  }
  // 물고기 기본형(세로): 긴 끝 (0,±R), 지느러미 둘은 위(1이면 아래)를 본다
  function fish(b, down = false, name = '물고기 기본형') {
    const C = [0, down ? -R : R], A = [-R, 0], q = 1 - R;       // 밑동 C와 삼각형의 내심을 잇는 선을 따라 눕힌다
    if (name) b.part(name);
    b.bring(A, [R, 0], '좌우로 반 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
    b.ear([C, [-q, 0]], A, ['토끼 귀 접기: 왼쪽 끝을 모아 가운데로 눕히세요.', '오른쪽 끝도 모아 토끼 귀 접기로 눕히세요.']);
  }
  // 연 모양: 뾰족한 끝 (0,R)
  function kite(b) { b.side(ray(tip, -112.5), [-R, 0], ['왼쪽 아래 변을 가운데 선에 맞춰 접으세요.', '오른쪽 아래 변도 가운데 선에 맞춰 접으세요.']); }

  // ── 좁히기와 꺾기
  // 꼭짓점 apex에서 갈라진 두 변을 가운데 선에 맞춰 접는다. deg는 가운데 선과 접는 선의 사이각
  function narrow(b, apex, deg = 11.25, text = ['왼쪽 변을 가운데 선에 맞춰 접으세요.', '오른쪽 변도 가운데 선에 맞춰 접으세요.'], o = {}) {
    b.side(ray(apex, (o.up ?? apex[1] > .3) ? -90 - deg : 90 + deg), o.grab ?? b.corner(-1), text, o);
  }
  const slim = (b, deg, text, o) => narrow(b, tip, deg, text, o);              // 아래로 모인 다리를 가늘게
  const stem = (b, deg, text, o) => narrow(b, [0, 0], deg, text, o);           // 개구리 기본형의 닫힌 끝을 가늘게
  const thin = (b, deg, text, o) => narrow(b, WING, deg, text, o);             // 학 기본형의 날개를 가늘게
  // 개구리 기본형의 네 면에 같은 일을 한다. face(0~3), 이름을 주면 앞쪽 둘과 뒤쪽 둘을 구간으로 나눈다
  function round(b, face, names) {
    if (names) b.part(names[0]);
    const two = () => b.page('왼쪽 앞의 두 장을 한꺼번에 오른쪽으로 넘기세요.', { leaves: 2 });
    face(0); two(); face(1);
    if (names) b.part(names[1]);
    b.flip('뒤집어서 뒷면도 똑같이 접을 준비를 하세요.', 'seen');
    face(2); two(); face(3);
  }
  // 뾰족한 끝을 여러 번 꺾는다. bends: [[앞에서 꺾은 자리에서의 거리, 새 방향(도), 'in'|'out'|'front'|'back', 겹]…], 첫 거리는 at에서 잰다
  // 글이 [왼쪽, 오른쪽]이면 왼쪽을 적고 거울상을 함께 접는다. 돌려주는 at은 마지막으로 꺾은 자리, tip은 끝점의 새 자리
  function leg(b, at, end, bends, texts, o = {}) {
    bends.forEach(([d, deg, how = 'in', n = 1], i) => {
      const l = G.dist(at, end); if (d) at = G.lerp(at, end, d / l);
      const a = Math.atan2(end[1] - at[1], end[0] - at[0]) * 180 / Math.PI, line = ray(at, (a + deg) / 2), text = texts[i];
      // 두 다리가 끝을 함께 쓰면 왼쪽(오른쪽) 다리만 덮인 곳을 살짝 비켜 잡는다
      const u = G.sub(end, at).map(v => v / G.dist(at, end)), s = o.side ?? (Array.isArray(text) ? -1 : 0), grab = i || !s ? end : [end[0] - u[0] * .057 + u[1] * .006 * s, end[1] - u[1] * .057 - u[0] * .006 * s];
      b.side(line, o.grabs?.[i] ?? grab, text, { n, ...(how === 'out' ? { t: 'out' } : { dir: how }), ...(o.as && { as: o.as + i }) });
      end = G.reflect(end, line);
    });
    return { at, tip: end };
  }
  // 진짜 접기의 수: 뒤집기, 돌리기, 책장 넘기기는 뺀다
  const folds = p => p.steps.filter(s => !s.page && s.op.t !== 'flip' && s.op.t !== 'turn').length;

  root.Ori.book = { prelim, water, bird, frog, fish, kite, narrow, slim, stem, thin, round, leg, folds, tip, WING, KNEE, birdbase, K, make, pair, eyes, glint, blush, mouth, h, v, ray, flipX, R, ALL, DIAMOND, SQUARE, COLOR: { deg: 45, up: true }, COLORSQ: { deg: 0, up: true } };
})(globalThis);
