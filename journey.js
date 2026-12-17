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
  // 1920×1080 원본의 유리 모서리(좌상부터 시계 방향)와 화면을 가리는 엄지의 윤곽.
  // 각 사진의 실제 기울기 그대로 영상과 손가락을 같은 좌표계에 둔다.
  const screens=new Map([
    [13, [[1403,687,1477,697,1355,900,1269,881], [1213,913,1242,876,1284,837,1310,835,1329,848,1326,871,1311,885,1377,856]]],
    [14, [[1371,644,1460,655,1340,898,1250,879], [1184,900,1221,848,1261,819,1287,819,1303,832,1298,863,1276,884,1361,850]]],
    [15, [[1337,623,1432,634,1277,902,1148,894], [1145,971,1187,894,1240,821,1255,811,1276,815,1298,827,1295,850,1252,885,1326,837]]],
    [16, [[1308,584,1413,600,1244,944,1105,913], [1106,968,1165,861,1227,795,1250,795,1281,808,1281,826,1235,869,1302,827]]],
    [17, [[1258,576,1379,597,1205,945,1085,897], [1119,953,1168,855,1203,813,1226,808,1248,821,1252,842,1231,873,1276,839]]],
    [18, [[1268,569,1389,590,1213,945,1074,892], [1116,953,1155,863,1219,797,1232,792,1258,800,1268,816,1261,839,1234,879,1289,835]]],
    [19, [[1369,552,1497,574,1311,952,1140,918], [1132,987,1189,865,1268,781,1284,774,1324,777,1335,790,1316,821,1273,866,1400,787]]],
    [20, [[1419,563,1544,584,1352,973,1181,932], [1177,987,1235,865,1303,802,1326,797,1360,810,1365,827,1353,850,1319,890,1418,819]]],
    [21, [[1410,498,1561,519,1352,905,1173,856], [1194,940,1235,848,1315,740,1332,729,1363,735,1376,755,1355,795,1344,831,1410,787]]],
    [22, [[1408,432,1573,456,1361,855,1177,797], [1229,853,1253,789,1321,692,1339,684,1368,690,1384,711,1373,739,1348,794,1415,748]]],
    [23, [[1373,410,1563,445,1369,884,1190,827], [1261,904,1306,773,1300,745,1308,724,1331,718,1351,727,1369,786,1429,745]]],
    [24, [[1388,363,1588,398,1390,902,1184,837], [1292,935,1306,800,1300,731,1310,702,1333,688,1357,692,1378,720,1388,767,1406,802,1449,767]]],
    [25, [[1380,308,1618,353,1378,916,1141,845], [1282,943,1320,788,1320,737,1327,720,1343,710,1361,710,1384,718,1398,731,1412,763,1429,800,1457,782]]],
    [26, [[1371,253,1649,314,1384,941,1108,849], [1284,945,1324,802,1316,767,1320,747,1329,731,1343,718,1355,716,1373,718,1392,724,1404,739,1412,759,1416,796,1433,822,1467,802]]],
    [27, [[1302,208,1614,276,1327,990,998,890], [1204,984,1247,835,1237,798,1239,776,1251,755,1263,743,1284,737,1306,743,1322,749,1337,763,1345,786,1353,824,1371,863,1408,839]]],
    [28, [[1222,161,1569,233,1239,1031,871,920], [1104,1035,1151,851,1147,810,1153,792,1165,773,1180,761,1196,757,1214,759,1233,763,1251,778,1263,794,1269,833,1294,892,1333,861]]],
    [29, [[1139,110,1524,196,1180,1102,731,976], [1014,1108,1071,876,1061,855,1061,837,1067,814,1076,802,1092,784,1112,773,1133,776,1161,786,1182,798,1196,820,1200,871,1220,920,1259,896]]],
    [30, [[1067,63,1486,157,1069,1147,647,1004], [929,1149,973,984,986,908,976,886,973,865,978,841,988,818,1004,800,1022,790,1039,790,1059,796,1082,804,1096,816,1114,837,1122,859,1124,894,1147,955,1184,929]]]
  ].map(([frame,[corners,thumb]])=>{
    const map=glassAt(corners);
    const inverse=map.inverse();
    const points=[];
    for(let i=0;i<thumb.length;i+=2){
      const {x,y,w}=inverse.transformPoint({x:thumb[i],y:thumb[i+1]});
      points.push([x/w,y/w]);
    }
    // 엄지 아래쪽으로 원본 화면이 드러나지 않게 바깥쪽에서 닫는다.
    const contour=points.map(([x,y])=>x.toFixed(1)+'px '+y.toFixed(1)+'px');
    const mask='polygon(0 0,0 100%,'+points[0][0]+'px 100%,'+contour.join(',')+',120% 0)';
    return [frame,{map,mask}];
  }));
  const screenMap=screens.get(30).map;
  grip.style.transform=screenMap.inverse().toString();
  function glassAt([x0,y0,x1,y1,x2,y2,x3,y3]){
    const dx=x1-x2,dy=y1-y2,ex=x3-x2,ey=y3-y2;
    const u=x0-x1+x2-x3,v=y0-y1+y2-y3;
    const det=dx*ey-ex*dy;
    const g=(u*ey-ex*v)/det,h=(dx*v-u*dy)/det;
    return new DOMMatrix([(x1-x0+g*x1)/360,(y1-y0+g*y1)/360,0,g/360,
      (x3-x0+h*x3)/780,(y3-y0+h*y3)/780,0,h/780,0,0,1,0,x0,y0,0,1]);
  }
  function projectOrbit(frame,left,top,scale){
    const screen=screens.get(frame);
    art.style.visibility=screen?'visible':'hidden';
    if(!screen)return;
    anchor.style.setProperty('--finger',screen.mask);
    anchor.style.transform=new DOMMatrix().translate(left,top).scale(scale).multiply(screen.map).toString();
  }

  function approachScreen(p) {
    // 엄지는 유리와 함께 확대한다. 화면을 가득 채운 뒤 숏폼 중앙으로 시선을 옮긴다.
    const dive=fade(p,.083,.101);
    const settle=fade(p,.101,.108);
    const zoom=Math.max(width/1920,height/1080);
    const sx=Math.min(0,Math.max(width-1920*zoom,width/2-(compact?1070:960)*zoom));
    const sy=(height-1080*zoom)/2;
    if(p>=.078)anchor.style.setProperty('--finger',dive===1?'none':screens.get(30).mask);
    anchor.style.setProperty('--notch',1-fade(p,.084,.093));
    const matrix=new DOMMatrix().translate(sx,sy).scale(zoom).multiply(screenMap);
    const fullH=Math.max(height*1.04,width*1.02*16/9);
    const closeH=mix(Math.max(height*1.94,fullH),fullH,settle);
    const centerY=mix(Math.min(390,515-415*height/closeH),390,settle);
    const target=new DOMMatrix().translate(width/2,height/2)
      .scale(closeH*9/16/360,closeH/780).translate(-180,-centerY);
    const end=target.toFloat64Array();
    const camera=matrix.toFloat64Array().map((n,k)=>mix(n,end[k],dive));
    anchor.style.transform='matrix3d('+camera.join(',')+')';
    anchor.style.setProperty('--rim',(36*(1-settle))+'px');
    phone.style.transform='none';
    phone.classList.add('open');
    phone.style.setProperty('--shell',0);
    phone.style.setProperty('--shadow',0);
    scrub.style.opacity=1;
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
    // 같은 원본이므로 반투명한 두 장면을 겹치지 않고 한 프레임에서 넘긴다.
    const inHand=p>=.078;
    opening.style.visibility=inHand?'hidden':'visible';
    grip.style.visibility=inHand?'visible':'hidden';
    art.style.visibility=inHand?'visible':'hidden';
    povCopy.style.visibility=p>.044 && p<.09?'visible':'hidden';
    povLines.forEach((line,i)=>{
      const start=(compact?[.044,.047,.051]:[.052,.061,.070])[i];
      line.style.opacity=compact?windowAt(p,start,start+.004,.058,.065):windowAt(p,start,start+.006,.083,.09);
    });
    opening.style.clipPath='inset('+head+'% '+edge+'px '+foot+'% round '+Math.min(compact?24:42,width*.046)*rest+'px)';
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
    const area=p<.020?'portrait':p<.368?'story':p>.841?'final':'';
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
