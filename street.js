// 첫걸음과 어깨 너머로 이동하는 장면을 한 캔버스와 한 좌표계에서 그린다.
function createStreetCanvas(canvas,poster,onProjection) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // 60개 보행 프레임과 배경은 서로 다른 시간으로 진행한다.
  const stride=60, last=stride-1, steps=48;
  const street=new Image();
  street.src='cinema/passing/street.webp?v=29';
  street.addEventListener('load',schedule);
  // 보행 주기의 머리 높이(941px 기준). 회전 첫 컷을 지금 보이는 높이에서 시작한다.
  const headY=[24,24,20,17,11,7,4,2,1,0,0,-2,-4,-6,-10,-12,-14,-17,-19,-19,-18,-15,-11,-6,1,8,12,17,21,24];
  const sources=new Map(),bitmaps=new Map(),loading=new Set(),failed=new Set();
  let queue=[],wanted=new Set(),raf=0,view,lastTime=0,phase=0,seconds=0;
  let shown=-1;
  const wrap=n=>(n+stride)%stride;
  function handAt(frame){
    const delay=3.4*Math.sin(.94*seconds)+2.7*Math.sin(1.67*seconds);
    return wrap(frame+Math.round(delay));
  }
  function drawWalk(image,left,top,sw,sh){
    if(!image || !street.naturalWidth){
      if(poster.naturalWidth)ctx.drawImage(poster,left,top,sw,sh);
      return;
    }
    ctx.save();
    ctx.translate(left,top);
    ctx.scale(sw/1672,sh/941);
    ctx.save();
    ctx.scale(1672/1536,941/864);
    // 카메라와 같은 방향으로 걷는 인물 뒤로 유리창과 나무가 계속 지나간다.
    const distance=seconds*329+17*Math.sin(seconds*.85)+420;
    const offset=distance%street.naturalWidth;
    const span=Math.min(1536,street.naturalWidth-offset);
    ctx.drawImage(street,offset,0,span,864,0,0,span,864);
    if(span<1536)ctx.drawImage(street,0,0,1537-span,864,span-1,0,1537-span,864);

    ctx.restore();

    // 실제 걸음의 상하 움직임에 카메라의 작은 추적 오차만 더한다.
    const settle=1-smooth(clamp(view.p/.008));
    const x=(18*Math.sin(seconds*.79)+9*Math.sin(seconds*1.38))*settle;
    const y=4.5*Math.sin(seconds*1.3)+3.4*Math.sin(phase*Math.PI/7.5);
    ctx.translate(668+x,422+y);
    const zoom=1+.006*Math.sin(seconds*.68)*settle;
    ctx.scale(zoom,zoom);
    ctx.translate(-668,-422);

    // 원본 1672×941 좌표를 유지하고, 텍스처 각 부분을 캔버스에 한 번만 그린다.
    ctx.drawImage(image,0,0,896,992,64,0,896,992);
    const cycle=Math.floor(phase/stride);
    const early=shown>=6 && shown<=14, late=shown>=43 && shown<=51;
    const blink=early ? cycle%7===1 || cycle%7===6 : cycle%7===3;
    if((early||late) && blink)ctx.drawImage(image,896,500,200,190,674,228,200,190);

    const hand=bitmaps.get(handAt(shown)) || image;
    ctx.translate(846,900);
    ctx.rotate(-.025*Math.sin(seconds*1.07)-.016*Math.sin(seconds*1.69));
    ctx.drawImage(hand,896,0,544,480,752-846,512-900,544,480);
    ctx.restore();
  }
  function schedule(){
    if(!raf && view && !document.hidden)raf=requestAnimationFrame(render);
  }
  async function decode(id){
    const url=id===last+steps?'cinema/shoulder.webp':id<=last?'cinema/passing/'+String(id).padStart(3,'0')+'.webp?v=29':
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
    const ratio=Math.min(window.devicePixelRatio||1,3360/w,2560/h,Math.sqrt(6500000/(w*h)));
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
      if(step>i)order.push(last+step-i);
    }
    if(step && step<=7)order.push(index);

    const image=request(order);
    if(walking)schedule();
    // 귀 뒤를 지나는 동안에만 카메라가 가까워지고, 회전이 끝나면 어깨 너머 구도에 안착한다.
    const arc=Math.sin(t*Math.PI)**2;
    const join=shown>last ? 1-smooth(clamp(t/.18)) : 0;
    const scale=Math.max((w-2*edge)/1672,h*(1-(head+foot)/100)/941)*(1+arc*(compact?.045:.16));
    const sw=1672*scale,sh=941*scale;
    const endX=w*(compact?.695:.67)-1124*scale;
    const endY=h*.65-614*scale;
    const startX=w/2-(compact?.584:.5)*sw;
    const pan=compact?smooth(clamp(t/.43))*(1-smooth(clamp((t-.5)/.45))):arc;
    const x=mix(startX,endX,smooth(t))+sw*pan*(compact?.17:.068);
    const y=mix(h*(.5+(head-foot)/200)-.515*sh,endY,smooth(t))+sh*(arc*.055+join*headY[Math.floor(index/2)]/941);
    const left=Math.min(edge,Math.max(w-edge-sw,x));
    const top=Math.min(h*head/100,Math.max(h*(1-foot/100)-sh,y));
    if(poster.naturalWidth || (image!==poster && (shown>last || street.naturalWidth))){
      if(shown<=last)drawWalk(shown<0?null:image,left,top,sw,sh);
      else ctx.drawImage(image,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    onProjection(shown-last,left,top,scale);
  }
  poster.addEventListener('load',schedule);
  return {
    update(state){
      view=state;
      if(state.p>0 && state.p<.043){
        cancelAnimationFrame(raf);
        render(performance.now());
      }else schedule();
    }
  };
}
