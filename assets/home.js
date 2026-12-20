/* Gillani homepage. Navigation, disclosures, and motion share the same section state. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => reduce.matches || root.classList.contains('still');
  const clamp = v => Math.max(0, Math.min(1, v));
  const svgNS = 'http://www.w3.org/2000/svg';
  $('#year').textContent = new Date().getFullYear();

  // Each subject has a different print made from a single family of contours.
  const plate = $('.plate');
  const matrix = $('.prints');
  const fields = all('.field');
  const {PI, sin, cos} = Math;
  function contours(index) {
    const points = [];
    for (let row=0;row<36;row++) {
      const u=row/35;
      const line=[];
      for (let j=0;j<=96;j++) {
        const t=j/96*PI*2;
        let angle=0,x,y;
        if(index===0){
          // A fanshape made of interleaved ellipses.
          angle=u*PI;
          x=165*cos(t); y=83*sin(t);
        } else if(index===1) {
          angle=(u-.5)*1.45-.32;
          x=85*Math.sign(cos(t))*Math.pow(Math.abs(cos(t)),.44);
          y=146*Math.sign(sin(t))*Math.pow(Math.abs(sin(t)),.44);
        } else if(index===2) {
          const r=118+48*cos(4*t+.78*u*PI);
          x=r*cos(t); y=r*sin(t);
        } else {
          angle=PI/4+u*PI/2;
          const r=(70+54*u)/Math.max(Math.abs(cos(t)),Math.abs(sin(t)));
          x=r*cos(t); y=r*sin(t);
        }
        line.push(210+x*cos(angle)-y*sin(angle),210+x*sin(angle)+y*cos(angle));
      }
      points.push(line);
    }
    return points;
  }
  const series=fields.map((_,index)=>contours(index));
  const paths=series[0].map(()=>{
    const path=document.createElementNS(svgNS,'path');
    matrix.append(path);
    return path;
  });
  function draw(data) {
    data.forEach((line,i)=>{
      let d='';
      for(let j=0;j<line.length;j+=2) d+=(j?'L':'M')+line[j].toFixed(1)+' '+line[j+1].toFixed(1);
      paths[i].setAttribute('d',d+'Z');
    });
  }
  let current=series[0], pending;
  draw(current);
  function changePrint(index) {
    cancelAnimationFrame(pending);
    const start=current, finish=series[index], began=performance.now();
    plate.dataset.kind=fields[index].dataset.field;
    $('.plate-id').textContent='FIG. 0'+(index+1);
    $('.plate-title').textContent=fields[index].querySelector('button').childNodes[1].textContent;
    function tween(time){
      const t=quiet()?1:clamp((time-began)/680);
      const k=1-Math.pow(1-t,4);
      current=t===1 ? finish : start.map((line,i)=>line.map((v,j)=>v+(finish[i][j]-v)*k));
      draw(current);
      if(t<1) pending=requestAnimationFrame(tween);
    }
    tween(began);
  }

  const show=(row,active)=>{
    row.querySelector('h3 button').setAttribute('aria-expanded',String(active));
    row.querySelector('.expansion').inert=!active;
  };
  function choose(row) {
    const index=fields.indexOf(row);
    if(index<0)return;
    const prev=fields.find(f=>!f.querySelector('.expansion').inert);
    if(row===prev)return;
    fields.forEach(f=>show(f,f===row));
    changePrint(index);
  }
  fields.forEach(row=>{
    const btn=row.querySelector('h3 button');
    btn.addEventListener('click',()=>{
      if(btn.getAttribute('aria-expanded')==='true')show(row,false);
      else choose(row);
    });
  });
  all('[data-jump]').forEach(link=>link.addEventListener('click',()=>{
    choose(fields.find(f=>f.dataset.field===link.dataset.jump));
  }));
  all('.question').forEach(row=>{
    row.querySelector('button').addEventListener('click',()=>show(row,row.querySelector('.expansion').inert));
  });

  // Closing flourish. The paths stay fixed relative to one another during the scroll.
  const flourish=$('.flourish');
  for(let i=0;i<46;i++){
    const p=document.createElementNS(svgNS,'ellipse');
    p.setAttribute('cx','300');p.setAttribute('cy','260');
    p.setAttribute('rx','268');p.setAttribute('ry',String(64+i*1.65));
    p.setAttribute('transform','rotate('+(i*3.9-28)+' 300 260)');
    flourish.append(p);
  }

  // Morph a single set of dots through four process drawings.
  const plot=$('.plot canvas'),ctx=plot.getContext('2d');
  const stages=all('.stages li'),timeline=$('.stages');
  const drawings=[
    'M 192 200 C 114 161 132 43 239 43 C 363 43 372 204 236 207 L 172 242 Z M 192 111 H 286 M 192 143 H 254',
    'M 119 50 H 361 V 230 H 119 Z M 119 95 H 361 M 145 72 H 151 M 165 72 H 171 M 145 119 H 213 V 202 H 145 Z M 244 122 H 333 M 244 150 H 313 M 244 178 H 294',
    'M 183 72 L 112 140 L 183 208 M 268 40 L 213 240 M 298 72 L 369 140 L 298 208',
    'M 100 132 L 366 38 L 279 242 L 220 180 L 366 38 L 190 153 Z M 190 153 L 195 232 L 240 201 M 195 232 L 220 180'
  ];
  const samples=drawings.map(d=>{
    const path=document.createElementNS(svgNS,'path');
    path.setAttribute('d',d);
    const length=path.getTotalLength();
    return Array.from({length:108},(_,i)=>path.getPointAtLength(length*i/108));
  });
  let displayed=samples[0], stage=-1, anim;
  function paintPlot(coords) {
    if(!ctx)return;
    ctx.clearRect(0,0,480,280);
    ctx.fillStyle='#504b42';
    for(let x=8;x<480;x+=16)for(let y=12;y<280;y+=16){
      ctx.beginPath(); ctx.arc(x,y,1.1,0,2*PI); ctx.fill();
    }
    ctx.fillStyle='#f67b58';
    for (const p of coords){ctx.beginPath();ctx.arc(p.x,p.y,3.25,0,2*PI);ctx.fill()}
  }
  function fitPlot(){
    if(!ctx)return;
    const factor=Math.max(1, Math.min(3, (plot.clientWidth/480)*(devicePixelRatio||1)*1.3));
    plot.width=480*factor;plot.height=280*factor;ctx.scale(factor,factor);
    paintPlot(displayed);
  }
  new ResizeObserver(fitPlot).observe(plot);
  function activate(index){
    if(stage===index)return;
    stage=index;
    stages.forEach((li,i)=>{
      li.classList.toggle('current',i===index);
      li.classList.toggle('passed',i<=index);
    });
    cancelAnimationFrame(anim);
    const source=displayed,target=samples[index],begin=performance.now();
    const step=time=>{
      const t=quiet()?1:clamp((time-begin)/720);
      displayed=t===1 ? target : source.map((p,i)=>{
        const w=clamp(t*1.24-(i%18)*.014);
        const mix=1-Math.pow(1-w,3);
        return {x:p.x+(target[i].x-p.x)*mix,y:p.y+(target[i].y-p.y)*mix};
      });
      paintPlot(displayed);
      if(t<1)anim=requestAnimationFrame(step);
    };
    step(begin);
  }

  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('entered');
      reveal.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -4% 0px'});
  root.classList.add('watch');
  all('[data-reveal]').forEach(node=>reveal.observe(node));
  // The film has no sound. The adjacent description covers both demonstrations.
  const scene=$('.cinema');
  const trigger=$('#watch-reel');
  const reel=$('#showreel');
  const movie=reel.querySelector('video');
  if(typeof reel.showModal==='function'){
    trigger.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(!movie.src){
        movie.poster='assets/reel-cover.jpg';
        movie.src=trigger.href;
      }
      reel.showModal();
      if(!reduce.matches) movie.play().catch(()=>{});
    });
    reel.querySelector('button').addEventListener('click',()=>reel.close());
    reel.querySelector('a[href="#work"]').addEventListener('click',()=>reel.close());
    reel.addEventListener('click',e=>{
      if(e.target!==reel)return;
      const box=reel.getBoundingClientRect();
      if(e.clientX<box.left||e.clientY<box.top||e.clientX>box.right||e.clientY>box.bottom)reel.close();
    });
    reel.addEventListener('close',()=>{movie.pause();movie.currentTime=0});
    movie.addEventListener('error',()=>{
      const info=reel.querySelector('#film-description');
      if(info.querySelector('a'))return;
      const link=document.createElement('a');
      link.href=trigger.href;link.textContent='Download the showreel';link.download='Gillani-Showreel.mp4';
      info.append(' ',link);
    });
  }

  const chapterLinks=all('#mast nav a[href^="#"]').map(link=>[link,$(link.hash)]);
  const posters=all('.poster');
  const bar=$('#mast'), progress=$('.reading-line'),contact=$('#contact');
  let requested=false;
  function update(){
    requested=false;
    const h=innerHeight, marker=Math.max(bar.offsetHeight+36,h*.39);
    const positions=stages.map(li=>li.getBoundingClientRect().top+16);
    const box=timeline.getBoundingClientRect(), end=contact.getBoundingClientRect();
    const max=root.scrollHeight-h;
    const chapter=chapterLinks.find(([,el])=>{
      const r=el.getBoundingClientRect();
      return r.top<=marker && r.bottom>marker;
    });
    const distances=posters.map(p=>p.getBoundingClientRect());
    progress.style.setProperty('--read',clamp(scrollY/Math.max(1,max)));
    for(const [link] of chapterLinks){
      if(link===chapter?.[0]) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    if(box.bottom>0 && box.top<h){
      const cursor=h*.48;
      activate(Math.max(0,positions.filter(top=>top<=cursor).length-1));
      timeline.style.setProperty('--progress',clamp((cursor-positions[0])/(box.height-36)));
    }
    const frozen=quiet();
    if(!frozen && scrollY<h) scene.style.setProperty('--pan',Math.min(32,scrollY*.056)+'px');
    posters.forEach((p,i)=>{
      const r=distances[i];
      if(r.bottom>=0 && r.top<=h)p.style.setProperty('--drift',frozen?0:(clamp((h-r.top)/(h+r.height))-.5)*Math.min(65,r.height*.15));
    });
    if(end.top<h && end.bottom>0)flourish.style.setProperty('--curl',frozen?0:clamp((h-end.top)/(h+end.height))*55);
  }
  function request(){if(!requested){requested=true;requestAnimationFrame(update)}}
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',request);
  addEventListener('pageshow',request);
  reduce.addEventListener('change',request);
  new ResizeObserver(request).observe(document.body);
  update();
})();
