// 연습장에서 쓰는 연습 문제. 접기마다 셋씩이고 큰 종이, 작은 자리, 두꺼운 종이의 차례로 놓는다.
// 앞 단계는 이미 접혀 있고 마지막 한 단계만 손으로 접는다. from이 그 단계의 번호다. 보통 도안과 같은 꼴이지만 도안집과 기록장에는 들어가지 않는다
(root => {
  const { book: B, geom: G, kinds } = root.Ori, { DIAMOND, SQUARE, R, ALL, tip, WING, K, h, v, ray } = B;
  const EDGE = [-R / 2, R / 2], TOP = [0, -R], LEFT = [-R, 0], RIGHT = [R, 0], NECK = ray([0, .262], 157), T = '점선을 따라 접으세요.';

  // ── 미리 접혀 있는 모양
  const none = () => {}, half = b => b.bring(TOP, tip, T), book = b => b.bring(LEFT, RIGHT, T);
  const pocket = b => b.squash(G.bisector(EDGE, [0, .5]), EDGE, T), leaf = b => b.petal(h(R / 2), [0, .5], T), face = b => { pocket(b); leaf(b); };
  // 개구리 기본형에서 마지막 날개 하나만 남은 모양
  const frog = b => { B.prelim(b); face(b); b.page(); face(b); b.flip(undefined, 'seen'); face(b); b.page(); };
  // 다리 둘을 가늘게 좁힌 학 기본형. 종이가 가장 두꺼운 곳에서 다리와 날개를 접는다
  const crane = b => { B.bird(b, null); B.slim(b); b.flip(undefined, 'seen'); B.slim(b); };
  const coneIn = b => { B.kite(b); b.fold(v(0), b.corner(-1), T, { n: ALL }); };
  const wing = o => (b, say) => b.fold(h(.03), WING, say, o);

  // ── [종이를 놓는 법, 미리 접혀 있는 모양, 손으로 접을 한 단계]
  const SET = {
    front: [[DIAMOND, none, (b, say) => b.bring(TOP, tip, say)], [DIAMOND, B.kite, (b, say) => b.fold(h(-.45), TOP, say)], [DIAMOND, crane, wing()]],
    back: [[SQUARE, none, (b, say) => b.bring([-.5, -.5], [-.5, .5], say, { dir: 'back' })], [DIAMOND, B.kite, (b, say) => b.fold(v(0), b.corner(-1), say, { dir: 'back', n: ALL })], [DIAMOND, crane, wing({ dir: 'back' })]],
    in: [[DIAMOND, half, (b, say) => b.tuck(G.bisector(LEFT, tip), LEFT, say)], [DIAMOND, B.prelim, (b, say) => b.tuck([tip, [-Math.tan(Math.PI / 8), R - 1]], EDGE, say)], [DIAMOND, crane, (b, say) => b.tuck(NECK, [-.006, .65], say)]],
    crease: [[SQUARE, none, (b, say) => b.bring([-.5, -.5], [-.5, .5], say, { t: 'crease' })], [DIAMOND, B.prelim, (b, say) => b.bring(EDGE, [0, .5], say, { t: 'crease' })], [DIAMOND, crane, wing({ t: 'crease' })]],
    squash: [[DIAMOND, b => { half(b); book(b); }, (b, say) => b.squash(G.bisector(RIGHT, tip), RIGHT, say)], [DIAMOND, B.prelim, (b, say) => b.squash(G.bisector(EDGE, [0, .5]), EDGE, say)], [DIAMOND, frog, (b, say) => b.squash(G.bisector(EDGE, [0, .5]), EDGE, say)]],
    petal: [[DIAMOND, B.prelim, (b, say) => b.petal(h(K[1]), tip, say)], [DIAMOND, b => { B.prelim(b); pocket(b); }, (b, say) => b.petal(h(R / 2), [0, .5], say)], [DIAMOND, b => { frog(b); pocket(b); }, (b, say) => b.petal(h(R / 2), [0, .5], say)]],
    ear: [[DIAMOND, b => b.bring(LEFT, RIGHT, T, { t: 'crease' }), (b, say) => b.ear([tip, [R - 1, 0]], LEFT, say)], [SQUARE, B.water, (b, say) => b.ear([[0, 0], G.mid([-.5, .5], [0, R])], [-.5, .5], say)], [DIAMOND, b => B.bird(b, null), (b, say) => b.ear([[K[0], K[1]], [0, K[1]]], WING, say)]],
    out: [[DIAMOND, book, (b, say) => b.out([[0, -.35], [1, -.15]], TOP, say)], [DIAMOND, coneIn, (b, say) => b.out(ray([0, .3], -40), tip, say)],
      [DIAMOND, b => { crane(b); b.tuck(NECK, [-.006, .65], T); }, (b, say) => { const beak = G.reflect(tip, NECK), nape = G.lerp(beak, [0, .262], .15 / G.dist(beak, [0, .262])); b.out(ray(nape, 80), beak, say); }]],
    sink: [[DIAMOND, B.prelim, (b, say) => b.sink(h(.2), [0, 0], say)], [SQUARE, B.water, (b, say) => b.sink(h(.15), [0, 0], say)], [DIAMOND, b => B.frog(b, null), (b, say) => b.sink(h(.16), [0, 0], say)]]
  };
  const PAPER = { front: 'dahong', back: 'gam', in: 'chija', crease: 'yeondu', squash: 'haneul', petal: 'bunhong', ear: 'bichwi', out: 'bora', sink: 'jjok' };

  root.Ori.drills = kinds.list.flatMap(k => (SET[k.id] ?? []).map(([start, prep, goal], i) => {
    let from = 0; const id = `drill-${k.id}-${i + 1}`;
    const p = B.make({ id, name: k.name, level: '쉬움', paper: PAPER[k.id] ?? 'dahong', drill: true, mine: true }, start, b => { prep(b); from = b.count; goal(b, k.say); });
    return { id, kind: k.id, size: i, p, get from() { return p.steps.length && from; } };
  }));
})(globalThis);
