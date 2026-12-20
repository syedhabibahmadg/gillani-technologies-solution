/* An orthographic view of three independent, bevelled glass plates.
   The model uses a Y-up world. No 3D library, video, or image sequence is loaded. */
(() => {
  'use strict';
  const host = document.querySelector('.model');
  const canvas = host?.querySelector('canvas');
  const g = canvas?.getContext('2d');
  if (!g || !window.Path2D || !window.ResizeObserver) return;

  const PI = Math.PI, {cos,sin,abs} = Math;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 760, height = 660, cx = width / 2, cy = 314;
  const defaultAngle = 0.74;
  let angle = defaultAngle, current = angle, hover = 0, clock = 0, play = !motion.matches;
  let visible = true, last = 0, frame = 0, spin = 0, drag, dark, scale, a, b, k, v;
  const pause = host.querySelector('[data-motion]');
  const rotate = host.querySelector('[data-turn]');
  const mark = new Path2D('M24 0 46.5 12.6 37 18 24 10.8 10.5 18.4v15.3L24 41.3l13.5-7.6v-5.3L24 36l-9.2-5.2L47 12.7v26.4L24 52 1 39.1V12.9z M14.8 21 24 15.9 31.1 19.9 14.8 29.1z');

  function ramp(gradient, stops) {
    for (let i=0;i<stops.length;i++) {
      const s=stops[i];
      if (Array.isArray(s)) gradient.addColorStop(s[0],s[1]);
      else gradient.addColorStop(i/(stops.length-1),s);
    }
    return gradient;
  }
  function linear(x,y,x2,y2,...colors) {
    return ramp(g.createLinearGradient(x,y,x2,y2),colors);
  }
  function haze(x,y,rx,ry,col,end=col.slice(0,7)+'00') {
    g.save();
    g.translate(x,y);
    g.scale(rx,ry);
    const light = g.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,col);
    light.addColorStop(1,end);
    g.fillStyle = light;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function shape(vertices,fill,edge,w=1,close=true) {
    g.beginPath();
    for (const [x,y] of vertices) g.lineTo(x,y);
    if (close) g.closePath();
    if (fill) {g.fillStyle=fill;g.fill()}
    if (edge) {g.lineWidth=w;g.strokeStyle=edge;g.stroke()}
  }
  function trace(points,color,w=1) {shape(points,null,color,w,false)}
  function spark(x,y,r,color) {
    haze(x,y,r*6,r*6,color);
    g.fillStyle=dark?'#f0fdff':'#4979ff';
    g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();
  }
  function project(x,y,z) {
    return [cx+a*x-b*z, cy+(b*x+a*z)*k-y*v];
  }
  function atPlane(y) { g.transform(a,b*k,-b,a*k,cx,cy-y*v) }
  function contour(radius,y,bevel=19) {
    const vertices=[];
    for(let side=0;side<4;side++){
      const x=(side===0||side===3?1:-1)*(radius-bevel);
      const z=(side<2?1:-1)*(radius-bevel);
      for(let j=0;j<=10;j++){
        const t=(side+j/10)*PI/2;
        vertices.push(project(x+bevel*cos(t),y,z+bevel*sin(t)));
      }
    }
    return vertices;
  }
  // Camera-facing arc of the rounded slab, from the left tangent to the right.
  function edge(pts) {
    const first=pts.reduce((i,p,j)=>p[0]<pts[i][0]?j:i,0);
    const last=pts.reduce((i,p,j)=>p[0]>pts[i][0]?j:i,0);
    const out=[pts[first]];
    for(let i=first;i!==last;){
      i=(i+pts.length-1)%pts.length;
      out.push(pts[i]);
    }
    return out;
  }
  const moveY=(line,offset)=>line.map(([x,y])=>[x,y+offset]);
  function face(line,start,end,paint) {
    shape([...moveY(line,start),...moveY(line,end).reverse()],paint);
  }

  // The floor is a fixed circuit board. Pulse lengths follow the projected traces.
  const traces=[];
  for(let quadrant=0;quadrant<4;quadrant++){
    const direction=quadrant*PI/2+0.77, dx=cos(direction),dz=sin(direction);
    for(let lane=0;lane<8;lane++){
      const offset=lane*34-112, turn=195+lane%4*26;
      const jog=(lane%2?-1:1)*(20+lane%3*14);
      const vertices=[[92,offset],[turn,offset],[turn+abs(jog),offset+jog],[520,offset+jog]];
      traces.push(vertices.map(([x,z])=>[cx+dx*x-dz*z,cy+172+(dz*x+dx*z)*.44]));
    }
  }
  function floor(t) {
    haze(cx,cy+181,332,154,dark?'#1448ff80':'#5182ff61');
    for(const [i,path] of traces.entries()){
      trace(path,dark?'#5c92ff42':'#5e87dd53',.85);
      if(i%3===1){
        const dt=(t*.21+i*.414)%1;
        const [x0,y0]=path[2],[x1,y1]=path[3];
        const x=x0+(x1-x0)*dt,y=y0+(y1-y0)*dt;
        const sx=x-(x1-x0)*.28,sy=y-(y1-y0)*.28;
        trace([[sx,sy],[x,y]],linear(sx,sy,x,y,'#589aff00',dark?'#96e4ff':'#2053dc'),1.6);
        spark(x,y,1.55,'#369affbb');
      }
      if(i%2===0) spark(...path[1],1.7,'#428fffaa');
    }
    haze(cx,cy+166,266,108,dark?'#030a23':'#3350ac99');
    haze(cx,cy+195,226,96,'#2365ff92');
  }

  function cap(y,r,index,t) {
    const pts=contour(r,y);
    const centerY=cy-y*v;
    const bright=index===1;
    const color=bright
      ? linear(cx-205,centerY+20,cx+200,centerY-5,'#0560ff','#459cff','#0841fa','#83dfff','#064bfb')
      : linear(cx-160,centerY+114,cx+158,centerY-103,
          '#0569fa', '#0a41c0', '#041e74', '#103dad', '#3975dc');
    shape(pts,color);
    g.save();
    g.clip();
    haze(cx+53,centerY+110,230,92,bright?'#71ecff':'#0d63ff8a');
    haze(cx-116,centerY-112,195,96,'#73adff93');
    haze(cx-190,centerY+30,129,83,'#098fff80');
    g.save();atPlane(y);
    // Fine engraved inlays, fasteners and chip contacts.
    for (let i=0;i<4;i++){
      g.rotate(PI/2);
      const c=bright?'#d2fbff90':'#8bcfff73';
      trace([[-158,-155],[-137,-155],[-125,-143],[-88,-143]],c,1.35);
      trace([[151,-153],[151,-131],[141,-121],[141,-88]],c,1.2);
      for(let j=0;j<13;j++){
        const x=j*8-48;
        trace([[x,-152],[x,-139]],j%3?'#aae4ff66':'#e0f5ffcc',2.5);
        trace([[x,-123],[x,-112]],'#97d4ff66',1);
      }
      for(let j=0;j<3;j++) {
        const d=154-9*j;
        trace([[-d,-80],[-d,-54],[-d+15,-39],[-d+15,-18],[-d+38,5],[-d+38,34]],'#b8e5ff5e',1.3);
        g.fillStyle='#b5f0ff';g.beginPath();g.arc(-d+38,34,2,0,2*PI);g.fill();
      }
      spark(-143,-139,2.6,'#238cff');
      trace([[-100,-161],[95,-161]],'#84dfff8c',1.1);
    }
    g.restore();
    if(index===2){
      haze(cx,centerY,195,102,'#3679ff80');
      g.save();atPlane(y);
      g.rotate(-defaultAngle+.015);
      g.scale(3.05,3.28);g.translate(-24,-26);
      g.fillStyle='#062da6';
      g.save();g.translate(0,2.2);g.fill(mark);g.restore();
      g.shadowColor='#75d7ff';g.shadowBlur=18*scale;
      g.fillStyle=linear(0,0,44,46,'#ffffff','#dcf7ff','#a6deff');
      g.fill(mark);g.shadowBlur=0;
      g.strokeStyle='#f5ffff';g.lineWidth=.35;g.stroke(mark);
      g.restore();
    } else {
      haze(cx,centerY,204,124,bright?'#0715ebbe':'#040e54b5');
      haze(cx,centerY+50,216,62,bright?'#061dffdf':'#1257ff74');
    }
    const x=cx-95+48*sin(t*.55+index*1.3);
    g.fillStyle=linear(x-90,centerY,x+196,centerY+109,
      [0,'#bfdeff00'],[.24,'#daedff1d'],[.25,'#bee4ff08'],[.77,'#c0eaff0e'],[.78,'#ffffff2d'],[1,'#f6ffff00']);
    g.fillRect(cx-290,centerY-175,580,350);
    g.restore();
    shape(contour(r-8,y),null,bright?'#ceffffd6':'#d8efff95',1.05);
    shape(contour(r-12,y),null,'#95dcff74',.7);
    shape(pts,null,linear(cx-252,0,cx+245,0,'#bceeff','#347aff','#ecffff','#6fb2ff','#cfffff'),1.7);
    return edge(pts);
  }

  function plate(mid,index,t) {
    const h=index===1?42:49, y=mid+h/2, bright=index===1;
    const r=181, depth=h*v;
    const top=contour(r,y),front=edge(top);
    const left=front[0][0],right=front.at(-1)[0],centerY=cy-mid*v;
    const close=front.reduce((prev,p)=>p[1]>prev[1]?p:prev);
    const midX=close[0];
    const gradient=(...colors)=>linear(left,0,right,0,...colors);
    const bottom=moveY(front,depth);
    if(index>0){
      haze(cx,centerY+119,309,79,bright?'#1665ff8a':'#267eff7d');
    }
    const sideColors=bright
      ? ['#1dd0ff','#0455fa','#0035e0','#1264ff','#1229cc','#0878ff','#1150ff','#57c6ff']
      : ['#2463d6','#051a6c','#06219a','#112e90','#030f4e','#082b8a','#061970','#1b5eec'];
    face(front,0,depth,gradient(...sideColors));
    g.save();g.clip();
    // Grazing reflections along each bevel.
    for(const x of [left+3,midX,right-3]){
      const high=x===midX;
      const w=high?33:18;
      g.fillStyle=linear(x-w,0,x+w,0,[0,'#8ed9ff00'],[.24,'#86ccff29'],[.39,'#72aeff8b'],[.47,'#b4f9ffe0'],[.5,'#3a8aff'],[.57,'#d3ffffc0'],[.76,'#87deff29'],[1,'#83dfff00']);
      g.fillRect(x-w,0,2*w,height);
    }
    for(const [offset, alpha] of [[2,.75],[4,.4],[6,.22],[depth-2,.9],[depth-4,.5],[depth-7,.24]]){
      g.globalAlpha=alpha;
      trace(moveY(front,offset),gradient('#eafcff','#6dbeff','#1f56ff','#cdfdff','#2566ff','#70c5ff','#d8faff'),1.6);
    }
    g.globalAlpha=1;
    const L=bright?depth*.55:depth*.74;
    face(front,L-2,L+2,gradient('#25aaff7a','#5cebffae','#f4ffff','#3187ff74','#8aeaff','#e1ffff','#65adff'));
    trace(moveY(front,L),bright?'#eeffff':'#9bcaffcc',bright?1.5:.75);
    for(const side of [-1,1]){
      const end=side<0?left:right;
      const start=side<0?midX-18:midX+18;
      const range=end-start;
      if(abs(range)<62) continue;
      const y1=close[1]-7,y2=side<0?front[0][1]:front.at(-1)[1];
      const socket=(t,z)=>[start+t*range,y1+(y2-y1)*t+z];
      const paint=bright?'#d9ffff':'#90e7ff';
      if(!bright){
        trace([socket(.05,14),socket(.83,14)],'#4f98ff8a',1.1);
        for(let j=0;j<32;j++) {
          const x=j/42+.06;
          trace([socket(x,18),socket(x,22)], j%6===0?paint:'#519fff99',1.5);
        }
      }
      const speed=(t*.26+.15*index+side*.1+1)%1;
      const pos=socket(speed,L);
      haze(...pos,42,19,bright?'#8eebffde':'#269fffcc');
      trace([socket(speed-.16,L),pos],linear(...socket(speed-.16,L),...pos,'#eeffff00','#ffffff'),2.5);
      for(let j=0;j<3;j++) spark(...socket(.09+j*.04,bright?9:10),1.7,'#5ce4ffb8');
    }
    g.restore();
    trace(bottom,gradient('#84f5ff','#2d64ff','#8be5ff','#2365fb','#84e9ff'),1.55);
    const l=cap(y,r,index,t);
    trace(l,'#c5efff',1.6);
    spark(midX,close[1],2.25,'#9ee7ffec');
    haze(left+7,front[0][1]+depth*.76,28,6,'#87eeffca');
    haze(right-7,front.at(-1)[1]+depth*.71,28,6,'#438effce');
  }

  function satellite(x,y,size,t,solid){
    const u=t*.3+size;
    y+=12*sin(u*2);
    const ca=cos(u),sa=sin(u);
    const ring=[];
    for(let i=0;i<4;i++){
      const dx=i<2?1:-1,dz=i===1||i===2?1:-1;
      ring.push([x+(dx*ca-dz*sa)*size,y+(dx*sa+dz*ca)*size*.51-size*.8]);
    }
    const line=edge(ring);
    haze(x,y,size*3,size*3,dark?'#1451ff50':'#255bff26');
    const outline=dark?'#a0d9ff':'#3985fb';
    face(line,0,size*1.65,linear(x-size,0,x+size,0,solid?'#1051fe':'#5b91ff55',solid?'#032cab':'#a8d4ff29',solid?'#398aff':'#4095ffc1'));
    for(const pt of line) trace([pt,[pt[0],pt[1]+size*1.65]],outline,.9);
    trace(moveY(line,size*1.65),outline,1);
    shape(ring,linear(x-size,y,x+size,y,solid?'#256aff':'#97eaff29',solid?'#6fd6ff':'#7dbdff9c'),outline,1);
    spark(...line[1],1.2,'#b8fcff');
  }
  function draw() {
    g.setTransform(scale,0,0,scale,0,0);
    g.clearRect(0,0,width,height);
    g.lineCap='round';
    g.lineJoin='round';
    dark=document.documentElement.dataset.theme!=='light';
    const yaw=current+sin(clock*.46)*.079;
    a=cos(yaw);b=sin(yaw);
    const elevation=.495+.014*cos(clock*.58);
    k=sin(elevation);v=cos(elevation);
    const gap=130+5.7*sin(clock*1.36);
    const lift=6*sin(clock*1.15);
    const levels=[-gap+lift,lift,gap+lift];
    floor(clock);
    satellite(125,123,12,clock+.85,false);
    satellite(639,97,21,clock+.25,true);
    satellite(681,362,9,clock+1.35,false);
    for(let i=0;i<3;i++){
      if(i) {
        g.setLineDash([2,6]);
        for (const x of [-156,156]) for(const z of [-156,156]){
          trace([project(x,levels[i-1]+25,z),project(x,levels[i]-24,z)],dark?'#9adeffb0':'#4479ffaa',1.3);
        }
        g.setLineDash([]);
      }
      plate(levels[i],i,clock);
    }
    satellite(85,478,18,clock-1.1,true);
    satellite(629,533,11,clock+.75,false);
    host.classList.add('rendered');
  }
  function tick(now){
    frame=0;
    if(!visible||document.hidden||document.querySelector('dialog[open]'))return;
    const delta=last?Math.min(64,now-last):0;
    if(delta>=31||!last||drag) {
      last=now;
      if(play) clock+=delta/1000;
      if(!drag&&abs(spin)>.0003){angle+=spin;spin*=.89}
      const goal=angle+(play?hover:0);
      current+=(goal-current)*(motion.matches||drag?1:.24);
      draw();
    }
    if(play||abs(spin)>.0003||abs(angle-current)>.001) schedule();
  }
  function schedule(){if(!frame) frame=requestAnimationFrame(tick)}
  function refit(){
    scale=Math.min(2,Math.max(.75,canvas.clientWidth*devicePixelRatio/width));
    canvas.width=Math.ceil(width*scale);
    canvas.height=Math.ceil(height*scale);
    draw();
  }
  function setPlay(value){
    play=value;
    spin=0;
    pause.setAttribute('aria-label',play?'Pause animation':'Play animation');
    pause.title=pause.getAttribute('aria-label');
    host.classList.toggle('paused',!play);
    if(!play) angle=current;
    last=0;
    schedule();
  }
  const step=by=>{spin=0;angle+=by;schedule()};
  pause.addEventListener('click',()=>setPlay(!play));
  rotate.addEventListener('click',()=>step(PI/2));
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'){
      e.preventDefault();step(e.key==='Home'?defaultAngle-angle:(e.key==='ArrowLeft'?-1:1)*PI/8);
    }
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    spin=0;hover=0;angle=current;drag={x:e.clientX};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    if(drag){
      const d=(e.clientX-drag.x)/canvas.clientWidth*4.8;
      drag.x=e.clientX;angle+=d;spin=motion.matches||!play?0:Math.max(-.088,Math.min(.088,d*.55));schedule();
    }else if(e.pointerType==='mouse') hover=(e.offsetX/canvas.clientWidth-.5)*.46;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;schedule()});
  canvas.addEventListener('pointerleave',()=>{hover=0});
  new ResizeObserver(refit).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0;schedule()}).observe(canvas);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',()=>{last=0;schedule()});
  document.addEventListener('close',()=>{last=0;schedule()},true);
  motion.addEventListener('change',e=>setPlay(!e.matches));
  refit();
  setPlay(play);
})();
