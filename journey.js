(() => {
  const header = document.querySelector('.site-header');
  const section = document.querySelector('#services');
  const examples = document.querySelector('#examples');
  const stage = section.querySelector('#process');
  const get = selector => stage.querySelector(selector);
  const list = selector => [...stage.querySelectorAll(selector)];
  const frame = get('.glass');
  const anchor = get('.video-anchor');
  const bottle = get('.bottle-flight');
  const feed = get('.discovery');
  const rails = list('.rail');
  const tileUI = get('.tile-ui');
  const showcase = get('.showcase');
  const intro = get('.scene-intro');
  const chapters = list('.chapter');
  const chapterNav = get('.chapter-nav');
  const shortLandscape = matchMedia('(orientation:landscape) and (max-height:560px)');
  const links = list('[data-scene]');
  const board = get('.storyboard');
  const takes = list('.take');
  const film = get('.finished');
  const previewToggle = get('.preview-toggle');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ext = film.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
  const { scenes, clamp, fade, windowAt, sceneAt, filled, advance } = journeyMotion;
  const drawTimeline = createTimeline(stage, ext);
  let compact, height, width, unit, travel, top, raf, currentScene = -1, manualScene = 0;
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

  const updatePlayback = setupPlayback();

  // 스크롤 위치에 따른 장면 배치와 영상 재생·활용처 자동 전환 상태를 분리한다.
  function setupPlayback() {
    const uses = list('.samples button');
    const useInterval = 5000;
    let useTimer, stageVisible = false;
    const useCopy = get('.use-copy');
    const useText = {
      shop:'손에 쥔 향수병을 보여주면 구매 전에 실제 크기를 가늠할 수 있어요.',
      sign:'매장에서는 소리를 끄고 반복 재생해요. 지나가면서도 이름을 읽을 수 있게 영상 위에 로고를 남겼어요.',
      feed:'릴스의 좋아요 버튼과 계정 이름에 가리지 않도록 향수병을 화면 가운데 담았어요.'
    };
    const toggleFilm = get('.film-toggle');
    let stopped = reduced.matches, inView = false, playingArea = '';

    function updateFilmButton() {
      toggleFilm.textContent = stopped ? '영상 재생' : '영상 일시정지';
      toggleFilm.classList.toggle('paused',stopped);
      toggleFilm.setAttribute('aria-label', toggleFilm.textContent + (reduced.matches ? '' : stopped ? ' 및 활용 예시 전환 시작' : ' 및 활용 예시 전환 중지'));
      previewToggle.setAttribute('aria-label',stopped?'향수 영상 재생':'향수 영상 일시정지');
      previewToggle.classList.toggle('paused',stopped);
    }
    function syncFilm() {
      syncRotation();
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
        if(error.name!=='AbortError') { stopped=true; updateFilmButton(); syncRotation(); }
      });
      updateFilmButton();
    }
    function syncRotation() {
      clearTimeout(useTimer);
      if (playingArea !== 'final' || !inView || !stageVisible || document.hidden || stopped || reduced.matches) return;
      useTimer = setTimeout(() => {
        const index = uses.findIndex(button => button.dataset.use === stage.dataset.use);
        showUse(uses[(index + 1) % uses.length], false);
      }, useInterval);
    }

    function showUse(button, manual) {
      const use = button.dataset.use;
      if (stage.dataset.use !== use) {
        stage.dataset.use = use;
        useCopy.setAttribute('aria-live', manual ? 'polite' : 'off');
        useCopy.textContent = useText[use];
        uses.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        measureSlot();
        schedule();
        if (!reduced.matches) {
          for (const element of [showcase, anchor, useCopy]) {
            element.animate([{ opacity: .35 }, {}], { duration: 280, easing: 'ease-out' });
          }
        }
      }
      // 자동 전환은 페이지 스크롤을 움직이지 않는다.
      if (manual && stage.getBoundingClientRect().top < header.getBoundingClientRect().bottom - 1) {
        stage.scrollIntoView({ block:'nearest' });
      }
      syncRotation();
    }
    uses.forEach(button => button.addEventListener('click', () => showUse(button, true)));
    new IntersectionObserver(([entry]) => {
      stageVisible = entry.intersectionRatio >= .7;
      syncRotation();
    }, { threshold: .7 }).observe(stage);
    [toggleFilm,previewToggle].forEach(button=>button.addEventListener('click',()=>{
      stopped=!stopped;
      syncFilm();
    }));
    film.addEventListener('timeupdate',()=>{
      if (playingArea==='intro' && film.duration) tileUI.style.setProperty('--played',(film.currentTime/film.duration*100)+'%');
    });
    document.addEventListener('visibilitychange',syncFilm);

    new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      if(inView) schedule();
      syncFilm();
    }).observe(section);
    reduced.addEventListener('change',()=>{stopped=reduced.matches; measure(); syncFilm();});

    return function updatePlayback(p) {
      film.style.opacity=1-fade(p,0,.015)+(p>=.84 ? 1 : 0);
      const area=p<.045?'intro':p>=.92?'final':'';
      if(area!==playingArea) {
        playingArea=area;
        if(!area && film.readyState) film.currentTime=0;
        syncFilm();
      }
    };
  }

  const renderBottle = createNoctisRenderer(bottle,schedule);
  let liquid;
  let navTop, introTop, chapterTops, bottleBottom;

  function showBottle(x,y,size,tilt,turn) {
    if (compact || shortLandscape.matches) {
      ({x,y,size}=journeyMotion.fitBottle(x,y,size,width,height,bottleBottom));
    }
    const position='translate3d('+x+'px,'+y+'px,0)';
    bottle.style.transform=position+' rotate('+tilt+'deg) scale('+size/1000+')';
    liquid=journeyMotion.liquidStep(liquid,{x,y,size,tilt,turn},previousTime,reduced.matches);
    renderBottle(turn,.028+.16*Math.sin(Math.PI*turn)**2,size,liquid);
    if(liquid.moving) schedule();
  }

  function moveBottle(p,feedX,feedY,angle) {
    const toMonitor=windowAt(p,.012,.021,.613,.62);
    const toOutput=windowAt(p,.78,.785,.912,.92);
    bottle.style.opacity=toMonitor+toOutput;
    anchor.style.opacity=1-fade(p,.021,.044)+windowAt(p,.604,.613,.78,.792)+fade(p,.9,.912);
    if(!toMonitor && !toOutput) {
      liquid=undefined;
      return;
    }

    const landscape=shortLandscape.matches;
    const peak=Math.min(width*(compact ? .83 : .54),height*(compact ? .66 : .94),500,
      landscape ? navTop*.72 : Infinity);
    const centerY=landscape ? navTop*.48-height*.48 : 0;
    const setX=width*setFrame.x/100;
    const setY=height*setFrame.y/100;
    const setSize=setFrame.size;
    if(p<.519) {
      const rise=fade(p,.021,.133);
      const settle=fade(p,.133,.235);
      // 가로 화면에서는 기획 문구가 사라진 뒤 병이 왼쪽 열을 지나도록 한다.
      const pan=fade(p,landscape ? .32 : .302,.386);
      const arc=Math.sin(Math.PI*rise);
      const blend=(start,center,plan,source)=>
        start+(center-start)*rise+(plan-center)*settle+(source-plan)*pan;
      const x=blend(feedX-tileWidth*.04,0,compact?0:width*.21,setX);
      const y=blend(feedY-tileWidth*.035,compact?-height*.058:centerY,compact?-height*.155:0,setY);
      const turn=p<.29 ? fade(p,.027,.129) : fade(p,.297,.375);
      showBottle(x-arc*width*(compact ? .07 : .018),y-arc*height*.055-Math.sin(pan*Math.PI)*height*.056,
        blend(tileWidth*.8,peak,unit*(compact?1.31:1.43),setSize)+Math.sin(pan*Math.PI)*peak*.22,
        blend(angle+12,-10,6,0),turn);
      return;
    }

    const monitorWidth=monitor.scale*unit*1.125;
    const mx=width*monitor.x/100;
    const my=height*monitor.y/100;
    if(toMonitor) {
      const travel=fade(p,.519,.606);
      const arc=Math.sin(Math.PI*travel);
      const mix=(a,b)=>a+(b-a)*travel;
      // 휴대폰에서는 양쪽 프레임이 위에 있어 회전 정점을 화면 안쪽으로 옮긴다.
      const y=mix(setY,my-monitorWidth*.032);
      const size=mix(setSize,monitorWidth*.81);
      const midY=compact ? -height*.105 : centerY;
      showBottle(mix(setX,mx-monitorWidth*.04),
        compact || landscape ? y+(midY-y)*arc : y-height*.07*arc,
        compact || landscape ? size+(peak*.94-size)*arc : size+peak*.52*arc,
        mix(0,12)-arc*11,fade(p,.522,.594));
      return;
    }

    const targetWidth=outputFrame.scale*unit*1.125;
    const from=fade(p,.78,.846);
    const to=fade(p,.846,.904);
    const mix=(start,center,end)=>start+(center-start)*from+(end-center)*to;
    showBottle(mix(mx+monitorWidth*.12,0,width*outputFrame.x/100-targetWidth*.04),
      mix(my-monitorWidth*.08,compact?-height*.085:centerY,height*outputFrame.y/100-targetWidth*.03),
      mix(monitorWidth*1.65,peak,targetWidth*.81),mix(0,7,9),fade(p,.786,.865));
  }

  function placeVideo(p) {
    const focus=fade(p,.045,.16);
    const entry=opening();
    if(entry<1 && p<.15) schedule();

    const destination=p<.84 ? monitor : outputFrame;
    const {x,y}=destination;
    let scale=destination.scale;

    // 피드 중앙 열의 빈 자리와 동영상의 좌표를 공유한다.
    const settled=Math.max(entry,fade(p,0,.036));
    const stride=tileWidth*1.86;
    const scrollIn=((1-settled)*1.05-.08*fade(p,0,.056))*stride;
    const orbit=fade(p,0,.076);
    const angle=reduced.matches?0:compact?4:9;
    const dx=compact?0:width*.248;
    const dy=height*(compact?-.204:-.045);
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
    moveBottle(p,feedX,feedY,angle);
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
  }

  function draw(p) {
    setScene(sceneAt(p));
    drawChapters(p);
    placeVideo(p);
    drawTimeline(p);
    updatePlayback(p);
  }

  function drawChapters(p) {
    const leave=fade(p,.023,.095);
    bottleBottom=navTop;
    if (compact && leave<1) bottleBottom=Math.min(navTop,introTop+45*leave+(navTop-introTop)*fade(leave,.8,1));
    intro.style.opacity=1-leave;
    intro.inert=p>.079;
    intro.style.transform='translateY(-50%) translate3d('+(compact?0:-60*leave)+'px,'+(compact?45*leave:0)+'px,0)';
    const landscape=shortLandscape.matches;
    const fades=[
      windowAt(p,.185,.232,.316,landscape ? .343 : .36),
      windowAt(p,.387,.438,.51,.535),
      windowAt(p,.585,.627,.78,landscape ? .817 : .83),
      fade(p,landscape ? .87 : .86,.92)
    ];
    links.forEach((link, i) => link.style.setProperty('--filled', filled(p, i)));
    chapters.forEach((chapter,i)=>{
      const opacity=fades[i];
      chapter.style.opacity=opacity;
      const offset=(p<scenes[i+1].stop?1:-1)*(1-opacity)*45;
      if (compact && opacity>0) {
        const textTop=chapterTops[i]+offset;
        bottleBottom=Math.min(bottleBottom,navTop+(textTop-navTop)*fade(opacity,0,.2));
      }
      chapter.style.transform='translateY(calc('+(compact?'0%':'-50%')+' + '+offset+'px))';
    });
  }

  // 휠 한 칸으로 여러 각도를 건너뛰지 않게 회전 구간을 보간한다.
  let progress, pinnedProgress, previousTime = 0;
  let examplesStart, examplesHeight, examplesOffset;
  function update(time) {
    raf=0;
    const y=window.scrollY-top;
    pinnedProgress=!reduced.matches && y>0 && y<=travel ? y/travel : undefined;
    // 히어로가 끝난 뒤에는 화면에 들어온 예시 섹션을 기준으로 스크롤 위치를 기억한다.
    const offset = y - examplesStart;
    examplesOffset = offset > -height && offset < examplesHeight
      ? offset / (offset < 0 ? height : examplesHeight) : undefined;
    header.classList.toggle('on-paper',offset >= examplesHeight - 1);
    if (y < -height*1.3 || y > travel+height*1.3) {
      if (progress !== undefined) drawTimeline(0);
      progress=undefined;
      liquid=undefined;
      return;
    }
    const target = reduced.matches ? scenes[manualScene].stop : clamp(y / travel);
    progress = reduced.matches ? target : advance(progress, target, time - previousTime);
    previousTime = time;
    if (progress !== target) schedule();
    draw(progress);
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
    liquid=undefined;
    const previousTravel=travel, previousWidth=width;
    compact=getComputedStyle(stage).getPropertyValue('--compact').trim()==='1';
    height=stage.offsetHeight;
    width=stage.clientWidth;
    navTop=chapterNav.offsetTop;
    introTop=intro.offsetTop-intro.offsetHeight/2;
    chapterTops=chapters.map(chapter=>chapter.offsetTop);
    unit=parseFloat(getComputedStyle(anchor).width);
    tileWidth=parseFloat(getComputedStyle(feed).width);
    measureSlot();
    monitor=framingFor(get('.monitor-slot'));
    setFrame=framingFor(get('.set-target'));
    examplesStart=section.offsetHeight;
    examplesHeight=examples.offsetHeight;
    travel=Math.max(1,examplesStart-height);
    top=section.getBoundingClientRect().top+window.scrollY-header.getBoundingClientRect().height;
    // 방향 전환으로 히어로 높이가 달라져도 예시가 푸터나 히어로로 밀려나지 않게 한다.
    if (previousWidth!==width && examplesOffset!==undefined) {
      const offset = examplesOffset * (examplesOffset < 0 ? height : examplesHeight);
      window.scrollTo({top:top+examplesStart+offset,behavior:'instant'});
    } else if (previousTravel!==travel && pinnedProgress!==undefined && !reduced.matches) {
      window.scrollTo({top:top+travel*pinnedProgress,behavior:'instant'});
    }
    schedule();
  }
  function go(n) {
    if (reduced.matches) {
      manualScene=n;
      schedule();
    } else {
      window.scrollTo({top:n ? top+travel*scenes[n].stop : 0,behavior:'smooth'});
    }
  }
  get('.follow').addEventListener('click',()=>go(1));
  get('.directions').addEventListener('click', event=>{
    // 전환 도중 연출을 고르면 결과 전체를 볼 수 있는 위치에 맞춘다.
    if (event.target.closest('button') && (progress < .438 || progress > .5)) go(2);
  });
  links.forEach(link=>link.addEventListener('click',()=>{
    go(Number(link.dataset.scene));
  }));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',measure);
  const sizes = new ResizeObserver(measure);
  sizes.observe(section);
  sizes.observe(examples);
  sizes.observe(stage);
  sizes.observe(header);
  sizes.observe(chapterNav);
  sizes.observe(intro);
  chapters.forEach(chapter=>sizes.observe(chapter));
  motionStart=performance.now();
  measure();
})();
