(() => {
  const find = selector => document.querySelector(selector);
  const id = new URLSearchParams(location.search).get('id');
  const service = services.find(item => item.id === id);
  if (!service) {
    find('#unavailable').hidden = false;
    return;
  }

  const stories = {
    product: {
      pitch: '손에 쥔 크기부터 빛에 비친 질감까지.\n고객이 구매 전에 궁금해할 장면을 담아요.',
      hook: '사진 한 장으로 설명하기 어려운\n제품의 매력을 보여주세요.',
      films: ['11','15','20'],
      steps: [
        '사용감, 크기, 소재 중 가장 먼저 보여줄 특징을 골라 첫 장면을 정해요.',
        '제품만 놓고 찍는 장면과 실제로 사용하는 장면을 나눠 촬영해요. 빛의 각도를 바꿔 재질과 형태를 살립니다.',
        '장면마다 색감을 맞추고, 소리를 끈 상태에서도 제품 이름과 특징을 알아볼 수 있도록 자막을 넣어요.'
      ],
      faq: ['제품을 직접 보내야 하나요?', '새로 촬영해야 한다면 샘플 전달 방법을 먼저 협의해요. 보유한 사진이나 영상이 있다면 그 자료로 가능한 구성부터 살펴볼 수 있어요.']
    },
    motion: {
      pitch: '서비스의 핵심을 한 문장으로 정리하고,\n움직이는 글자와 그래픽으로 전달해요.',
      hook: '설명이 길어지는 서비스,\n세 장면으로 소개해 볼까요?',
      example: '예약 앱 소개 예시',
      scenes: [
        ['문제', '예약 하나에\n전화가 몇 통?', '고객이 겪는 불편으로 시작해요.'],
        ['기능', '빈 시간만 골라\n한 번에 예약', '시간을 고르는 동작을 강조해요.'],
        ['행동', '오늘 가능한 시간\n확인하기 →', '마지막에는 행동 하나를 제안해요.']
      ],
      steps: [
        '고객이 겪는 문제와 서비스가 해결해 주는 일을 한 문장씩 정리해요.',
        '브랜드 색상과 서체에 맞춰 화면을 그리고, 기능을 이해하는 순서대로 요소를 움직여요.',
        '문구를 다 읽을 수 있도록 장면 길이를 맞추고, 전환에 맞춰 효과음을 더해요.'
      ],
      faq: ['촬영할 실물이 없어도 되나요?', '네. 로고, 서비스 화면, 전달할 문구를 바탕으로 구성할 수 있어요. 새로 그릴 그래픽이 있다면 필요한 분량을 함께 정해요.']
    },
    highlight: {
      pitch: '긴 강의에서 질문 하나와 명쾌한 답을 골라\n짧은 미리보기 영상으로 만들어요.',
      hook: '한 시간의 강의에서\n어떤 순간을 먼저 보여줄까요?',
      example: '발표 수업 편집 예시',
      scenes: [
        ['질문', '발표 첫 문장,\n어떻게 시작할까요?', '수강생이 자주 묻는 질문을 먼저 꺼내요.'],
        ['답변', '청중이 겪는 일부터\n이야기하세요.', '강사의 답변에서 핵심 문장을 뽑아요.'],
        ['예시', '“오늘 회의도\n길어지셨나요?”', '바로 써 볼 수 있는 예문으로 마무리해요.']
      ],
      steps: [
        '강의 전체를 살펴보고 앞뒤 맥락 없이도 이해되는 질문과 답변을 골라요.',
        '강사의 표정과 강의 자료가 필요한 순간을 구별해 세로 화면에 배치해요.',
        '반복되는 설명을 덜어내고 꼭 기억할 한 문장을 자막으로 강조해요.'
      ],
      faq: ['한 강의에서 여러 편을 만들 수 있나요?', '각각 독립적으로 이해할 수 있는 주제가 있다면 나눠 만들 수 있어요. 목차와 원본 길이를 알려주시면 구간별로 검토해요.']
    },
    screen: {
      pitch: '어디를 클릭하고 무엇을 입력하는지,\n처음 쓰는 사람도 따라 할 수 있게 보여줘요.',
      hook: '“어디를 눌러야 하죠?”\n클릭 전후를 한눈에.',
      example: '매출표 만들기 수업 예시',
      scenes: [
        ['범위 지정', '월별 매출을\n선택하세요.', '표에서 월과 매출액 두 열을 선택합니다.'],
        ['메뉴 선택', '삽입 → 차트', '상단 메뉴에서 막대 차트를 선택합니다.'],
        ['결과 확인', '가장 매출이 높은 달은?', '표와 차트를 비교해 결과를 확인합니다.']
      ],
      steps: [
        '실습을 끝냈을 때 나와야 할 결과를 먼저 정하고, 따라 하기 좋은 단위로 작업을 나눠요.',
        '예제 파일로 실제 작업 화면을 녹화하고 입력값과 메뉴 위치를 확인해요.',
        '작은 버튼과 중요한 입력칸을 확대하고 따라 할 시간이 필요한 구간에 여유를 둬요.'
      ],
      faq: ['실제 고객 정보가 화면에 보이는데 어떻게 하나요?', '개인정보와 내부 정보가 없는 연습용 계정이나 예제 파일로 녹화하는 방법을 권해요. 추가로 가릴 영역이 있다면 편집 전에 알려주세요.']
    },
    demo: {
      pitch: '작업대 전체와 손끝을 번갈아 보여주며\n글로 설명하기 어려운 동작을 짚어드려요.',
      hook: '도구를 잡는 각도까지\n가까이서 볼 수 있도록.',
      example: '건축 드로잉 수업 예시',
      scenes: [
        ['준비', '형태부터 잡아요.', '화면 전체에서 건물의 비율을 확인합니다.'],
        ['동작', '선의 방향을 보세요.', '펜 끝을 가까이 잡아 선을 긋는 방향을 보여줍니다.'],
        ['확인', '완성된 선을 비교해요.', '처음 그린 기준선과 마무리한 선을 비교합니다.']
      ],
      steps: [
        '준비물과 완성 예시를 확인하고, 처음 배우는 사람이 막히기 쉬운 동작을 찾아요.',
        '전체 동선은 넓게, 도구를 쥐는 각도와 재료의 변화는 가까이서 촬영해요.',
        '손동작이 이어지도록 두 시점을 연결하고, 구간별 주의점과 결과를 표시해요.'
      ],
      faq: ['작업실에서 바로 촬영할 수 있나요?', '작업대와 주변 공간 사진을 바탕으로 카메라 위치와 조명, 소음 환경을 먼저 확인해요. 필요한 장비와 촬영 가능 여부는 상담에서 정해요.']
    },
    studio: {
      pitch: '강사의 설명과 슬라이드가 필요한 순간을 나눠\n수업의 흐름에 맞게 한 화면으로 엮어요.',
      hook: '강사의 표정도, 자료의 숫자도\n놓치지 않는 강의.',
      example: '발표 수업 화면 구성 예시',
      scenes: [
        ['도입', '발표의 첫 30초', '강사가 오늘 배울 내용을 소개합니다.'],
        ['설명', '질문 → 사례 → 제안', '핵심 구조를 슬라이드로 보여줍니다.'],
        ['정리', '첫 문장을 써 보세요.', '직접 해 볼 과제를 남깁니다.']
      ],
      steps: [
        '목차를 따라 강의 흐름을 정리하고 설명과 함께 보여줄 도표나 예시를 표시해요.',
        '카메라 위치와 마이크 음량을 맞추고 회차별로 강사의 설명을 담아요.',
        '강사의 설명에 맞춰 슬라이드를 넣고, 구간별 목소리 크기를 고르게 조정해요.'
      ],
      faq: ['슬라이드가 완성되어야 상담할 수 있나요?', '목차와 회차별 예상 분량만 있어도 상담할 수 있어요. 자료를 새로 만들거나 다듬어야 하는 범위는 별도로 정합니다.']
    }
  };

  const story = stories[id];
  const kind = service.type === 'short' ? '숏폼 영상' : '강의 영상';
  const main = find('.detail');
  main.dataset.service = id;
  document.title = service.name + ' 제작 | BARO STUDIO';
  find('meta[name=description]').content = service.intro + '. ' + service.description;
  for (const label of document.querySelectorAll('.category')) label.textContent = kind;
  for (const label of document.querySelectorAll('.name')) label.textContent = service.name;
  for (const link of document.querySelectorAll('.consult, .site-header .contact-link, .footer-links a[href="contact.html"]')) {
    link.href = 'contact.html?product=' + id;
  }
  find('.rates-link').href = 'pricing.html?type=' + service.type + '#' + id;
  find('.cover').src = 'assets/' + service.cover;
  const words = service.name.split(' ');
  const accent = document.createElement('span');
  accent.textContent = words.pop();
  find('h1').append(words.join(' ') + ' ', accent);
  find('.pitch').textContent = story.pitch;
  find('#hook').textContent = story.hook;
  find('.body-copy').textContent = service.description;
  find('.prep p').textContent = service.materials;
  find('.basis').textContent = '견적 기준 · ' + service.basis;

  function listItems(selector, entries) {
    for (const text of entries) {
      const item = document.createElement('li');
      item.textContent = text;
      find(selector).append(item);
    }
  }
  listItems('.uses', service.uses.split(', '));
  listItems('.included', service.scope);

  if (story.films) {
    find('#type-label').textContent = '제작 영상';
    const examples = find('.examples');
    examples.hidden = false;
    for (const filmId of story.films) {
      const work = works.find(item => item.id === filmId);
      const button = document.createElement('button');
      button.dataset.reel = work.id;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', work.title + ' 재생');
      const image = new Image();
      image.alt = '';
      image.src = work.poster;
      const duration = document.createElement('span');
      duration.textContent = work.time;
      button.append(image, duration);
      examples.append(button);
    }
  } else {
    find('#type-label').textContent = story.example;
    find('.demo').hidden = false;
    const buttons = story.scenes.map(([label], i) => {
      const button = document.createElement('button');
      button.textContent = '0' + (i + 1) + '  ' + label;
      button.addEventListener('click', () => changeScene(i));
      find('.steps').append(button);
      return button;
    });
    function changeScene(i) {
      buttons.forEach((button, n) => button.setAttribute('aria-pressed', n === i));
      const [label, title, line] = story.scenes[i];
      find('.display').dataset.scene = i;
      find('.slide small').textContent = label;
      find('.slide strong').textContent = title;
      find('.slide p').textContent = line;
    }
    changeScene(0);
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
    link.href = 'product.html?id=' + item.id;
    const image = new Image();
    image.loading = 'lazy';
    image.src = 'assets/' + item.cover;
    image.alt = '';
    link.append(image, item.name);
    find('.related div').append(link);
  }
  main.hidden = false;
})();
