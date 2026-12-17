(() => {
  const cards = [...document.querySelectorAll('.product-grid .product')];
  const filters = document.querySelectorAll('[data-filter]');
  const catalog = document.querySelector('.catalog');

  function filterBy(type) {
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === type));
    cards.forEach(card => {
      card.hidden = type !== 'all' && card.dataset.type !== type;
    });
  }

  for (const button of filters) {
    const type = button.dataset.filter;
    const count = button.querySelector('span');
    if (count) count.textContent = cards.filter(card => type === 'all' || card.dataset.type === type).length;
    button.addEventListener('click', () => {
      filterBy(type);
      if (!catalog) return;
      const url = new URL(location.href);
      if (type === 'all') url.searchParams.delete('type');
      else url.searchParams.set('type', type);
      history.replaceState(null, '', url);
    });
  }

  const initialType = new URLSearchParams(location.search).get('type');
  filterBy([...filters].some(button => button.dataset.filter === initialType) ? initialType : 'all');
})();
