// 어려움과 장인 도안, 둘째 묶음: 벌새, 왜가리, 용, 수장룡, 닻, 야자수, 고추잠자리, 삼지창. 스티커 없이 윤곽만으로 알아볼 수 있게 비율을 맞췄다.
(root => {
  const { geom: G } = root.Ori, B = root.Ori.book, { make, ray, h, tip, flipX, WING, KNEE, ALL, DIAMOND, R } = B;
  const aim = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
  const EDGE = ['왼쪽 변을 가운데 선에 맞춰 접으세요.', '오른쪽 변도 가운데 선에 맞춰 접으세요.'], AGAIN = ['뒷면도 왼쪽 변을 가운데 선에 맞추세요.', '뒷면의 오른쪽 변도 가운데 선에 맞추세요.'];

  // 학 기본형의 두 다리를 앞뒤로 가늘게
  function legs(b, name, last) {
    b.part(name); B.slim(b, 11.25, EDGE); b.flip('뒤집으면 뒤쪽은 아직 넓적해요.', 'seen'); B.slim(b, 11.25, AGAIN); b.flip(last ?? '다시 뒤집어 처음 보던 쪽이 오게 하세요.', 'seen');
  }
  // 두 날개를 앞뒤로 가늘게. 몸이 날씬해진다
  function wings(b, name) {
    b.part(name); B.thin(b, 11.25, ['위쪽 날개의 왼쪽 변을 가운데에 맞추세요.', '날개의 오른쪽 변도 가운데에 맞추세요.']); b.flip('뒤집어서 반대쪽 날개를 보세요.', 'seen');
    B.thin(b, 11.25, ['이 날개도 왼쪽 변을 가운데에 맞추세요.', '오른쪽 변도 똑같이 가운데에 맞추세요.']); b.flip('다시 뒤집으세요. 몸이 날씬해졌어요.', 'seen');
  }
  // 점 q를 지나는 선으로 접어 날개 끝이 deg 쪽을 보게 한다
  const swing = (b, q, deg, text, o) => b.fold(ray(q, (aim(q, WING) + deg) / 2), WING, text, o);
  // 꺾은 끝에서 d만큼을 겹 사이로 밀어 넣어 뭉툭하게
  function blunt(b, { at, tip: end }, d, text) { b.tuck(ray(G.lerp(end, at, d / G.dist(end, at)), aim(at, end) + 90), end, text); }
  // 개구리 기본형의 네 면에서 양옆 모서리를 접는다. 그러면 가운데가 줄기(기둥)가 된다
  const HALF = [KNEE[0] / 2, KNEE[1]], POST = [HALF, [HALF[0], 1]];
  const CORNER = [['왼쪽 모서리를 가운데 선에 닿게 접으세요.', '오른쪽 모서리도 가운데 선에 닿게 접으세요.'], ['넘긴 면의 왼쪽 모서리도 접으세요.', '넘긴 면의 오른쪽 모서리도 접으세요.'], ['뒷면의 왼쪽 모서리도 가운데로 접으세요.', '뒷면의 오른쪽 모서리도 가운데로 접으세요.'], ['마지막 면의 왼쪽 모서리를 접으세요.', '마지막 오른쪽 모서리까지 접으세요.']];
  const NEAR = [['왼쪽 변을 가운데 선 바로 앞까지 접으세요.', '오른쪽 변도 가운데 선 바로 앞까지 접으세요.'], ['넘긴 면도 왼쪽부터 똑같이 접으세요.', '넘긴 면의 오른쪽도 접으세요.'], ['뒷면의 왼쪽 변도 가운데 선 앞까지 접으세요.', '뒷면의 오른쪽 변도 가운데 선 앞까지 접으세요.'], ['마지막 면도 왼쪽부터 접으세요.', '마지막 오른쪽도 접으면 네 면이 끝나요.']];
  // B.round와 같은 차례인데, 넘기고 뒤집는 글까지 단계마다 다르다. 되돌아간 것처럼 보이지 않게
  const TURN = ['왼쪽 앞의 두 장을 한꺼번에 오른쪽으로 넘기세요.', '뒤집어서 뒷면도 똑같이 접을 준비를 하세요.', '뒷면에서도 왼쪽 두 장을 오른쪽으로 넘기세요.'];
  function around(b, face, [one, two]) {
    b.part(one); face(0); b.page(TURN[0], { leaves: 2 }); face(1);
    b.part(two); b.flip(TURN[1], 'seen'); face(2); b.page(TURN[2], { leaves: 2 }); face(3);
  }
  const post = (b, names) => around(b, i => b.pair(POST, KNEE, ...CORNER[i]), names);
  // 줄기를 모든 겹째로 좁힌다. 왼쪽은 뒤로, 오른쪽은 앞으로 접어서 양쪽 가지가 서로 엇갈리며 제자리에 온다
  function strips(b, line, grab, left, right) { b.fold(line, grab, left, { n: ALL, dir: 'back' }); b.fold(line.map(flipX), flipX(grab), right, { n: ALL }); }

  // 화면에서 deg만큼 돌려 보여 주는 도안을 3D에서도 같은 각도로 세운다
  const stand = (deg, more) => ({ ry: -90, rx: 90 + deg, rz: 90, ...more });
  // 눈은 덤이다. 꺾은 자리에서 끝 쪽으로 d, 옆으로 u만큼 떨어진 곳
  const eye = ({ at, tip: end }, d, u, r = .009, c) => { const l = G.dist(at, end), x = (end[0] - at[0]) / l, y = (end[1] - at[1]) / l; return { k: 'dot', pts: [[at[0] + x * d - y * u, at[1] + y * d + x * u]], r, ...(c && { c }) }; };

  root.Ori.patterns.push(
    make({ id: 'hummingbird', kind: 'bird', name: '벌새', level: '어려움', paper: 'bichwi', n: 16 }, DIAMOND, b => {
      const r = 25;
      B.bird(b);
      legs(b, '가는 부리와 꽁지');
      b.part('날개와 부리');
      swing(b, [-.1, .06], -15, '앞 날개를 오른쪽으로 비스듬히 내려 접으세요.', { as: 'wing' });
      const head = B.leg(b, [0, .24], tip, [[0, 240 - r], [.16, 180 - r]], ['왼쪽 다리를 겹 사이로 넣어 왼쪽 위로 꺾으세요.', '끝을 겹 사이로 다시 꺾어 내리세요. 긴 부리예요.'], { side: -1 });
      B.leg(b, [0, .33], tip, [[0, 65 - r]], ['오른쪽 다리를 겹 사이로 꺾어 꽁지를 오른쪽으로 빼세요.'], { side: 1 });
      return { decor: [eye(head, .034, -.012, .008)], open: [{ as: 'wing', deg: 128, curl: 22 }], pose: r, pose3: stand(r, { up: .16 }), view: { yaw: -22, pitch: 14 } };
    }),
    make({ id: 'heron', kind: 'bird', name: '왜가리', level: '어려움', paper: 'jae', n: 25 }, DIAMOND, b => {
      const r = 112;
      B.bird(b);
      legs(b, '가는 목과 다리');
      wings(b, '날씬한 몸');
      b.part('서 있는 왜가리');
      b.fold(h(-.12), WING, '위쪽 끝을 모두 뒤로 접어 짧은 꽁지를 만드세요.', { n: ALL, dir: 'back' });
      const head = B.leg(b, [0, .24], tip, [[0, 235 - r], [.1, 290 - r], [.18, 180 - r, 'out']], ['왼쪽 다리를 겹 사이로 넣어 왼쪽으로 꺾으세요.', '한 번 더 겹 사이로 꺾어 목을 왼쪽으로 뻗으세요.', '밖으로 뒤집어 접기: 끝을 아래로 씌워 부리를 만드세요.'], { side: -1 });
      B.leg(b, [0, .24], tip, [[0, 50 - r], [.08, 92 - r], [.31, 180 - r]], ['오른쪽 다리를 겹 사이로 몸을 따라 위로 꺾으세요.', '무릎에서 다시 꺾어 오른쪽으로 길게 뻗으세요.', '다리 끝을 겹 사이로 꺾어 내리세요. 발이에요.'], { side: 1 });
      return { decor: [eye(head, .014, -.014)], pose: r, pose3: stand(r), view: { yaw: -18, pitch: 12 } };
    }),
    make({ id: 'dragon', kind: 'animal', name: '용', level: '어려움', paper: 'sol', n: 21 }, DIAMOND, b => {
      const r = 30;
      B.bird(b);
      legs(b, '가는 목과 꼬리');
      b.part('날개와 뿔 달린 머리');
      swing(b, [-.1, .06], -20 - r, '앞 날개를 오른쪽으로 비스듬히 접어 끝을 벌리세요.', { as: 'wing' });
      const head = B.leg(b, [0, .22], tip, [[0, 215 - r], [.16, 268 - r], [.1, 172 - r, 'out']], ['왼쪽 다리를 겹 사이로 넣어 왼쪽으로 꺾으세요.', '한 번 더 겹 사이로 꺾어 목을 세우세요.', '밖으로 뒤집어 접기: 끝을 아래로 씌워 머리를 만드세요.'], { side: -1 });
      B.leg(b, head.at, head.tip, [[.08, -24 - r]], ['주둥이에서 끝을 위로 되돌려 꺾으면 뿔이 됩니다.']);
      b.part('화살촉 꼬리');
      B.leg(b, [0, .24], tip, [[0, 25 - r], [.2, -25 - r], [.1, 150 - r, 'out'], [.05, -10 - r, 'out']], ['오른쪽 다리를 겹 사이로 꺾어 꼬리를 오른쪽으로 뻗으세요.', '꼬리 가운데를 겹 사이로 꺾어 올리세요.', '꼬리 끝을 밖으로 뒤집어 몸 쪽으로 되돌리세요.', '바로 다시 뒤집어 접으면 화살촉이 됩니다.'], { side: 1 });
      return { decor: [eye(head, .032, -.009, .008)], open: [{ as: 'wing', deg: 132, curl: 18 }], pose: r, pose3: stand(r), view: { yaw: -22, pitch: 14 } };
    }),
    make({ id: 'plesiosaur', kind: 'sea', name: '수장룡', level: '어려움', paper: 'sol', n: 24 }, DIAMOND, b => {
      const r = 85;
      B.bird(b);
      legs(b, '가는 목');
      wings(b, '긴 몸');
      b.part('긴 목과 지느러미발');
      const neck = B.leg(b, [0, .22], tip, [[0, 230 - r], [.33, 172 - r]], ['왼쪽 다리를 겹 사이로 꺾어 긴 목을 왼쪽으로 뻗으세요.', '목 끝을 겹 사이로 꺾어 내리세요. 머리예요.'], { side: -1 });
      blunt(b, neck, .05, '뾰족한 머리 끝을 안으로 밀어 넣으세요.');
      const fin = B.leg(b, [0, .22], tip, [[0, 30 - r]], ['오른쪽 다리를 겹 사이로 넣어 오른쪽 위로 꺾으세요.'], { side: 1 });
      blunt(b, fin, .24, '끝을 안으로 밀어 넣어 노처럼 뭉툭하게 하세요.');
      swing(b, [0, 0], 38 - r, '앞 날개를 오른쪽으로 비스듬히 접어 뒷발을 만드세요.', { as: 'fin' });
      return { decor: [eye(neck, .012, -.011)], open: [{ as: 'fin', deg: 140, curl: 14 }], pose: r, pose3: stand(r, { up: .12 }), view: { yaw: -20, pitch: 14 } };
    }),
    make({ id: 'anchor', kind: 'thing', name: '닻', level: '장인', paper: 'jjok', n: 36 }, DIAMOND, b => {
      B.frog(b);
      post(b, ['닻 기둥 앞쪽', '닻 기둥']);
      b.part('휘어 오른 두 팔');
      b.sink(h(.08), [0, 0], '가라앉혀 접기: 막힌 위 끝을 속으로 밀어 넣으세요.');
      B.leg(b, [0, .44], tip, [[0, 200], [.19, 280, 'out']], [['앞의 왼쪽 다리를 겹 사이로 꺾어 옆으로 펴세요.', '앞의 오른쪽 다리도 옆으로 꺾으세요.'], ['밖으로 뒤집어 접기: 왼팔 끝을 위로 올리세요.', '오른팔 끝도 밖으로 뒤집어 위로 올리세요.']]);
      b.part('가로대와 가는 기둥');
      const up = 2 * .36 - R;
      B.leg(b, [0, .36], tip, [[0, 270], [.18, 180]], [['뒤의 왼쪽 다리를 기둥 속으로 곧게 올리세요.', '뒤의 오른쪽 다리도 기둥 속으로 올리세요.'], ['속의 왼쪽 끝을 옆으로 꺾어 빼세요. 가로대예요.', '오른쪽 끝도 옆으로 꺾어 빼세요.']], { grabs: [, [-.006, up + .057]] });
      strips(b, ray([-.025, .3], 92), [HALF[0], .3], '기둥 왼쪽을 팔까지 모두 뒤로 접으세요.', '기둥 오른쪽은 모두 앞으로 접으세요.');
      return { pose3: { rx: 90 }, view: { yaw: -16, pitch: 12 } };
    }),
    make({ id: 'palm', kind: 'plant', name: '야자수', level: '장인', paper: 'namu', n: 34 }, DIAMOND, b => {
      B.frog(b);
      post(b, ['나무줄기 앞쪽', '나무줄기']);
      b.part('앞쪽 잎 두 장');
      b.sink(h(.1), [0, 0], '가라앉혀 접기: 막힌 위 끝을 속으로 밀어 넣으세요.');
      B.leg(b, [0, .45], tip, [[0, 150], [.13, 205]], [['앞의 왼쪽 다리를 겹 사이로 꺾어 왼쪽으로 펴세요.', '앞의 오른쪽 다리도 오른쪽으로 꺾어 펴세요.'], ['왼쪽 잎 끝을 위로 꺾어 휘게 하세요.', '오른쪽 잎 끝도 위로 꺾어 휘게 하세요.']]);
      b.part('뒤쪽 잎과 가는 줄기');
      B.leg(b, [0, .45], tip, [[0, 215]], [['뒤의 왼쪽 다리를 겹 사이로 꺾어 올리세요.', '뒤의 오른쪽 다리도 꺾어 올리세요.']]);
      strips(b, ray([-.028, .3], 86), [HALF[0], .25], '줄기 왼쪽을 잎까지 모두 뒤로 접으세요.', '줄기 오른쪽은 모두 앞으로 접으세요.');
      return { pose: 180, pose3: stand(180), view: { yaw: -16, pitch: 12 } };
    }),
    make({ id: 'dragonfly', kind: 'animal', name: '고추잠자리', level: '장인', paper: 'dahong', n: 32 }, DIAMOND, b => {
      const D = 13;
      B.frog(b);
      around(b, i => {
        if (i === 3) b.fold(h(R / 2), [0, R - .5], '작은 세모를 아래로 내려 접으세요. 머리예요.');
        B.stem(b, D, NEAR[i]);
      }, ['긴 배 앞쪽', '긴 배와 머리']);
      b.part('날개 넉 장');
      B.leg(b, [0, .38], tip, [[0, 180]], [['앞의 왼쪽 다리를 겹 사이로 꺾어 옆으로 펴세요.', '앞의 오른쪽 다리도 옆으로 펴세요.']]);
      B.leg(b, [0, .37], tip, [[0, 192]], [['뒤의 왼쪽 다리도 겹 사이로 꺾어 펴세요.', '뒤의 오른쪽 다리도 펴면 날개가 넉 장이에요.']]);
      strips(b, ray([0, 0], 94.2), [-Math.tan(D * Math.PI / 180) * .3, .3], '배의 왼쪽을 날개까지 모두 뒤로 접으세요.', '배의 오른쪽은 모두 앞으로 접으세요.');
      return { pose: 180, pose3: { rz: 180, up: .12 }, view: { yaw: -24, pitch: 46 } };
    }),
    make({ id: 'trident', kind: 'thing', name: '삼지창', level: '장인', paper: 'geum', n: 32 }, DIAMOND, b => {
      // 뒤의 두 다리가 가운데 날, 앞의 두 다리가 양옆 날. 옆 날을 넓게 벌려야 칼이 아니라 창으로 보인다
      B.frog(b);
      post(b, ['창 자루 앞쪽', '창 자루']);
      b.part('세 갈래 날과 가는 자루');
      b.sink(h(.05), [0, 0], '가라앉혀 접기: 막힌 위 끝을 속으로 밀어 넣으세요.');
      B.leg(b, [0, .38], tip, [[0, 165], [.15, 88]], [['앞의 왼쪽 다리를 겹 사이로 꺾어 옆으로 펴세요.', '앞의 오른쪽 다리도 옆으로 꺾어 펴세요.'], ['왼쪽 끝을 겹 사이로 다시 꺾어 아래로 내리세요.', '오른쪽 끝도 다시 꺾어 내리면 날이 세 갈래예요.']]);
      strips(b, ray([-.026, .3], 90.5), [HALF[0], .3], '자루 왼쪽을 날까지 모두 뒤로 접으세요.', '자루 오른쪽은 모두 앞으로 접으세요.');
      return { pose: 180, pose3: stand(180), view: { yaw: -16, pitch: 12 } };
    })
  );
})(globalThis);
