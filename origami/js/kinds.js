// 접기 종류를 한곳에 모은 표: 이름, 단계에 쓰는 말, 접으면 어떻게 되는지. 새 접기는 한 줄을 더하면 저장소와 화면이 함께 안다.
// t와 dir은 접기 자료에 적히는 값이다. 뜻을 바꾸면 이미 저장한 작품이 달라지므로 더하기만 한다. 선의 색과 기호는 marks.js에 있다
(root => {
  const list = [
    { id: 'front', t: 'fold', dirs: ['front'], name: '앞으로 접기', say: '점선을 따라 앞으로 접으세요.', what: '종이를 내 쪽으로 넘겨 접어요.' },
    { id: 'back', t: 'fold', dirs: ['back'], name: '뒤로 접기', say: '점선을 따라 뒤로 접으세요.', what: '종이를 뒤쪽으로 넘겨 접어요.' },
    { id: 'in', t: 'fold', dirs: ['in'], name: '안으로 접기', say: '점선을 따라 겹 사이로 밀어 넣으세요.', what: '끝을 두 겹 사이로 밀어 넣어요.' },
    { id: 'crease', t: 'crease', dirs: ['front', 'back', 'in'], name: '선 내기', say: '점선을 따라 접었다 펴서 선을 내세요.', what: '접었다 펴서 다음에 쓸 선만 남겨요.' },
    { id: 'squash', t: 'squash', dirs: ['front', 'back'], name: '눌러 접기', say: '주머니를 벌려 납작하게 눌러 접으세요.', back: '뒤쪽 주머니를 벌려 납작하게 누르세요.', what: '접힌 모서리를 벌려 가운데로 가져온 뒤 납작하게 눌러요.' },
    { id: 'petal', t: 'petal', dirs: ['front', 'back'], name: '꽃잎 접기', say: '앞 장의 끝을 들어 올려 꽃잎처럼 접으세요.', back: '뒷장의 끝을 들어 올려 꽃잎처럼 접으세요.', what: '끝을 들어 올리면 양옆이 가운데로 모여 길쭉한 꽃잎이 돼요.' },
    { id: 'ear', t: 'ear', dirs: ['front', 'back'], name: '토끼 귀 접기', say: '양옆을 모아 끝을 세운 뒤 눕혀 접으세요.', back: '양옆을 뒤로 모아 끝을 눕혀 접으세요.', what: '세모의 세 각을 반씩 접어 모아 뾰족한 귀를 만들어요.' },
    { id: 'out', t: 'out', dirs: ['front'], name: '밖으로 뒤집어 접기', say: '끝을 양쪽으로 벌려 밖으로 뒤집으세요.', what: '두 겹을 벌려 끝이 몸통을 감싸도록 뒤집어요.' },
    { id: 'sink', t: 'sink', dirs: ['in'], name: '가라앉혀 접기', say: '막힌 끝을 눌러 안으로 가라앉히세요.', what: '막힌 끝을 통째로 뒤집어 종이 속으로 밀어 넣어요.' }
  ];
  // 접는 선이 없는 두 동작
  const moves = [
    { id: 'flip', t: 'flip', dirs: [], name: '뒤집기', say: '뒤집기 단추를 눌러 종이를 뒤집으세요.', what: '종이를 통째로 뒤집어 뒷면을 봐요.' },
    { id: 'turn', t: 'turn', dirs: [], name: '돌리기', say: '돌리기 단추를 눌러 종이를 돌리세요.', what: '종이를 돌려 접기 편한 쪽을 봐요.' }
  ];
  // 접기마다 쓸 수 있는 방향. 첫째 것이 방향이 적히지 않은 자료의 뜻이다
  const dirs = {}; for (const k of list) (dirs[k.t] ??= []).push(...k.dirs);

  // op이 어떤 접기인가. 모르는 것이면 null
  const of = op => moves.find(k => k.t === op?.t) ?? list.find(k => k.t === op?.t && k.dirs.includes(op.dir ?? dirs[k.t][0])) ?? null;
  const name = op => of(op)?.name ?? '';
  const say = op => { const k = of(op); return (op?.dir === 'back' && k?.back) || k?.say || '점선을 따라 접으세요.'; };

  (root.Ori ||= {}).kinds = { list, dirs, of, name, say };
})(globalThis);
