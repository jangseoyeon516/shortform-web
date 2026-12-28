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
  document.title = service.name + ' 제작 | BARO SHORT';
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
  find('#result-title').textContent = story.headline;
  find('.outcome').textContent = story.outcome;
  find('.customization').textContent = story.customization;
  find('.volume').textContent = story.volume;
  find('.quote-guide').textContent = story.quoteGuide;
  find('.body-copy').textContent = service.description;
  find('.prep p').textContent = service.materials;
  find('.basis').textContent = '견적 기준 · ' + service.basis;

  library.list(find('.uses'), service.uses.split(', '));
  library.list(find('.included'), service.scope);

  if (story.disclaimer) {
    find('.disclaimer').textContent = story.disclaimer;
    find('.disclaimer').hidden = false;
  }

  for (const [title, copy] of story.directions) {
    const section = document.createElement('div');
    const heading = document.createElement('h3');
    const description = document.createElement('p');
    heading.textContent = title;
    description.textContent = copy;
    section.append(heading, description);
    find('.directions').append(section);
  }
  find('.sample blockquote').textContent = story.sample;
  find('.sample a').href = contactUrl(service) + '&sample=1';

  const examples = find('.examples');
  find('.work-count').textContent = service.films.length + '편';
  // 대표작 옆에 상단에서 보이지 않은 작품을 먼저 배치한다.
  const films = [featured[0], ...service.films.slice(featured.length), ...featured.slice(1)];
  for (const filmId of films) {
    const work = getWork(filmId);
    const button = library.preview(work);
    const duration = document.createElement('span');
    duration.textContent = work.time;
    button.append(duration);
    examples.append(button);
  }

  const nav = find('.gallery-nav');
  const [prev, next] = nav.querySelectorAll('button');
  function updateGallery() {
    const end = examples.scrollWidth - examples.clientWidth;
    nav.hidden = end <= 1;
    prev.disabled = examples.scrollLeft <= 1;
    next.disabled = examples.scrollLeft >= end - 1;
  }
  function moveGallery(direction) {
    const [first, second] = examples.children;
    const stride = second.offsetLeft - first.offsetLeft;
    examples.scrollBy({ left: direction * stride });
  }
  prev.addEventListener('click', () => moveGallery(-1));
  next.addEventListener('click', () => moveGallery(1));
  examples.addEventListener('scroll', updateGallery, { passive:true });
  new ResizeObserver(updateGallery).observe(examples);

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
