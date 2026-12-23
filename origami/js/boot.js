// 시작: 저장해 둔 것을 불러와 이어서 접게 하고, 인트로를 보여 준다
(root => {
  const { ui, paper: P, store, app, shelf, drawer, intro } = root.Ori;
  P.texture().toBlob(b => document.documentElement.style.setProperty('--fiber', `url(${URL.createObjectURL(b)})`));
  ui.dialogs();
  const hot = root.claude?.hot;
  hot?.snapshot?.(app.snapshot);
  async function boot(d) {
    const last = store.get('session');                     // 읽는 동안 무엇을 눌러도 접던 작업이 덮이지 않게 먼저 꺼내 둔다
    await drawer.load();                                   // 직접 만든 색종이를 먼저 읽어야 그 종이로 접던 작업이 이어진다
    drawer.quick(); shelf.draw(); app.restore(d?.free ? d : last);
  }
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
  if (document.documentElement.classList.contains('intro')) intro.play();
})(globalThis);
