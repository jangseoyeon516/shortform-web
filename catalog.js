(() => {
  const cards = [...document.querySelectorAll('.product-grid .product')];
  const filters = document.querySelectorAll('[data-filter]');
  const catalog = document.querySelector('.catalog');
  const initialType = new URLSearchParams(location.search).get('type');

  library.bindFilters(filters, cards, initialType, type => {
    // 홈에서는 필터 선택으로 스크롤 위치나 주소를 바꾸지 않는다.
    if (!catalog) return;
    const url = new URL(location.href);
    if (type === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', type);
    history.replaceState(null, '', url);
  });
})();
