(() => {
  const header = document.querySelector('.site-header');
  const section = document.querySelector('#services');
  const stage = section.querySelector('#process');
  const get = selector => stage.querySelector(selector);
  const list = selector => [...stage.querySelectorAll(selector)];
  const frame = get('.glass');
  const anchor = get('.video-anchor');
  const bottle = get('.bottle-flight');
  const wash = get('.camera-wash');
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

  // 각 키프레임은 진행도, 가로·세로 이동률, X/Y/Z 각도, 배율 순서다.
  const poses = [
    [0,0,0,0,0,0,1],
    [.229,21,0,0,0,0,1],
    [.325,21,0,0,0,0,1],
    [.379,-24,0,0,0,0,1],
    [1,-24,0,0,0,0,1]
  ];
  function poseAt(p) {
    let i=1;
    while (i<poses.length-1 && poses[i][0]<p) i++;
    const a=poses[i-1], b=poses[i];
    const t=ease(range(p,a[0],b[0]));
    return b.map((end,k)=>a[k]+(end-a[k])*t);
  }
  // 피드의 재생 위치와 무관하게 같은 제품 컷에서 병을 분리한다.
  function liftFromFeed(p,feedX,feedY,angle,screenWidth) {
    const lift=fade(p,.012,.021);
    const release=fade(p,.404,.418);
    const visible=lift*(1-release);
    anchor.style.opacity=1-fade(p,.021,.044)+fade(p,.379,.404);
    bottle.style.opacity=visible;
    if(!visible) return;

    const rise=fade(p,.021,.133);
    const settle=fade(p,.133,.235);
    const pan=fade(p,.315,.39);
    const arc=Math.sin(Math.PI*rise);
    const blend=(start,peak,plan,shoot)=>
      start+(peak-start)*rise+(plan-peak)*settle+(shoot-plan)*pan;

    // 마지막 위치는 촬영 첫 프레임에서 손에 들린 병의 중심과 일치한다.
    const x=blend(feedX,0,compact?0:width*.21,(compact?0:-width*.24)+.085*screenWidth);
    const y=blend(feedY,compact?-height*.058:0,compact?-height*.155:0,
      (compact?-.15:.02)*height-.086*screenWidth);
    const peak=Math.min(width*(compact?1.03:.66),height*(compact?.9:1.16),630);
    const size=blend(tileWidth,peak,unit*(compact?1.63:1.79),screenWidth);
    const tilt=blend(angle,-23,-8,-10.5);
    const position='translate3d('+(x-arc*width*(compact?.07:.018))+'px,'+(y-arc*height*.055)+'px,0)';
    bottle.style.transform=position+' rotate('+tilt+'deg) scale('+size/456+')';
    light.style.transform=position;
  }


  // 편집 모니터와 최종 지면은 고정하고, 사이에서는 제품만 옮긴다.
  function moveBottle(p) {
    const lift=fade(p,.78,.785);
    const land=fade(p,.9,.912);
    const visible=lift*(1-fade(p,.912,.92));
    bottle.style.opacity=visible;
    anchor.style.opacity=1-fade(p,.78,.792)+land;
    if(!visible) return;

    const from=fade(p,.78,.846);
    const to=fade(p,.846,.904);
    const mix=(start,peak,end)=>start+(peak-start)*from+(end-peak)*to;
    const sourceWidth=monitor.scale*unit*1.125;
    const targetWidth=outputFrame.scale*unit*1.125;
    // 확대된 마지막 컷의 중심에서 출발해 재생 직전 첫 프레임에 맞춘다.
    const x=mix(width*.01*monitor.x+sourceWidth*.2,0,width*.01*outputFrame.x);
    const y=mix(height*.01*monitor.y-sourceWidth*.04,compact?-.085*height:0,height*.01*outputFrame.y);
    const peak=Math.min(width*(compact?1.08:.72),height*(compact ? .92 : 1.23),650);
    const scale=mix(sourceWidth*2.06,peak,targetWidth)/456;
    const tilt=mix(-12,-18,-2.8);
    const position='translate3d('+x+'px,'+y+'px,0)';
    bottle.style.transform=position+' rotate('+tilt+'deg) scale('+scale+')';
    light.style.transform=position;
  }

  function placeVideo(p) {
    let [,x,y,rx,ry,rz,scale] = poseAt(p);
    const shoot=windowAt(p,.325,.379,.62,.69);
    const editing=fade(p,.51,.62);
    const destination=p<.84 ? monitor : outputFrame;
    const focus=fade(p,.045,.16);
    const entry=opening();
    if(entry<1 && p<.15) schedule();
    if(compact) {
      x*=.04;
      y=y*.45-3-9*fade(p,.143,.227);
      scale*=1.03;
    }
    const full=Math.max(width*(compact?1.04:.55)/1.125,height*(compact ? .36 : .53))/unit;
    scale+=(full-scale)*shoot;
    y+=((compact?-15:2)-y)*shoot;
    if(compact) x*=1-shoot;

    // 사각 프레임은 사라진 동안에만 다음 재생 위치로 전환한다.
    x+=(destination.x-x)*editing;
    y+=(destination.y-y)*editing;
    scale+=(destination.scale-scale)*editing;
    rx*=1-editing;
    ry*=1-editing;
    rz*=1-editing;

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
    rz=angle+(rz-angle)*focus;
    if(reduced.matches) rx=ry=rz=0;
    const position='translate3d('+px+'px,'+py+'px,0)';
    anchor.style.transform=position;
    frame.style.transform='rotateZ('+rz+'deg) rotateY('+ry+'deg) rotateX('+rx+'deg) scale('+scale+')';
    light.style.transform=position;
    if(p<.5) liftFromFeed(p,feedX,feedY,angle,full*unit*1.125);
    else moveBottle(p);
    light.style.opacity=.75-.59*windowAt(p,.152,.204,.33,.39);
    wash.style.opacity=windowAt(p,.379,.404,.522,.568);
    frame.style.setProperty('--tile',1-focus);
    frame.style.setProperty('--flash',0);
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
    finder.style.opacity=windowAt(p,.408,.436,.512,.55);
    timeline.style.opacity=windowAt(p,.582,.62,.78,.811);
    const through=range(p,.62,.78);
    if(p>.567 && p<.82) drawTimeline(through);
    const productTime = 0.045+range(p,.418,.61)*5.105;
    time.textContent=stamp(productTime);
    detail.style.opacity=p>=.35 && p<.619 ? 1 : 0;
    scrub.style.opacity=p>.52 ? 1 : 0;
    if(p>.53 && p<.86) setStoryTime(through*editDuration);
    if(p>.14 && p<.62) setProductTime(productTime);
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
  let monitor;
  function framingFor(element) {
    const slot=element.getBoundingClientRect();
    const frame=stage.getBoundingClientRect();
    return {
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
