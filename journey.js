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
  const shade=get('.pov-shade');
  const povCopy = get('.pov-copy'), povLines = list('.pov-copy h2 span, .pov-copy p');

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
  // 첫 550vh는 인물, 시선, 휴대폰 확대에 할당한다. 이후에는 각 제작 단계로 이어진다.
  const path = [[0,0],[.028,.008],[.166,.043],[.20,.052],[.33,.076],[.41,.083],[.55,.108],[.65,.18],[1,1]];
  function remap(value,from,to) {
    const i=path.findIndex((point,n)=>n>0 && point[from]>=value);
    if(i<0)return 1;
    const a=path[i-1],b=path[i];
    return mix(a[to],b[to],range(value,a[from],b[from]));
  }
  const mapProgress = s => remap(s,0,1);
  const scrollFraction = p => remap(p,1,0);
  const mix = (a,b,t)=>a+(b-a)*t;
  let slotWidth;
  const opening = get('.street-film');
  const example = get('.example');
  const copy = get('.discovery-copy');
  const lines = list('.discovery-copy h2 span, .discovery-copy p');
  const follow = get('.follow');
  const nav = get('.chapter-nav');
  const art=get('.scene-art');
  const split=list('.split-type span');
  const editType=get('.edit-type');
  const shortScreen = matchMedia('(orientation:landscape) and (max-height:560px)');
  const canvas=get('.street-canvas');
  const street=createStreetCanvas(canvas,get('.street-poster'),projectOrbit);
  const grip=get('.grip');
  const reaction=get('.reaction'), likes=get('.reaction span'), heart=get('.heart-pop');
  // 어깨 너머의 사진에서 유리 안쪽 네 모서리를 측정했다.
  // (1116,447), (1244,474), (1131,782), (1005,743) → 360×780 재생 영역
  const screenMap=new DOMMatrix([0.22841605923869027,0.02655617262524587,0,-0.0001022021674572872,-0.16437090041741206,0.3631757728946205,0,-0.000021953440905193772,0,0,1,0,1116,447,0,1]);
  grip.style.transform=screenMap.inverse().toString();

  // 회전 중 실제 유리 가장자리의 네 꼭짓점을 1672×941 좌표로 추적한다.
  const glassKeys=[
    [26,1186,480,1296,507,1157,804,1057,770],
    [30,1164,479,1272,505,1147,803,1036,770],
    [33,1146,478,1264,504,1142,804,1024,769],
    [36,1132,472,1255,500,1138,804,1016,767],
    [39,1125,465,1249,494,1136,797,1013,759],
    [42,1121,459,1248,485,1135,790,1012,754],
    [45,1119,453,1245,480,1133,787,1009,749],
    [48,1116,447,1244,474,1131,782,1005,743]
  ];
  function glassAt(frame){
    if(frame>=48)return screenMap;
    const i=glassKeys.findIndex(key=>key[0]>frame);
    const a=glassKeys[i-1],b=glassKeys[i];
    const t=range(frame,a[0],b[0]);
    const [,x0,y0,x1,y1,x2,y2,x3,y3]=a.map((v,k)=>mix(v,b[k],t));
    const dx=x1-x2,dy=y1-y2,ex=x3-x2,ey=y3-y2;
    const u=x0-x1+x2-x3,v=y0-y1+y2-y3;
    const det=dx*ey-ex*dy;
    const g=(u*ey-ex*v)/det,h=(dx*v-u*dy)/det;
    return new DOMMatrix([(x1-x0+g*x1)/360,(y1-y0+g*y1)/360,0,g/360,
      (x3-x0+h*x3)/780,(y3-y0+h*y3)/780,0,h/780,0,0,1,0,x0,y0,0,1]);
  }
  function projectOrbit(frame,left,top,scale,pull){
    art.style.opacity=fade(frame,26,39);
    if(frame<=26)return;
    const map=new DOMMatrix().translate(left,top).scale(scale).multiply(glassAt(frame));
    anchor.style.transform=map.toString();
    scrub.style.filter=pull<1?'blur('+(1-pull)*16+'px)':'none';
  }

  function approachScreen(p) {
    // 옆모습 → 왼쪽 어깨 뒤 → 휴대폰. 같은 구도에 도착해야 카메라가 앞으로 이동한다.
    const follow=fade(p,.044,.079);
    const dive=fade(p,.083,.108);
    const wide=Math.max(width/1672,height/941);
    const close=Math.max(wide,compact?Math.min(height*.65/336,width*.82/240):height*.745/336);
    const zoom=wide*Math.pow(close/wide,follow);
    const eyeX=width*mix(compact?.695:.67,compact?.56:.697,follow);
    const eyeY=height*mix(.65,compact?.62:.522,follow);
    const sx=Math.min(0,Math.max(width-1672*zoom,eyeX-1124*zoom));
    const sy=Math.min(0,Math.max(height-941*zoom,eyeY-614*zoom));
    const matrix=new DOMMatrix().translate(sx,sy).scale(zoom).multiply(screenMap);
    const closeH=Math.max(height*1.04,width*1.02*16/9);
    const target=new DOMMatrix().translate(width/2,height/2)
      .scale(closeH*9/16/360,closeH/780).translate(-180,-390);
    const end=target.toFloat64Array();
    const camera=matrix.toFloat64Array().map((n,k)=>mix(n,end[k],dive));
    anchor.style.transform='matrix3d('+camera.join(',')+')';
    anchor.style.setProperty('--rim',(42*(1-dive))+'px');
    phone.style.transform='none';
    phone.classList.add('open');
    phone.style.setProperty('--shell',0);
    phone.style.setProperty('--shadow',0);
    scrub.style.opacity=1;
    if(p>=.043)scrub.style.filter='none';
    const pulse=windowAt(p,.062,.065,.066,.069);
    reaction.style.setProperty('--heart',p>.063?'#ff3853':'#fff');
    reaction.style.opacity=windowAt(p,.049,.059,.082,.088);
    likes.textContent=Math.round(128+18762*fade(p,.063,.076)).toLocaleString('ko-KR');
    heart.style.opacity=pulse;
    heart.style.transform='translateY('+(-55*fade(p,.065,.07))+'%) scale('+(.38+.76*pulse)+')';
  }
  // 전경의 영상과 독립적으로 뒤쪽 활자가 서로 반대 방향으로 움직인다.
  function kineticType(p) {
    const beat=windowAt(p,.159,.179,.191,.221);
    const sweep=range(p,.155,.222);
    split.forEach((el,i)=>{
      const side=i===0?-1:1;
      el.style.opacity=beat;
      el.style.transform='translate3d('+side*((1-beat)*43+(.42-sweep)*14)+'vw,0,0)';
    });
    editType.style.opacity=windowAt(p,.542,.58,.603,.652);
    editType.style.transform='translate3d(-50%,-50%,0) scale('+mix(.55,1.32,range(p,.54,.65))+')';
    grid.style.backgroundPosition=(p*width*.11)+'px '+(-p*height*.16)+'px';
  }
  function streetScene(p) {
    const enter=fade(p,0,.026);
    const rest=1-enter;
    const head=25*rest, foot=(shortScreen.matches?14:12)*rest;
    const edge=Math.max(width*(compact?.04:.05),(width-1640)/2)*rest;
    // 캔버스 마지막 프레임과 휴대폰의 원근 투영은 같은 원본과 화면 좌표를 사용한다.
    const turn=fade(p,.043,.044);
    opening.style.visibility=turn===1?'hidden':'visible';
    grip.style.opacity=turn;
    art.style.visibility=p>.008?'visible':'hidden';
    art.style.opacity=p>=.043?1:0;
    if(p>=.108)scrub.style.filter='none';
    // 어깨와 배경의 얕은 심도를 휴대폰 확대가 시작된 뒤에도 유지한다.
    const blur=mix(Math.min(4,Math.max(2,width*.0024)),1.45,fade(p,.043,.065))*(1-fade(p,.082,.10));
    grip.style.filter=blur?'blur('+blur+'px)':'none';
    shade.style.opacity=windowAt(p,.041,.052,.083,.094);
    povCopy.style.visibility=p>.052 && p<.09?'visible':'hidden';
    povLines.forEach((line,i)=>{
      const start=[.052,.061,.070][i];
      line.style.opacity=windowAt(p,start,start+.006,.083,.09);
    });
    opening.style.clipPath='inset('+head+'% '+edge+'px '+foot+'% round '+Math.min(compact?24:42,width*.046)*rest+'px)';
    opening.style.setProperty('--shade',rest);
    street.update({p,w:width,h:height,edge,head,foot,compact,
      playing:inView && !document.hidden && !reduced.matches});
    const reveal=windowAt(p,.114,.126,.151,.167);
    copy.style.visibility=reveal?'visible':'hidden';
    copy.style.opacity=reveal;
    lines.forEach((line,i)=>{
      const start=[.115,.119,.123][i];
      const amount=fade(p,start,start+.007);
      line.style.opacity=amount;
      line.style.transform='translate3d(0,'+((1-amount)*22-fade(p,.151,.167)*16)+'px,0)';
    });
    example.style.opacity=windowAt(p,.06,.066,.08,.086);
    kineticType(p);
    intro.style.opacity=1-fade(p,0,.021);
    intro.style.transform='translateY(-50%) translateY('+(-height*enter*.19)+'px)';
    const controls=1-fade(p,0,.017);
    follow.style.opacity=controls;
    follow.inert=controls<.5;
    nav.style.opacity=1-windowAt(p,0,.026,.19,.226);
    nav.inert=p>.014&&p<.21;
  }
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
      if (targetTime===null) return;
      if (video.readyState < 1 || video.seeking) return;
      const target = Math.min(video.duration-.043,targetTime);
      if (Math.abs(video.currentTime-target) > .019) video.currentTime = target;
    }
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('seeked',seek);
    return time => {
      // null은 재생 모드다. seeked 이벤트가 시간을 과거로 되돌리지 않게 한다.
      targetTime = time;
      if(time!==null) video.pause();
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
    if(video===scrub)syncStory();
  }

  // 시점 이동은 스크롤로, 숏폼의 재생 시간은 미디어 시계로 진행한다.
  function syncStory(){
    if(playingArea!=='story'||!inView||document.hidden||reduced.matches){
      scrub.pause();
    } else if(scrub.hasAttribute('src') && scrub.paused){
      scrub.play().catch(()=>{ /* 브라우저가 막으면 다음 사용자 조작에서 재시도 */ });
    }
  }
  window.addEventListener('pointerdown',syncStory,{passive:true});
  function updateFilmButton() {
    toggleFilm.textContent = stopped ? '영상 재생' : '영상 일시정지';
    toggleFilm.classList.toggle('paused',stopped);
  }
  function syncFilm() {
    syncStory();
    const active = inView && !document.hidden && !stopped;
    if (!active || playingArea!=='final') {
      film.pause();
    } else {
      if (!film.hasAttribute('src')) {
        film.src='branding/11.'+ext;
        film.muted=true;
      }
      film.play().catch(error=>{
        if(error.name==='NotAllowedError') { stopped=true; updateFilmButton(); }
      });
    }
    schedule();
    updateFilmButton();
  }
  uses.forEach(button=>button.addEventListener('click',()=>{
    const use = button.dataset.use;
    stage.dataset.use=use;
    useCopy.textContent=useText[use];
    uses.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    schedule();
  }));
  toggleFilm.addEventListener('click',()=>{
    stopped=!stopped;
    syncFilm();
  });
  document.addEventListener('visibilitychange',syncFilm);

  // 각 키프레임은 진행도, 가로·세로 이동률, X/Y/Z 각도, 배율 순서다.
  const poses = [
    [0,0,0,0,0,0,1],
    [.131,0,5,0,0,-5,1.2],
    [.16,-2,1,-9,20,-12,1.23],
    [.184,1,3,7,-13,8,1.02],
    [.239,21,0,2,-7,3,.91],
    [.316,21,-1,0,-3,1,.91],
    [.374,0,-2,-8,25,-9,1.14],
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
    // 같은 방향으로 이동하는 키프레임에서 가속과 감속을 연속으로 연결한다.
    const t=range(p,a[0],b[0]);
    const before=poses[Math.max(0,i-2)], after=poses[Math.min(poses.length-1,i+1)];
    const slope=(d,e)=>d*e>0?2*d*e/(d+e):0;
    return b.map((end,k)=>{
      const d=end-a[k], span=b[0]-a[0];
      const start=slope((a[k]-before[k])*span/(a[0]-before[0]||span),d);
      const stop=slope(d,(after[k]-end)*span/(after[0]-b[0]||span));
      return a[k]+ease(t)*d+t*(1-t)*((1-t)*start-t*stop);
    });
  }
  function placeVideo(p) {
    let [,x,y,rx,ry,rz,scale] = poseAt(p);
    const shoot=windowAt(p,.375,.427,.51,.568);
    const shell=windowAt(p,.536,.57,.77,.854);
    const finish=fade(p,.827,.92);
    if(compact) {
      x*=.04;
      y=y*.45-12*fade(p,.187,.243);
      scale*=1.03-.19*windowAt(p,.134,.155,.182,.222);
    }
    const full=Math.max(width*(compact?1.04:.55)/1.125,height*(compact ? .36 : .53))/unit;
    scale+=(full-scale)*shoot+(slotWidth/(unit*1.125)-scale)*finish;
    y+=((compact?-15:2)-y)*shoot+((compact?-16:0)-y)*finish;
    if(compact) x*=1-Math.max(shoot,finish);
    if(stage.dataset.use==='shop') x-=finish*slotWidth*46/width;

    const enter=fade(p,.108,.127);
    const drift=fade(p,.15,.179);
    const originH=Math.max(height*1.04,width*1.02*16/9);
    const focusH=compact?Math.min(height*.54,width*1.13):Math.min(height*.79,width*.69);
    const px=mix((compact?0:.197)*width*enter,width*x*.01,drift);
    const py=mix(height*mix(.02,compact?-.166:.02,enter),height*y*.01,drift);
    scale=mix(originH*Math.pow(focusH/originH,enter)/(unit*2),scale,drift);
    rx*=drift;
    ry*=drift;
    rz=mix(-3*enter,rz,drift);
    phone.style.setProperty('--shadow',.24*windowAt(p,.112,.133,.341,.392));
    if(reduced.matches) rx=ry=rz=0;
    const position='translate3d('+px+'px,'+py+'px,0)';
    art.classList.toggle('in-hand',p<.108);
    anchor.style.transform=position;
    phone.style.setProperty('--shell',shell);
    phone.classList.toggle('open',shell===0);
    phone.style.transform='rotateZ('+rz+'deg) rotateY('+ry+'deg) rotateX('+rx+'deg) scale('+scale+')';
    if(p<.108)approachScreen(p);
    else scrub.style.opacity=1;
    light.style.transform=position;
    light.style.opacity=fade(p,.205,.28)*(.75-.59*windowAt(p,.152,.204,.33,.39));
    wash.style.opacity=shoot;
    const framing=fade(p,.86,.924);
    showcase.style.opacity=framing;
    social.style.opacity=stage.dataset.use==='feed'?framing:0;
    const spread=windowAt(p,.19,.246,.308,.372);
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
    [0,[255,255,255]],[.129,[247,243,237]],[.167,[234,230,246]],[.223,[244,243,239]],[.327,[244,243,239]],
    [.39,[18,19,21]],[.53,[18,19,21]],[.59,[57,42,103]],[.654,[12,13,16]],[.767,[14,15,18]],
    [.92,[21,22,25]],[1,[17,18,20]]
  ];
  function paint(p) {
    let i=1;
    while(i<colors.length-1 && colors[i][0]<p) i++;
    const [a,from]=colors[i-1], [b,to]=colors[i];
    const t=fade(p,a,b);
    stage.style.backgroundColor='rgb('+from.map((v,k)=>Math.round(v+(to[k]-v)*t)).join(',')+')';
    stage.classList.toggle('light',p>.173&&p<.359);
    grid.style.opacity=windowAt(p,.157,.195,.29,.38);

  }

  function draw(p) {
    const n=p<.181?0:p<.366?1:p<.59?2:p<.84?3:4;
    setScene(n);
    placeVideo(p);
    paint(p);
    streetScene(p);
    const fades=[
      windowAt(p,.205,.244,.316,.36),
      windowAt(p,.387,.438,.514,.575),
      windowAt(p,.61,.665,.754,.811),
      fade(p,.86,.92)
    ];
    const sections=[0,.181,.366,.59,.84,.956];
    links.forEach((link,i)=>link.style.setProperty('--filled',range(p,sections[i],sections[i+1])));
    chapters.forEach((chapter,i)=>{
      const opacity=fades[i];
      chapter.style.opacity=opacity;
      const offset=(1-opacity)*(p<stops[i+1]?1:-1);
      const side=compact?0:(i%2?1:-1);
      chapter.style.transform='translate3d('+(side*offset*8)+'vw,calc('+(compact?'0%':'-50%')+' + '+(offset*36)+'px),0)';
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
    if (p<.368) setStoryTime(reduced.matches?5.9:null);
    else if (p>.53 && p<.86) setStoryTime(through*13.48);
    if(p>.14 && p<.59) setProductTime(productTime);
    film.style.opacity=fade(p,.842,.89);
    const area=p<.025?'portrait':p<.368?'story':p>.841?'final':'';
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
      const t=clamp((now-start)/14500);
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
