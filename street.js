// 첫걸음과 어깨 너머로 이동하는 장면을 한 캔버스와 한 좌표계에서 그린다.
function createStreetCanvas(canvas,poster,onProjection) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // 옆모습의 마지막 컷은 회전 영상의 시작점이다. 첫 진입 시에만 정방향으로 재생한다.
  const last=11, steps=48, walkDuration=1000;
  const sources=new Map(),bitmaps=new Map(),loading=new Set(),failed=new Set();
  let queue=[],wanted=new Set(),raf=0,view,lastTime=0,elapsed=0;
  let shown=-1;
  function walkFrame(){
    const u=elapsed/walkDuration;
    return Math.round(last*u*(1.42-.42*u));
  }
  function schedule(){
    if(!raf && view && !document.hidden)raf=requestAnimationFrame(render);
  }
  async function decode(id){
    const url=id===last+steps?'cinema/shoulder.webp':id<=last?'cinema/focus/'+String(id).padStart(3,'0')+'.webp?v=21':
      'cinema/orbit/'+String(id-last).padStart(3,'0')+'.webp?v=24';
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
      }).catch(error=>{failed.add(id);console.warn(error);})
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
    if(p>=.046 || document.hidden || !w || !h){lastTime=0;return;}
    const ratio=Math.min(window.devicePixelRatio||1,2304/w,2048/h);
    const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    ctx.imageSmoothingQuality='high';

    const live=p<=.0001;
    // 로딩 직후 스크롤해도 현재 걸음에서 이어지고 위로 돌아와도 되감지 않는다.
    elapsed=Math.max(elapsed,walkDuration*smooth(clamp(p/.008)));
    const walking=playing && elapsed<walkDuration;
    // 첫 로딩이 늦어져도 준비 전인 걸음 프레임을 건너뛰지 않는다.
    const ready=shown===walkFrame() || failed.has(walkFrame());
    if(walking && ready && lastTime && now>lastTime){
      elapsed=Math.min(walkDuration,elapsed+Math.min(now-lastTime,60));
    }
    lastTime=walking?now:0;
    const orbit=clamp((p-.008)/.035);
    const t=mix(orbit,smooth(orbit),.38);
    const step=Math.round(steps*t);
    // 걸음이 잦아들 때 11번 컷에 머물고, 이후의 시점은 스크롤만 제어한다.
    const index=walkFrame();
    const order=[step?last+step:index];
    for(let i=1;i<=7;i++){
      if(!step && index+i<=last)order.push(index+i);
      if(step+i<=steps && (!live||i<=2))order.push(last+step+i);
      if(step>=i)order.push(last+step-i);
    }
    const image=request(order);
    // 귀 뒤를 지나는 동안에만 카메라가 가까워지고, 회전이 끝나면 어깨 너머 구도에 안착한다.
    const arc=Math.sin(t*Math.PI)**2;
    const scale=Math.max((w-2*edge)/1672,h*(1-(head+foot)/100)/941)*(1+arc*(compact?.045:.16));
    const sw=1672*scale,sh=941*scale;
    const endX=w*(compact?.695:.67)-1124*scale;
    const endY=h*.65-614*scale;
    const startX=w/2-(compact?.584:.5)*sw;
    const pan=compact?smooth(clamp(t/.43))*(1-smooth(clamp((t-.5)/.45))):arc;
    const x=mix(startX,endX,smooth(t))+sw*pan*(compact?.17:.068);
    const y=mix(h*(.5+(head-foot)/200)-.515*sh,endY,smooth(t))+sh*arc*.055;
    const left=Math.min(edge,Math.max(w-edge-sw,x));
    const top=Math.min(h*head/100,Math.max(h*(1-foot/100)-sh,y));
    if(image!==poster||poster.naturalWidth){
      ctx.drawImage(image,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    if(p<.043)onProjection(shown-last,left,top,scale);
    if(walking && elapsed<walkDuration)schedule();
  }
  poster.addEventListener('load',schedule);
  return {update(state){view=state;
    if(state.p>0 && state.p<.046){
      cancelAnimationFrame(raf);
      render(performance.now());
    }else schedule();}};
}
