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
  find('meta[name=description]').content = story.pitch;
  for (const label of document.querySelectorAll('.category')) label.textContent = kind;
  for (const label of document.querySelectorAll('.name')) label.textContent = service.name;
  for (const link of document.querySelectorAll('.consult, .site-header .contact-link, .footer-links a[href="contact.html"]')) {
    link.href = contactUrl(service);
  }
  find('.rates-link').href = pricingUrl(service);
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
  find('.materials').textContent = service.materials;

  library.list(find('.uses'), service.uses.split(', '));
  library.list(find('.included'), service.scope);

  if (story.disclaimer) {
    find('.disclaimer').textContent = story.disclaimer;
    find('.disclaimer').hidden = false;
  }

  renderRequests();
  renderGallery();
  renderProcess();
  renderQuestions();
  renderRelated();
  main.hidden = false;

  function renderRequests() {
    story.requests.forEach((request, index) => {
      const { title, text, count, duration } = request;
      const card = document.createElement('a');
      card.href = sampleContactUrl(service, index, request);
      const heading = document.createElement('h3');
      heading.textContent = title;
      const format = document.createElement('span');
      format.textContent = duration + ' × ' + count;
      const copy = document.createElement('p');
      copy.textContent = text;
      const action = document.createElement('strong');
      action.textContent = '이 예시로 상담하기 →';
      card.append(format, heading, copy, action);
      find('.directions').append(card);
    });
  }

  function renderGallery() {
    const examples = find('.examples');
    library.bindReels(examples);
    for (const filmId of service.films) {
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
  }

  function renderProcess() {
    story.steps.forEach((step, i) => {
      const item = document.createElement('li');
      const title = document.createElement('h3');
      title.textContent = ['기획', '장면 제작', '편집'][i];
      const line = document.createElement('p');
      line.textContent = step;
      item.append(title, line);
      find('.process ol').append(item);
    });
  }

  function renderQuestions() {
    const questions = [
      story.faq,
      ['상담할 때 무엇부터 알려드리면 될까요?', service.note + ' 게시할 채널과 희망 일정이 정해졌다면 함께 적어 주세요.'],
      ['예시에 나온 길이와 편수만 주문할 수 있나요?', '원하는 길이와 편수를 직접 입력할 수 있어요. 아직 정하지 못했다면 비워 두고, 한 편에 담고 싶은 내용만 알려 주세요.']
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
  }

  function renderRelated() {
    for (const item of services.filter(item => item.type === service.type && item.id !== id)) {
      const link = document.createElement('a');
      link.href = detailUrl(item);
      const image = library.image(getWork(item.films[0]).poster);
      image.loading = 'lazy';
      link.append(image, item.name);
      find('.related div').append(link);
    }
  }
})();
