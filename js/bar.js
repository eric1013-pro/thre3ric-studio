// 위의 메뉴: 홈의 첫 화면을 지나면 E 가 로고로 바뀐다. 휴대폰에서는 아래로 내려가는 동안 메뉴 한 줄만 남고, 위로 올리면 다시 다 나온다
{
  const root = document.documentElement, bar = document.querySelector('.bar'), show = document.querySelector('#show'); let last = scrollY, far = 0;
  const set = () => {
    const y = scrollY, d = y - last; last = y;
    if (show) bar.classList.toggle('past', y > show.offsetHeight - innerWidth * .25 - 150);
    if (y < 160) { far = 0; root.classList.remove('slim'); return; }
    far = Math.sign(d) === Math.sign(far) ? far + d : d;             // 손가락이 조금 떨리는 것에는 움직이지 않는다
    if (far > 24) root.classList.add('slim'); else if (far < -40) root.classList.remove('slim');
  };
  addEventListener('scroll', set, { passive: true }); set();
}
