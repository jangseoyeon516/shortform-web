// 유리병을 직교 투영한다. 앞·옆·뒷면과 윗면의 깊이를 공유해 90°에서도 두께가 유지된다.
function createNoctisRenderer(container, invalidate) {
  const output = container.querySelector('canvas');
  const display = output.getContext('2d');
  const canvas = document.createElement('canvas');
  canvas.width=900;
  canvas.height=1080;
  const ctx = canvas.getContext('2d');
  const images = Object.fromEntries(Array.from(container.querySelectorAll('img'), img => [img.dataset.view, img]));
  const {front, side, left, right, high} = images;
  const halfWidth = 339, halfDepth = 200, shoulder = -144, base = 500;
  const tau = 2*Math.PI;
  let lastPose, label;

  for (const img of Object.values(images)) {
    img.addEventListener('load', () => { lastPose = null; invalidate(); });
  }

  // 정면 사진은 기울어져 있으므로 한 번만 세워서 앞면 텍스처로 사용한다.
  function frontTexture() {
    if (label) return label;
    label = document.createElement('canvas');
    label.width = 690;
    label.height = 640;
    const c = label.getContext('2d');
    c.translate(372,125);
    c.rotate(-29*Math.PI/180);
    c.drawImage(front,-631,-759);
    return label;
  }

  function highlights(stops, x1, y1, x2, y2) {
    const g = ctx.createLinearGradient(x1,y1,x2,y2);
    for (const [t,color] of stops) g.addColorStop(t,color);
    ctx.fillStyle = g;
  }

  // 법선이 카메라를 향하는 면만 그린다. 면마다 가로축과 세로축을 투영해 사진의 글자를 보존한다.
  function face(name, half, depth, nx, nz, pitch, up) {
    if (nz <= .0001) return;
    const width = 2*half, height = base-shoulder;
    ctx.save();
    ctx.transform(nz,-nx*pitch,0,up,nx*depth,nz*depth*pitch+shoulder*up);
    const broad = half===halfWidth;
    if (name!=='front' && side.naturalWidth) {
      ctx.drawImage(side,349,509,366,904,-half-1,0,width+2,height);
    } else {
      ctx.drawImage(frontTexture(),-half-1,0,width+2,height);
    }

    // 모서리에는 양쪽 사선 컷의 유리 반사와 하이라이트가 이어진다.
    const edge = broad ? 21 : 14;
    if (left.naturalWidth && right.naturalWidth) {
      ctx.drawImage(left,122,595,24,625,-half,10,edge,height-30);
      ctx.drawImage(right,917,614,26,644,half-edge,10,edge,height-30);
    }
    const light = Math.pow(Math.max(0,.87*nz-.49*nx),16);
    ctx.fillStyle='rgba(53,32,17,'+(.035+.29*(1-nz)+.085*nx)+')';
    ctx.fillRect(-half,0,width,height);
    const center = -half*nx*1.65;
    highlights([[0,'#fff0'],[.42,'rgba(255,253,238,'+(.06+.21*light)+')'],[1,'#fff0']],
      center-half*.52,0,center+half*.50,height*.12);
    ctx.fillRect(-half,0,width,height);
    if (name==='back') {
      // 제품명이 없는 뒷면은 옆면의 유리 질감을 사용한다.
      highlights([[0,'#51351c33'],[.18,'#fff5d94d'],[.68,'#fffaf120'],[1,'#492e1533']],-half,0,half,0);
      ctx.fillRect(-half,0,width,height);
    }
    ctx.restore();
  }

  function draw(turn, elevation, size) {
    if (!front.naturalWidth || !side.naturalWidth) return;
    // 작은 병을 화면에 직접 축소하면 얇은 라벨이 깜빡이므로 표시 배율에 맞춰 먼저 샘플링한다.
    const pixels=Math.min(900, Math.ceil(size*devicePixelRatio/50)*50);
    const pose = turn+':'+elevation+':'+pixels;
    if (pose===lastPose) return;
    lastPose=pose;
    const s=Math.sin(turn*tau), c=Math.cos(turn*tau);
    const pitch=Math.sin(elevation), up=Math.cos(elevation);
    const back=(Math.abs(s)*halfWidth+Math.abs(c)*halfDepth)*pitch;

    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const scale=canvas.height/1200;
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2-back*scale*.5);
    ctx.imageSmoothingEnabled=true;

    // 모서리를 둥글게 깎은 유리병의 실루엣. 윗면과 바닥의 외곽선을 따라 클리핑한다.
    const w=Math.abs(c)*halfWidth, d=Math.abs(s)*halfDepth;
    const extent=w+d-25*(Math.abs(c)+Math.abs(s)-1);
    const corner=(s*c>=0 ? 1 : -1)*(w-d);
    const upper=shoulder*up, lower=base*up;
    // 접선 방향으로 보이는 모서리에서 가려지는 면은 실루엣에 포함하지 않는다.
    const dx=Math.abs(s*c>=0 ? c : s), dz=Math.abs(s*c>=0 ? s : c);
    const offset=x=>back-pitch*Math.max(0,(corner-x)*dz/Math.max(dx,1e-6),(x-corner)*dx/Math.max(dz,1e-6));
    const r=36;
    const path=new Path2D();
    path.moveTo(-extent,upper+60);
    path.quadraticCurveTo(-extent,upper-offset(extent-r),-extent+r,upper-offset(extent-r));
    if(Math.abs(corner)<extent-r) path.lineTo(-corner,upper-back);
    path.lineTo(extent-r,upper-offset(-extent+r));
    path.quadraticCurveTo(extent,upper-offset(-extent+r),extent,upper+60);
    path.lineTo(extent,lower+offset(extent-r)-r);
    path.quadraticCurveTo(extent,lower+offset(extent-r),extent-r,lower+offset(extent-r));
    if(Math.abs(corner)<extent-r) path.lineTo(corner,lower+back);
    path.lineTo(-extent+r,lower+offset(-extent+r));
    path.quadraticCurveTo(-extent,lower+offset(-extent+r),-extent,lower+offset(-extent+r)-r);
    path.closePath();
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle='#ccb399';
    ctx.fill(path);
    ctx.save();
    ctx.transform(c,s*pitch,-s,c*pitch,0,shoulder*up);
    if (high.naturalWidth) {
      ctx.drawImage(high,95,498,876,386,-halfWidth,-halfDepth,2*halfWidth,2*halfDepth);
    }
    ctx.restore();

    face('front',halfWidth,halfDepth,-s,c,pitch,up);
    face('back',halfWidth,halfDepth,s,-c,pitch,up);
    face('right',halfDepth,halfWidth,c,s,pitch,up);
    face('left',halfDepth,halfWidth,-c,-s,pitch,up);
    const bevel=Math.min(1,Math.abs(s*c)*5);
    if (bevel>0) {
      ctx.globalAlpha=bevel;
      highlights([[0,'#fdf5e900'],[.21,'#26190c30'],[.35,'#fffdecb0'],[.54,'#eadac889'],[.66,'#52311c73'],[.83,'#fff8ebb0'],[1,'#fff0']],corner-22,0,corner+22,0);
      ctx.fillRect(corner-22,upper+back-6,44,lower-upper+8);
      ctx.globalAlpha=1;
    }
    ctx.strokeStyle='#fff5df99';
    ctx.lineWidth=4;
    ctx.stroke(path);
    ctx.restore();

    // 검은 뚜껑은 축대칭이다. 스튜디오 광원은 고정하고 카메라 높이에 따라 밑단 곡률을 바꾼다.
    const capR=201;
    const bottom=shoulder*up+4;
    const top=-500*up;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0,bottom,capR,capR*pitch,0,0,Math.PI);
    ctx.lineTo(-capR,top);
    ctx.lineTo(capR,top);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(side,343,61,380,439,-capR,top,2*capR,bottom-top+capR*pitch+4);
    ctx.restore();

    if (output.width!==pixels) {
      output.width=pixels;
      output.height=pixels*1.2;
    }
    display.globalCompositeOperation='copy';
    display.imageSmoothingQuality='high';
    display.drawImage(canvas,0,0,output.width,output.height);
  }
  return draw;
}
