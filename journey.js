(() => {
  const section = document.querySelector('#services');
  const stage = section.querySelector('#process');
  const get = selector => stage.querySelector(selector);
  const list = selector => [...stage.querySelectorAll(selector)];
  const phone = get('.handset');
  const anchor = get('.video-anchor');
  const wash = get('.camera-wash');
  const showcase = get('.showcase');
  const slot = get('.slot');
  const social = get('.social-ui');
  const uses = list('.samples button');
  const useCopy = get('.use-copy');
  const useText = {
    shop:'구매를 고민하는 고객에게 병의 크기와 질감을 보여줍니다.',
    sign:'매장을 지나가는 순간에도 제품과 브랜드 이름이 함께 눈에 들어옵니다.',
    feed:'피드를 넘기던 고객에게 짧은 움직임으로 향수의 첫인상을 남깁니다.'
  };
  const light = get('.scene-light');
  const grid = get('.scene-grid');
  const chapters = list('.chapter');
  const links = list('[data-scene]');
  const jump = get('.jump');
  const board = get('.storyboard');
  const takes = list('.take');
  const finder = get('.viewfinder');
  const time = get('.timecode');
  const timeline = get('.timeline');
  const cut = get('.cut-time');
  const playhead = get('.playhead');
  const scrub = get('.scrub');
  const detail = get('.detail');
  const film = get('.finished');
  const toggleFilm = get('.film-toggle');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ext = film.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
  const stops = [0, .273, .47, .707, .97];
  const clamp = n => Math.min(1,Math.max(0,n));
  const range = (p,a,b) => clamp((p-a)/(b-a));
  const ease = n => n*n*(3-2*n);
  const fade = (p,a,b) => ease(range(p,a,b));
  const windowAt = (p,a,b,c,d) => fade(p,a,b)*(1-fade(p,c,d));
  const pad = n => String(n).padStart(2,'0');
  const stamp = t => '00:'+pad(Math.floor(t))+':'+pad(Math.floor((t%1)*24));
  let compact, height, width, unit, travel, top, raf, currentScene = -1, manualScene = 1;
  let stopped = reduced.matches, inView = false, playingArea = '';
  const mapProgress = s => .273+s*.727;
  const scrollFraction = p => (p-.273)/.727;
  const mix = (a,b,t)=>a+(b-a)*t;
  let slotWidth;
  // 여러 단면을 쌓아 단말기가 옆으로 돌아갈 때에도 테두리 두께를 유지한다.
  const layers = document.createDocumentFragment();
  for (let i=-9;i<=9;i++) {
    const edge = document.createElement('div');
    edge.className = i === 0 ? 'edge key' : 'edge';
    edge.style.transform = 'translateZ(calc('+i*.005+'em * var(--shell)))';
    layers.append(edge);
  }
  phone.prepend(layers);
  const wave = get('.sound');
  for (let n=0;n<92;n++) {
    const bar = document.createElement('i');
    bar.style.height = (12+78*Math.abs(Math.sin(n*.63)*Math.cos(n*.13)))+'%';
    wave.append(bar);
  }

  // 탐색 중 쌓인 중간 프레임은 버리고 마지막 위치에 해당하는 프레임만 표시한다.
  function track(video, name) {
    let targetTime = 0, requested = false;
    function seek() {
      if (video.readyState < 1 || video.seeking) return;
      const target = Math.min(video.duration-.043,targetTime);
      if (Math.abs(video.currentTime-target) > .019) video.currentTime = target;
    }
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('seeked',seek);
    return time => {
      targetTime = time;
      if (!requested) {
        requested = true;
        loadPreview(video, name);
      }
      seek();
    };
  }
  const setStoryTime = track(scrub,'story');
  const setProductTime = track(detail,'detail');
  async function loadPreview(video, name) {
    // Range 요청을 지원하지 않는 정적 서버에서도 역방향 탐색이 가능하도록 한다.
    let source = (name==='story'?'discovery/':'journey/')+name+'.'+ext;
    if (location.protocol !== 'file:') {
      try {
        const response = await fetch(source);
        if (response.ok) source = URL.createObjectURL(await response.blob());
      } catch {
        // fetch를 사용할 수 없으면 비디오 요소에 원래 경로를 넘긴다.
      }
    }
    video.src = source;
    video.preload = 'auto';
    video.load();
  }

  function updateFilmButton() {
    toggleFilm.textContent = stopped ? '영상 재생' : '영상 일시정지';
    toggleFilm.classList.toggle('paused',stopped);
  }
  function syncFilm() {
    const active = inView && !document.hidden && !stopped;
    const chosen = playingArea==='final' ? film : null;
    for (const clip of [film]) {
      if (!active || clip!==chosen) {
        clip.pause();
        continue;
      }
      if (clip===film && !film.hasAttribute('src')) {
        film.src='branding/11.'+ext;
        film.muted=true;
      }
      clip.play().catch(error=>{
        if(error.name==='NotAllowedError') { stopped=true; updateFilmButton(); }
      });
    }
    updateFilmButton();
  }
  uses.forEach(button=>button.addEventListener('click',()=>{
    const use = button.dataset.use;
    stage.dataset.use=use;
    useCopy.textContent=useText[use];
    uses.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    schedule();
  }));
  [toggleFilm].forEach(button=>button.addEventListener('click',()=>{
    stopped=!stopped;
    syncFilm();
  }));
  document.addEventListener('visibilitychange',syncFilm);

  // 각 키프레임은 진행도, 가로·세로 이동률, X/Y/Z 각도, 배율 순서다.
  const poses = [
    [0,0,0,0,0,0,1],
    [.146,0,-2,0,0,-4,1.27],
    [.229,21,0,2,-7,3,.91],
    [.325,21,0,0,-3,1,.91],
    [.374,0,-1,-5,14,-6,1.14],
    [.427,-24,0,0,0,0,1],
    [.51,-24,0,0,0,0,1],
    [.59,0,-2,-11,-182,-12,.88],
    [.665,21,-2,-4,-378,6,.97],
    [.755,21,-2,1,-365,1,.97],
    [.827,0,0,-7,-338,-9,1.07],
    [.92,-22,0,0,-360,0,1],
    [1,-22,0,0,-360,0,1]
  ];
  function poseAt(p) {
    let i=1;
    while (i<poses.length-1 && poses[i][0]<p) i++;
    const a=poses[i-1], b=poses[i];
    const t=ease(range(p,a[0],b[0]));
    return b.map((end,k)=>a[k]+(end-a[k])*t);
  }
  function placeVideo(p) {
    let [,x,y,rx,ry,rz,scale] = poseAt(p);
    const shoot=windowAt(p,.375,.427,.51,.568);
    const shell=windowAt(p,.536,.57,.77,.854);
    const finish=fade(p,.827,.92);
    if(compact) {
      x*=.04;
      y=y*.45-3-9*fade(p,.143,.227);
      scale*=1.03;
    }
    const full=Math.max(width*(compact?1.04:.55)/1.125,height*(compact ? .36 : .53))/unit;
    scale+=(full-scale)*shoot+(slotWidth/(unit*1.125)-scale)*finish;
    y+=((compact?-15:2)-y)*shoot+((compact?-16:0)-y)*finish;
    if(compact) x*=1-Math.max(shoot,finish);
    if(stage.dataset.use==='shop') x-=finish*slotWidth*46/width;

    const px=width*x*.01;
    const py=height*y*.01;
    if(reduced.matches) rx=ry=rz=0;
    const position='translate3d('+px+'px,'+py+'px,0)';
    anchor.style.transform=position;
    phone.style.setProperty('--shell',shell);
    phone.classList.toggle('open',shell===0);
    phone.style.transform='rotateZ('+rz+'deg) rotateY('+ry+'deg) rotateX('+rx+'deg) scale('+scale+')';
    light.style.transform=position;
    light.style.opacity=fade(p,.14,.165)*(.75-.59*windowAt(p,.152,.204,.33,.39));
    wash.style.opacity=shoot;
    const framing=fade(p,.86,.924);
    showcase.style.opacity=framing;
    social.style.opacity=stage.dataset.use==='feed'?framing:0;
    const spread=windowAt(p,.17,.247,.316,.372);
    board.style.transform=position;
    board.style.opacity=spread;
    takes.forEach((take,i)=>{
      const side=i===0?-1:1;
      take.style.transform='translateX('+side*spread*(compact?65:71)+'%) rotate('+side*spread*12+'deg) scale(.79)';
    });
  }
  function setScene(n) {
    if (currentScene===n) return;
    currentScene=n;
    stage.dataset.step=n;
    chapters.forEach((chapter,i)=>{
      chapter.inert = i+1!==n;
      chapter.classList.toggle('active',i+1===n);
    });
    links.forEach((link,i)=>{
      if (i+1===n) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    });
    jump.innerHTML=n===4 ? '처음으로 <span aria-hidden="true">↑</span>' : '활용 예시 <span aria-hidden="true">↓</span>';
  }

  const colors=[
    [0,[255,255,255]],[.143,[255,255,255]],[.209,[239,239,237]],[.327,[239,239,237]],
    [.39,[18,19,21]],[.53,[18,19,21]],[.644,[12,13,16]],[.767,[14,15,18]],
    [.92,[21,22,25]],[1,[17,18,20]]
  ];
  function paint(p) {
    let i=1;
    while(i<colors.length-1 && colors[i][0]<p) i++;
    const [a,from]=colors[i-1], [b,to]=colors[i];
    const t=fade(p,a,b);
    stage.style.backgroundColor='rgb('+from.map((v,k)=>Math.round(v+(to[k]-v)*t)).join(',')+')';
    stage.classList.toggle('light',p>.173&&p<.359);
    grid.style.opacity=windowAt(p,.12,.185,.29,.38);

  }

  function draw(p) {
    const n=p<.181?0:p<.366?1:p<.59?2:p<.84?3:4;
    setScene(n);
    placeVideo(p);
    paint(p);
    const fades=[
      windowAt(p,.185,.232,.316,.36),
      windowAt(p,.387,.438,.514,.575),
      windowAt(p,.61,.665,.754,.811),
      fade(p,.86,.92)
    ];
    const sections=[.273,.366,.59,.84,.956];
    links.forEach((link,i)=>link.style.setProperty('--filled',range(p,sections[i],sections[i+1])));
    chapters.forEach((chapter,i)=>{
      const opacity=fades[i];
      chapter.style.opacity=opacity;
      const offset=(p<stops[i+1]?1:-1)*(1-opacity)*45;
      chapter.style.transform='translateY(calc('+(compact?'0%':'-50%')+' + '+offset+'px))';
    });
    finder.style.opacity=windowAt(p,.408,.436,.512,.55);
    const edit=windowAt(p,.61,.675,.753,.819);
    timeline.style.opacity=edit;
    timeline.style.transform='translate3d('+(1-edit)*39+'%,'+(1-edit)*92+'%,.22em) rotateX(4deg) rotateZ(-3deg)';
    const through=range(p,.598,.802);
    playhead.style.left=(5+90*through)+'%';
    cut.textContent=stamp(through*13.48);
    const productTime = range(p,.37,.571)*5.15;
    time.textContent=stamp(productTime);
    detail.style.opacity=windowAt(p,.328,.368,.54,.583);
    if(p<.36 || (p>.53 && p<.86)) {
      setStoryTime(p<.36 ? 5.95+range(p,.146,.316)*.58 : through*13.48);
    }
    if(p>.14 && p<.59) setProductTime(productTime);
    film.style.opacity=fade(p,.842,.89);
    const area=p>.841?'final':'';
    if(area!==playingArea) {
      playingArea=area;
      if(area==='final' && film.readyState) film.currentTime=0;
      syncFilm();
    }

  }

  let drawn, lead, lastUpdate;
  function update(now) {
    raf=0;
    const y=window.scrollY-top;
    if (y < -height*1.3 || y > travel+height*1.3) return;
    // 첫 화면은 헤더 아래에 맞추고 헤더가 스크롤되면 전체 높이로 확장한다.
    const inset = Math.max(0, -y);
    if (stage.style.getPropertyValue('--header-space') !== inset+'px') {
      stage.style.setProperty('--header-space',inset+'px');
    }
    const target=clamp(y/travel);
    // 원래 스크롤 위치는 그대로 두고, 프레임 간격에 맞춰 카메라 이동과 감속만 보간한다.
    if (reduced.matches || drawn==null || document.hidden) {
      drawn=lead=target;
    } else {
      const dt=Math.min(38,Math.max(1,now-lastUpdate));
      const weight=1-Math.exp(-dt/66);
      lead=mix(lead,target,weight);
      drawn=mix(drawn,lead,weight);
      if (Math.abs(target-drawn)+Math.abs(target-lead)>.000035) schedule();
      else drawn=lead=target;
    }
    lastUpdate=now;
    draw(reduced.matches ? stops[manualScene] : mapProgress(drawn));
  }
  function schedule() {
    if (!raf) raf=requestAnimationFrame(update);
  }
  function measure() {
    compact=getComputedStyle(stage).getPropertyValue('--compact').trim()==='1';
    height=stage.offsetHeight;
    width=stage.clientWidth;
    unit=parseFloat(getComputedStyle(anchor).width);

    slotWidth=parseFloat(getComputedStyle(slot).width);
    travel=Math.max(1,section.offsetHeight-height-(parseFloat(stage.style.getPropertyValue('--header-space'))||0));
    top=section.getBoundingClientRect().top+window.scrollY;
    schedule();
  }
  function go(n) {
    if (reduced.matches) {
      manualScene=n;
      draw(stops[manualScene]);
    } else {
      window.scrollTo({top:n>1 ? top+travel*scrollFraction(stops[n]) : 0,behavior:'smooth'});
    }
  }
  links.forEach(link=>link.addEventListener('click',()=>{
    go(link===jump && currentScene===4 ? 1 : Number(link.dataset.scene));
  }));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure);
  reduced.addEventListener('change',()=>{stopped=reduced.matches; measure(); syncFilm();});
  const sizes = new ResizeObserver(measure);
  sizes.observe(section);
  sizes.observe(stage);
  sizes.observe(document.querySelector('.site-header'));
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView) schedule();
    syncFilm();
  }).observe(section);

  measure();
})();
