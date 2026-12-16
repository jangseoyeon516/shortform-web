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
  const intro = get('.scene-intro');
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
  const previewToggle = get('.preview-toggle');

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
  let compact, height, width, unit, travel, top, raf, currentScene = -1, manualScene = 0;
  let stopped = reduced.matches, inView = false, playingArea = '';
  // 인물을 따라 휴대폰에 접근하는 구간에 스크롤 거리를 더 배분한다.
  const mapProgress = s => s<.38 ? s*.18/.38 : .18+(s-.38)*.82/.62;
  const scrollFraction = p => p<.18 ? p*.38/.18 : .38+(p-.18)*.62/.82;
  const mix = (a,b,t)=>a+(b-a)*t;
  let slotWidth;
  const opening = get('.street-film');
  const crossing = get('.crossing');
  const swipe = get('.swipe');
  const example = get('.example');
  const follow = get('.follow');
  const nav = get('.chapter-nav');
  const art = get('.scene-art');
  const spot = get('.spot');
  const bridge = get('.bridge');
  const seekSwipe = track(swipe,'like');
  const shortScreen = matchMedia('(orientation:landscape) and (max-height:560px)');
  crossing.muted=true;
  const cinemaExt=crossing.canPlayType('video/mp4; codecs="avc1.640033"')?'mp4':ext;
  crossing.src='cinema/walk.'+cinemaExt+'?v=7';

  // 원본 사진의 좌표계에서 4프레임 간격으로 추적한 얼굴과 휴대폰의 중심.
  const path = [[655, 374, 724, 455], [653, 366, 722, 447], [649, 359, 719, 440], [647, 356, 718, 438], [646, 355, 716, 437], [645, 356, 715, 439], [644, 359, 713, 442], [644, 363, 713, 445], [645, 366, 714, 447], [647, 367, 716, 448], [651, 364, 721, 445], [654, 357, 725, 439], [655, 351, 728, 433], [656, 347, 727, 428], [655, 343, 725, 425], [654, 342, 724, 424], [653, 343, 723, 426], [653, 346, 722, 430], [653, 349, 719, 433]];
  // 같은 원본의 얼굴과 손을 미리 정합한 단일 트래킹 숏. 4프레임 간격의 좌표를 보간한다.
  function framePerson(p,edge,head,foot,seconds=crossing.currentTime) {
    const index=Math.min(path.length-1,(seconds||0)*18/4);
    const i=Math.floor(index);
    const next=path[Math.min(i+1,path.length-1)];
    const [faceX,faceY,phoneX,phoneY]=path[i].map((x,k)=>mix(x,next[k],index-i));
    const approach=fade(p,.006,.058);
    const reach=fade(p,.039,.067);
    const visibleW=width-edge*2, visibleH=height*(1-(head+foot)/100);
    const midY=height*(.5+(head-foot)/200);
    const base=Math.max(visibleW/1672,visibleH/941);
    // 화각을 로그 단위로 좁혀 거리, 얼굴, 손 사이에서 줌 속도가 튀지 않게 한다.
    const portrait=Math.max(width/745,height/445);
    const scale=base*Math.pow(portrait/base,approach)*Math.pow(1.65,reach);
    const aimX=mix(faceX+17,phoneX,reach);
    const aimY=mix(faceY+56,phoneY,reach);
    const centerX=mix(compact?faceX+18:836,aimX,fade(p,0,.043));
    const centerY=mix(493,aimY,approach);
    const left=Math.max(width-edge-1672*scale,Math.min(edge,width/2-centerX*scale));
    const topY=Math.max(midY+visibleH/2-941*scale,Math.min(midY-visibleH/2,midY-centerY*scale));
    crossing.style.transform='translate3d('+left+'px,'+topY+'px,0) scale('+scale*1672/2880+','+scale*941/1620+')';
    spot.style.opacity=windowAt(p,.009,.031,.05,.066)*.42;
    spot.style.setProperty('--x',(left+aimX*scale)+'px');
    spot.style.setProperty('--y',(topY+aimY*scale)+'px');
    spot.style.setProperty('--radius',mix(300,138,reach)*scale+'px');
  }
  let camera, handReady=false, focusPosition=0, focusClock=0;
  // 휠이 두 컷 사이에서 멈춰도 이중 노출된 프레임이 남지 않도록 초점 이동을 마친다.
  function focusOnScreen(p) {
    const target=handReady && p>=.059 ? 1 : 0;
    const now=performance.now();
    const step=Math.min(42,now-focusClock)/300;
    focusClock=now;
    if (reduced.matches || p<.045 || p>.086) focusPosition=target;
    else if (target!==focusPosition) {
      focusPosition=clamp(focusPosition+(target?step:-step));
      if (target!==focusPosition) schedule();
    }
    return ease(focusPosition);
  }
  function streetScene(p) {
    const enter=fade(p,0,.034);
    const hand=focusOnScreen(p);
    const rest=1-enter;
    const head=25*rest, foot=(shortScreen.matches?14:12)*rest;
    const edge=Math.max(width*(compact?.04:.05),(width-1640)/2)*rest;
    opening.style.opacity=1-fade(p,.155,.178);
    art.style.visibility=p<.154?'hidden':'visible';
    opening.style.clipPath='inset('+head+'% '+edge+'px '+foot+'% round '+Math.min(compact?24:42,width*.046)*rest+'px)';
    opening.style.setProperty('--shade',rest);
    camera=p<.068 && !reduced.matches ? [p,edge,head,foot] : null;
    crossing.loop=p<.005;
    if(p<.068 || !handReady) framePerson(p,edge,head,foot);
    // 휴대폰과 렌즈의 초점이 겹치는 짧은 구간에만 초점을 이동한다.
    const focus=4*hand*(1-hand);
    crossing.style.filter=focus?'blur('+focus*4+'px)':'none';
    swipe.style.filter=focus?'blur('+focus*7+'px)':'none';
    swipe.style.opacity=hand;
    swipe.style.transform='scale('+(1+fade(p,.056,.087)*(compact?.012:.055))+')';
    if(p<.18) seekSwipe(4.50*range(p,.062,.152));
    example.style.opacity=hand*windowAt(p,.09,.098,.127,.135);
    const question=windowAt(p,.14,.155,.171,.192);
    bridge.style.opacity=question;
    bridge.style.visibility=question?'visible':'hidden';
    bridge.firstElementChild.style.transform='translateY('+((1-question)*(p<.16?32:-32))+'px)';
    intro.style.opacity=1-fade(p,0,.021);
    intro.style.transform='translateY(-50%) translateY('+(-height*enter*.19)+'px)';
    const controls=1-fade(p,0,.017);
    for(const btn of [previewToggle,follow]){
      btn.style.opacity=controls;
      btn.inert=controls<.5;
    }
    nav.style.opacity=1-windowAt(p,0,.026,.183,.213);
    nav.inert=p>.014&&p<.193;
  }
  // 영상이 재생되는 동안에도 카메라 중심은 여성의 손을 따라간다.
  let callback;
  function previewFrame(now,meta) {
    if (camera) framePerson(...camera,meta?.mediaTime);
    if (!crossing.paused && crossing.requestVideoFrameCallback) {
      callback=crossing.requestVideoFrameCallback(previewFrame);
    }
  }
  if (crossing.requestVideoFrameCallback) {
    crossing.addEventListener('playing',()=>{
      if (callback!=null) crossing.cancelVideoFrameCallback(callback);
      previewFrame();
    });
  } else crossing.addEventListener('timeupdate',()=>previewFrame());
  crossing.addEventListener('loadedmetadata',schedule);
  swipe.addEventListener('loadeddata',()=>{handReady=true; schedule();});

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
    let source = (name==='story'?'discovery/':name==='like'?'cinema/':'journey/')+name+'.'+(name==='like'?cinemaExt:ext);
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
    previewToggle.setAttribute('aria-label',stopped?'거리 영상 재생':'거리 영상 일시정지');
    previewToggle.classList.toggle('paused',stopped);
  }
  function syncFilm() {
    const active = inView && !document.hidden && !stopped;
    const chosen = playingArea==='final' ? film :
      playingArea==='street' ? crossing : null;
    for (const clip of [film,crossing]) {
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
  [toggleFilm,previewToggle].forEach(button=>button.addEventListener('click',()=>{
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
    // 화면을 채운 향수 영상에서 콘티 한 컷으로 이어진다.
    const pullback=1-fade(p,.158,.222);
    scale=mix(scale,Math.max(width/(unit*1.125),height/(unit*2))*1.03,pullback);
    rx*=1-pullback;
    ry*=1-pullback;
    rz*=1-pullback;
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
      if (i===n) link.setAttribute('aria-current','step');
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
    streetScene(p);
    const fades=[
      windowAt(p,.185,.232,.316,.36),
      windowAt(p,.387,.438,.514,.575),
      windowAt(p,.61,.665,.754,.811),
      fade(p,.86,.92)
    ];
    const sections=[0,.181,.366,.59,.84,.956];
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
    const area=p<.068?'street':p>.841?'final':'';
    if(p<.005 && crossing.ended && !stopped) { crossing.currentTime=0; syncFilm(); }
    if(area!==playingArea) {
      if (area==='street' && crossing.ended) crossing.currentTime=0;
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
      const weight=1-Math.exp(-dt/(tour?38:66));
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
      window.scrollTo({top:n ? top+travel*scrollFraction(stops[n]) : 0,behavior:'smooth'});
    }
  }
  // 버튼으로 시작한 구간도 휠이나 터치를 받는 즉시 직접 스크롤로 돌아간다.
  let tour;
  function cancelTour() { cancelAnimationFrame(tour); tour=0; }
  ['wheel','touchstart','keydown','pointerdown'].forEach(type=>{
    window.addEventListener(type,cancelTour,{passive:true});
  });
  follow.addEventListener('click',()=>{
    if (reduced.matches) return go(1);
    const start=performance.now();
    const origin=window.scrollY;
    const destination=top+travel*scrollFraction(stops[1]);
    // 초반의 인물 추적부터 휴대폰 재생까지 일정하게 이어가고 기획 장면에서 감속한다.
    function advance(now){
      const t=clamp((now-start)/10700);
      const ramp=.09;
      const distance=(t<ramp ? t*t/(2*ramp) :
        t>1-ramp ? 1-ramp-(1-t)**2/(2*ramp) : t-ramp/2)/(1-ramp);
      window.scrollTo({top:mix(origin,destination,distance),behavior:'instant'});
      tour=t<1 ? requestAnimationFrame(advance) : 0;
    }
    tour=requestAnimationFrame(advance);
  });
  links.forEach(link=>link.addEventListener('click',()=>{
    go(link===jump && currentScene===4 ? 0 : Number(link.dataset.scene));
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
