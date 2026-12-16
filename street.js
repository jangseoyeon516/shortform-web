// 첫걸음과 어깨 너머로 이동하는 장면을 한 캔버스와 한 좌표계에서 그린다.
function createStreetCanvas(canvas,poster,onProjection) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // 첫 컷은 보폭과 손 위치를 맞춘 정방향 30프레임이다. 회전은 기존 스크롤 간격을 쓴다.
  const stride=30, last=stride-1, steps=48, fps=17;
  // 보행 주기의 머리 높이(864px 기준). 회전 첫 컷을 지금 보이는 높이에서 시작한다.
  const headY=[-2,-3,-5,-8,-13,-18,-20,-21,-21,-22,-23,-23,-25,-28,-30,-33,-33,-33,-36,-35,-34,-31,-28,-21,-17,-14,-12,-8,-4,-2];
  const sources=new Map(),bitmaps=new Map(),loading=new Set(),failed=new Set();
  let queue=[],wanted=new Set(),raf=0,view,lastTime=0,phase=0;
  let shown=-1,paintedView;
  function schedule(){
    if(!raf && view && !document.hidden)raf=requestAnimationFrame(render);
  }
  async function decode(id){
    const url=id===last+steps?'cinema/shoulder.webp':id<=last?'cinema/stride/'+String(id).padStart(3,'0')+'.webp?v=27':
      'cinema/orbit/'+String(id-last).padStart(3,'0')+'.webp?v=27b';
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
    if(p>=.043 || document.hidden || !w || !h){lastTime=0;return;}
    const ratio=Math.min(window.devicePixelRatio||1,2304/w,2048/h);
    const pw=Math.round(w*ratio),ph=Math.round(h*ratio);
    const resized=canvas.width!==pw||canvas.height!==ph;
    if(resized){canvas.width=pw;canvas.height=ph;}
    ctx.setTransform(pw/w,0,0,ph/h,0,0);
    ctx.imageSmoothingQuality='high';

    const orbit=clamp((p-.008)/.035);
    const t=mix(orbit,smooth(orbit),.38);
    const step=Math.round(steps*t);
    const walking=step===0 && playing;
    if(walking && lastTime && now>lastTime){
      const id=Math.floor(phase);
      if(shown===id || failed.has(id)){
        // 다음 프레임을 기다리는 동안 쌓인 시간을 한꺼번에 뛰어넘지 않는다.
        phase=(phase+Math.min(1,(now-lastTime)*fps/1000))%stride;
      }
    }
    lastTime=walking?now:0;
    const index=Math.floor(phase);
    const order=[step?last+step:index];
    for(let i=1;i<=7;i++){
      if(!step)order.push((index+i)%stride);
      if(step+i<=steps && (p>0||i<=2))order.push(last+step+i);
      if(step>i)order.push(last+step-i);
    }
    if(step && step<=7)order.push(index);
    const previous=shown;
    const image=request(order);
    if(walking)schedule();
    if(!p && previous===shown && shown>=0 && !resized && view===paintedView)return;
    paintedView=view;
    // 귀 뒤를 지나는 동안에만 카메라가 가까워지고, 회전이 끝나면 어깨 너머 구도에 안착한다.
    const arc=Math.sin(t*Math.PI)**2;
    const join=shown>last ? 1-smooth(clamp(t/.18)) : 0;
    const scale=Math.max((w-2*edge)/1672,h*(1-(head+foot)/100)/941)*(1+arc*(compact?.045:.16)+.035*join);
    const sw=1672*scale,sh=941*scale;
    const endX=w*(compact?.695:.67)-1124*scale;
    const endY=h*.65-614*scale;
    const startX=w/2-(compact?.584:.5)*sw;
    const pan=compact?smooth(clamp(t/.43))*(1-smooth(clamp((t-.5)/.45))):arc;
    const x=mix(startX,endX,smooth(t))+sw*pan*(compact?.17:.068);
    const y=mix(h*(.5+(head-foot)/200)-.515*sh,endY,smooth(t))+sh*(arc*.055+join*headY[index]/864);
    const left=Math.min(edge,Math.max(w-edge-sw,x));
    const top=Math.min(h*head/100,Math.max(h*(1-foot/100)-sh,y));
    if(image!==poster||poster.naturalWidth){
      ctx.drawImage(image,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    onProjection(shown-last,left,top,scale);
  }
  poster.addEventListener('load',schedule);
  return {update(state){view=state;
    if(state.p>0 && state.p<.043){
      cancelAnimationFrame(raf);
      render(performance.now());
    }else schedule();}};
}
