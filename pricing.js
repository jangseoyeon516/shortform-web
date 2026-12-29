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
    panel.querySelector('.go').href = contactUrl(selected, choices);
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

  // 같은 선택 상태를 전달해 뷰어를 여는 시점의 편수와 길이를 사용한다.
  library.bindReels(list, choices);

  function filter(category, remember = true) {
    if (category === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', category);
    const keepSelection = category === 'all' || selected.type === category;
    select(keepSelection ? selected : services.find(service => service.type === category), remember);
  }

  for (const group of panel.querySelectorAll('.options')) {
    const key = group.dataset.key;
    library.choiceButtons(group, brief.presets[key], choices, key, value => {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
      history.replaceState(null, '', url);
      refreshRequest();
    });
  }
  const initialType = Object.hasOwn(serviceTypes, type) ? selected.type : 'all';
  library.bindFilters(filters, [...list.children], initialType, filter);
  filter(initialType, false);
})();
