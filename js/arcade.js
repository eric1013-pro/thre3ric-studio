// ARCADE: '여기서 플레이'를 누르면 오락기 화면 안에서 게임이 열린다. 좁은 화면에서는 게임 주소로 바로 간다
document.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
  if (innerWidth <= 860) { location.href = b.dataset.play; return; }
  const tube = b.closest('.tube'), film = tube.querySelector('video');
  if (tube.classList.contains('busy')) return;
  const game = Object.assign(document.createElement('iframe'), { src: b.dataset.play + '?intro=0', title: `${b.dataset.name} 게임`, allow: 'autoplay; fullscreen' });
  const quit = Object.assign(document.createElement('button'), { type: 'button', className: 'quit', textContent: '그만하기' });
  // 게임이 열려 있는 동안 뒤에 가려진 단추는 키보드로도 닿지 않게 한다
  const set = (on) => {
    tube.classList.toggle('busy', on);
    tube.querySelectorAll('.press, .hold').forEach((e) => { e.inert = on; });
    film?.dispatchEvent(new Event('film:check'));
  };
  set(true);
  quit.addEventListener('click', () => { game.remove(); quit.remove(); set(false); b.focus(); });
  tube.append(game, quit);
  game.addEventListener('load', () => game.contentWindow?.focus());
}));
