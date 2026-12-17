// 첫걸음과 어깨 너머로 이동하는 장면을 한 캔버스와 한 좌표계에서 그린다.
function createStreetCanvas(canvas,poster,onProjection) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // 60개 보행 프레임과 배경은 서로 다른 시간으로 진행한다.
  const stride=60, last=stride-1;
  // 겹상이 없는 원본 번호, 스크롤 시점, 세로 화면에서 따라갈 시선의 중심(x).
  const sequence=[
    [1,.009,1121],[4,.012,1165],[7,.015,1205],[10,.018,1240],
    [13,.021,1280],[14,.023,1270],[15,.025,1260],[16,.027,1240],
    [17,.029,1240],[18,.031,1240],[19,.034,1290],[20,.037,1330],
    [21,.040,1350],[22,.043,1360],[23,.046,1370],[24,.049,1380],
    [25,.052,1390],[26,.056,1385],[27,.061,1320],[28,.066,1240],
    [29,.071,1160],[30,.076,1070]
  ];
  const steps=sequence.length;
  function still(file) {
    const img=new Image();
    img.addEventListener('load',schedule);
    img.src='cinema/passing/'+file;
    return img;
  }
  const street=still('street.webp?v=29');
  const sleeve=still('sleeve.webp');
  const pavement=still('sunlight.webp');
  const commuters=still('commuters.webp');
  // 콘티 첫 컷의 가방과 팔꿈치를 연결할 각 보행 프레임의 등과 손목 외곽 (y=921).
  const edges=[
    269,1056, 274,1057, 280,1058, 286,1059, 292,1060, 299,1062, 306,1064, 312,1065, 318,1066, 321,1067,
    324,1068, 324,1069, 324,1070, 322,1071, 321,1072, 319,1072, 317,1072, 315,1072, 313,1071, 312,1071,
    311,1071, 309,1070, 307,1070, 302,1069, 296,1069, 287,1069, 280,1068, 272,1068, 263,1068, 257,1068,
    251,1068, 247,1067, 243,1067, 236,1067, 230,1067, 221,1066, 214,1066, 208,1066, 203,1067, 198,1067,
    194,1067, 191,1068, 189,1068, 188,1068, 189,1068, 189,1067, 191,1067, 193,1066, 195,1065, 199,1063,
    203,1062, 211,1061, 219,1059, 227,1058, 235,1057, 241,1057, 246,1057, 252,1057, 257,1056, 263,1056
  ];
  // 보행 주기의 머리 높이(941px 기준). 회전 첫 컷을 지금 보이는 높이에서 시작한다.
  const headY=[24,24,20,17,11,7,4,2,1,0,0,-2,-4,-6,-10,-12,-14,-17,-19,-19,-18,-15,-11,-6,1,8,12,17,21,24];
  const sources=new Map(),bitmaps=new Map(),loading=new Set(),failed=new Set();
  let queue=[],wanted=new Set(),raf=0,view,lastTime=0,phase=0,seconds=0;
  let shown=-1;
  // 첫 프레임이 준비되기 전에 클로즈업 사진이 먼저 나타나는 것을 방지한다.
  function fallback(){
    if(!poster.hasAttribute('src'))poster.src=poster.dataset.src;
    schedule();
  }
  for(const img of [street,sleeve]){
    img.addEventListener('error',fallback);
    if(img.complete && !img.naturalWidth)fallback();
  }
  const wrap=n=>(n+stride)%stride;
  function handAt(frame){
    const delay=3.4*Math.sin(.94*seconds)+2.7*Math.sin(1.67*seconds);
    return wrap(frame+Math.round(delay));
  }
  // 유리벽과 보도는 서로 다른 깊이에 있다. 화면 밖의 타일은 진행 방향으로 이어 그린다.
  function track(layer,offset,scale,x,y,width,height) {
    if(!layer.naturalWidth || scale<=0)return;
    let src=offset%layer.naturalWidth;
    while(width>.01){
      const span=Math.min(width/scale,layer.naturalWidth-src);
      ctx.drawImage(layer,src,0,span,layer.naturalHeight,x,y,span*scale,height);
      x+=span*scale;
      width-=span*scale;
      src=0;
    }
  }
  function passerby(row,time,x,y,size){
    if(!commuters.naturalWidth)return;
    const at=Math.floor(time*(row?27:29))%16;
    const strideX=row?53+.42*at:76+.18*at;
    const foot=y+size*(row?.84:.89);
    ctx.save();
    ctx.translate(x,foot);
    ctx.scale(size*.21,size*.046);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,'rgba(23,28,31,.27)');
    shadow.addColorStop(1,'rgba(23,28,31,0)');
    ctx.fillStyle=shadow;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
    ctx.drawImage(commuters,116*at,212*row,116,212,
      x-size*strideX/212,y,size*116/212,size);
  }
  function drawWalk(image,left,top,sw,sh){
    const {w,h,head,foot,edge,compact,p}=view;
    if(!image || !street.naturalWidth || !sleeve.naturalWidth){
      if(poster.naturalWidth)ctx.drawImage(poster,left,top,sw,sh);
      return;
    }
    const width=w-edge*2, height=h*(1-(head+foot)/100), upper=h*head/100;
    // 콘티 1~5컷을 한 번에 통과한다. 보폭이 반복되어도 출발점으로 돌아가지 않는다.
    const elapsed=seconds;
    const approach=clamp(elapsed/6.4);
    const focus=mix(approach,smooth(approach),.74);
    const join=smooth(clamp(p/.008));
    const depth=mix(focus,1,join);
    const framing=compact?Math.max(970,866*height/width):Math.max(720,1672*height/width);
    const scale=mix(height/mix(1490,framing,focus),sw/1672,join);
    const eyeX=edge+width*mix(compact?.275:.305,compact?.349:.5,focus);
    const eyeY=upper+height*mix(.36,.345,focus);
    const follow=mix(eyeX-782*scale,left,join);
    const lift=mix(eyeY-340*scale,top,join);
    const drift=(18*Math.sin(elapsed*.79)+9*Math.sin(elapsed*1.38))*(1-join);
    const rise=4.5*Math.sin(elapsed*1.3)+3.4*Math.sin(phase*Math.PI/7.5);

    ctx.save();
    const glassScale=Math.max(height/864,width/2120)*(1+.15*depth);
    const distance=elapsed*314+17*Math.sin(elapsed*.85)+420;
    track(street,distance,glassScale,edge-2,upper-2-height*.06*depth,width+4,height*(1+.14*depth)+5);
    const groundScale=height/402*(1+depth*.25);
    const horizon=upper+height*(.63+.36*depth);
    if(horizon<upper+height)track(pavement,elapsed*165+38,groundScale,edge-2,horizon,width+4,groundScale*154);

    // 배경의 행인과 카메라는 서로 다른 속도로 이동한다.
    const crowdScale=height*(1+depth*.79);
    const line=upper+height*(.398+.045*depth);
    const travel=elapsed*height*.105;
    const loop=width+height*1.3;
    const position=origin=>edge+((origin*width+height*.44-travel)%loop+loop)%loop-height*.44;
    passerby(0,elapsed,position(.125),line,crowdScale*.47);
    passerby(1,elapsed+.23,position(.79),line+height*.03,crowdScale*.41);
    ctx.translate(follow+drift*scale,lift+rise*scale);
    ctx.scale(scale,scale);
    // 원본 1672×941 좌표를 유지하고, 텍스처 각 부분을 캔버스에 한 번만 그린다.
    ctx.drawImage(image,0,0,896,992,64,0,896,992);
    const cycle=Math.floor(phase/stride);
    const early=shown>=6 && shown<=14, late=shown>=43 && shown<=51;
    const blink=early ? cycle%7===1 || cycle%7===6 : cycle%7===3;
    if((early||late) && blink)ctx.drawImage(image,896,500,200,190,674,228,200,190);

    const hand=bitmaps.get(handAt(shown)) || image;
    ctx.save();
    // 콘티에서 이어지는 팔꿈치 곡선을 따라 손목이 끝나는 부분을 자른다.
    const handId=hand===image?shown:handAt(shown);
    const outer=edges[2*handId+1];
    ctx.beginPath();
    ctx.moveTo(730,500);
    ctx.lineTo(1296,500);
    ctx.lineTo(1296,875);
    ctx.lineTo(outer+38,875);
    ctx.lineTo(outer-9,941);
    ctx.lineTo(730,941);
    ctx.closePath();
    ctx.clip();
    ctx.translate(846,900);
    ctx.rotate(-.025*Math.sin(seconds*1.07)-.016*Math.sin(seconds*1.69));
    ctx.drawImage(hand,896,0,544,480,752-846,512-900,544,480);
    ctx.restore();
    // 보폭과 손의 시차를 따라 소매 아래와 가방이 함께 이동한다.
    const back=edges[2*shown], wrist=outer;
    const coatScale=(wrist-back)/165;
    ctx.translate(back,921);
    ctx.transform(coatScale,0,.18*Math.sin(phase*Math.PI/30),4.55,0,0);
    ctx.drawImage(sleeve,-51,-23);
    ctx.restore();
  }
  function schedule(){
    if(!raf && view && !document.hidden)raf=requestAnimationFrame(render);
  }
  async function decode(id){
    const url=id<=last?'cinema/passing/'+String(id).padStart(3,'0')+'.webp?v=29':
      'cinema/angle/'+String(sequence[id-last-1][0]).padStart(2,'0')+'.webp';
    if(location.protocol==='file:' || !window.createImageBitmap){
      const image=new Image();
      image.src=url;
      await image.decode();
      return image;
    }
    if(!sources.has(id)){
      const response=await fetch(url,{cache:'force-cache'});
      if(!response.ok)throw new Error('프레임 로드 실패 '+url);
      sources.set(id,await response.blob());
    }
    return createImageBitmap(sources.get(id));
  }
  function pump(){
    while(queue.length && loading.size<4){
      const id=queue.shift();
      if(loading.has(id)||bitmaps.has(id)||failed.has(id))continue;
      loading.add(id);
      decode(id).then(img=>{
        if(wanted.has(id)){
          bitmaps.set(id,img);
          schedule();
        } else img.close?.();
      }).catch(error=>{failed.add(id);if(id===0)fallback();console.warn(error);})
        .finally(()=>{loading.delete(id);pump();});
    }
  }
  function request(order){
    wanted=new Set(order);
    for(const [id,img] of bitmaps)if(id!==shown&&!wanted.has(id)){
      img.close?.();
      bitmaps.delete(id);
    }
    queue=[...wanted];
    pump();
    // 디코딩이 밀려도 준비된 다음 프레임으로 거슬러 올라가지 않는다.
    const id=order[0];
    if(bitmaps.has(id))shown=id;
    else if(id>last){
      let gap=shown>last?Math.abs(shown-id):id-last;
      for(const n of bitmaps.keys()){
        const delta=Math.abs(n-id);
        if(n>last && delta<=gap){shown=n;gap=delta;}
      }
    }
    return bitmaps.get(shown)||poster;
  }
  function render(now){
    raf=0;
    const {p,w,h,edge,head,foot,compact,playing}=view;
    if(p>=.078 || document.hidden || !w || !h){lastTime=0;return;}
    const ratio=Math.min(window.devicePixelRatio||1,3360/w,2560/h,Math.sqrt(6500000/(w*h)));
    const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
    const resized=canvas.width!==pw||canvas.height!==ph;
    if(resized){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    ctx.imageSmoothingQuality='high';

    let step=0;
    while(step<steps && p>=sequence[step][1])step++;
    const walking=step===0 && playing;
    if(walking && street.naturalWidth && sleeve.naturalWidth && lastTime && now>lastTime){
      const dt=Math.min(.064,(now-lastTime)/1000);
      const frame=Math.floor(phase)%stride;
      if(shown===frame || failed.has(frame)){
        seconds+=dt;
        // 실시간으로 보폭을 조절하고 화면 밖에 있었던 시간은 건너뛴다.
        phase+=dt*(32.5+1.9*Math.sin(seconds*1.45)+1.25*Math.sin(seconds*2.17));
      }
    }
    lastTime=walking?now:0;
    const index=Math.floor(phase)%stride;
    const order=[step?last+step:index];
    if(!step)order.push(handAt(index));
    for(let i=1;i<=7;i++){
      if(!step)order.push(wrap(index+i),handAt(index+i));
      if(step+i<=steps && (p>0||i<=2))order.push(last+step+i);
      if(step>i && i<=3)order.push(last+step-i);
    }
    if(step && step<=7)order.push(index);

    const image=request(order);
    if(walking && street.naturalWidth && sleeve.naturalWidth && (shown>=0 || failed.has(index)))schedule();
    // 실제로 디코딩된 사진을 기준으로 구도와 영상 마스크를 함께 갱신한다.
    const [frame,,focus]=sequence[shown-last-1] || [0,0,1121];
    const iw=frame?1920:1672, ih=frame?1080:941;
    const scale=Math.max((w-2*edge)/iw,h*(1-(head+foot)/100)/ih);
    const sw=iw*scale, sh=ih*scale;
    const join=1-smooth(clamp((frame-1)/6));
    const tilt=smooth(clamp((frame-7)/9))*(1-smooth(clamp((frame-21)/9)));
    const x=w/2-(compact?focus/1920:.5)*sw;
    const y=h*(.5+(head-foot)/200)-sh*(.5+.015*join)
      +sh*(frame?join*headY[Math.floor(index/2)]/941:0)-tilt*sh*.13;
    const left=Math.min(edge,Math.max(w-edge-sw,x));
    const top=Math.min(h*head/100,Math.max(h*(1-foot/100)-sh,y));
    if(poster.naturalWidth || (image!==poster && (shown>last || (street.naturalWidth && sleeve.naturalWidth)))){
      if(shown<=last)drawWalk(shown<0?null:image,left,top,sw,sh);
      else ctx.drawImage(image,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    onProjection(frame,left,top,scale);
  }
  poster.addEventListener('load',schedule);
  return {
    update(state){
      view=state;
      if(state.p>0 && state.p<.078){
        cancelAnimationFrame(raf);
        render(performance.now());
      }else schedule();
    }
  };
}
