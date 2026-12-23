// 접기마다 하나씩 있는 본보기: 접기 바로 앞의 종이와 할 접기. 이름표 카드, 접기 고르기, 기호 설명이 함께 쓴다.
(root => {
  const { geom: G, fold: F, book } = root.Ori, { R, h, ray, DIAMOND } = book, tip = [0, R], top = [0, -R];
  const square = b => { b.bring(top, tip, '반'); b.pairBring([-R, 0], tip, '왼쪽', '오른쪽', { dir: 'in' }); }, half = b => b.bring(top, tip, '반');
  const DRAW = {
    front: b => b.fold([[-.5, -.2], [.5, -.2]], top, '앞'), back: b => b.fold([[-.5, -.2], [.5, -.2]], top, '뒤', { dir: 'back' }), crease: b => b.fold(h(-.2), top, '선', { t: 'crease' }),
    in: b => { half(b); b.fold(ray([-.36, 0], 112), [-R, 0], '안', { dir: 'in' }); },
    squash: b => { square(b); b.bring([-R / 2, R / 2], [0, .5], '눌러', { t: 'squash' }); },
    petal: b => { square(b); b.fold(h(R - .5), tip, '꽃잎', { t: 'petal' }); },
    ear: b => { const A = top, B = [-R, 0], C = [R, 0]; b.fold([C, G.mid(A, G.lerp(C, B, G.dist(A, C) / G.dist(B, C)))], A, '귀', { t: 'ear' }); },
    out: b => { half(b); b.fold(ray([-.36, 0], 62), [-R, 0], '밖', { t: 'out' }); },
    sink: b => { square(b); b.fold(h(.2), [0, 0], '가라앉혀', { t: 'sink', dir: 'in' }); }
  };
  const made = {};
  function of(id) {
    if (!made[id]) { const p = book.make({ id, name: id, paper: 'dahong' }, DIAMOND, b => { DRAW[id](b); }); made[id] = { state: F.run(p.start, p.steps.slice(0, -1).map(s => s.op)), op: p.steps.at(-1).op }; }
    return made[id];
  }
  root.Ori.samples = { of };
})(globalThis);
