// 홈: 작품 골라 보기, 인트로 다시 보기, 첫 화면을 지나면 위에 로고 보이기
{
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  $('#replay').addEventListener('click', () => window.THRE3RIC && THRE3RIC.playBarsSplash());

  new IntersectionObserver((es) => document.body.classList.toggle('past', !es.at(-1).isIntersecting)).observe($('.hero h1'));

  // 작품: 누르면 위의 무대가 바뀐다. 화살표 키로도 옮겨 다닌다
  const tabs = all('.rail [role=tab]'), shown = () => tabs.filter((t) => !t.hidden);
  const pick = (t, focus) => {
    for (const o of tabs) {
      const on = o === t;
      o.setAttribute('aria-selected', on);
      o.tabIndex = on ? 0 : -1;
      document.getElementById(o.getAttribute('aria-controls')).hidden = !on;
    }
    if (focus) t.focus({ preventScroll: true });
    const rail = t.parentElement;
    if (rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: t.offsetLeft - (rail.clientWidth - t.offsetWidth) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  tabs.forEach((t) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const list = shown(), i = list.indexOf(t);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(list[(to + list.length) % list.length], true);
    });
  });
  all('.sift button').forEach((b) => b.addEventListener('click', () => {
    all('.sift button').forEach((o) => o.setAttribute('aria-pressed', o === b));
    tabs.forEach((t) => { t.hidden = b.dataset.sift !== 'all' && t.dataset.is !== b.dataset.sift; });
    const list = shown();
    if (!list.some((t) => t.getAttribute('aria-selected') === 'true') && list[0]) pick(list[0]);
  }));
}
