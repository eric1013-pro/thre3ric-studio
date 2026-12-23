// 도안: 기초, 동물
(root => {
  const { geom: G } = root.Ori, { make, eyes, glint, blush, mouth, h, v, ray, R, ALL, DIAMOND, SQUARE, COLOR, COLORSQ } = root.Ori.book;
  const T = [0, -R], B = [0, R], L = [-R, 0];
  const up = b => b.bring(B, T, '아래 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
  const down = b => b.bring(T, B, '위 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
  // 세모의 양 끝을 뒤쪽에서 세워 귀로 만든다. px는 턱의 반폭, a는 접는 선의 각도
  const ears = (b, px, a, what = '귀') => b.pair(ray([-px, 0], a), L, `왼쪽 끝을 위로 올려 접어 ${what}를 만드세요.`, `오른쪽 끝도 똑같이 올려 접으세요.`);
  const crown = (b, y) => b.fold(h(y), T, '위쪽 뾰족한 끝을 두 겹 모두 앞으로 내려 접으세요.', { n: ALL });

  root.Ori.patterns.push(
    make({ id: 'blintz', name: '방석 접기', kind: 'base', level: '쉬움', paper: 'bichwi' }, SQUARE, b => {
      for (const [y, w] of [[-.5, '위'], [.5, '아래']]) b.pairBring([-.5, y], [0, 0], `왼쪽 ${w} 모서리를 종이 한가운데에 맞춰 접으세요.`, `오른쪽 ${w} 모서리도 가운데에 맞추세요.`, { group: 'a' });
    }),
    make({ id: 'gate', name: '대문 접기', kind: 'base', level: '쉬움', paper: 'gam' }, SQUARE, b => {
      b.bring([-.5, -.5], [.5, -.5], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.pairBring([-.5, .5], [0, .5], '왼쪽 변을 가운데 선에 맞춰 접으세요.', '오른쪽 변도 가운데 선에 맞추세요. 대문이 닫힙니다.', { as: 'door' });
      return { open: [{ as: 'doorL', deg: 105 }, { as: 'doorR', deg: 105 }], view: { yaw: -18, pitch: 48 } };
    }),
    make({ id: 'kitebase', name: '아이스크림 접기', kind: 'base', level: '쉬움', paper: 'haneul' }, DIAMOND, b => {
      b.bring(L, [R, 0], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.pair(ray(B, -112.5), L, '왼쪽 아래 변을 가운데 선에 맞춰 접으세요.', '오른쪽 아래 변도 가운데 선에 맞추세요.');
    }),
    make({ id: 'screen', name: '병풍', kind: 'base', level: '쉬움', paper: 'beotkkot' }, SQUARE, b => {
      b.bring([-.5, -.5], [.5, -.5], '왼쪽 절반을 뒤로 넘겨 반으로 접으세요.', { dir: 'back', as: 'mid' });
      b.bring([.5, .5], [0, .5], '앞 장의 오른쪽 변을 왼쪽 접힌 선에 맞춰 접으세요.', { as: 'a' });
      b.bring([.5, .5], [0, .5], '뒤 장도 뒤로 똑같이 접으세요.', { dir: 'back', as: 'b' });
      return { open: [{ as: 'mid', deg: 95 }, { as: 'a', deg: 95 }, { as: 'b', deg: 95 }], pose3: { rx: 90, rz: -42 }, view: { yaw: 8, pitch: 24 } };
    }),
    make({ id: 'balloonbase', name: '삼각 주머니', kind: 'base', level: '보통', paper: 'gaenari' }, SQUARE, b => {
      b.bring([-.5, -.5], [-.5, .5], '위쪽 변을 아래쪽 변에 맞춰 반으로 접으세요.');
      b.pairBring([-.5, 0], [0, .5], '왼쪽 위 모서리를 두 겹 사이로 밀어 넣으세요.', '오른쪽 위 모서리도 겹 사이로 밀어 넣으세요. 세모 주머니가 됩니다.', { dir: 'in' });
    }),
    make({ id: 'squarebase', name: '사각 주머니', kind: 'base', level: '보통', paper: 'jjok' }, DIAMOND, b => {
      down(b);
      b.pairBring(L, B, '왼쪽 끝을 두 겹 사이로 밀어 넣어 아래 꼭짓점에 맞추세요.', '오른쪽 끝도 겹 사이로 밀어 넣으세요.', { dir: 'in' });
    }),
    make({ id: 'birdbase', name: '학 기본형', kind: 'base', level: '어려움', paper: 'jaju' }, DIAMOND, b => { root.Ori.book.birdbase(b); }),

    make({ id: 'fox', name: '여우', kind: 'animal', level: '쉬움', paper: 'gam' }, DIAMOND, b => {
      up(b); crown(b, -.36); ears(b, .03, 217); b.flip();
      const w = '#fff8ee', side = s => ({ k: 'poly', c: w, pts: [[0, -.012], [s * .37, -.262], [s * .24, -.275], [s * .1, -.13], [0, -.1]] });
      return [side(-1), side(1), ...eyes(.17, -.235, .024), ...glint(.17, -.235, .007), { k: 'oval', pts: [[0, -.045]], r: .036 }];
    }),
    make({ id: 'rabbit', name: '토끼', kind: 'animal', level: '보통', paper: 'bunhong' }, DIAMOND, b => {
      up(b); crown(b, -.33); ears(b, .09, 224);
      b.fold(h(-.035), [0, 0], '아래쪽 끝을 살짝 올려 접어 턱을 둥글게 하세요.', { n: ALL }); b.flip();
      b.pair([[-.33, -.4], [-.35, -.1]], [-.394, -.303], '왼쪽 볼의 뾰족한 끝을 뒤로 살짝 접으세요.', '오른쪽 볼도 뒤로 살짝 접으세요.', { dir: 'back', n: ALL });
      return [...eyes(.13, -.205, .024), ...glint(.13, -.205, .007), ...blush(.225, -.145, .038, 'rgba(255,255,255,.55)'), { k: 'oval', pts: [[0, -.15]], r: .02, c: '#c8405c' }, ...mouth(0, -.137, .04, .024)];
    }),
    make({ id: 'mouse', name: '생쥐', kind: 'animal', level: '보통', paper: 'jae' }, DIAMOND, b => {
      up(b); crown(b, -.3); ears(b, .1, 213); b.flip();
      const tip = G.reflect(L, ray([-.1, 0], 213)), out = G.sub(tip, [-.26, -.26]), l = Math.hypot(...out), at = k => G.lerp([-.26, -.26], tip, k), line = k => { const m = at(k); return [m, [m[0] - out[1] / l, m[1] + out[0] / l]]; };
      b.pair(line(.7), tip, '왼쪽 귀 끝을 뒤로 접어 둥글게 하세요.', '오른쪽 귀 끝도 뒤로 접으세요.', { dir: 'back' });
      const w = [-1, 1].flatMap(s => [-.012, .022].map(d => ({ k: 'line', pts: [[s * .08, -.07 + d * .3], [s * .24, -.085 + d]] })));
      return [...[-1, 1].map(s => ({ k: 'oval', pts: [[s * .31, -.38]], r: .062, c: '#f3b3bf' })), ...eyes(.13, -.2, .026), ...glint(.13, -.2, .008), { k: 'oval', pts: [[0, -.06]], r: .034, c: '#e88397' }, ...w];
    }),
    make({ id: 'frog', name: '개구리', kind: 'animal', level: '보통', paper: 'yeondu' }, DIAMOND, b => {
      up(b); crown(b, -.34); ears(b, .2, 225, '눈자리'); b.flip();
      b.pair(h(-.45), [-.2, -.507], '왼쪽 눈자리의 뾰족한 끝을 뒤로 접으세요.', '오른쪽 눈자리도 뒤로 접으세요.', { dir: 'back' });
      return [...eyes(.255, -.37, .062, '#fffef4'), ...eyes(.25, -.365, .032), ...glint(.25, -.365, .01), ...eyes(.035, -.235, .009),
        { k: 'line', pts: [[-.3, -.19], [-.18, -.125], [0, -.1], [.18, -.125], [.3, -.19]] }, ...blush(.33, -.235, .034, 'rgba(240,120,110,.5)')];
    }),
    ...(() => {
      // 양 끝을 안쪽으로 접었다가 끝만 바깥으로 내는 머리
      const head = (b, x, to, tip) => {
        down(b);
        for (const [s, w] of [[-1, '왼쪽'], [1, '오른쪽']]) {
          b.fold(v(s * x), [s * R, 0], `${w} 끝을 안쪽으로 접으세요. 접는 선이 똑바로 서야 합니다.`, { n: ALL });
          b.fold(G.bisector([-s * (R - 2 * x) * -1 * -1, 0], [s * to[0], to[1]]), [-s * (R - 2 * x), 0], `접은 끝을 다시 바깥 위쪽으로 접어 귀를 내세요.`, { n: 1 });
        }
        b.fold(h(tip), B, '아래쪽 뾰족한 끝을 올려 접으세요.', { n: ALL }); b.flip();
      };
      return [
        make({ id: 'bear', name: '곰', kind: 'animal', level: '보통', paper: 'bam' }, DIAMOND, b => {
          head(b, .36, [.3, -.135], .5);
          b.pair(h(-.075), [-.3, -.135], '왼쪽 귀 끝을 뒤로 접어 둥글게 하세요.', '오른쪽 귀 끝도 뒤로 접으세요.', { dir: 'back' });
          return [{ k: 'oval', pts: [[0, .33]], r: .135, c: '#f3dfc2' }, ...eyes(.15, .19, .026), ...glint(.15, .19, .008), { k: 'oval', pts: [[0, .285]], r: .045 }, ...mouth(0, .315, .055, .04), ...blush(.26, .27, .036)];
        }),
        make({ id: 'koala', name: '코알라', kind: 'animal', level: '보통', paper: 'jae' }, DIAMOND, b => {
          head(b, .3, [.53, -.1], .52);
          b.pair(v(-.46), [-.53, -.1], '왼쪽 귀 끝을 뒤로 접으세요.', '오른쪽 귀 끝도 뒤로 접으세요.', { dir: 'back' });
          return [...eyes(.16, .17, .026), ...glint(.16, .17, .008), { k: 'poly', pts: [[-.045, .17], [.045, .17], [.062, .3], [.03, .35], [-.03, .35], [-.062, .3]] }, ...mouth(0, .37, .045, .03), ...blush(.2, .28, .036)];
        })];
    })(),
    make({ id: 'pig', name: '돼지', kind: 'animal', level: '쉬움', paper: 'bunhong' }, DIAMOND, b => {
      down(b);
      b.pair(ray([-.34, 0], 148), L, '왼쪽 끝을 비스듬히 내려 작은 귀를 만드세요.', '오른쪽 끝도 똑같이 내려 접으세요.');
      b.fold(h(.5), B, '아래쪽 뾰족한 끝을 뒤로 넘겨 접으세요.', { n: ALL, dir: 'back' });
      return [{ k: 'oval', pts: [[0, .32]], r: .125, c: '#f9b9c6' }, { k: 'slit', pts: [[-.043, .32]], r: .034, c: '#b04a63' }, { k: 'slit', pts: [[.043, .32]], r: .034, c: '#b04a63' },
        ...eyes(.17, .17, .025), ...glint(.17, .17, .007), ...blush(.24, .27, .036, 'rgba(214,60,90,.3)'), { k: 'line', pts: [[-.04, .435], [0, .45], [.04, .435]] }];
    }),
    make({ id: 'elephant', name: '코끼리', kind: 'animal', level: '보통', paper: 'haneul' }, DIAMOND, b => {
      down(b);
      for (const [s, w] of [[-1, '왼쪽'], [1, '오른쪽']]) {
        const one = [[s * .25, 0], [s * .085, .622]];
        b.fold(one, [s * R, 0], `${w} 끝을 안쪽으로 비스듬히 접으세요.`, { n: ALL });
        b.fold([[s * .19, 0], [s * .045, .6]], G.reflect([s * R, 0], one), '접은 끝을 다시 바깥으로 넘겨 큰 귀를 만드세요.', { n: 1 });
      }
      b.flip();
      return [...eyes(.12, .15, .024), ...glint(.12, .15, .007), ...blush(.15, .24, .034), ...[.42, .48, .54, .6].map((y, i) => ({ k: 'line', pts: [[-.05 + i * .006, y], [.05 - i * .006, y]], c: 'rgba(30,60,90,.45)' }))];
    }),
    make({ id: 'lion', name: '사자', kind: 'animal', level: '보통', paper: 'chija' }, SQUARE, b => {
      const w = [[v(-.39), [-.5, 0], '왼쪽'], [v(.39), [.5, 0], '오른쪽'], [h(-.39), [0, -.5], '위쪽'], [h(.39), [0, .5], '아래쪽']];
      w.forEach(([line, at, name]) => b.fold(line, at, `${name} 변을 가늘게 접어 갈기의 테를 두르세요.`, { n: ALL, group: 'rim' }));
      for (const y of [-1, 1]) b.pairBring([-.39, y * .39], [-.17, y * .17], `왼쪽 ${y < 0 ? '위' : '아래'} 모서리를 안쪽으로 접으세요.`, '오른쪽 모서리도 똑같이 접으세요.', { n: ALL, group: 'mane' });
      return [...eyes(.09, -.045, .023), ...glint(.09, -.045, .007), { k: 'poly', pts: [[-.036, .025], [.036, .025], [0, .062]] }, ...mouth(0, .062, .055, .036), ...blush(.15, .04, .03),
        ...[-1, 1].flatMap(s => [0, .024].map(d => ({ k: 'line', pts: [[s * .07, .07 + d * .5], [s * .15, .06 + d * 1.4]] })))];
    }),
    make({ id: 'ladybug', name: '무당벌레', kind: 'animal', level: '쉬움', paper: 'muldang' }, COLOR, b => {
      b.fold(h(-.33), T, '위쪽 끝을 앞으로 내려 접으세요. 까만 머리가 됩니다.');
      b.pair(v(-.45), L, '왼쪽 끝을 뒤로 접으세요.', '오른쪽 끝도 뒤로 접으세요.', { dir: 'back' });
      b.fold(h(.49), B, '아래쪽 끝도 뒤로 접으세요.', { dir: 'back' });
      b.pair([[-.5, -.13], [-.27, -.4]], [-.377, -.33], '왼쪽 어깨를 뒤로 접어 둥글게 하세요.', '오른쪽 어깨도 뒤로 접으세요.', { dir: 'back' });
      const k = '#2d2a33', dot = (x, y, r) => [-x, x].map(q => ({ k: 'dot', pts: [[q, y]], r, c: k }));
      return { decor: [{ k: 'line', under: true, c: k, pts: [[-.07, -.3], [-.13, -.42], [-.2, -.45]] }, { k: 'line', under: true, c: k, pts: [[.07, -.3], [.13, -.42], [.2, -.45]] },
        { k: 'line', c: k, pts: [[0, -.02], [0, .485]] }, ...dot(.19, .02, .062), ...dot(.27, .2, .05), ...dot(.13, .3, .058), ...eyes(.11, -.25, .036, '#fff'), ...eyes(.105, -.245, .017, k)] };
    }),
    make({ id: 'butterfly', name: '나비', kind: 'animal', level: '보통', paper: 'gureum' }, DIAMOND, b => {
      down(b);
      b.fold(h(.34), B, '아래쪽 끝을 위로 올려 접으세요. 끝이 윗변 위로 살짝 나옵니다.', { n: ALL });
      for (const [s, w] of [[-1, '왼쪽'], [1, '오른쪽']]) {
        const one = ray([s * .045, .34], 270 + s * 9), two = ray([s * .045, .34], 270 - s * 5);
        b.fold(one, [s * R, 0], `${w} 날개를 안쪽으로 접으세요.`, { n: ALL });
        b.fold(two, G.reflect([s * R, 0], one), '접은 날개를 다시 바깥으로 비스듬히 펴 접으세요.', { n: 1, as: 'w' + s });
      }
      const c = '#3d3350', dot = (x, y, r, k) => [-x, x].map(q => ({ k: 'dot', pts: [[q, y]], r, c: k }));
      return { decor: [{ k: 'line', under: true, c, pts: [[-.01, .02], [-.05, -.13], [-.12, -.19]] }, { k: 'line', under: true, c, pts: [[.01, .02], [.05, -.13], [.12, -.19]] },
        ...dot(.36, .02, .055, '#fff'), ...dot(.36, .02, .03, c), ...dot(.24, .17, .036, '#fff'), ...dot(.24, .17, .018, c), { k: 'poly', c, pts: [[0, -.04], [.026, .02], [.02, .3], [0, .37], [-.02, .3], [-.026, .02]] }],
        open: [{ as: 'w-1', deg: 128 }, { as: 'w1', deg: 128 }], view: { yaw: -14, pitch: 42 } };
    }),
    make({ id: 'cicada', name: '매미', kind: 'animal', level: '보통', paper: 'sol' }, DIAMOND, b => {
      up(b);
      b.pairBring(L, T, '왼쪽 끝을 위 꼭짓점에 맞춰 올려 접으세요.', '오른쪽 끝도 위 꼭짓점에 맞추세요.');
      b.pairBring([-.012, -.69], [-.21, .05], '왼쪽 끝을 아래로 비스듬히 내려 날개를 만드세요.', '오른쪽 끝도 똑같이 내려 접으세요.');
      b.fold(h(-.40), T, '위쪽 두 겹 중 앞 장만 내려 접으세요.');
      b.fold(h(-.47), T, '남은 한 장도 조금 위에서 내려 접으세요. 머리가 됩니다.');
      b.flip(undefined, true);
      b.pair([[-.15, -.55], [-.25, .1]], [-R / 2, -R / 2], '왼쪽 옆을 안쪽으로 접으세요.', '오른쪽 옆도 안쪽으로 접으세요.', { n: ALL });
      b.flip('다시 뒤집어 앞모습을 보세요.', true);
      return [...eyes(.135, -.44, .032), ...glint(.135, -.44, .009)];
    }),
    make({ id: 'snake', name: '뱀', kind: 'animal', level: '보통', paper: 'mayeop' }, COLOR, b => {
      const o = { dir: 'back', n: ALL };
      b.bring(T, B, '가로로 반을 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      b.bring(T, [0, 0], '위 꼭짓점을 가운데에 맞춰 뒤로 접으세요.', { ...o, group: 'a' }); b.bring(B, [0, 0], '아래 꼭짓점도 가운데에 맞춰 뒤로 접으세요.', { ...o, group: 'a' });
      b.fold(h(-R / 4), [0, -R / 2], '위쪽 변을 가운데 선에 맞춰 뒤로 한 번 더 접으세요.', { ...o, group: 'b' }); b.fold(h(R / 4), [0, R / 2], '아래쪽 변도 가운데 선에 맞춰 뒤로 접으세요.', { ...o, group: 'b' });
      b.fold(h(0), [0, R / 4], '아래쪽 절반을 뒤로 접어 길쭉하게 만드세요.', o);
      const one = ray([-.2, 0], 227), t1 = G.reflect(L, one), two = ray([-.2, -.24], 222), t2 = G.reflect(t1, two);
      b.fold(one, L, '왼쪽 몸을 위로 꺾어 접으세요.', { n: ALL }); b.fold(two, t1, '윗부분을 옆으로 꺾어 머리를 만드세요.', { n: ALL });
      const at = (k, up) => [t2[0] + (-.2 - t2[0]) * k, t2[1] + (-.24 - t2[1]) * k - up];
      return [{ k: 'dot', pts: [at(.46, .05)], r: .022, c: '#fff' }, { k: 'dot', pts: [at(.44, .05)], r: .012 }, { k: 'line', under: true, c: '#e0452c', w: .009, pts: [t2, [t2[0] - .07, t2[1] + .005], [t2[0] - .1, t2[1] - .02]] }, { k: 'line', under: true, c: '#e0452c', w: .009, pts: [[t2[0] - .07, t2[1] + .005], [t2[0] - .1, t2[1] + .03]] }];
    })
  );
})(globalThis);
