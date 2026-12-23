// 메일 주소나 글 복사
document.querySelectorAll('[data-copy]').forEach((b) => {
  const text = b.textContent;
  b.setAttribute('aria-live', 'polite');
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '복사했습니다'; } catch { b.textContent = b.dataset.fail || '위 주소를 길게 눌러 복사해 주세요'; }
    setTimeout(() => { b.textContent = text; }, 2400);
  });
});
