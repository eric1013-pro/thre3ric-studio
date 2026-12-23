// 도안: 새, 바다, 꽃과 열매, 탈것, 물건, 계절
(root => {
  const { geom: G } = root.Ori, { make, eyes, glint, blush, mouth, birdbase, h, v, ray, K, R, ALL, DIAMOND, SQUARE, COLOR, COLORSQ } = root.Ori.book;
  const T = [0, -R], B = [0, R], L = [-R, 0], Q = [R, 0];
  const add = (...list) => root.Ori.patterns.push(...list);
  const mid = b => b.bring(L, Q, '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
  // 왼쪽 꼭짓점이 뾰족해지도록 위아래 변을 가운데 선에 맞춰 접는다
  const lie = (b, a, up, down, o = {}) => {
    b.fold(ray(L, -a), up, '위쪽 변을 가운데 선에 맞춰 접으세요.', { n: ALL, group: 'lie' + a, ...o });
    b.fold(ray(L, a), down, '아래쪽 변도 가운데 선에 맞추세요.', { n: ALL, group: 'lie' + a, ...o });
  };
  // 겹 사이로 꺾어 넣기. 점에서 a도로 뻗은 선을 따라 끝을 넣고, 새 끝의 자리를 돌려준다
  const bend = (b, at, a, tip, text) => { b.fold(ray(at, a), tip, text, { dir: 'in' }); return G.reflect(tip, ray(at, a)); };
  const back = (from, to, d) => { const l = G.dist(from, to); return G.lerp(to, from, d / l); };

  // ── 새
  add(
    make({ id: 'penguin', name: '펭귄', kind: 'bird', level: '쉬움', paper: 'penguin' }, DIAMOND, b => {
      b.pair([[-.33, -.6], [-.42, .6]], L, '왼쪽 끝을 앞으로 접어 날개를 만드세요.', '오른쪽 끝도 똑같이 접으세요.');
      b.fold(h(-.4), T, '위쪽 끝을 앞으로 내려 접으세요. 머리와 부리가 됩니다.');
      b.fold(h(.47), B, '아래쪽 끝을 뒤로 넘겨 접으세요.', { dir: 'back' });
      return [{ k: 'oval', under: true, pts: [[-.12, .475]], r: .085, c: '#f0962e' }, { k: 'oval', under: true, pts: [[.12, .475]], r: .085, c: '#f0962e' },
        ...eyes(.1, -.3, .034, '#fff'), ...eyes(.096, -.295, .017), { k: 'poly', c: '#f0962e', pts: [[-.05, -.205], [.05, -.205], [0, -.115]] }];
    }),
    make({ id: 'owl', name: '부엉이', kind: 'bird', level: '쉬움', paper: 'dotori' }, DIAMOND, b => {
      mid(b);
      b.pair(ray(B, -112.5), L, '왼쪽 아래 변을 가운데 선에 맞춰 접으세요.', '오른쪽 아래 변도 가운데 선에 맞추세요.');
      b.fold(h(R - 1), T, '위쪽 세모를 앞으로 내려 접으세요.');
      b.fold(h(-.06), [0, 2 * (R - 1) + R], '세모의 끝을 위로 접어 부리를 만드세요.', { n: 1 });
      b.fold(h(.4), B, '아래쪽 끝을 뒤로 접으세요.', { n: ALL, dir: 'back' });
      const f = (x, y) => ({ k: 'line', c: 'rgba(80,45,20,.55)', pts: [[x - .035, y], [x, y + .03], [x + .035, y]] });
      return [...eyes(.155, -.175, .105, '#fff6e2'), ...eyes(.15, -.17, .055), ...glint(.15, -.17, .018), { k: 'poly', c: '#f0962e', pts: [[-.042, -.12], [.042, -.12], [0, -.03]] },
        f(-.09, .06), f(.09, .06), f(0, .11), f(-.09, .17), f(.09, .17), f(0, .22), f(-.05, .29), f(.05, .29)];
    }),
    make({ id: 'parrot', name: '앵무새', kind: 'bird', level: '보통', paper: 'ttalgi', pose: 16 }, DIAMOND, b => {
      mid(b);
      b.pair(ray(T, 112.5), L, '왼쪽 위 변을 가운데 선에 맞춰 접으세요.', '오른쪽 위 변도 가운데 선에 맞추세요.');
      b.fold(v(0), [Math.SQRT2 - 1, 1 - R], '오른쪽 절반을 뒤로 접으세요.', { n: ALL, dir: 'back' });
      const n = [0, -.36], tip = bend(b, n, 221, T, '뾰족한 끝을 겹 사이로 넣어 옆으로 꺾으세요. 머리가 됩니다.');
      const d = k => G.lerp(tip, n, k), up = G.reflect([-.075, -.527], ray(n, 221));
      return [{ k: 'poly', c: '#f3b230', pts: [tip, d(.36), G.lerp(tip, up, .36 / G.dist(tip, up) * G.dist(tip, n))] }, { k: 'dot', c: '#fff', pts: [G.lerp(d(.62), up, .3)], r: .034 }, { k: 'dot', pts: [G.lerp(d(.6), up, .3)], r: .018 },
        { k: 'line', c: 'rgba(120,10,20,.45)', pts: [[-.05, .02], [-.2, .12], [-.31, .25]] }, { k: 'line', c: 'rgba(120,10,20,.45)', pts: [[-.05, .1], [-.16, .18], [-.24, .27]] }];
    }),
    make({ id: 'swan', name: '백조', kind: 'bird', level: '보통', paper: 'nun' }, DIAMOND, b => {
      const k = [1 - R, -(Math.SQRT2 - 1)];
      b.bring(T, B, '가로로 반을 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      lie(b, 22.5, T, B); b.flip();
      lie(b, 11.25, k, [k[0], -k[1]]);
      b.fold(h(0), [.4725, .2346], '아래쪽 절반을 뒤로 올려 접으세요. 접힌 선이 배가 됩니다.', { n: ALL, dir: 'back' });
      const n = [-.13, 0], tip = bend(b, n, 233, L, '가늘고 긴 끝을 겹 사이로 넣어 위로 꺾으세요. 목이 됩니다.'), e = back(n, tip, .16);
      bend(b, e, 231, tip, '목 끝을 겹 사이로 넣어 앞으로 꺾으세요. 머리가 됩니다.');
      bend(b, [.46, 0], 341, Q, '꼬리 끝도 겹 사이로 넣어 위로 살짝 꺾으세요.');
      return { decor: [], pose3: { rx: 90 } };
    }),
    make({ id: 'duck', name: '오리', kind: 'bird', level: '보통', paper: 'gaenari' }, COLOR, b => {
      const k = [1 - R, -(Math.SQRT2 - 1)];
      b.bring(T, B, '가로로 반을 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      lie(b, 22.5, T, B, { dir: 'back' });
      b.fold(h(0), [k[0], -k[1]], '아래쪽 절반을 뒤로 올려 접으세요.', { n: ALL, dir: 'back' });
      const n = [-.08, 0], tip = bend(b, n, 230, L, '왼쪽 끝을 겹 사이로 넣어 위로 꺾으세요. 목이 됩니다.'), e = back(n, tip, .23);
      const beak = bend(b, e, 230, tip, '목 끝을 겹 사이로 넣어 앞으로 꺾으세요. 머리가 됩니다.');
      bend(b, [.46, 0], 338, Q, '꼬리 끝도 겹 사이로 넣어 위로 꺾으세요.');
      const u = G.sub(e, beak), l = Math.hypot(...u), a = d => { const r = Math.atan2(u[1], u[0]) + d * Math.PI / 180; return [beak[0] + Math.cos(r) * .1, beak[1] + Math.sin(r) * .1]; };
      return { decor: [{ k: 'poly', c: '#ee7b30', pts: [beak, a(0), a(-22.5)] }, { k: 'dot', pts: [G.lerp(a(-12), e, .42)], r: .019 }, { k: 'line', c: 'rgba(160,110,0,.5)', pts: [[.12, -.2], [.24, -.12], [.4, -.13]] }], pose3: { rx: 90 } };
    }),
    make({ id: 'flybird', name: '날갯짓하는 새', kind: 'bird', level: '어려움', paper: 'jul' }, DIAMOND, b => {
      birdbase(b);
      const line = ray([0, .22], 162);
      b.pair(line, [-.006, .69], '왼쪽 다리를 겹 사이로 넣어 위로 꺾으세요. 목이 됩니다.', '오른쪽 다리도 똑같이 꺾으세요. 꼬리가 됩니다.', { dir: 'in' });
      const beak = G.reflect(B, line), e = back([0, .22], beak, .15);
      b.fold(ray(e, 20), beak, '목 끝을 겹 사이로 넣어 아래로 꺾으세요. 머리가 됩니다.', { dir: 'in' });
      const wing = [[-1, .02], [1, .12]];
      b.fold(wing, [0, 2 * K[1] - R], '앞쪽 날개를 비스듬히 내려 접으세요.', { as: 'front' });
      b.fold(wing, [0, 2 * K[1] - R], '뒤쪽 날개도 뒤로 비스듬히 내려 접으세요.', { dir: 'back', as: 'back' });
      return { open: [{ as: 'front', deg: 66, curl: 22 }, { as: 'back', deg: 66, curl: 22 }], pose3: { rx: 90 }, view: { yaw: 36, pitch: 28 } };
    })
  );

  add(
    make({ id: 'dino', name: '아기 공룡', kind: 'animal', level: '보통', paper: 'ip' }, COLOR, b => {
      const k = [1 - R, -(Math.SQRT2 - 1)];
      b.bring(T, B, '가로로 반을 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      lie(b, 22.5, T, B, { dir: 'back' });
      lie(b, 11.25, k, [k[0], -k[1]], { dir: 'back' });
      b.fold(h(0), [.4725, .2346], '아래쪽 절반을 뒤로 올려 접으세요.', { n: ALL, dir: 'back' });
      const n = [.0, 0], tip = bend(b, n, 223, L, '왼쪽 끝을 겹 사이로 넣어 위로 꺾으세요. 긴 목이 됩니다.'), e = back(n, tip, .19);
      const nose = bend(b, e, 224, tip, '목 끝을 겹 사이로 넣어 앞으로 꺾으세요. 머리가 됩니다.');
      bend(b, [.42, 0], 333, Q, '꼬리 끝도 겹 사이로 넣어 위로 꺾으세요.');
      const leg = (x, c) => ({ k: 'poly', under: true, c, pts: [[x - .045, -.03], [x + .045, -.03], [x + .038, .12], [x - .042, .12]] }), eye = G.lerp(nose, e, .6);
      return { decor: [leg(.13, '#4a7f4d'), leg(.35, '#4a7f4d'), leg(.06, '#5b9a5e'), leg(.28, '#5b9a5e'), { k: 'dot', c: '#fff', pts: [[eye[0], eye[1] - .024]], r: .022 }, { k: 'dot', pts: [[eye[0] - .003, eye[1] - .024]], r: .012 }], pose3: { rx: 90 } };
    })
  );

  // ── 바다
  add(
    make({ id: 'fish', name: '물고기', kind: 'sea', level: '쉬움', paper: 'mulgyeol', pose: -90 }, SQUARE, b => {
      b.bring([-.5, -.5], [-.5, .5], '위쪽 변을 아래쪽 변에 맞춰 반으로 접으세요.');
      b.pairBring([-.5, 0], [0, .5], '왼쪽 위 모서리를 두 겹 사이로 밀어 넣으세요.', '오른쪽 위 모서리도 겹 사이로 밀어 넣으세요.', { dir: 'in' });
      const a = ray([-.075, .075], 97);
      b.fold(a, [-.5, .5], '앞 장의 왼쪽 끝을 오른쪽 아래로 넘겨 접으세요.'); b.fold(a.map(([x, y]) => [-x, y]), [.5, .5], '앞 장의 오른쪽 끝은 왼쪽 아래로 넘겨 접으세요. 꼬리가 됩니다.');
      b.flip();
      return [...eyes(0, .19, .034, '#fff'), ...eyes(0, .185, .018), { k: 'line', c: 'rgba(255,255,255,.8)', pts: [[-.2, .3], [-.07, .335], [.07, .335], [.2, .3]] }];
    }),
    make({ id: 'whale', name: '고래', kind: 'sea', level: '쉬움', paper: 'jjok' }, COLOR, b => {
      b.bring(T, B, '가로로 반을 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.fold(ray(Q, 202.5), T, '오른쪽 위 변을 가운데 선에 맞춰 뒤로 접으세요.', { dir: 'back', group: 'k' }); b.fold(ray(Q, 157.5), B, '오른쪽 아래 변도 가운데 선에 맞춰 뒤로 접으세요.', { dir: 'back', group: 'k' });
      b.fold(v(-.5), L, '왼쪽 끝을 뒤로 접어 머리를 뭉툭하게 하세요.', { dir: 'back', n: ALL });
      b.fold(h(0), [R - 1, Math.SQRT2 - 1], '아래쪽 절반을 뒤로 올려 접으세요. 접힌 선이 배가 됩니다.', { n: ALL, dir: 'back' });
      bend(b, [.33, 0], 325, Q, '오른쪽 끝을 겹 사이로 넣어 위로 꺾으세요. 꼬리가 됩니다.');
      const s = '#8fd0ea';
      return { decor: [{ k: 'line', under: true, c: s, pts: [[-.25, -.34], [-.26, -.5], [-.33, -.56], [-.38, -.51]], w: .022 }, { k: 'line', under: true, w: .022, c: s, pts: [[-.25, -.34], [-.24, -.52], [-.17, -.57], [-.12, -.51]] },
        ...eyes(0, 0, 0).slice(2), { k: 'dot', pts: [[-.38, -.14]], r: .024, c: '#fff' }, { k: 'dot', pts: [[-.383, -.139]], r: .014 }, { k: 'line', c: '#fff', pts: [[-.5, -.07], [-.42, -.055], [-.33, -.075]] }], pose3: { rx: 90 } };
    }),
    make({ id: 'ray', name: '가오리', kind: 'sea', level: '쉬움', paper: 'haneul' }, COLOR, b => {
      b.pair(ray(B, -127), L, '왼쪽 아래 변을 뒤로 비스듬히 접으세요.', '오른쪽 아래 변도 뒤로 똑같이 접으세요.', { dir: 'back' });
      b.fold(h(-.6), T, '위쪽 끝을 뒤로 살짝 접으세요.', { dir: 'back' });
      b.pair([[-.13, -1], [-.2, 1]], [-.607, -.1], '왼쪽 날개를 접었다 펴서 선을 내세요.', '오른쪽 날개도 선을 내세요.', { t: 'crease', n: ALL, as: 'w' });
      return { decor: [{ k: 'line', under: true, c: '#5a9fc4', pts: [[0, .68], [.02, .82], [-.02, .95], [.03, 1.06]] }, ...eyes(.075, -.42, .022), ...glint(.075, -.42, .006), { k: 'line', pts: [[-.03, -.33], [0, -.315], [.03, -.33]] },
        ...[-1, 1].flatMap(s => [.0, .05, .1].map(d => ({ k: 'line', c: 'rgba(30,80,110,.4)', pts: [[s * .05, -.2 + d], [s * .09, -.21 + d]] })))], open: [{ as: 'wL', deg: 24, curl: 30 }, { as: 'wR', deg: 24, curl: 30 }], view: { yaw: -24, pitch: 40 } };
    }),
    make({ id: 'crab', name: '꽃게', kind: 'sea', level: '보통', paper: 'dahong' }, DIAMOND, b => {
      b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.fold(h(-.29), T, '위쪽 뾰족한 끝을 두 겹 모두 앞으로 내려 접으세요.', { n: ALL });
      const a = ray([-.24, 0], 212), tip = G.reflect(L, a);
      b.pair(a, L, '왼쪽 끝을 위로 올려 접어 집게발을 만드세요.', '오른쪽 끝도 똑같이 올려 접으세요.'); b.flip();
      b.pairBring(tip, [-.27, -.3], '왼쪽 집게 끝을 안쪽으로 접으세요.', '오른쪽 집게 끝도 안쪽으로 접으세요.', { n: 1 });
      const c = '#b8331f', leg = (y, d) => [-1, 1].map(s => ({ k: 'line', under: true, c, w: .024, pts: [[s * .3, y], [s * .47, y + d * .3], [s * .54, y + d]] }));
      return [...leg(-.15, .06), ...leg(-.1, .13), ...leg(-.06, .2), ...[-1, 1].map(s => ({ k: 'line', under: true, c, w: .02, pts: [[s * .08, -.27], [s * .09, -.37]] })), ...eyes(.09, -.385, .042, '#fff'), ...eyes(.088, -.382, .022), { k: 'line', pts: [[-.07, -.1], [0, -.075], [.07, -.1]] }, ...blush(.17, -.13, .034, 'rgba(255,220,200,.55)')];
    }),
    make({ id: 'shell', name: '조개', kind: 'sea', level: '쉬움', paper: 'bunhong' }, DIAMOND, b => {
      b.bring(T, B, '위 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
      b.pair([[-.42, -.02], [-.6, .12]], L, '왼쪽 끝을 뒤로 접으세요.', '오른쪽 끝도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      b.fold(v(0), [-.4457, 0], '가운데를 접었다 펴서 선을 내세요.', { t: 'crease', n: ALL, as: 'c' });
      b.pair(ray(B, -109), [-.4457, 0], '아래 꼭짓점에서 뻗는 선을 접었다 펴서 내세요.', '오른쪽도 똑같이 선을 내세요.', { t: 'crease', n: ALL, as: 'm' });
      const w = 'rgba(255,255,255,.75)';
      return { decor: [...[-34, -27, -11.5, 11.5, 27, 34].map(d => ({ k: 'line', c: w, w: .008, pts: [[Math.tan(d * Math.PI / 180) * .07, R - .07], [Math.tan(d * Math.PI / 180) * (R - .05), .05]] })), { k: 'dot', under: true, c: '#fffaf0', pts: [[.33, .5]], r: .07 }, { k: 'dot', under: true, c: '#fff', pts: [[.31, .48]], r: .02 }], open: [{ as: 'mL', deg: 340 }, { as: 'mR', deg: 340 }, { as: 'c', deg: 340 }] };
    })
  );

  // ── 꽃과 열매
  add(
    make({ id: 'leaf', name: '나뭇잎', kind: 'plant', level: '쉬움', paper: 'yeondu', pose: 28 }, COLOR, b => {
      b.pair(ray(T, 114), L, '왼쪽 위 변을 뒤로 접으세요.', '오른쪽 위 변도 뒤로 접으세요.', { dir: 'back' });
      b.pair(ray(B, -114), [-.43571, .27139], '왼쪽 아래 변도 뒤로 접으세요.', '오른쪽 아래 변도 뒤로 접으세요.', { dir: 'back', n: ALL });
      b.fold(v(0), [-R * Math.tan(24 * Math.PI / 180), 0], '가운데를 접었다 펴서 잎맥을 내세요.', { t: 'crease', n: ALL, as: 'mid' });
      const c = 'rgba(50,95,30,.5)';
      return { decor: [{ k: 'poly', under: true, c: '#7a9a35', pts: [[-.012, .6], [.012, .6], [.02, .86], [-.008, .87]] }, { k: 'line', c, pts: [[0, -.58], [0, .66]] }, ...[-.34, -.18, -.02, .14, .3].flatMap((y, i) => [-1, 1].map(s => ({ k: 'line', c, pts: [[0, y + .09], [s * [.09, .15, .2, .23, .19][i], y]] })))], open: [{ as: 'mid', deg: 34, curl: -18 }] };
    }),
    make({ id: 'tree', name: '소나무', kind: 'plant', level: '쉬움', paper: 'namu' }, DIAMOND, b => {
      mid(b);
      b.pair(ray(T, 112.5), L, '왼쪽 위 변을 가운데 선에 맞춰 접으세요.', '오른쪽 위 변도 가운데 선에 맞추세요.');
      b.fold(h(1 - R), B, '아래쪽 세모를 위로 올려 접으세요.');
      b.fold(h(.16), [0, 2 * (1 - R) - R], '세모의 끝을 아래로 내려 접으세요. 나무줄기가 됩니다.', { n: 1 });
      return [[-.09, -.12, '#f3b230'], [.08, -.02, '#e0452c'], [-.13, .1, '#fffdf7'], [.02, .13, '#f3b230'], [.18, .15, '#e0452c'], [.03, -.3, '#fffdf7']].map(([x, y, c]) => ({ k: 'dot', pts: [[x, y]], r: .024, c }));
    }),
    make({ id: 'sunflower', name: '해바라기', kind: 'plant', level: '보통', paper: 'gaenari' }, SQUARE, b => {
      for (const [y, w] of [[-.5, '위'], [.5, '아래']]) b.pairBring([-.5, y], [0, 0], `왼쪽 ${w} 모서리를 가운데에 맞춰 접으세요.`, `오른쪽 ${w} 모서리도 가운데에 맞추세요.`, { group: 'a' });
      for (const [y, w] of [[-1, '위'], [1, '아래']]) b.pairBring([-.012, y * .012], [-.355, y * .355], `왼쪽 ${w} 끝을 밖으로 내밀어 꽃잎을 만드세요.`, `오른쪽 ${w} 끝도 밖으로 내미세요.`, { group: 'b' });
      b.flip();
      const seeds = Array.from({ length: 34 }, (_, i) => { const r = Math.sqrt(i / 34) * .135, a = i * 2.39996; return { k: 'dot', c: '#4a2c16', r: .009, pts: [[Math.cos(a) * r, Math.sin(a) * r]] }; });
      return [{ k: 'poly', under: true, c: '#4d8b46', pts: [[-.02, .3], [.02, .3], [.02, 1.02], [-.02, 1.02]] }, { k: 'poly', under: true, c: '#67a95a', pts: [[0, .92], [-.16, .8], [-.28, .56], [-.08, .68]] }, { k: 'poly', under: true, c: '#5a9a50', pts: [[0, .98], [.17, .86], [.3, .62], [.09, .74]] }, { k: 'dot', pts: [[0, 0]], r: .17, c: '#7a4a26' }, ...seeds];
    }),
    make({ id: 'lotus', name: '연꽃', kind: 'plant', level: '어려움', paper: 'bunhong' }, SQUARE, b => {
      for (const [y, w] of [[-.5, '위'], [.5, '아래']]) b.pairBring([-.5, y], [0, 0], `왼쪽 ${w} 모서리를 가운데에 맞춰 접으세요.`, `오른쪽 ${w} 모서리도 가운데에 맞추세요.`, { group: 'a' });
      const four = [[[-.5, 0], '왼쪽'], [[.5, 0], '오른쪽'], [[0, -.5], '위쪽'], [[0, .5], '아래쪽']];
      four.forEach(([p, w]) => b.bring(p, [0, 0], `${w} 꼭짓점을 가운데에 한 번 더 맞춰 접으세요.`, { n: ALL, group: 'b' }));
      four.forEach(([p, w]) => b.bring(p.map(x => x * .024), p.map(x => x * .72), `${w} 끝을 밖으로 넘겨 꽃잎을 피우세요.`, { n: 1, group: 'c' }));
      for (const [y, w] of [[-1, '위'], [1, '아래']]) b.pairBring([-.012, y * .012], [-.152, y * .152], `그 아래에 있던 왼쪽 ${w} 끝도 살짝 밖으로 넘기세요.`, `오른쪽 ${w} 끝도 밖으로 넘기세요.`, { n: 1, group: 'd' });
      return [{ k: 'dot', pts: [[0, 0]], r: .055, c: '#f3c64a' }, ...Array.from({ length: 7 }, (_, i) => ({ k: 'dot', c: '#b9812a', r: .009, pts: [i ? [Math.cos(i * 1.047) * .032, Math.sin(i * 1.047) * .032] : [0, 0]] }))];
    }),
    make({ id: 'acorn', name: '도토리', kind: 'plant', level: '쉬움', paper: 'dotori' }, COLORSQ, b => {
      b.fold(h(-.2), [0, -.5], '위쪽 변을 앞으로 내려 접으세요. 도토리 모자가 됩니다.');
      b.pair(v(-.34), [-.5, .5], '왼쪽 변을 뒤로 접으세요.', '오른쪽 변도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      b.pair([[-.34, .16], [-.07, .5]], [-.34, .5], '왼쪽 아래 모서리를 뒤로 접으세요.', '오른쪽 아래 모서리도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      b.pair([[-.34, -.05], [-.15, -.2]], [-.34, -.2], '왼쪽 위 모서리도 뒤로 접으세요.', '오른쪽 위 모서리도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      const c = 'rgba(255,225,180,.35)';
      return [{ k: 'poly', under: true, c: '#5a3820', pts: [[-.025, -.18], [.025, -.18], [.04, -.31], [-.005, -.32]] }, ...[-.24, -.12, 0, .12, .24].flatMap(x => [{ k: 'line', c, pts: [[x - .05, -.12], [x, -.06], [x + .05, -.12]] }, { k: 'line', c, pts: [[x - .05, -.01], [x, .05], [x + .05, -.01]] }]), ...eyes(.1, .22, .022), ...mouth(0, .25, .035, .02), ...blush(.17, .26, .03)];
    }),
    make({ id: 'strawberry', name: '딸기', kind: 'plant', level: '쉬움', paper: 'ttalgi' }, COLOR, b => {
      b.fold(h(-.34), T, '위쪽 끝을 앞으로 내려 접으세요. 초록 꼭지가 됩니다.');
      b.pair([[-.38, -1], [-.44, 1]], L, '왼쪽 끝을 뒤로 접으세요.', '오른쪽 끝도 뒤로 접으세요.', { dir: 'back' });
      b.pair([[-.42, .02], [-.13, .56]], [-.42, .29], '왼쪽 아래를 뒤로 접어 둥글게 하세요.', '오른쪽 아래도 뒤로 접으세요.', { dir: 'back', n: ALL });
      return [{ k: 'poly', under: true, c: '#4f9a4a', pts: [[-.02, -.32], [.02, -.32], [.05, -.46], [.01, -.47]] }, ...[[-.27, -.12], [.27, -.12], [-.15, .02], [.15, .02], [-.28, .08], [.28, .08], [0, .12], [-.16, .2], [.16, .2], [0, .3], [-.09, .38], [.1, .38]].map(p => ({ k: 'slit', pts: [p], r: .02, c: '#ffe9a8' }))];
    }),
    make({ id: 'carrot', name: '당근', kind: 'plant', level: '쉬움', paper: 'danggeun', pose: 24 }, DIAMOND, b => {
      mid(b);
      b.pair(ray(B, -112.5), L, '왼쪽 아래 변을 가운데 선에 맞춰 접으세요.', '오른쪽 아래 변도 가운데 선에 맞추세요.');
      b.pair(ray(B, -101.25), [1 - Math.SQRT2, R - 1], '왼쪽 변을 가운데 선에 맞춰 한 번 더 접으세요.', '오른쪽 변도 한 번 더 접으세요.', { n: ALL });
      const c = 'rgba(150,65,10,.5)';
      return [...[[-.03, -.62, -.12, -.92], [0, -.62, .01, -.98], [.03, -.62, .14, -.9]].map(([x, y, a, z]) => ({ k: 'poly', under: true, c: '#5aa552', pts: [[x, y], [(x + a) / 2 - .045, (y + z) / 2], [a, z], [(x + a) / 2 + .045, (y + z) / 2]] })), { k: 'line', c, pts: [[-.1, -.12], [-.03, -.11]] }, { k: 'line', c, pts: [[.1, 0], [.03, .01]] }, { k: 'line', c, pts: [[-.075, .14], [-.02, .15]] }, { k: 'line', c, pts: [[.055, .28], [.015, .29]] }];
    }),
    make({ id: 'watermelon', name: '수박', kind: 'plant', level: '쉬움', paper: 'subak' }, COLORSQ, b => {
      b.fold(h(.3), [0, .5], '아래쪽 변을 가늘게 올려 접으세요. 초록 껍질이 됩니다.');
      b.pair([[0, -.46], [-.5, .24]], [-.5, -.5], '왼쪽 위를 뒤로 비스듬히 접으세요.', '오른쪽 위도 뒤로 접어 세모 조각을 만드세요.', { n: ALL, dir: 'back' });
      return [{ k: 'poly', c: '#f4f3dc', pts: [[-.4, .075], [.4, .075], [.416, .1], [-.416, .1]] }, ...[[-.02, -.26], [-.11, -.13], [.08, -.12], [-.2, .0], [0, -.01], [.2, .0]].map(p => ({ k: 'slit', pts: [p], r: .026, c: '#3a1d20' }))];
    }),
    make({ id: 'icecream', name: '아이스크림', kind: 'plant', level: '쉬움', paper: 'waffle' }, DIAMOND, b => {
      mid(b);
      b.pair(ray(B, -112.5), L, '왼쪽 아래 변을 가운데 선에 맞춰 접으세요.', '오른쪽 아래 변도 가운데 선에 맞추세요. 과자가 됩니다.');
      b.fold(h(-.56), T, '위쪽 끝을 뒤로 접으세요.', { dir: 'back' });
      b.pair([[-.26, -.5], [-.40, -.2]], [1 - Math.SQRT2, R - 1], '왼쪽 모서리를 뒤로 살짝 접으세요.', '오른쪽 모서리도 뒤로 살짝 접으세요.', { n: ALL, dir: 'back' });
      return [{ k: 'line', under: true, c: '#6f9a3c', pts: [[.02, -.6], [.05, -.72], [.12, -.76]] }, { k: 'dot', under: true, pts: [[.02, -.6]], r: .06, c: '#d92f45' }, ...[[-.12, -.42, .7, '#e0452c'], [.06, -.48, 2.2, '#2c5ba6'], [.17, -.38, .3, '#f3b230'], [-.02, -.36, 1.4, '#3fae96'], [-.2, -.33, 2.6, '#7a5bb0'], [.1, -.33, .9, '#e0452c']].map(([x, y, a, c]) => ({ k: 'line', c, pts: [[x - Math.cos(a) * .022, y - Math.sin(a) * .022], [x + Math.cos(a) * .022, y + Math.sin(a) * .022]] }))];
    })
  );

  // ── 탈것
  add(
    make({ id: 'glider', name: '글라이더', kind: 'ride', level: '보통', paper: 'gureum', pose: 40 }, SQUARE, b => {
      const n = [0, -.125];
      b.bring([-.5, -.5], [.5, -.5], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.pairBring([-.5, -.5], [0, 0], '왼쪽 위 모서리를 가운데 선에 맞춰 접으세요.', '오른쪽 위 모서리도 가운데 선에 맞추세요.');
      b.bring([0, -.5], [0, .25], '뾰족한 끝을 아래로 내려 접으세요.', { n: ALL });
      b.pair(ray(n, 135), [-.375, -.125], '왼쪽 위 모서리를 다시 가운데 선에 맞추세요.', '오른쪽 위 모서리도 가운데 선에 맞추세요.', { n: ALL });
      b.fold(v(0), [.5, .5], '오른쪽 절반을 뒤로 접으세요.', { n: ALL, dir: 'back', as: 'half' });
      b.fold([[-.10, -1], [-.13, 1]], [-.5, .5], '앞쪽 날개를 옆으로 넘겨 접으세요.', { n: 1, as: 'wing' });
      b.fold([[-.10, -1], [-.13, 1]], [-.5, .5], '뒤쪽 날개도 뒤로 똑같이 접으세요.', { n: 1, dir: 'back', as: 'wing2' });
      return { open: [{ as: 'half', deg: 160 }, { as: 'wing', deg: 82, curl: -14 }, { as: 'wing2', deg: 82, curl: -14 }], pose3: { ry: 90, up: .22 }, view: { yaw: 42, pitch: 30 } };
    }),
    make({ id: 'rocket', name: '로켓', kind: 'ride', level: '보통', paper: 'byeolmunui' }, SQUARE, b => {
      b.bring([-.5, -.5], [.5, -.5], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.pairBring([-.5, .5], [0, .5], '왼쪽 변을 가운데 선에 맞춰 접으세요.', '오른쪽 변도 가운데 선에 맞추세요.');
      b.pairBring([-.25, -.5], [0, -.25], '왼쪽 위 모서리를 가운데 선에 맞춰 접으세요.', '오른쪽 위 모서리도 가운데 선에 맞추세요.', { n: ALL });
      b.pair([[0, -.02], [-.24, .5]], [-.006, .5], '아래쪽 가운데에서 왼쪽 자락을 밖으로 비스듬히 접으세요.', '오른쪽 자락도 밖으로 접으세요. 날개가 됩니다.', { n: 1 });
      b.flip();
      return [{ k: 'poly', under: true, c: '#f3b230', pts: [[-.15, .48], [.15, .48], [.08, .7], [.03, .6], [0, .78], [-.04, .6], [-.09, .69]] }, { k: 'poly', under: true, c: '#e0452c', pts: [[-.08, .48], [.08, .48], [.02, .64], [-.02, .58], [-.05, .63]] },
        { k: 'dot', pts: [[0, -.1]], r: .095, c: '#fdf9ec' }, { k: 'dot', pts: [[0, -.1]], r: .07, c: '#7cc4e0' }, { k: 'line', c: '#fff', pts: [[-.035, -.115], [-.01, -.14]] }];
    }),
    make({ id: 'sailboat', name: '돛단배', kind: 'ride', level: '쉬움', paper: 'jul' }, COLOR, b => {
      b.fold(v(0), L, '반으로 접었다 펴서 돛대 선을 내세요.', { t: 'crease' });
      b.bring(T, B, '위 꼭짓점을 아래 꼭짓점에 맞춰 접으세요.');
      b.fold(h(.08), B, '앞 장을 조금 아래에서 다시 위로 접어 올리세요. 돛이 됩니다.', { n: 1 });
      b.fold(h(.3), B, '아래쪽 끝을 뒤로 접으세요. 배의 바닥이 됩니다.', { dir: 'back', n: ALL });
      return [{ k: 'line', under: true, c: '#8a5535', pts: [[0, -.5], [0, -.66]] }, { k: 'poly', under: true, c: '#e0452c', pts: [[0, -.66], [.17, -.6], [0, -.54]] }, { k: 'line', c: 'rgba(255,255,255,.9)', pts: [[-.5, .15], [.5, .15]] },
        ...[-.24, 0, .24].flatMap(x => [{ k: 'dot', pts: [[x, .215]], r: .03, c: '#fff' }, { k: 'dot', pts: [[x, .215]], r: .018, c: '#2b4a63' }])];
    }),
    make({ id: 'car', name: '자동차', kind: 'ride', level: '쉬움', paper: 'dahong' }, COLORSQ, b => {
      b.bring([-.5, -.5], [-.5, .5], '위쪽 변을 아래쪽 변에 맞춰 뒤로 반을 접으세요.', { dir: 'back' });
      b.fold([[-.5, .27], [-.2, 0]], [-.5, 0], '왼쪽 위 모서리를 뒤로 비스듬히 접으세요.', { n: ALL, dir: 'back' });
      b.fold([[.5, .2], [.3, 0]], [.5, 0], '오른쪽 위 모서리도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      b.fold(h(.42), [-.5, .5], '아래쪽 변을 뒤로 살짝 접으세요.', { n: ALL, dir: 'back' });
      const w = '#d8eef6', wheel = x => [{ k: 'dot', pts: [[x, .42]], r: .098, c: '#2e2c34' }, { k: 'dot', pts: [[x, .42]], r: .047, c: '#e8e4da' }];
      return [{ k: 'poly', c: w, pts: [[-.36, .205], [-.17, .035], [-.035, .035], [-.035, .205]] }, { k: 'poly', c: w, pts: [[.015, .035], [.275, .035], [.4, .16], [.4, .205], [.015, .205]] }, { k: 'line', c: 'rgba(90,15,5,.5)', pts: [[-.01, .24], [-.01, .4]] }, { k: 'line', c: 'rgba(90,15,5,.6)', pts: [[.04, .265], [.1, .265]] },
        { k: 'dot', pts: [[-.46, .31]], r: .03, c: '#ffe08a' }, { k: 'dot', pts: [[.468, .29]], r: .022, c: '#ffd0c4' }, ...wheel(-.27), ...wheel(.27)];
    })
  );

  // ── 물건
  add(
    make({ id: 'house', name: '집', kind: 'thing', level: '쉬움', paper: 'gam' }, SQUARE, b => {
      b.fold(h(-.18), [0, -.5], '위쪽 변을 앞으로 내려 접으세요. 지붕이 됩니다.');
      b.pair([[-.5, .14], [-.02, -.18]], [-.5, -.18], '왼쪽 위 모서리를 뒤로 비스듬히 접으세요.', '오른쪽 위 모서리도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      const w = '#7cc0de', f = '#8a5535', win = x => [{ k: 'poly', c: f, pts: [[x - .085, .2], [x + .085, .2], [x + .085, .35], [x - .085, .35]] }, { k: 'poly', c: w, pts: [[x - .07, .215], [x + .07, .215], [x + .07, .335], [x - .07, .335]] }, { k: 'line', c: f, pts: [[x, .21], [x, .34]] }, { k: 'line', c: f, pts: [[x - .075, .275], [x + .075, .275]] }];
      return [{ k: 'poly', under: true, c: '#a8553a', pts: [[.2, -.2], [.31, -.2], [.31, .02], [.2, .02]] }, { k: 'poly', c: f, pts: [[-.08, .22], [.08, .22], [.08, .5], [-.08, .5]] }, { k: 'dot', c: '#f3c64a', pts: [[.05, .37]], r: .013 }, ...win(-.29), ...win(.29)];
    }),
    make({ id: 'envelope', name: '편지 봉투', kind: 'thing', level: '쉬움', paper: 'hateu' }, DIAMOND, b => {
      b.pair(v(-.42), L, '왼쪽 끝을 안쪽으로 접으세요.', '오른쪽 끝도 안쪽으로 접으세요.');
      b.fold(h(.25), B, '아래쪽 끝을 위로 올려 접으세요.', { n: ALL });
      b.fold(h(-.25), T, '위쪽 끝을 내려 접어 뚜껑을 덮으세요.', { n: ALL, as: 'lid' });
      const c = '#c92f3c', x = 0, y = .17, r = .055;
      return { decor: [{ k: 'poly', c, pts: Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832; return [x + r * Math.sin(a) ** 3, y - r / 16 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }) }], open: [{ as: 'lid', deg: 158 }] };
    }),
    make({ id: 'heart', name: '하트', kind: 'thing', level: '보통', paper: 'hong' }, DIAMOND, b => {
      const c = [0, R / 4], e = [-R * .75, R / 4], up = ray(c, 225);
      b.bring(T, [0, 0], '위 꼭짓점을 종이 한가운데에 맞춰 접으세요.');
      b.bring(B, [0, -R / 2], '아래 꼭짓점을 윗변에 맞춰 올려 접으세요.', { n: ALL });
      b.pair(up, e, '왼쪽 아래 변을 가운데 선에 맞춰 올려 접으세요.', '오른쪽 아래 변도 가운데 선에 맞추세요.', { n: ALL });
      const top = G.reflect(L, up);
      b.pair(h(top[1] + .075), top, '왼쪽 위 뾰족한 끝을 접으세요.', '오른쪽 위 끝도 접으세요.', { n: ALL });
      b.pair([[-.42, -.12], [-.26, -.47]], [-R / 2, -R / 2 + .0], '왼쪽 바깥 모서리도 접어 둥글게 하세요.', '오른쪽 바깥 모서리도 접으세요.', { n: ALL });
      b.flip();
      b.fold(v(0), [-.35, -.18], '가운데를 접었다 펴서 선을 내세요.', { t: 'crease', n: ALL, as: 'mid' });
      return { decor: [], open: [{ as: 'mid', deg: 26, curl: -10 }] };
    }),
    make({ id: 'hat', name: '고깔모자', kind: 'thing', level: '쉬움', paper: 'sinmun' }, SQUARE, b => {
      b.fold(h(-.2), [-.5, -.5], '위쪽 변을 앞으로 내려 접으세요.');
      b.pairBring([-.5, -.2], [0, .3], '왼쪽 위 모서리를 가운데 선에 맞춰 접으세요.', '오른쪽 위 모서리도 가운데 선에 맞추세요.', { n: ALL });
      b.fold(h(.3), [-.5, .5], '아래쪽 남은 부분을 위로 접어 올리세요. 모자의 챙이 됩니다.', { n: 1 });
    }),
    make({ id: 'crown', name: '왕관', kind: 'thing', level: '보통', paper: 'geum' }, DIAMOND, b => {
      b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.fold(h(-.24), T, '위쪽 끝을 두 겹 모두 앞으로 내려 접으세요.', { n: ALL });
      b.fold(h(-.1), [0, R - .48], '내린 끝을 다시 위로 올려 접으세요. 가운데 뾰족탑이 됩니다.', { n: ALL });
      b.pair(ray([-.27, 0], 221), L, '왼쪽 끝을 위로 올려 접으세요.', '오른쪽 끝도 위로 올려 접으세요.');
      b.flip();
      const c = ['#e0452c', '#2c5ba6', '#3fae96'];
      return [{ k: 'poly', c: '#b9812a', pts: [[-.325, -.02], [.325, -.02], [.345, -.045], [-.345, -.045]] }, ...[[-.27, 1], [-.135, 2], [0, 0], [.135, 2], [.27, 1]].map(([x, i]) => ({ k: 'oval', c: c[i], pts: [[x, -.12]], r: .036 })), ...[-.27, 0, .27].map(x => ({ k: 'dot', c: 'rgba(255,255,255,.75)', pts: [[x - .01, -.127]], r: .008 }))];
    }),
    make({ id: 'pencil', name: '연필', kind: 'thing', level: '쉬움', paper: 'chija', pose: 38 }, SQUARE, b => {
      b.fold(h(.1), [-.5, .5], '아래쪽 변을 위로 올려 접으세요. 연필의 몸통이 됩니다.');
      b.pair(v(-.24), [-.5, -.5], '왼쪽 변을 뒤로 접으세요.', '오른쪽 변도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      b.pair(v(-.115), [-.24, -.5], '왼쪽 변을 뒤로 한 번 더 접으세요.', '오른쪽 변도 뒤로 한 번 더 접으세요.', { n: ALL, dir: 'back' });
      b.pair([[0, -.5], [-.115, -.3]], [-.115, -.5], '왼쪽 위 모서리를 뒤로 비스듬히 접으세요.', '오른쪽 위 모서리도 뒤로 접어 뾰족하게 하세요.', { n: ALL, dir: 'back' });
      const c = 'rgba(150,95,0,.45)';
      return [{ k: 'poly', c: '#3a3844', pts: [[0, -.499], [.03, -.447], [0, -.44], [-.03, -.447]] }, { k: 'line', c, pts: [[-.04, -.29], [-.04, 0]] }, { k: 'line', c, pts: [[.04, -.29], [.04, 0]] }, { k: 'poly', c: '#ee8ca2', pts: [[-.115, .035], [.115, .035], [.115, .1], [-.115, .1]] }, { k: 'poly', c: '#b9c2c6', pts: [[-.115, 0], [.115, 0], [.115, .037], [-.115, .037]] }];
    }),
    make({ id: 'umbrella', name: '우산', kind: 'thing', level: '쉬움', paper: 'mulbang' }, DIAMOND, b => {
      b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.pair([[-.6, -.2], [-.5, .1]], L, '왼쪽 끝을 뒤로 살짝 접으세요.', '오른쪽 끝도 뒤로 살짝 접으세요.', { n: ALL, dir: 'back' });
      b.pair([T, [-.2, 0]], [-.53333, 0], '꼭대기에서 비스듬히 접었다 펴서 왼쪽 살을 내세요.', '오른쪽 살도 똑같이 내세요.', { t: 'crease', n: ALL, as: 'rib' });
      const j = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [.07 - Math.cos(a) * .07, .5 + Math.sin(a) * .07]; });
      return { decor: [{ k: 'line', under: true, c: '#8a5535', pts: [[0, -.76], [0, .5], ...j] }], open: [{ as: 'ribL', deg: 336 }, { as: 'ribR', deg: 336 }] };
    }),
    make({ id: 'bookmark', name: '책갈피 괴물', kind: 'thing', level: '보통', paper: 'bora', pose: 180 }, DIAMOND, b => {
      b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.bring(T, [0, 0], '위쪽 두 겹 중 앞 장만 아래로 내려 접으세요. 주머니가 됩니다.');
      b.pairBring(L, T, '왼쪽 끝을 위 꼭짓점에 맞춰 올려 접으세요.', '오른쪽 끝도 위 꼭짓점에 맞추세요.', { n: ALL });
      b.pair(h(-R / 2), [-.006, -.7], '왼쪽 끝을 아래로 내려 접으세요.', '오른쪽 끝도 아래로 내려 접으세요.', { n: 1 });
      const y = -R / 2, tooth = x => ({ k: 'poly', c: '#fff', pts: [[x - .042, y - .002], [x + .042, y - .002], [x, y - .075]] });
      return [{ k: 'poly', c: '#7b2140', pts: [[-.31, y - .004], [.31, y - .004], [0, -.655]] }, { k: 'poly', c: '#ef7f92', pts: [[-.12, y - .13], [.12, y - .13], [0, -.62]] }, ...[-.21, -.126, -.042, .042, .126, .21].map(tooth), ...eyes(.1, y + .13, .072, '#fff'), ...eyes(.09, y + .125, .036), ...glint(.09, y + .125, .011), { k: 'dot', c: 'rgba(255,255,255,.25)', pts: [[0, y + .26]], r: .03 }];
    }),
    make({ id: 'card', name: '생일 카드', kind: 'thing', level: '쉬움', paper: 'beotkkot' }, COLORSQ, b => {
      b.bring([-.5, -.5], [.5, -.5], '왼쪽 절반을 뒤로 넘겨 반으로 접으세요.', { dir: 'back', as: 'cover' });
      b.fold([[.39, .5], [.5, .39]], [.5, .5], '앞 장의 오른쪽 아래 귀퉁이를 살짝 접어 모양을 내세요.', { n: 1 });
      const x = .25, w = '#fffdf7';
      return { decor: [{ k: 'poly', c: w, pts: [[.06, -.42], [.44, -.42], [.44, .3], [.06, .3]] }, { k: 'text', s: '생일 축하해', c: '#c92f5c', pts: [[x, -.3]], r: .068 }, { k: 'poly', c: '#f6b7c5', pts: [[.12, .02], [.38, .02], [.38, .2], [.12, .2]] }, { k: 'poly', c: '#8a5535', pts: [[.12, .11], [.38, .11], [.38, .2], [.12, .2]] },
        ...[.155, .22, .285, .35].map(q => ({ k: 'dot', c: '#fff', pts: [[q, .03]], r: .032 })), ...[.19, .25, .31].flatMap((q, i) => [{ k: 'line', c: ['#2c5ba6', '#f3b230', '#3fae96'][i], w: .018, pts: [[q, .0], [q, -.09]] }, { k: 'slit', c: '#ef7d22', pts: [[q, -.13]], r: .024 }]), { k: 'line', c: '#b9c2c6', w: .014, pts: [[.09, .21], [.41, .21]] }], open: [{ as: 'cover', deg: 112 }], pose3: { rx: 90, rz: 24 }, view: { yaw: 6, pitch: 18 } };
    }),
    make({ id: 'shirt', name: '셔츠', kind: 'thing', level: '보통', paper: 'check' }, SQUARE, b => {
      b.bring([-.5, -.5], [.5, -.5], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.pairBring([-.5, .5], [0, .5], '왼쪽 변을 가운데 선에 맞춰 접으세요.', '오른쪽 변도 가운데 선에 맞추세요.');
      b.fold(h(-.41), [-.25, -.5], '위쪽 변을 뒤로 가늘게 접으세요. 깃이 됩니다.', { n: ALL, dir: 'back' });
      b.pairBring([-.25, -.41], [-.035, -.27], '왼쪽 위 모서리를 앞으로 비스듬히 접어 깃을 만드세요.', '오른쪽 깃도 똑같이 접으세요.', { n: ALL });
      b.pair([[0, -.03], [-.243, .5]], [-.006, .5], '아래쪽 가운데에서 왼쪽 자락을 밖으로 접으세요. 소매가 됩니다.', '오른쪽 소매도 밖으로 접으세요.', { n: 1 });
      b.fold(h(.1), [-.2, .5], '아래쪽 변을 깃 바로 밑까지 올려 접으세요.', { n: ALL });
      return [{ k: 'line', c: 'rgba(120,30,30,.45)', pts: [[0, -.27], [0, .095]] }, ...[-.18, -.08, .02].map(y => ({ k: 'dot', c: '#fffdf7', pts: [[0, y]], r: .017 }))];
    }),
    make({ id: 'kabuto', name: '투구', kind: 'thing', level: '어려움', paper: 'jaju' }, DIAMOND, b => {
      b.bring(T, B, '위 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
      b.pairBring(L, B, '왼쪽 끝을 아래 꼭짓점에 맞춰 접으세요.', '오른쪽 끝도 아래 꼭짓점에 맞추세요.', { n: ALL });
      b.pair(h(R / 2), [-.006, R - .012], '왼쪽 끝을 위로 올려 접으세요.', '오른쪽 끝도 위로 올려 접으세요.', { n: 1 });
      b.pair(ray([0, R / 2], 247), [-.006, .012], '왼쪽 끝을 밖으로 비스듬히 넘겨 뿔을 세우세요.', '오른쪽 뿔도 세우세요.', { n: 1 });
      b.fold(h(.46), B, '아래쪽 두 겹 중 앞 장을 위로 올려 접으세요.', { n: 1 });
      b.fold(h(R / 2 + .004), [0, .46], '접은 아랫변을 한 번 더 올려 접어 테를 두르세요.', { n: 1 });
      b.fold(h(R / 2 + .004), B, '남은 한 장은 뒤로 접으세요.', { n: 1, dir: 'back' });
    })
  );

  // ── 계절
  add(
    make({ id: 'santa', name: '산타', kind: 'season', level: '쉬움', paper: 'santa' }, DIAMOND, b => {
      mid(b);
      b.pair(ray(T, 112.5), L, '왼쪽 위 변을 가운데 선에 맞춰 접으세요.', '오른쪽 위 변도 가운데 선에 맞추세요. 빨간 모자가 됩니다.');
      b.fold(h(-.5), T, '모자 끝을 앞으로 내려 접으세요.', { n: ALL });
      const w = '#fffdf6', y0 = 1 - R;
      return [{ k: 'poly', c: '#f7cfae', pts: [[-.318, .06], [.318, .06], [.414, y0], [-.414, y0]] }, { k: 'poly', c: w, pts: [[-.29, -.02], [.29, -.02], [.335, .085], [-.335, .085]] }, { k: 'dot', c: w, pts: [[0, -.3]], r: .06 },
        ...eyes(.12, .15, .022), ...blush(.22, .2, .036), { k: 'poly', c: w, pts: [[0, .23], [.1, .235], [.2, .3], [.08, .305], [0, .275], [-.08, .305], [-.2, .3], [-.1, .235]] }, { k: 'oval', c: '#e0705a', pts: [[0, .215]], r: .037 }, { k: 'line', c: 'rgba(120,60,40,.6)', pts: [[-.03, .345], [0, .357], [.03, .345]] }];
    }),
    make({ id: 'mountain', name: '눈 덮인 산', kind: 'season', level: '쉬움', paper: 'jjok' }, DIAMOND, b => {
      b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.fold(h(-.45), T, '위쪽 두 겹 중 앞 장만 내려 접으세요. 봉우리에 눈이 쌓입니다.');
      b.pair(v(-.52), L, '왼쪽 끝을 뒤로 접으세요.', '오른쪽 끝도 뒤로 접으세요.', { n: ALL, dir: 'back' });
      return [{ k: 'dot', under: true, pts: [[.36, -.52]], r: .13, c: '#f3b230' }];
    }),
    make({ id: 'pouch', name: '복주머니', kind: 'season', level: '쉬움', paper: 'dahong' }, COLORSQ, b => {
      b.pair([[-.5, .2], [-.2, .5]], [-.5, .5], '왼쪽 아래 모서리를 뒤로 접으세요.', '오른쪽 아래 모서리도 뒤로 접으세요.', { dir: 'back' });
      b.pair([[-.5, -.02], [-.17, -.5]], [-.5, -.5], '왼쪽 위를 뒤로 비스듬히 접으세요.', '오른쪽 위도 뒤로 접으세요.', { dir: 'back' });
      const g = '#f3c64a', loop = s => ({ k: 'line', c: g, w: .02, pts: [[0, -.3], [s * .09, -.38], [s * .17, -.34], [s * .13, -.27], [0, -.3], [s * .07, -.17], [s * .1, -.05]] });
      return [{ k: 'line', c: g, w: .03, pts: [[-.302, -.3], [.302, -.3]] }, loop(-1), loop(1), { k: 'dot', c: g, pts: [[0, -.3]], r: .03 }, { k: 'dot', c: '#f3c64a', pts: [[0, .15]], r: .19 }, { k: 'dot', c: '#c8321f', pts: [[0, .15]], r: .168 }, { k: 'text', s: '복', c: '#ffe9a8', pts: [[0, .16]], r: .2 }];
    }),
    make({ id: 'ghost', name: '꼬마 유령', kind: 'season', level: '보통', paper: 'nun' }, DIAMOND, b => {
      mid(b);
      b.pair(ray(T, 112.5), L, '왼쪽 위 변을 가운데 선에 맞춰 접으세요.', '오른쪽 위 변도 가운데 선에 맞추세요.');
      b.pairBring([-.006, 1 - R], [-.52, .02], '안쪽 모서리를 밖으로 넘겨 왼팔을 만드세요.', '오른팔도 똑같이 만드세요.', { n: 1 });
      b.fold(h(-.46), T, '위쪽 끝을 앞으로 접어 머리를 뭉툭하게 하세요.', { n: ALL }); b.flip();
      return [{ k: 'slit', pts: [[-.075, -.17]], r: .05 }, { k: 'slit', pts: [[.075, -.17]], r: .05 }, ...glint(.075, -.17, .011), { k: 'oval', pts: [[0, -.02]], r: .042 }, ...blush(.15, -.06, .034)];
    }),
    make({ id: 'bat', name: '박쥐', kind: 'season', level: '보통', paper: 'meok' }, DIAMOND, b => {
      b.bring(T, B, '위 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
      b.fold(h(.36), B, '아래쪽 끝을 뒤로 접으세요.', { n: ALL, dir: 'back' });
      for (const [s, w] of [[-1, '왼쪽'], [1, '오른쪽']]) {
        const one = ray([s * .13, .36], 270 + s * 5), two = ray([s * .1, .36], 270 - s * 6);
        b.fold(one, [s * R, 0], `${w} 날개를 안쪽으로 접으세요.`, { n: ALL });
        b.fold(two, G.reflect([s * R, 0], one), '접은 날개를 다시 바깥으로 비스듬히 펴 접으세요.', { n: 1, as: 'w' + s });
      }
      b.flip();
      const c = '#45424c', rib = s => [{ k: 'line', c: 'rgba(255,255,255,.2)', pts: [[s * .2, .02], [s * .3, .28]] }, { k: 'line', c: 'rgba(255,255,255,.2)', pts: [[s * .3, -.03], [s * .43, .14]] }];
      return { decor: [...[-1, 1].map(s => ({ k: 'poly', under: true, c, pts: [[s * .03, .02], [s * .13, .02], [s * .12, -.12]] })), ...eyes(.06, .12, .034, '#fbe9b7'), ...eyes(.056, .125, .016, '#2a2024'), { k: 'line', c: '#fbe9b7', pts: [[-.05, .215], [0, .23], [.05, .215]] }, ...[-.03, .03].map(x => ({ k: 'poly', c: '#fff', pts: [[x - .013, .222], [x + .013, .222], [x, .26]] })), ...rib(-1), ...rib(1)], open: [{ as: 'w-1', deg: 150 }, { as: 'w1', deg: 150 }] };
    }),
    make({ id: 'kite', name: '방패연', kind: 'season', level: '쉬움', paper: 'saekdong' }, COLORSQ, b => {
      b.fold(h(-.43), [0, -.5], '위쪽 변을 뒤로 가늘게 접으세요.', { dir: 'back' });
      b.pair(v(-.37), [-.5, .5], '왼쪽 변을 뒤로 접으세요.', '오른쪽 변도 뒤로 접으세요.', { dir: 'back', n: ALL });
      b.fold(v(0), [-.37, .5], '가운데를 접었다 펴서 살을 붙일 자리를 내세요.', { t: 'crease', n: ALL, as: 'mid' });
      const c = 'rgba(110,70,35,.85)', w = .012, tail = s => ({ k: 'line', under: true, c: s < 0 ? '#e0452c' : '#2c5ba6', w: .035, pts: [[s * .3, .48], [s * .33, .62], [s * .27, .74], [s * .33, .88]] });
      return { decor: [tail(-1), tail(1), { k: 'line', c, w, pts: [[-.35, -.41], [.35, .48]] }, { k: 'line', c, w, pts: [[.35, -.41], [-.35, .48]] }, { k: 'line', c, w, pts: [[-.36, .035], [.36, .035]] }, { k: 'dot', c: '#fffdf7', pts: [[0, .035]], r: .135 }, { k: 'dot', c: '#7fb7ad', pts: [[0, .035]], r: .112 }], open: [{ as: 'mid', deg: 332 }] };
    })
  );
})(globalThis);
