// 인물 루프와 어깨 너머로 이동하는 장면을 한 캔버스와 한 좌표계에서 그린다.
function createStreetCanvas(canvas,poster,onProjection) {
  const lens=canvas.parentElement.querySelector('.lens-focus');
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  const first=11, last=32, steps=48;
  const loopIndex=n=>last-Math.abs(n%(2*last)-last);
  // 타임라인 0..32는 인물 원본이다. 회전 구간은 11번 원본에서 시작한다.
  const sources=new Map(),bitmaps=new Map(),loading=new Set(),failed=new Set();
  let queue=[],wanted=new Set(),raf=0,view,lastTime=0,phase=first;
  let leaving=false,departure=first,shown=-1;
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
    if(live){
      if(leaving)phase=departure;
      leaving=false;
      if(playing && lastTime && now>lastTime)phase=(phase+Math.min(1.5,(now-lastTime)*.022))%(2*last);
    } else if(!leaving){
      departure=shown>=0 && shown<=last?shown:first;
      leaving=true;
    }
    lastTime=live&&playing?now:0;
    const orbit=clamp((p-.008)/.035);
    const t=mix(orbit,smooth(orbit),.38);
    const step=Math.round(steps*t);
    const index=live?Math.round(loopIndex(phase)):Math.round(mix(departure,first,smooth(clamp(p/.008))));
    const order=[step?last+step:index];
    for(let i=1;i<=7;i++){
      if(!step){
        if(live)order.push(Math.round(loopIndex(phase+i)));
        else order.push(index+Math.sign(first-index)*Math.min(i,Math.abs(first-index)));
      }
      if(step+i<=steps && (!live||i<=2))order.push(last+step+i);
      if(step>=i)order.push(step===i?first:last+step-i);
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
    // 선명한 영역은 옆얼굴에서 귀 뒤를 지나 휴대폰 유리로 이동한다.
    const pull=smooth(clamp((t-.58)/.42));
    const earX=.343+.078*smooth(clamp((t-.24)/.3));
    const earY=.378-.05*smooth(clamp((t-.36)/.48));
    const focusX=left+sw*mix(earX,.673,pull);
    const focusY=top+sh*mix(earY,.652,pull);
    const strength=smooth(clamp(t*4))*(1-.52*smooth(clamp((t-.81)/.19)));
    lens.style.opacity=strength;
    if(strength>0){
      const radius=Math.min(w*.26,h*.16)*(1-pull*.94);
      lens.style.maskImage='radial-gradient(circle at '+focusX+'px '+focusY+'px, transparent '+radius+'px, black '+(radius*2.4)+'px)';
    }
    if(image!==poster||poster.naturalWidth){
      ctx.drawImage(image,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    if(p<.043)onProjection(shown-last,left,top,scale,pull);
    if(live&&playing)schedule();
  }
  poster.addEventListener('load',schedule);
  return {update(state){view=state;
    if(state.p>0 && state.p<.046){
      cancelAnimationFrame(raf);
      render(performance.now());
    }else schedule();}};
}
