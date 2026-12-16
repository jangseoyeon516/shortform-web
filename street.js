// 한 번에 현재 프레임과 진행 방향 주변만 디코딩한다. 원본은 압축된 WebP로 유지한다.
function createStreetCanvas(canvas,poster,spot,redraw) {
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
            if(folder==='phone' && shown<0)redraw();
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
    return {select,has:i=>cache.has(i),index:()=>shown,failed:i=>failures.has(i)};
  }

  const wideCount=69, portraitCount=49, phoneCount=109;
  const street=sequence('wide',wideCount);
  const profile=sequence('portrait',portraitCount);
  const phone=sequence('phone',phoneCount);
  // 전경에서 측정한 주인공의 얼굴 중심. 4프레임 간격, 기준 크기 1672 × 941.
  const path=[[657,370],[659,368],[663,369],[671,374],[681,376],[690,371],
    [696,367],[699,369],[702,375],[705,376],[710,372],[715,370],[722,373],
    [729,375],[735,372],[739,368],[742,369],[745,373]];
  let state,raf=0,frame=0,lastTime=0,portraitStart=0;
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

    // 대기 중에는 서로 다른 두 구도를 번갈아 재생해 보행자가 제자리로 튀지 않게 한다.
    // 스크롤을 시작한 시점의 근접 컷이 있다면 그 프레임부터 이어 간다.
    const idle=p<.001;
    const walking=playing && frame<wideCount && p<.025;
    const running=playing && (idle || walking);
    if(running && lastTime && now>lastTime){
      const step=Math.min(1.6,(now-lastTime)*.024);
      const group=frame<wideCount?street:profile;
      const index=Math.floor(frame<wideCount?frame:frame-wideCount);
      if(group.has(index) || group.failed(index)){
        frame+=step;
        if(!idle) frame=Math.min(wideCount-.01,frame);
        if(frame>=wideCount+portraitCount) frame=0;
      }
    }
    lastTime=running?now:0;
    if(idle)portraitStart=Math.max(0,frame-wideCount);
    const portrait=frame>=wideCount || p>=.025;
    const n=Math.min(wideCount-1,Math.floor(frame));
    const t=clamp((p-.025)/.04);
    const j=Math.min(portraitCount-1,Math.round(mix(portraitStart,portraitCount-1,t)));
    const shot=street.select(frame>=wideCount?0:n,walking?6:0);
    const face=profile.select(j,portrait && hand<1?6:0);
    const k=Math.round((phoneCount-1)*clamp((p-.066)/.086));
    const close=phone.select(k,p>.046 && p<.154?5:0);

    const viewH=h*(1-(head+foot)/100),midY=h*(.5+(head-foot)/200);
    const viewW=w-2*edge;
    function cover(source,x,y,zoom){
      const width=source.naturalWidth||source.width, height=source.naturalHeight||source.height;
      const scale=Math.max(viewW/width,viewH/height)*zoom;
      const sw=width*scale,sh=height*scale;
      const left=Math.max(w-edge-sw,Math.min(edge,w/2-x*sw));
      const top=Math.max(midY+viewH/2-sh,Math.min(midY-viewH/2,midY-y*sh));
      ctx.drawImage(source,left,top,sw,sh);
      return [left,top,sw,sh];
    }
    const alpha=close?hand:0;
    if(alpha<1){
      if(portrait && face){
        const reach=smooth(p,.036,.066);
        const x=mix(compact?.587:.50,compact?.654:.63,reach);
        cover(face,x,mix(.5,.66,reach),1+reach*(compact?.04:.19));
        spot.style.opacity=0;
      } else if(shot || poster.naturalWidth){
        const pos=Math.max(0,street.index())/4;
        const i=Math.floor(pos);
        const [fx,fy]=path[i].map((a,k)=>mix(a,path[Math.min(i+1,path.length-1)][k],pos-i));
        const aim=smooth(p,.001,.025);
        const x=mix(compact?(fx+18)/1672:.5,(fx+28)/1672,aim);
        const y=mix(.55,(fy+70)/941,aim);
        const [left,top,sw,sh]=cover(shot||poster,x,y,1+aim*(compact?.07:.11));
        spot.style.setProperty('--x',(left+fx/1672*sw)+'px');
        spot.style.setProperty('--y',(top+(fy+45)/941*sh)+'px');
        spot.style.setProperty('--radius',sw*.22+'px');
      } else return;
    }
    if(alpha>0){
      ctx.globalAlpha=alpha;
      // 세로 화면에서는 자막이 손과 화면을 가리지 않도록 위쪽 여백을 확보한다.
      const lift=compact?smooth(p,.066,.081)*(1-smooth(p,.124,.135)):0;
      if(lift){
        const offset=h*.154*lift;
        const scale=Math.max(w/close.width,(h-offset)/close.height);
        const sw=close.width*scale;
        ctx.drawImage(close,0,0,close.width,6,(w-sw)/2,0,sw,offset+1);
        ctx.drawImage(close,(w-sw)/2,offset,sw,close.height*scale);
      } else {
        cover(close,.5,.5,1+smooth(p,.065,.095)*(compact?.012:.035));
      }
      ctx.globalAlpha=1;
    }
    canvas.style.opacity='1';
    if(running)requestPaint();
  }
  poster.addEventListener('load',requestPaint);
  return {
    hasPhone:()=>phone.index()>=0 || phone.has(0),
    update(view){state=view;requestPaint();}
  };
}
