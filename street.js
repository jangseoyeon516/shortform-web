// 한 번에 현재 프레임과 진행 방향 주변만 디코딩한다. 원본은 압축된 WebP로 유지한다.
function createStreetCanvas(canvas,poster,onEnd) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(p,a,b)=>{const t=clamp((p-a)/(b-a)); return t*t*(3-2*t);};
  function sequence(folder,count) {
    const cache=new Map();
    const loading=new Set();
    const failures=new Set();
    const sources=new Map();
    let queue=[],desired=new Set(),lastIndex=0,shown=-1,direction=1;
    async function read(i){
      const url='cinema/'+folder+'/'+String(i).padStart(3,'0')+'.webp';
      if(location.protocol==='file:' || !window.createImageBitmap){
        const img=new Image();
        img.src=url;
        await img.decode();
        return img;
      }
      if(!sources.has(i)){
        const response=await fetch(url,{cache:'force-cache'});
        if(!response.ok) throw new Error('프레임 로드 실패 '+url);
        sources.set(i,await response.blob());
      }
      return createImageBitmap(sources.get(i));
    }
    function pump(){
      while(loading.size<3 && queue.length){
        const i=queue.shift();
        if(loading.has(i)||cache.has(i)||failures.has(i))continue;
        loading.add(i);
        read(i).then(img=>{
          if(desired.has(i)){
            cache.set(i,img);
            if(i===lastIndex || shown<0 || Math.abs(i-lastIndex)<Math.abs(shown-lastIndex)) requestPaint();
          } else img.close?.();
        }).catch(error=>{ failures.add(i); console.warn(error); })
          .finally(()=>{loading.delete(i);pump();});
      }
    }
    function select(index,advance){
      if(index!==lastIndex) direction=index<lastIndex?-1:1;
      lastIndex=index;
      const order=[index];
      for(let j=1;j<=advance;j++){
        const n=index+direction*j;
        if(n>=0&&n<count)order.push(n);
        if(j<=2 && index-direction*j>=0 && index-direction*j<count)order.push(index-direction*j);
      }
      desired=new Set(order);
      if(cache.has(index))shown=index;
      else for(const i of cache.keys()){
        if(shown<0 || Math.abs(i-index)<Math.abs(shown-index)) shown=i;
      }
      for(const [n,img] of cache)if(n!==shown&&!desired.has(n)){
        img.close?.();
        cache.delete(n);
      }
      queue=order;
      pump();
      return cache.get(shown);
    }
    return {select,has:i=>cache.has(i),failed:i=>failures.has(i)};
  }

  const portraitCount=49, phoneCount=77;
  const profile=sequence('portrait',portraitCount);
  const phone=sequence('phone',phoneCount);
  let state,raf=0,frame=0,lastTime=0,ended=false;
  function requestPaint(){
    if(!raf && state && !document.hidden)raf=requestAnimationFrame(paint);
  }
  function paint(now){
    raf=0;
    const {p,w,h,edge,head,foot,compact,hand,playing}=state;
    if(p>=.18 || document.hidden || !w || !h){lastTime=0;return;}
    const ratio=Math.min(window.devicePixelRatio||1,2560/w,2048/h);
    const pixelsW=Math.round(w*ratio),pixelsH=Math.round(h*ratio);
    if(canvas.width!==pixelsW || canvas.height!==pixelsH){
      canvas.width=pixelsW;
      canvas.height=pixelsH;
    }
    ctx.imageSmoothingQuality='high';
    ctx.setTransform(pixelsW/w,0,0,pixelsH/h,0,0);

    // 한 번 자연스럽게 걷고 정지한다. 남은 동작은 스크롤 진행률에 따라 왕복한다.
    const running=playing && p<.001 && !ended;
    if(running && lastTime && now>lastTime){
      const index=Math.floor(frame);
      if(profile.has(index)||profile.failed(index)){
        frame=Math.min(30,frame+Math.min(1.6,(now-lastTime)*.016));
        if(frame>=30){
          ended=true;
          onEnd();
        }
      }
    }
    lastTime=running?now:0;
    const t=smooth(p,0,.063);
    const j=Math.round(mix(frame,portraitCount-1,t));
    const face=profile.select(j,hand<1?5:0);
    const k=Math.round((phoneCount-1)*clamp((p-.066)/.0605));
    const close=phone.select(k,p>.046 && p<.129?5:0);
    const viewH=h*(1-(head+foot)/100),midY=h*(.5+(head-foot)/200);
    const viewW=w-2*edge;
    function cover(source,x,y,zoom){
      const width=source.naturalWidth||source.width, height=source.naturalHeight||source.height;
      const scale=Math.max(viewW/width,viewH/height)*zoom;
      const sw=width*scale,sh=height*scale;
      const left=Math.max(w-edge-sw,Math.min(edge,w/2-x*sw));
      const top=Math.max(midY+viewH/2-sh,Math.min(midY-viewH/2,midY-y*sh));
      ctx.drawImage(source,left,top,sw,sh);
    }
    // 초점이 맞은 지점에서 원형 마스크를 열어 다음 구도로 이어 간다.
    function aperture(x,y,t){
      if(t>=1)return;
      const radius=Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
      ctx.beginPath();
      ctx.arc(x,y,Math.max(.01,t*radius),0,Math.PI*2);
      ctx.clip();
    }
    const alpha=close?hand:0;
    if(alpha<1){
      if(!face && !poster.naturalWidth)return;
      const reach=smooth(p,.018,.067);
      const x=compact ? .573+.032*smooth(p,0,.023)+.098*reach : mix(.50,.64,reach);
      cover(face||poster,x,mix(.5,.695,reach),1+reach*(compact?.065:.29));
    }
    if(alpha>0){
      ctx.save();
      aperture(w*(compact?.68:.58),h*.645,alpha);
      // 세로 화면에서는 자막이 손과 화면을 가리지 않도록 위쪽 여백을 확보한다.
      const lift=compact?smooth(p,.066,.081):0;
      if(lift){
        const offset=h*.154*lift;
        const scale=Math.max(w/close.width,(h-offset)/close.height);
        const sw=close.width*scale;
        ctx.drawImage(close,0,0,close.width,6,(w-sw)/2,0,sw,offset+1);
        ctx.drawImage(close,(w-sw)/2,offset,sw,close.height*scale);
      } else {
        cover(close,.5,.5,1+smooth(p,.065,.095)*(compact?.012:.035));
      }
      ctx.restore();
    }
    canvas.style.opacity='1';
    if(running)requestPaint();
  }
  poster.addEventListener('load',requestPaint);
  return {
    ended:()=>ended,
    replay(){frame=0;ended=false;lastTime=0;requestPaint();},
    update(view){state=view;requestPaint();}
  };
}
