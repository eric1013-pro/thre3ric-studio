// 종이접기 도안. 짓는 도구는 book.js에 있다.
(root => {
  const { geom: G } = root.Ori, { make, pair, eyes, glint, birdbase, K, R, ALL, DIAMOND } = root.Ori.book;

  root.Ori.patterns = [
    make({ id: 'dog', kind: 'animal', name: '강아지', level: '쉬움', paper: 'chija' }, DIAMOND, b => {
      b.bring([0, -R], [0, R], '위쪽 꼭짓점을 아래 꼭짓점에 맞춰 반으로 접으세요.');
      pair(b, [[-.114, 0], [-.52, .187]], [-R, 0],
        '왼쪽 끝을 비스듬히 내려 귀를 만드세요.', '오른쪽 끝도 똑같이 내려 접으세요.', { group: 'ear' });
      b.fold([[-1, .53], [1, .53]], [0, R], '아래쪽 뾰족한 끝을 뒤로 넘겨 접으세요.', { n: ALL, dir: 'back' });
      const blush = 'rgba(224,72,52,.32)';
      return [{ k: 'oval', pts: [[-.225, .275]], r: .042, c: blush }, { k: 'oval', pts: [[.225, .275]], r: .042, c: blush },
        ...eyes(.15, .2, .027), ...glint(.15, .2),
        { k: 'oval', pts: [[0, .36]], r: .05 },
        { k: 'line', pts: [[0, .39], [0, .43], [-.05, .46]] }, { k: 'line', pts: [[0, .43], [.05, .46]] }];
    }),

    make({ id: 'cat', kind: 'animal', name: '고양이', level: '쉬움', paper: 'meok' }, DIAMOND, b => {
      b.bring([0, R], [0, -R], '아래쪽 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.fold([[-1, -.36], [1, -.36]], [0, -R], '위쪽 뾰족한 끝을 두 겹 모두 앞으로 내려 접으세요.', { n: ALL });
      pair(b, [[-.15, 0], [-.465, -.2418]], [-R, 0],
        '왼쪽 끝을 위로 올려 귀를 만드세요.', '오른쪽 끝도 똑같이 올려 접으세요.', { group: 'ear' });
      b.flip('뒤집기 단추를 눌러 종이를 뒤집으세요.');
      const w = (y, d) => [{ k: 'line', pts: [[-.12, y], [-.3, y + d]] }, { k: 'line', pts: [[.12, y], [.3, y + d]] }];
      return [...eyes(.16, -.22, .034),
        { k: 'slit', pts: [[-.16, -.22]], r: .027, c: '#25222b' }, { k: 'slit', pts: [[.16, -.22]], r: .027, c: '#25222b' }, ...glint(.16, -.22),
        { k: 'oval', pts: [[0, -.125]], r: .028 },
        { k: 'line', pts: [[0, -.11], [0, -.085], [-.04, -.06]] }, { k: 'line', pts: [[0, -.085], [.04, -.06]] },
        ...w(-.13, -.02), ...w(-.1, .012)];
    }),

    make({ id: 'cup', kind: 'thing', name: '컵', level: '쉬움', paper: 'jjok' }, DIAMOND, b => {
      const s = Math.SQRT2 - 1, q = R - s;        // 접힌 모서리가 닿는 높이와 그 자리의 반폭
      b.bring([0, R], [0, -R], '아래쪽 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      b.bring([-R, 0], [q, -s], '왼쪽 끝을 맞은편 변에 대고 접으세요. 윗선이 반듯하면 맞습니다.', { group: 'side' });
      b.bring([R, 0], [-q, -s], '오른쪽 끝도 맞은편 끝에 대고 접으세요.', { group: 'side' });
      b.fold([[-1, -s], [1, -s]], [0, -R], '위쪽 두 겹 중 앞 장만 내려 접으세요.', { n: 1 });
      b.fold([[-1, -s], [1, -s]], [0, -R], '남은 한 장은 뒤로 넘겨 접으세요.', { n: 1, dir: 'back' });
    }),

    make({ id: 'tulip', kind: 'plant', name: '튤립', level: '쉬움', paper: 'dahong' }, DIAMOND, b => {
      b.bring([0, R], [0, -R], '아래쪽 꼭짓점을 위 꼭짓점에 맞춰 반으로 접으세요.');
      pair(b, [[-.1, 0], [-.4516, -.2555]], [-R, 0],
        '왼쪽 끝을 위로 올려 꽃잎을 만드세요.', '오른쪽 끝도 똑같이 올려 접으세요.', { group: 'petal' });
      pair(b, [[-.375, -1], [-.375, 1]], [-.4516, -.2555],
        '왼쪽 모서리를 살짝 뒤로 접어 둥글게 만드세요.', '오른쪽 모서리도 살짝 뒤로 접으세요.', { n: ALL, dir: 'back', group: 'round' });
      return [
        { k: 'poly', under: true, c: '#3f7d4a', pts: [[-.018, -.03], [.018, -.03], [.018, .62], [-.018, .62]] },
        { k: 'poly', under: true, c: '#56975a', pts: [[0, .56], [-.1, .44], [-.17, .2], [-.045, .36]] },
        { k: 'poly', under: true, c: '#4a8a52', pts: [[0, .6], [.12, .46], [.2, .26], [.06, .4]] }];
    }),

    make({ id: 'plane', kind: 'ride', name: '종이비행기', level: '보통', paper: 'mulgyeol', pose: 62 }, { deg: 0, up: false }, b => {
      const nose = [0, -.5], ray = d => [nose, [-Math.tan(d * Math.PI / 180), .5]];
      const w = Math.SQRT2 - 1;
      b.bring([-.5, -.5], [.5, -.5], '반으로 접었다 펴서 가운데 선을 내세요.', { t: 'crease' });
      pair(b, [nose, [-.5, 0]], [-.5, -.5],
        '왼쪽 위 모서리를 가운데 선에 맞춰 접으세요.', '오른쪽 위 모서리도 가운데 선에 맞추세요.', { group: 'a' });
      pair(b, ray(22.5), [-.5, 0],
        '왼쪽 비스듬한 변을 가운데 선에 한 번 더 맞춰 접으세요.', '오른쪽 비스듬한 변도 똑같이 접으세요.', { group: 'b' });
      b.fold([[0, -1], [0, 1]], [w, .5], '가운데 선을 따라 오른쪽 절반을 뒤로 접으세요.', { n: ALL, dir: 'back', as: 'half' });
      b.fold(ray(11.25), [-w, .5], '앞쪽 날개를 가운데 선에 맞춰 접으세요.', { n: 1, as: 'wing' });
      b.fold(ray(11.25), [-w, .5], '뒤쪽 날개도 똑같이 뒤로 접으세요.', { n: 1, dir: 'back', as: 'wing2' });
      return { open: [{ as: 'half', deg: 152 }, { as: 'wing', deg: 76 }, { as: 'wing2', deg: 76 }], pose3: { ry: 90, up: .22 }, view: { yaw: 40, pitch: 26 } };
    }),

    make({ id: 'crane', kind: 'bird', name: '학', level: '어려움', paper: 'kkot' }, DIAMOND, b => {
      const tip = [0, R];
      const ray = d => [tip, [-Math.tan(d * Math.PI / 180), R - 1]];
      const aim = (from, a) => { const r = a * Math.PI / 180; return [from, [from[0] + Math.cos(r), from[1] + Math.sin(r)]]; };
      birdbase(b);
      const slim = g => pair(b, ray(11.25), K, '왼쪽 변을 가운데 선에 맞춰 접어 다리를 가늘게 하세요.', '오른쪽 변도 가운데 선에 맞추세요.', { group: g });
      slim('d');
      b.flip('한 번 더 뒤집으세요.', true);
      slim('e');
      const bend = aim([0, .262], 157), leg = [-.006, .65];
      pair(b, bend, leg, '왼쪽 다리를 겹 사이로 넣어 위로 꺾으세요. 목이 됩니다.', '오른쪽 다리도 똑같이 꺾으세요. 꼬리가 됩니다.', { dir: 'in', group: 'f' });
      const beak = G.reflect(tip, bend), dir = G.sub(beak, [0, .262]), l = Math.hypot(...dir);
      const nape = [beak[0] - dir[0] / l * .13, beak[1] - dir[1] / l * .13];
      b.fold(aim(nape, 14), beak, '목 끝을 겹 사이로 넣어 아래로 꺾으세요. 머리가 됩니다.', { dir: 'in' });
      b.fold([[-1, .05], [1, .05]], [0, 2 * K[1] - R], '앞쪽 날개를 아래로 내려 접으세요.', { as: 'front' });
      b.fold([[-1, .05], [1, .05]], [0, 2 * K[1] - R], '뒤쪽 날개도 뒤로 내려 접으세요.', { dir: 'back', as: 'back' });
      return { open: [{ as: 'front', deg: 82, curl: 34 }, { as: 'back', deg: 82, curl: 34 }], pose3: { rx: 90 }, view: { yaw: 38, pitch: 33 } };
    })
  ];
})(globalThis);
