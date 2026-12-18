// 첫 화면을 그리기 전에 저장한 색상을 적용한다.
(() => {
  const key = 'baro.theme';
  const root = document.documentElement;
  let toggle;

  function apply(value) {
    const dark = value === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101113' : '#ffffff';
    if (toggle) {
      toggle.title = dark ? '라이트 모드로 전환' : '다크 모드로 전환';
      toggle.setAttribute('aria-label', toggle.title);
    }
  }

  function restore() {
    let value = root.dataset.theme;
    try { value = localStorage.getItem(key); } catch { /* 저장이 제한된 환경 */ }
    apply(value);
  }

  restore();
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-toggle');
    apply(root.dataset.theme);
    toggle.addEventListener('click', () => {
      apply(root.dataset.theme === 'dark' ? 'light' : 'dark');
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* 현재 페이지에서만 적용 */ }
    });
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore();
  });
})();
