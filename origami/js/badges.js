// 기록장의 숫자와 배지. 저장된 표를 받아 세기만 한다. 배지는 이름으로 저장되므로 있던 이름은 바꾸지 않는다.
(root => {
  const { isHard } = root.Ori;
  // quizzes는 늘 있는 도전 문제의 이름표. 날마다 바뀌는 문제(d…)와 다른 놀이의 별은 총점에 넣지 않는다
  function facts({ patterns, done, stars, quizzes, log, works, hung, streak }) {
    const over = patterns.filter(p => done[p.id]), masters = patterns.filter(p => p.level === '장인'), n = v => Number.isFinite(v) ? v : 0;
    return { folds: log.folds, shots: log.shots, made: log.made, done, count: over.length, total: patterns.length, kinds: new Set(over.map(p => p.kind)).size, hard: over.filter(p => isHard(p.level)).length, master: masters.filter(p => done[p.id]).length, masters: masters.length,
      stars: quizzes.reduce((s, id) => s + n(stars[id]), 0), allStars: quizzes.length * 3, daily: Object.keys(stars).filter(k => /^d\d/.test(k)).length, works: works.length, faces: works.some(w => w.stick?.length), hung, streak };
  }
  // [이름, 받는 법, 받았는가]
  const list = ({ masters, allStars }) => [
    ['첫 완성', '도안 하나 완성하기', f => f.count >= 1], ['열 가지', '도안 10가지 완성하기', f => f.count >= 10], ['서른 가지', '도안 30가지 완성하기', f => f.count >= 30], ['도안 박사', '모든 도안 완성하기', f => f.total > 0 && f.count >= f.total],
    ['학이 날다', '학 접기', f => !!f.done.crane], ['두루두루', '여덟 갈래를 하나씩 완성하기', f => f.kinds >= 8], ['어려워도 좋아', '어려운 도안 3가지 완성하기', f => f.hard >= 3],
    ['백 번 접기', '종이 100번 접기', f => f.folds >= 100], ['천 번 접기', '종이 1000번 접기', f => f.folds >= 1000], ['첫 작품', '내 도안 저장하기', f => f.works >= 1], ['얼굴을 그려요', '작품에 스티커 붙이기', f => f.faces], ['종이 장인', '내 색종이 만들기', f => f.made >= 1],
    ['도전 시작', '별 하나 받기', f => f.stars >= 1], ['별 서른 개', '도전에서 별 30개 받기', f => f.stars >= 30], ['별 아흔 개', '도전에서 별 90개 받기', f => f.stars >= 90], ['오늘도 한 문제', '오늘의 도전 5번 풀기', f => f.daily >= 5],
    ['전시 시작', '전시장에 작품 5개 놓기', f => f.hung >= 5], ['찰칵', '사진 저장하기', f => f.shots >= 1], ['사흘 연속', '사흘 이어서 접기', f => f.streak >= 3], ['일주일 연속', '이레 이어서 접기', f => f.streak >= 7],
    ['산 넘어 산', '어려운 도안 10가지 완성하기', f => f.hard >= 10], ['첫 명장', '장인 도안 하나 완성하기', f => f.master >= 1], ['이름난 명장', masters ? `장인 도안 ${masters}가지 모두 완성하기` : '장인 도안 모두 완성하기', f => f.masters > 0 && f.master >= f.masters],
    ...(allStars > 90 ? [['별을 모두', `도전에서 별 ${allStars}개 받기`, f => f.stars >= f.allStars]] : [])
  ];
  root.Ori.badges = { facts, list };
})(globalThis);
