(() => {
  // 파일명, 제목, 업종, 제작 형식, 재생 시간(초)
  const works = [
    ['05','키네틱스 패션 룩북','패션','룩북','13','KINETIX'],
    ['11','녹티스 오 드 퍼퓸','뷰티','브랜드 필름','14','NOCTIS 향수'],
    ['02','한 대의 차가 되기까지','자동차','제품 광고','10'],
    ['15','장미 이슬에서 한 방울로','뷰티','제품 광고','13'],
    ['14','수국 정원 속 세럼','뷰티','브랜드 필름','14'],
    ['20','도심 속 초대형 텀블러','라이프스타일','제품 광고','08'],
    ['18','블랑세 선글라스','패션','룩북','14'],
    ['lip-tint','겨울 쿨톤 틴트 발색','뷰티','리뷰','26'],
    ['16','러닝화 스타일링','패션','제품 광고','10','운동화 스니커즈'],
    ['07','을지로 단골 맛집','푸드','브이로그','10'],
    ['13','강아지의 차 고르기','자동차','상황극','23'],
    ['10','보습 크림 사용법','뷰티','제품 시연','13'],
    ['06','아침부터 출근까지','라이프스타일','브이로그','11'],
    ['09','립스틱 컬러 컬렉션','뷰티','제품 광고','12'],
    ['19','휴식의 온기','라이프스타일','브랜드 필름','08'],
    ['hair-care','겨울철 헤어 케어','뷰티','리뷰','21'],
    ['12','신차 장기렌트 알아보기','자동차','서비스 소개','18'],
    ['color-lenses','컬러 렌즈 착용 비교','뷰티','리뷰','44'],
    ['04','신차를 뽑는다면?','자동차','상황극','10'],
    ['17','우리 집 스마트 TV','라이프스타일','제품 소개','14'],
    ['08','헤어 마스크의 질감','뷰티','제품 광고','20'],
    ['03','자동차 리스 상담기','자동차','상황극','18'],
    ['skin-care','토너 패드 사용법','뷰티','리뷰','31'],
    ['01','장기렌트 견적 비교','자동차','서비스 소개','05'],
    ['21','G80 중고차 리스','자동차','서비스 소개','21']
  ].map(([id,title,industry,format,seconds,keywords='']) => ({
    id,title,industry,format,keywords,time:'0:'+seconds,src:'branding/'+id+'.mp4',poster:'branding/'+id+'.jpg'
  }));
  const find = selector => document.querySelector(selector);
  const search = find('.search input');
  const favoriteFilter = find('#favorites');
  const grid = find('#shorts');
  const empty = find('#empty');
  const dialog = find('#viewer');
  const video = dialog.querySelector('video');
  const problem = dialog.querySelector('[role=alert]');
  const saveCurrent = dialog.querySelector('.save');
  const reference = find('#inquiry [name=reference]');
  const key = 'baro.portfolio.saved';
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) saved = new Set(works.filter(work=>ids.includes(work.id)).map(work=>work.id));
  } catch { /* 저장소 사용이 제한되면 페이지를 보는 동안만 저장한다. */ }

  let category = '전체';
  let savedOnly = false;
  let results = [];
  let queue = [];
  let current;
  const preview = document.createElement('video');
  preview.muted = true;
  preview.playsInline = true;
  preview.loop = true;
  preview.setAttribute('aria-hidden','true');
  let hoverTimer;

  function stopPreview() {
    clearTimeout(hoverTimer);
    if (!preview.parentElement) return;
    preview.pause();
    preview.remove();
    preview.removeAttribute('src');
    preview.load();
  }

  function startPreview(work,poster) {
    if (!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches ||
        navigator.connection?.saveData || dialog.open) return;
    stopPreview();
    hoverTimer = setTimeout(() => {
      preview.poster = work.poster;
      preview.src = work.src;
      poster.append(preview);
      preview.play().catch(()=>{ /* 미리보기가 제한되면 표지를 유지한다. */ });
    },240);
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) stopPreview(); });

  const tabs = ['전체','뷰티','패션','라이프스타일','자동차','푸드'].map(name=>{
    const tab = document.createElement('button');
    tab.textContent = name;
    tab.dataset.category = name;
    if (name==='전체') {
      const count = document.createElement('span');
      count.textContent = works.length;
      tab.append(count);
    }
    tab.addEventListener('click',()=>{
      category = name;
      render();
      tab.scrollIntoView({inline:'nearest',block:'nearest'});
    });
    find('#categories').append(tab);
    return tab;
  });

  function mark(button,work) {
    button.setAttribute('aria-pressed',saved.has(work.id));
    button.setAttribute('aria-label',work.title+' 저장');
    button.title = saved.has(work.id) ? '저장 취소' : '영상 저장';
  }
  function toggle(work) {
    if (saved.has(work.id)) saved.delete(work.id);
    else saved.add(work.id);
    try { localStorage.setItem(key,JSON.stringify([...saved])); } catch { /* 세션 내에서 유지 */ }
    if (dialog.open) mark(saveCurrent,work);
    render();
  }
  const cards = works.map((work,i)=>{
    const card = find('#project').content.firstElementChild.cloneNode(true);
    const watch = card.querySelector('.watch');
    const save = card.querySelector('.save');
    const poster = card.querySelector('.poster');
    const image = card.querySelector('img');
    if (i<5) image.loading='eager';
    image.src = work.poster;
    card.querySelector('.duration span').textContent = work.time;
    card.querySelector('strong').textContent = work.title;
    card.querySelector('small').textContent = work.industry+'  ·  '+work.format;
    watch.setAttribute('aria-label',work.title+' 재생');
    watch.addEventListener('pointerenter',()=>startPreview(work,poster));
    watch.addEventListener('pointerleave',stopPreview);
    watch.addEventListener('click',()=>{
      stopPreview();
      queue = results.slice();
      dialog.showModal();
      play(work);
    });
    save.addEventListener('click',()=>toggle(work));
    grid.append(card);
    return {card,work,save};
  });
  const normalize = s=>s.toLowerCase().replace(/\s+/g,'');
  function render() {
    stopPreview();
    tabs.forEach(tab=>tab.setAttribute('aria-pressed',category===tab.dataset.category));
    tabs[0].querySelector('span').textContent = savedOnly ? saved.size : works.length;
    favoriteFilter.setAttribute('aria-pressed',savedOnly);
    favoriteFilter.querySelector('span').textContent = saved.size;
    const query = normalize(search.value);
    results = [];
    for (const {card,work,save} of cards) {
      mark(save,work);
      card.hidden = (savedOnly && !saved.has(work.id)) ||
        (category!=='전체' && category!==work.industry) ||
        !normalize([work.title,work.industry,work.format,work.keywords].join(' ')).includes(query);
      if (!card.hidden) results.push(work);
    }
    find('#results').textContent = '표시 중인 영상 '+results.length+'편';
    empty.hidden = results.length>0;
    if (empty.hidden) return;
    const noSaved = savedOnly && !saved.size;
    empty.querySelector('h2').textContent = noSaved ? '저장한 영상이 없어요.' : '조건에 맞는 영상이 없어요.';
    empty.querySelector('p').textContent = noSaved ? '영상 위의 북마크를 눌러 상담에 참고할 영상을 모아 보세요.' : '검색어를 줄이거나 다른 업종을 선택해 보세요.';
  }
  search.addEventListener('input',render);
  favoriteFilter.addEventListener('click',()=>{
    savedOnly = !savedOnly;
    category='전체';
    search.value='';
    render();
  });
  empty.querySelector('button').addEventListener('click',()=>{
    category='전체';
    savedOnly=false;
    search.value='';
    render();
    tabs[0].focus();
  });

  function play(work) {
    current=work;
    problem.hidden=true;
    find('#film-name').textContent=work.title;
    find('.viewer-info p').textContent=work.industry+' · '+work.format;
    find('.position').textContent=(queue.indexOf(work)+1)+' / '+queue.length;
    find('.prev').disabled=find('.next').disabled=queue.length<2;
    mark(saveCurrent,work);
    video.poster=work.poster;
    video.src=work.src;
    video.play().catch(()=>{ /* 자동 재생 제한 시 기본 재생 버튼 사용 */ });
  }
  function step(offset) { play(queue[(queue.indexOf(current)+offset+queue.length)%queue.length]); }
  find('.prev').addEventListener('click',()=>step(-1));
  find('.next').addEventListener('click',()=>step(1));
  dialog.addEventListener('keydown',e=>{
    if (e.target===video || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==='ArrowRight') step(1);
    if (e.key==='ArrowLeft') step(-1);
  });
  video.addEventListener('error',()=>{ if (dialog.open && video.hasAttribute('src')) problem.hidden=false; });
  problem.querySelector('button').addEventListener('click',()=>play(current));
  saveCurrent.addEventListener('click',()=>toggle(current));
  dialog.addEventListener('close',()=>{ queue=[]; });
  let autoReference='';
  for (const button of document.querySelectorAll('[data-brief]')) {
    button.addEventListener('click',()=>{
      stopPreview();
      const selected=dialog.open ? [current] : works.filter(work=>saved.has(work.id));
      if (dialog.open) dialog.close();
      if (reference.value && reference.value!==autoReference && selected.length) {
        const additions = selected.filter(work=>!reference.value.includes(work.title));
        if (additions.length) reference.value+='\n'+additions.map(work=>work.title).join(', ');
      } else if (!reference.value || reference.value===autoReference) {
        autoReference=selected.map(work=>work.title).join(', ');
        reference.value=autoReference;
      }
      if (selected.length) find('#inquiry select').value='숏폼 영상';
    });
  }
  render();
})();
