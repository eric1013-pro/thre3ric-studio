// 난이도. 도안집의 단추, 기록장, 배지가 모두 이 순서를 쓴다. 장인은 어려운 도안에도 든다.
(root => {
  const LEVELS = ['쉬움', '보통', '어려움', '장인'];
  Object.assign(root.Ori ??= {}, { LEVELS, isHard: level => LEVELS.indexOf(level) >= 2 });
})(globalThis);
