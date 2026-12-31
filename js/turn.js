// 페이지를 넘기는 모습. 탭을 바꾸면 로고의 세 줄이 가는 쪽에서 지나가고, 작품을 고르면 누른 그림이 다음 페이지의 큰 그림으로 이어진다.
// 브라우저의 페이지 전환 기능을 쓴다. 지원하지 않거나 움직임 줄이기를 켠 기기에서는 그냥 넘어간다
(function () {
  var d = document.documentElement, KEY = 't3-turn', last = '', from = null;
  try { from = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (e) {}
  if (from && Date.now() - from.at > 9000) from = null;
  if (from) d.classList.add('came'); // 홈은 이 표시를 보고 첫 인트로를 겹쳐 틀지 않는다
  var idOf = function (u) { var m = /\/(?:works|lab)\/([a-z0-9-]+)\/?$/.exec(new URL(u, location.href).pathname); return m ? m[1] : ''; };
  // 화면 안에 보이는 그림만 이어 준다. 멀리 있는 그림을 끌어오면 어지럽다
  var pic = function (id) {
    if (!id) return null;
    return Array.prototype.find.call(document.querySelectorAll('[data-pic="' + id + '"]'), function (e) {
      var r = e.getBoundingClientRect(); return r.width > 40 && r.bottom > 60 && r.top < innerHeight - 40;
    });
  };
  var off = function () { d.classList.remove('turning'); document.querySelectorAll('[style*="t3-pic"]').forEach(function (e) { e.style.viewTransitionName = ''; }); };
  addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) last = a.href; }, true);
  addEventListener('pageshow', function (e) { if (e.persisted) off(); });
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    var to = (e.activation && e.activation.entry && e.activation.entry.url) || last, id = to ? idOf(to) || d.dataset.item || '' : '', el = pic(id);
    if (el) el.style.viewTransitionName = 't3-pic';
    e.viewTransition.finished.then(off, off);
    try { sessionStorage.setItem(KEY, JSON.stringify({ tab: +d.dataset.tab, tone: d.dataset.tone, pic: el ? id : '', at: Date.now() })); } catch (x) {}
  });
  addEventListener('pagereveal', function (e) {
    var v = e.viewTransition; if (!v) return;
    // 뒤로 가기로 되살아난 페이지는 위의 값이 옛날 것이다. 방금 떠난 페이지가 적어 둔 것을 다시 읽는다
    try { var now = JSON.parse(sessionStorage.getItem(KEY)); if (now) { from = now; sessionStorage.removeItem(KEY); } } catch (x) {}
    v.ready.catch(function () {}); v.finished.then(off, off);
    if (!from) return;
    var el = from.pic && pic(from.pic), tab = +d.dataset.tab;
    if (el) { el.style.viewTransitionName = 't3-pic'; from = null; return; }
    if (from.tab !== tab) {
      // 줄의 색은 가는 탭의 색. 보이지 않거나 화면이 하얗게 번쩍일 때(밝은 탭으로 갈 때)는 로고의 파랑
      var same = from.tone === d.dataset.tone;
      d.style.setProperty('--turn', same ? '#1F75FF' : { dark: '#000', blue: '#1F75FF', light: '#1F75FF' }[d.dataset.tone]);
      d.style.setProperty('--way', tab > from.tab ? 1 : -1);
      d.classList.add('turning');
    }
    from = null;
  });
})();
