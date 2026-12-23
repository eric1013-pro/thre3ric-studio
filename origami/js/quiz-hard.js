// 어려운 도전 문제. 이름과 접는 법만 글로 적어 두고, 종이는 그 문제를 처음 볼 때 접는다. 묶음과 문제의 자리는 별을 적는 이름표이므로 끝에 더하기만 한다.
//
// 한 문제  [이름, 시작하는 모양, 접는 법, 통과 점수]
// 접는 법  접기를 ';'로 나눈다. 한 접기는 '종류 잡는점 선'이고, 앞에 '='를 붙이면 거울상까지 두 번 접는다
//   종류   front 앞의 한 묶음을 앞으로 · all 모두 앞으로 · back 모두 뒤로 · one 뒤의 한 묶음을 뒤로 · in 안으로 · squash 눌러 · petal 꽃잎 · ear 토끼 귀 · out 밖으로 뒤집어 · sink 가라앉혀
//   선     > q      잡은 점이 점 q에 닿게. q는 꼭짓점이나 변의 가운데
//          | p q    두 점을 잇는 선
//          ^ o p q  o에서 p와 q로 벌어진 각을 반으로 나누는 선. 토끼 귀에서는 o가 귀의 밑동이다
//          _ p      점 p를 지나는 가로선
//          ~ o p    꽃잎의 축: 잡은 끝에서 o와 p로 벌어진 각을 반으로 나눈 선이 변 op와 만나는 높이. 끝이 가장 높이 올라간다
// 점은 그때 종이에 있는 꼭짓점을 대강 적은 것이다. 접을 때 가장 가까운 꼭짓점의 정확한 자리를 쓰므로 반올림한 수에서도 종이 부스러기가 생기지 않는다.
// 통과 점수는 정답(1)과 가장 닮은 잘못의 한가운데다. 덜 접은 것, 하나 빠뜨린 것, 방향이 다른 것을 모두 견주어 정했고 tests/quizhard.test.mjs가 다시 잰다
(root => {
  const { geom: G, fold: F, book: B } = root.Ori, { SQUARE, DIAMOND, COLORSQ } = B;
  // 시작하는 모양: 화면에 쓰는 이름(맨 종이는 없음), 종이를 놓는 법, 미리 접어 두는 것
  const BASES = {
    sheet: ['', SQUARE], diamond: ['', DIAMOND], kite: ['아이스크림 접기', DIAMOND, B.kite], prelim: ['사각 주머니', DIAMOND, B.prelim], water: ['삼각 주머니', SQUARE, B.water], waterC: ['삼각 주머니', COLORSQ, B.water],
    blintz: ['방석 접기', SQUARE, b => { for (const p of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) b.bring(p, [0, 0], ''); }]
  };
  // 맨 종이에서 시작할 때 거쳐 가는 모양: 사각 주머니, 삼각 주머니, 앞 장의 꽃잎 접기, 학 기본형
  const PRE = 'front 0,-.707 > 0,.707; = in -.707,0 > 0,.707', WAT = 'front -.5,-.5 > -.5,.5; = in -.5,0 > 0,.5', PET = 'petal 0,.707 ~ 0,0 -.354,.354', BIRD = `${PRE}; ${PET}; flip; ${PET}`;
  const SETS = [
    { name: '새 접기 익히기', level: '어려움', say: '눌러 접기나 꽃잎 접기처럼 새로 배운 접기를 써 보세요.', list: [
      ['크레용', 'kite', 'one 0,.707 > 0,-.707; front 0,-.707 > 0,-.293; = out -.293,0 > 0,0', .924],
      ['지갑', 'kite', 'out 0,-.293 > 0,.207; = squash -.414,.207 > -.207,.207; one 0,.707 > 0,-.043', .954],
      ['팽이', 'kite', '= out -.414,-.293 > 0,-.707; out 0,-.707 > 0,-1.293; out 0,-1.293 > 0,-1', .9],
      ['선물 상자', 'prelim', '= back -.354,.354 > 0,.354; all 0,.707 > 0,.354; sink 0,.53 > 0,.265', .916],
      ['다이아몬드', 'blintz', '= in -.5,0 | 0,.5 .5,0; = ear -.5,.5 ^ -.5,1 -.5,.5 0,.5', .958],
      ['기와집', 'sheet', 'back -.5,-.5 > -.5,.5; = front -.5,0 > 0,0; = squash 0,0 > -.25,.25', .9],
      ['텐트', 'sheet', `${WAT}; = in -.5,.5 ^ 0,0 -.5,.5 0,.5; out 0,.707 > 0,.25`, .955],
      ['난쟁이', 'diamond', `${PRE}; ${PET}; = squash -.354,.354 ^ -.207,.207 -.354,.354 0,.707`, .9]
    ] },
    { name: '기본형 너머', level: '어려움', say: '미리 접어 둔 기본형에서 이어서 접어요.', list: [
      ['서커스 천막', 'prelim', 'front 0,.707 > 0,0; back 0,.707 > 0,.354; = squash -.354,.354 ^ 0,0 -.354,.354 -.177,.53', .937],
      ['크루아상', 'blintz', 'in 0,0 > 0,-.25; = squash -.5,-.25 ^ -.375,-.125 -.5,-.25 .375,-.125; back 0,-.5 > 0,-.25', .955],
      ['하얀 산타 모자', 'waterC', '= back -.5,.5 ^ 0,0 -.5,.5 0,.5; petal 0,.5 ~ 0,0 -.207,.5; out 0,.414 > 0,.207', .9],
      ['우주선', 'water', '= in -.5,.5 ^ 0,0 -.5,.5 0,.5; = squash -.5,.5 ^ 0,0 -.5,.5 -.207,.5', .967],
      ['배고픈 아기 새', 'blintz', 'in 0,0 > 0,-.25; = front -.5,-.25 > 0,-.5; out 0,-.25 > 0,-.125', .9],
      ['복면 고양이', 'water', 'out 0,.5 > 0,.25; sink 0,0 > 0,.25; = back -.375,.375 > .125,.125', .922],
      ['기울어진 창문', 'prelim', 'front 0,.707 > 0,0; = front -.354,.354 > -.177,.177; = out -.265,.265 > -.177,.354', .921],
      ['고봉밥', 'blintz', 'in 0,0 > 0,-.5; = out -.25,-.25 > -.125,-.375; = squash -.375,-.5 > -.375,-.625', .932],
      ['횃불', 'water', '= all -.5,.5 ^ 0,0 -.5,.5 0,.5; out 0,.5 > 0,.354; = squash -.207,.354 | -.177,.427 0,0', .909],
      ['나비넥타이', 'water', 'out 0,.5 > 0,0; = out -.5,0 > -.375,.125; = front -.5,0 > 0,.125', .97],
      ['아이스크림콘', 'kite', 'out 0,-.293 > 0,.207; = front -.311,-.043 > 0,.207; = out -.327,.295 > -.191,.126', .92],
      ['강아지 집', 'blintz', 'in 0,.5 > 0,-.5; = in -.5,0 > 0,0; = squash -.25,0 ^ -.25,-.25 -.25,0 0,0', .971],
      ['도깨비 탈', 'kite', 'out 0,-.293 > 0,.207; = squash -.414,.207 ^ -.311,-.043 -.414,.207 0,.207; = squash -.089,.089 ^ -.311,-.043 -.089,.089 0,.621', .97]
    ] },
    { name: '장인의 시험', level: '장인', say: '맨 종이에서 시작해요. 어떤 기본형이 필요한지부터 떠올려 보세요.', list: [
      ['마녀 모자', 'diamond', `${PRE}; ${PET}; out 0,.707 > 0,-.043; in 0,.332 > 0,.145`, .942],
      ['꽃다발', 'diamond', `${PRE}; ${PET}; = squash -.354,.354 ^ -.207,.207 -.354,.354 0,.707; one 0,.345 | -.128,.398 .128,.398`, .9],
      ['뾰족탑 궁전', 'diamond', `${PRE}; ${PET}; back 0,.707 > 0,.354; = ear -.207,.207 ^ -.073,.53 -.207,.207 0,-.293`, .97],
      ['립스틱', 'diamond', `${PRE}; ${PET}; = back -.207,.207 > -.104,.207; = out -.155,.552 > -.155,.354`, .917],
      ['보석 귀걸이', 'diamond', `${PRE}; front 0,.707 > 0,0; = front -.354,.354 > 0,.354; = ear -.354,.354 ^ 0,.707 -.354,.354 -.177,.177`, .97],
      ['솔개', 'diamond', `${BIRD}; = back -.207,.207 > -.104,.207; = squash -.155,.332 ^ -.155,.207 -.155,.332 .155,.207`, .9],
      ['불새', 'diamond', `${BIRD}; = all -.207,.207 > 0,.207; = squash -.104,.457 ^ -.104,.207 -.104,.457 .104,-.043`, .922]
    ] }
  ];

  const KIND = { front: ['fold', 'front', 1], all: ['fold', 'front', 99], back: ['fold', 'back', 99], one: ['fold', 'back', 1], in: ['fold', 'in', 1], squash: ['squash', 'front', 1], petal: ['petal', 'front', 1], ear: ['ear', 'front', 1], out: ['out', 'front', 1], sink: ['sink', 'in', 1] };
  const parts = text => text.split(';').map(t => t.trim()).filter(Boolean);
  // 접는 횟수는 글만 보고 안다. 뒤집기는 세지 않는다
  const folds = text => parts(text).reduce((n, t) => n + (t === 'flip' ? 0 : t[0] === '=' ? 2 : 1), 0);

  const from = (o, p) => { const d = G.dist(o, p); return [(p[0] - o[0]) / d, (p[1] - o[1]) / d]; };
  const half = (o, p, q) => { const a = from(o, p), b = from(o, q); return [o, [o[0] + a[0] + b[0], o[1] + a[1] + b[1]]]; };
  // 적어 둔 접기 하나를 지금 종이의 정확한 점으로 옮긴다
  function read(state, text) {
    const [kind, ...rest] = text.split(/\s+/), [t, dir, n] = KIND[kind], how = rest[1], all = state.flatMap(f => f.poly);
    const near = (list, w) => { const p = w.split(',').map(Number); let best = null, d = .012; for (const q of list) { const e = G.dist(p, q); if (e < d) { d = e; best = q; } } if (!best) throw new Error(`꼭짓점이 없음: ${text} (${w})`); return best; };
    const grab = near(all, rest[0]), [a, b, c] = rest.slice(2).map(w => near(how === '>' ? [...all, ...state.flatMap(f => f.poly.map((p, i) => G.mid(f.poly.at(i - 1), p)))] : all, w));
    const line = how === '>' ? G.bisector(grab, a) : how === '|' ? [a, b] : how === '_' ? B.h(a[1]) : how === '^' ? half(a, b, c) : B.h(G.cross(half(grab, a, b), [a, b])[1]);
    return { t, line, grab, n, dir };
  }
  function build([, base, text]) {
    const [, start, draw] = BASES[base], given = draw ? B.make({}, start, b => { draw(b); }).steps.map(s => s.op) : [], ops = [...given];
    let state = F.run(start, given);
    const put = op => { ops.push(op); state = F.applyOp(state, op); };
    for (const one of parts(text)) {
      if (one === 'flip') { put({ t: 'flip' }); continue; }
      const op = read(state, one.replace(/^=\s*/, '')), b = F.bbox(state), m = p => [b.x0 + b.x1 - p[0], p[1]];
      put(op); if (one[0] === '=') put({ ...op, line: op.line.map(m), grab: m(op.grab) });
    }
    return { start, ops, given: given.length };
  }
  root.Ori.quizHard = { SETS, BASES, folds, build };
})(globalThis);
