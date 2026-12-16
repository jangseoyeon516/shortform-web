// 한 번에 현재 프레임과 진행 방향 주변만 디코딩한다. 원본은 압축된 WebP로 유지한다.
function createStreetCanvas(canvas,poster) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(p,a,b)=>{const t=clamp((p-a)/(b-a)); return t*t*(3-2*t);};
  function sequence(folder,count) {
    const cache=new Map();
    const loading=new Set();
    const failures=new Set();
    const sources=new Map();
    let queue=[],desired=new Set(),lastIndex=0,shown=-1;
    async function read(i){
      const sourceIndex=Math.abs((i+11)%count-count/2);
      const url='cinema/'+folder+'/'+String(32-sourceIndex).padStart(3,'0')+'.webp?v=21';
      if(location.protocol==='file:' || !window.createImageBitmap){
        const img=new Image();
        img.src=url;
        await img.decode();
        return img;
      }
      if(!sources.has(sourceIndex)){
        const response=await fetch(url,{cache:'force-cache'});
        if(!response.ok) throw new Error('프레임 로드 실패 '+url);
        sources.set(sourceIndex,await response.blob());
      }
      return createImageBitmap(sources.get(sourceIndex));
    }
    const gap=(a,b)=>Math.min(Math.abs(a-b),count-Math.abs(a-b));
    function pump(){
      while(loading.size<3 && queue.length){
        const i=queue.shift();
        if(loading.has(i)||cache.has(i)||failures.has(i))continue;
        loading.add(i);
        read(i).then(img=>{
          if(desired.has(i)){
            cache.set(i,img);
            if(i===lastIndex || shown<0 || gap(i,lastIndex)<gap(shown,lastIndex)) requestPaint();
          } else img.close?.();
        }).catch(error=>{ failures.add(i); console.warn(error); })
          .finally(()=>{loading.delete(i);pump();});
      }
    }
    function select(index,advance){
      lastIndex=index;
      const order=[index];
      for(let j=1;j<=advance;j++){
        order.push((index+j)%count);
        if(j<=2)order.push((count+index-j)%count);
      }
      desired=new Set(order);
      if(cache.has(index))shown=index;
      else for(const i of cache.keys()){
        if(shown<0 || gap(i,index)<gap(shown,index)) shown=i;
      }
      for(const [n,img] of cache)if(n!==shown&&!desired.has(n)){
        img.close?.();
        cache.delete(n);
      }
      queue=order;
      pump();
      return cache.get(shown);
    }
    return {select,get:i=>cache.get(i),failed:i=>failures.has(i)};
  }

  // 원본 프레임을 순방향과 역방향으로 한 번씩 그린다. 두 프레임을 겹치지 않는다.
  const count=64;
  const profile=sequence('focus',count);
  let state,raf=0,frame=0,lastTime=0;
  function requestPaint(){
    if(!raf && state && !document.hidden)raf=requestAnimationFrame(paint);
  }
  function paint(now){
    raf=0;
    const {p,w,h,edge,head,foot,compact,playing}=state;
    if(p>=.048 || document.hidden || !w || !h){lastTime=0;return;}
    const ratio=Math.min(window.devicePixelRatio||1,2304/w,2048/h);
    const pixelsW=Math.round(w*ratio),pixelsH=Math.round(h*ratio);
    if(canvas.width!==pixelsW || canvas.height!==pixelsH){
      canvas.width=pixelsW;
      canvas.height=pixelsH;
    }
    ctx.imageSmoothingQuality='high';
    ctx.setTransform(pixelsW/w,0,0,pixelsH/h,0,0);

    // 동작은 시간에 맞춰 이어지고, 스크롤은 카메라 거리만 바꾼다.
    const index=Math.floor(frame);
    if(playing && lastTime && now>lastTime && (profile.get(index)||profile.failed(index))){
      frame=(frame+Math.min(1.75,(now-lastTime)*.022))%count;
    }
    lastTime=playing?now:0;
    const n=Math.floor(frame);
    const face=profile.select(n,playing?7:1);

    // 첫 구도를 유지하면서 열린 테두리만 채운다. 휴대폰을 향한 추가 확대는 하지 않는다.
    const orbit=smooth(p,0,.024);
    const scale=Math.max((w-2*edge)/1536,h*(1-(head+foot)/100)/864);
    const sw=1536*scale,sh=864*scale;
    const midY=h*(.5+(head-foot)/200);
    const x=compact?mix(.584,.548,orbit):.5-.012*orbit;
    const left=Math.min(edge,Math.max(w-edge-sw,w/2-x*sw));
    const top=Math.min(h*head/100,Math.max(h*(1-foot/100)-sh,midY-.515*sh));
    if(face||poster.naturalWidth){
      ctx.drawImage(face||poster,left,top,sw,sh);
      canvas.style.opacity='1';
    }
    if(playing)requestPaint();
  }
  poster.addEventListener('load',requestPaint);
  return {update(view){state=view;requestPaint();}};
}
