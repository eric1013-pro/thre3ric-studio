// GAMES 와 ARCADE 가 함께 쓰는 게임 블록
// 그림 셋을 옆으로 미는 폭에서는 키보드로도 밀 수 있게 한다
const slim = matchMedia('(max-width: 860px)'), reach = () => document.querySelectorAll('.three').forEach((e) => (slim.matches ? e.setAttribute('tabindex', '0') : e.removeAttribute('tabindex')));
slim.addEventListener('change', reach); reach();
