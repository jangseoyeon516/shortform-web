(() => {
  const header = document.querySelector('.site-header');
  const section = document.querySelector('#services');
  const stage = section.querySelector('#process');
  const get = selector => stage.querySelector(selector);
  const list = selector => [...stage.querySelectorAll(selector)];
  const frame = get('.glass');
  const anchor = get('.video-anchor');
  const bottle = get('.bottle-flight');
  const studio = get('.shoot-set');
  const studioPhoto = get('.shoot-set img');
  const feed = get('.discovery');
  const rails = list('.rail');
  const tileUI = get('.tile-ui');
  const showcase = get('.showcase');
  const uses = list('.samples button');
  const useCopy = get('.use-copy');
  const useText = {
    shop:'손에 쥔 향수병을 보여주면 구매 전에 실제 크기를 가늠할 수 있어요.',
    sign:'매장에서는 소리를 끄고 반복 재생해요. 지나가면서도 이름을 읽을 수 있게 영상 위에 로고를 남겼어요.',
    feed:'릴스의 좋아요 버튼과 계정 이름에 가리지 않도록 향수병을 화면 가운데 담았어요.'
  };
  const intro = get('.scene-intro');
  const light = get('.scene-light');
  const grid = get('.scene-grid');
  const chapters = list('.chapter');
  const links = list('[data-scene]');
  const jump = get('.jump');
  const board = get('.storyboard');
  const takes = list('.take');
  const timeline = get('.timeline');
  const cut = get('.cut-time');
  const playhead = get('.playhead');
  const scrub = get('.scrub');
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
  let tileWidth, outputFrame, motionStart;
  const opening = () => reduced.matches ? 1 : fade(performance.now()-motionStart,30,2050);
  rails.forEach(rail=>{
    rail.dataset.clips.split(' ').forEach(id=>{
      const tile = document.createElement('div');
      if (id !== '00') {
        const img = new Image();
        img.src = 'branding/'+id+'.jpg';
        img.alt = '';
        tile.append(img);
      }
      rail.append(tile);
    });
  });

  // 18fps 편집 소스에서 측정한 각 컷의 시작 프레임과 마지막 경계.
  const frames=[0,41,53,80,108,125,144,191,224,245];
  const total=frames[frames.length-1];
  const editDuration=total/18;
  const strip=get('.strip');
  const clips=frames.slice(0,-1).map((start,i)=>{
    const clip=document.createElement('i');
    clip.style.flex=frames[i+1]-start;

    strip.append(clip);
    return clip;
  });
  function drawTimeline(progress) {
    const frame=Math.min(total-1,Math.floor(progress*total));
    playhead.style.left=(progress*100)+'%';
    cut.textContent=stamp(frame/18);
    clips.forEach((clip,i)=>{
      clip.classList.toggle('selected',frame>=frames[i] && frame<frames[i+1]);
      clip.classList.toggle('joined',frame<frames[i]);
    });
  }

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
      const target = Math.min(video.duration-.09,targetTime);
      if (Math.abs(video.currentTime-target) > .035) video.currentTime = target;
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
  async function loadPreview(video, name) {
    // Range 요청을 지원하지 않는 정적 서버에서도 역방향 탐색이 가능하도록 한다.
    let source = 'discovery/'+name+'.'+ext;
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
    previewToggle.setAttribute('aria-label',stopped?'향수 영상 재생':'향수 영상 일시정지');
    previewToggle.classList.toggle('paused',stopped);
  }
  function syncFilm() {
    if (!playingArea || !inView || document.hidden) {
      film.pause();
      return;
    }
    if (!film.hasAttribute('src')) {
      film.src='branding/11.'+ext;
      film.muted=true;
    }
    if (stopped) film.pause();
    else film.play().catch(error=>{
      if(error.name!=='AbortError') { stopped=true; updateFilmButton(); }
    });
    updateFilmButton();
  }
  uses.forEach(button=>button.addEventListener('click',()=>{
    const use = button.dataset.use;
    stage.dataset.use=use;
    useCopy.textContent=useText[use];
    measureSlot();
    uses.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    schedule();
  }));
  [toggleFilm,previewToggle].forEach(button=>button.addEventListener('click',()=>{
    stopped=!stopped;
    syncFilm();
  }));
  film.addEventListener('timeupdate',()=>{
    if (playingArea==='intro' && film.duration) tileUI.style.setProperty('--played',(film.currentTime/film.duration*100)+'%');
  });
  document.addEventListener('visibilitychange',syncFilm);

  // 원본에서 측정한 병 중심(x, y), 높이, 수직으로 세우는 보정 각도.
  const views = {
    front: [631,759,1049,-29],
    side:  [532,741,1355,0],
    right: [532,743,1303,0],
    left:  [532,746,1303,0],
    high:  [532,745,1157,0]
  };
  const stills = {};
  for (const img of bottle.querySelectorAll('img')) {
    const name = img.dataset.view;
    const [x,y,height,angle] = views[name];
    img.style.transform = 'rotate('+angle+'deg) translate('+(-x)+'px,'+(-y)+'px)';
    stills[name] = { img, height };
    img.addEventListener('load',schedule);
  }
  let visible = stills.front;

  // 진행 방향과 상관없이 같은 스크롤 위치에서 같은 제품 컷을 보여 준다.
  function viewAt(p) {
    if (p<.034) return 'front';
    if (p<.074) return 'side';
    if (p<.148) return 'right';
    if (p<.187) return 'front';
    if (p<.328) return 'left';
    if (p<.365) return 'high';
    if (p>=.549 && p<.586) return 'right';
    if (p>=.799 && p<.839) return 'left';
    if (p>=.839 && p<.885) return 'high';
    return 'front';
  }

  function showBottle(x,y,size,tilt) {
    const position='translate3d('+x+'px,'+y+'px,0)';
    bottle.style.transform=position+' rotate('+tilt+'deg) scale('+size/visible.height+')';
    light.style.transform=position;
  }

  function moveBottle(p,feedX,feedY,angle) {
    const opening=windowAt(p,.012,.021,.4,.411);
    const toEditor=windowAt(p,.499,.509,.613,.62);
    const toOutput=windowAt(p,.78,.785,.912,.92);
    bottle.style.opacity=opening+toEditor+toOutput;
    // 영상 프레임은 피드, 모니터, 활용 예시 안에서만 노출한다.
    anchor.style.opacity=1-fade(p,.021,.044)+windowAt(p,.604,.613,.78,.792)+fade(p,.9,.912);
    if(!opening && !toEditor && !toOutput) return;

    const next = stills[viewAt(p)];
    if (next !== visible && next.img.naturalWidth) {
      visible.img.hidden = true;
      next.img.hidden = false;
      visible = next;
    }
    const peak=Math.min(width*(compact ? .83 : .54),height*(compact ? .76 : .94),500);
    const setX=width*setFrame.x/100;
    const setY=height*setFrame.y/100;
    const setSize=setFrame.size;
    if(opening) {
      const rise=fade(p,.021,.133);
      const settle=fade(p,.133,.235);
      const pan=fade(p,.315,.38);
      const arc=Math.sin(Math.PI*rise);
      const blend=(start,center,plan,shoot)=>
        start+(center-start)*rise+(plan-center)*settle+(shoot-plan)*pan;
      const x=blend(feedX-tileWidth*.04,0,compact?0:width*.21,setX);
      const y=blend(feedY-tileWidth*.035,compact?-height*.058:0,compact?-height*.155:0,setY);
      showBottle(x-arc*width*(compact ? .07 : .018),y-arc*height*.055,
        blend(tileWidth*.8,peak,unit*(compact?1.31:1.43),setSize),blend(angle+12,-10,8,0));
      return;
    }

    const monitorWidth=monitor.scale*unit*1.125;
    const mx=width*monitor.x/100;
    const my=height*monitor.y/100;
    if(toEditor) {
      const travel=fade(p,.532,.606);
      const arc=Math.sin(Math.PI*travel);
      const mix=(a,b)=>a+(b-a)*travel;
      showBottle(mix(setX,mx-monitorWidth*.04),mix(setY,my-monitorWidth*.032)-height*.07*arc,
        mix(setSize*1.07,monitorWidth*.81)+peak*.38*arc,mix(0,12)-arc*11);
      return;
    }

    const targetWidth=outputFrame.scale*unit*1.125;
    const from=fade(p,.78,.846);
    const to=fade(p,.846,.904);
    const mix=(start,center,end)=>start+(center-start)*from+(end-center)*to;
    showBottle(mix(mx+monitorWidth*.12,0,width*outputFrame.x/100-targetWidth*.04),
      mix(my-monitorWidth*.08,compact?-height*.085:0,height*outputFrame.y/100-targetWidth*.03),
      mix(monitorWidth*1.65,peak,targetWidth*.81),mix(0,7,9));
  }


  function placeVideo(p) {
    const focus=fade(p,.045,.16);
    const entry=opening();
    if(entry<1 && p<.15) schedule();

    // 세트 안에 찍힌 제품에서 같은 비율로 촬영본을 꺼내 편집 모니터에 맞춘다.
    const zoom=1+.07*fade(p,.411,.511);
    studioPhoto.style.transform='scale('+zoom+')';
    studio.style.opacity=windowAt(p,.38,.4,.507,.532);
    const destination=p<.84 ? monitor : outputFrame;
    const {x,y}=destination;
    let scale=destination.scale;

    // 피드 중앙 열의 빈 자리와 동영상의 좌표를 공유한다.
    const settled=Math.max(entry,fade(p,0,.036));
    const stride=tileWidth*1.86;
    const scrollIn=((1-settled)*1.05-.08*fade(p,0,.056))*stride;
    const orbit=fade(p,0,.076);
    const angle=reduced.matches?0:compact?4:7;
    const dx=compact?0:width*.225;
    const dy=height*(compact?-.204:-.025);
    const tilt=angle*Math.PI/180;
    const feedX=dx-Math.sin(tilt)*scrollIn;
    const feedY=dy+Math.cos(tilt)*scrollIn;
    feed.style.transform='translate(-50%,-50%) translate3d('+feedX+'px,'+feedY+'px,0) rotate('+angle+'deg)';
    feed.style.opacity=1-fade(p,.015,.084);
    stage.style.setProperty('--vignette',1-fade(p,.046,.115));
    rails[0].style.transform='translateY('+stride*(.36-.8*orbit-(1-settled)*1.8)+'px)';
    rails[2].style.transform='translateY('+stride*(-.39+.76*orbit-(1-settled)*.43)+'px)';
    const px=feedX*(1-focus)+width*x*.01*focus;
    const py=feedY*(1-focus)+height*y*.01*focus;
    const tileScale=tileWidth/(1.125*unit);
    scale=tileScale+(scale-tileScale)*focus;
    const rz=angle*(1-focus);
    const position='translate3d('+px+'px,'+py+'px,0)';
    anchor.style.transform=position;
    frame.style.transform='rotate('+rz+'deg) scale('+scale+')';
    light.style.transform=position;
    moveBottle(p,feedX,feedY,angle);
    light.style.opacity=.75-.59*windowAt(p,.152,.204,.33,.39);
    frame.style.setProperty('--tile',1-focus);
    tileUI.style.opacity=1-fade(p,0,.022);
    previewToggle.style.transform='translate(-50%,-50%) '+position+' rotate('+rz+'deg)';
    previewToggle.style.opacity=settled*(1-fade(p,0,.043));
    previewToggle.inert=p>.035 || settled<.8;
    const framing=fade(p,.87,.92);
    showcase.style.opacity=framing;
    stage.style.setProperty('--ad-opacity',stage.dataset.use==='sign'?framing:0);
    const spread=windowAt(p,.182,.245,.307,.357);
    board.style.transform='translate3d('+(compact?0:width*.21)+'px,'+(compact?-height*.155:0)+'px,0)';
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
    [0,[11,12,14]],[.143,[17,18,20]],[.209,[239,239,237]],[.327,[239,239,237]],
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
    const leave=fade(p,.023,.095);
    intro.style.opacity=1-leave;
    intro.inert=p>.079;
    intro.style.transform='translateY(-50%) translate3d('+(compact?0:-60*leave)+'px,'+(compact?45*leave:0)+'px,0)';
    const fades=[
      windowAt(p,.185,.232,.316,.36),
      windowAt(p,.387,.438,.51,.535),
      windowAt(p,.585,.627,.78,.83),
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
    timeline.style.opacity=windowAt(p,.582,.62,.78,.811);
    const through=range(p,.62,.78);
    if(p>.567 && p<.82) drawTimeline(through);
    scrub.style.opacity=p>.52 ? 1 : 0;
    if(p>.4 && p<.86) setStoryTime(through*editDuration);
    film.style.opacity=1-fade(p,0,.015)+(p>=.84 ? 1 : 0);
    const area=p<.045?'intro':p>=.92?'final':'';
    if(area!==playingArea) {
      playingArea=area;
      if(!area && film.readyState) film.currentTime=0;
      syncFilm();
    }

  }

  function update() {
    raf=0;
    const y=window.scrollY-top;
    if (y < -height*1.3 || y > travel+height*1.3) return;
    const p = reduced.matches ? stops[manualScene] : clamp(y/travel);
    draw(p);
  }
  function schedule() {
    if (!raf) raf=requestAnimationFrame(update);
  }
  // 실제로 표시된 미리보기의 영상 자리를 기준으로 한 개의 플레이어를 정렬한다.
  let monitor, setFrame;
  function framingFor(element) {
    const slot=element.getBoundingClientRect();
    const frame=stage.getBoundingClientRect();
    return {
      size:slot.width,
      scale:slot.width/(unit*1.125),
      x:(slot.left-frame.left+slot.width/2)/width*100-50,
      y:(slot.top-frame.top+slot.height/2)/height*100-48
    };
  }
  function measureSlot() {
    outputFrame=framingFor(showcase.querySelector('.'+stage.dataset.use+' .slot'));
  }
  function measure() {
    compact=getComputedStyle(stage).getPropertyValue('--compact').trim()==='1';
    height=stage.offsetHeight;
    width=stage.clientWidth;
    unit=parseFloat(getComputedStyle(anchor).width);
    tileWidth=parseFloat(getComputedStyle(feed).width);
    measureSlot();
    monitor=framingFor(get('.monitor-slot'));
    setFrame=framingFor(get('.set-target'));
    travel=Math.max(1,section.offsetHeight-height);
    top=section.getBoundingClientRect().top+window.scrollY-header.getBoundingClientRect().height;
    schedule();
  }
  function go(n) {
    if (reduced.matches) {
      manualScene=n;
      draw(stops[manualScene]);
    } else {
      window.scrollTo({top:n ? top+travel*stops[n] : 0,behavior:'smooth'});
    }
  }
  get('.follow').addEventListener('click',()=>go(1));
  links.forEach(link=>link.addEventListener('click',()=>{
    go(link===jump && currentScene===4 ? 0 : Number(link.dataset.scene));
  }));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure);
  reduced.addEventListener('change',()=>{stopped=reduced.matches; measure(); syncFilm();});
  const sizes = new ResizeObserver(measure);
  sizes.observe(section);
  sizes.observe(stage);
  sizes.observe(header);
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting;
    if(inView) schedule();
    syncFilm();
  }).observe(section);
  motionStart=performance.now();
  measure();
})();
