(() => {
  const find = selector => document.querySelector(selector);
  const id = new URLSearchParams(location.search).get('id');
  const service = getService(id);
  if (!service) {
    find('#unavailable').hidden = false;
    return;
  }

  const story = stories[id];
  const kind = serviceTypes[service.type];
  const main = find('.detail');
  main.dataset.service = id;
  document.title = service.name + ' 제작 | BARO STUDIO';
  find('meta[name=description]').content = service.intro + '. ' + service.description;
  for (const label of document.querySelectorAll('.category')) label.textContent = kind;
  for (const label of document.querySelectorAll('.name')) label.textContent = service.name;
  for (const link of document.querySelectorAll('.consult, .site-header .contact-link, .footer-links a[href="contact.html"]')) {
    link.href = contactUrl(service);
  }
  find('.rates-link').href = pricingUrl(service);
  const featured = service.films.slice(0, 3);
  find('.cover').append(...featured.map(id => library.preview(getWork(id))));
  const words = service.name.split(' ');
  const accent = document.createElement('span');
  accent.textContent = words.pop();
  find('h1').append(words.join(' ') + ' ', accent);
  find('.pitch').textContent = story.pitch;
  find('#hook').textContent = story.hook;
  find('.body-copy').textContent = service.description;
  find('.prep p').textContent = service.materials;
  find('.basis').textContent = '견적 기준 · ' + service.basis;

  library.list(find('.uses'), service.uses.split(', '));
  library.list(find('.included'), service.scope);

  const examples = find('.examples');
  const remaining = service.films.slice(featured.length);
  examples.hidden = remaining.length === 0;
  for (const filmId of remaining) {
    const work = getWork(filmId);
    const button = library.preview(work);
    const duration = document.createElement('span');
    duration.textContent = work.time;
    button.append(duration);
    examples.append(button);
  }

  service.scope.forEach((task, i) => {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = task;
    const line = document.createElement('p');
    line.textContent = story.steps[i];
    item.append(title, line);
    find('.process ol').append(item);
  });
  const questions = [
    story.faq,
    ['견적을 받으려면 어떤 정보가 필요한가요?', service.note + ' 편수와 한 편당 길이, 원하는 일정도 정해진 범위에서 알려주세요.'],
    ['아직 분량이나 예산을 정하지 못했어요.', '미정인 항목은 비워 두고 영상을 어디에 쓸지 적어 주세요. 참고하고 싶은 영상이 있다면 상담 양식에서 함께 선택할 수 있어요.']
  ];
  for (const [question, answer] of questions) {
    const faq = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = question;
    const text = document.createElement('p');
    text.textContent = answer;
    faq.append(heading, text);
    find('.faq').append(faq);
  }
  for (const item of services.filter(item => item.type === service.type && item.id !== id)) {
    const link = document.createElement('a');
    link.href = detailUrl(item);
    const image = library.image(getWork(item.films[0]).poster);
    image.loading = 'lazy';
    link.append(image, item.name);
    find('.related div').append(link);
  }
  main.hidden = false;
})();
