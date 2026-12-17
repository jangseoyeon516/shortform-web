(() => {
  const buttons = document.querySelectorAll('.switch button');
  const grid = document.querySelector('.rate-grid');
  const card = document.querySelector('#service-card');

  function display(type) {
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.type === type));
    const rates = services.filter(service => service.type === type).map(service => {
      const rate = card.content.firstElementChild.cloneNode(true);
      rate.id = service.id;
      rate.querySelector('img').src = 'assets/' + service.cover;
      rate.querySelector('h2').textContent = service.name;
      rate.querySelector('p').textContent = service.intro;
      rate.querySelector('strong').textContent = service.basis;
      for (const task of service.scope) {
        const item = document.createElement('li');
        item.textContent = task;
        rate.querySelector('ul').append(item);
      }
      const link = rate.querySelector('a');
      link.href = 'contact.html?product=' + service.id;
      link.setAttribute('aria-label', service.name + ' 견적 상담하기');
      return rate;
    });
    grid.replaceChildren(...rates);
  }
  const url = new URL(location.href);
  display(url.searchParams.get('type') === 'class' || url.hash === '#lectures' ? 'class' : 'short');
  buttons.forEach(button => button.addEventListener('click', () => {
    display(button.dataset.type);
    url.hash = '';
    url.searchParams.set('type', button.dataset.type);
    history.replaceState(null, '', url);
  }));
})();
