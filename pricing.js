(() => {
  const list = document.querySelector('.rate-list');
  const template = document.querySelector('#rate-row');
  const filters = document.querySelectorAll('.rate-filters button');
  const panel = document.querySelector('.estimate');
  const url = new URL(location.href);
  const choices = brief.quoteChoices(url.searchParams);
  const initial = getService(url.hash.slice(1));
  const type = url.searchParams.get('type');
  let selected = initial || services.find(service => service.type === type) || services[0];

  function refreshRequest() {
    const request = new URL(contactUrl(selected), location.href);
    for (const [key, value] of choices) request.searchParams.set(key, value);
    panel.querySelector('.go').href = request;
  }

  function select(service, remember = true) {
    selected = service;
    list.querySelector('input[value="' + service.id + '"]').checked = true;
    panel.querySelector('h2').textContent = service.name;
    panel.querySelector('.detail').href = detailUrl(service);
    library.list(panel.querySelector('ul'), service.scope);
    refreshRequest();
    if (remember) {
      url.hash = service.id;
      history.replaceState(null, '', url);
    }
  }

  for (const service of services) {
    const row = template.content.firstElementChild.cloneNode(true);
    const input = row.querySelector('input');
    input.value = service.id;
    row.dataset.type = service.type;
    row.querySelector('strong').textContent = service.name;
    row.querySelector('.basis').textContent = service.basis;
    input.addEventListener('change', () => select(service));
    const preview = library.preview(getWork(service.films[0]));
    preview.addEventListener('click', () => select(service));
    row.prepend(preview);
    list.append(row);
  }

  // 공통 영상 뷰어에서 바로 상담으로 이동해도 선택한 분량을 유지한다.
  list.addEventListener('click', event => {
    if (!event.target.closest('[data-reel]')) return;
    const link = document.querySelector('#viewer .request');
    const request = new URL(link.href);
    for (const [key, value] of choices) request.searchParams.set(key, value);
    link.href = request;
  });

  function filter(category, remember = true) {
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.type === category));
    for (const row of list.children) row.hidden = category !== 'all' && row.dataset.type !== category;
    if (category === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', category);
    select(category === 'all' || selected.type === category ? selected :
      services.find(service => service.type === category), remember);
  }

  for (const group of panel.querySelectorAll('.options')) {
    const key = group.dataset.key;
    const values = key === 'count' ? brief.presets.count : brief.lengths;
    for (const value of values) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = value;
      button.setAttribute('aria-pressed', choices.get(key) === value);
      button.addEventListener('click', () => {
        if (choices.get(key) === value) choices.delete(key);
        else choices.set(key, value);
        for (const option of group.children) {
          option.setAttribute('aria-pressed', choices.get(key) === option.textContent);
        }
        if (choices.has(key)) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
        history.replaceState(null, '', url);
        refreshRequest();
      });
      group.append(button);
    }
  }
  filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.type)));
  filter(Object.hasOwn(serviceTypes, type) ? selected.type : 'all', false);
})();
