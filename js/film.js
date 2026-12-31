// 미리보기 영상: 화면에 들어오면 소리 없이 돌고, 벗어나면 멈춘다. 단추로 언제든 멈춘다.
// 움직임 줄이기나 데이터 절약을 켠 기기에서는 저절로 돌지 않고 단추를 누를 때만 받아 온다
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  document.querySelectorAll('video.film').forEach((v) => {
    const b = v.nextElementSibling;
    let want = !calm, seen = false;
    const say = () => { b.textContent = want ? '영상 멈춤' : '영상 재생'; b.setAttribute('aria-label', `${b.dataset.name} ${b.textContent}`); };
    const go = () => {
      if (!want || !seen || v.closest('.busy')) { v.pause(); return; }
      if (!v.src) v.src = (innerWidth <= 860 && v.dataset.small) || v.dataset.src;
      // 절전 모드처럼 저절로 도는 것을 막는 기기에서는 단추를 '재생'으로 돌려 놓는다
      v.play().catch((e) => { if (e.name === 'NotAllowedError') { want = false; say(); } });
    };
    v.addEventListener('playing', () => v.classList.add('on'));
    b.addEventListener('click', () => { want = !want; if (want) seen = true; say(); go(); });
    new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; go(); }, { threshold: .35 }).observe(v);
    v.addEventListener('film:check', go);
    b.hidden = false; say();
  });
}
