/* Gillani homepage. Navigation, disclosures, and motion share the same section state. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => reduce.matches;
  const clamp = v => Math.max(0, Math.min(1, v));
  const svgNS = 'http://www.w3.org/2000/svg';

  // Keep the shared site toggle and reveal the new theme from its icon.
  const toggle=$('.theme-switch');
  if(document.startViewTransition){
    toggle.addEventListener('click',event=>{
      if(reduce.matches||!event.isTrusted)return;
      event.stopImmediatePropagation();
      const r=toggle.getBoundingClientRect();
      root.style.setProperty('--cx',r.left+r.width/2+'px');
      root.style.setProperty('--cy',r.top+r.height/2+'px');
      document.startViewTransition(()=>toggle.click());
    },true);
  }
  // A service is always selected. The shortcuts above the portfolio and the
  // keyboard-accessible tab list share the same four panels and planner links.
  const tabs = all('#services [role="tab"]');
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  function selectService(index) {
    if (index < 0 || index >= tabs.length) return;
    tabs.forEach((tab,i) => {
      const active = i === index;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex = active ? 0 : -1;
      if (!active) panels[i].querySelector('video')?.pause();
      panels[i].hidden = !active;
    });
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click',() => selectService(index));
    tab.addEventListener('keydown',e => {
      const rows = matchMedia('(max-width: 740px)').matches;
      let target;
      switch(e.key) {
        case 'ArrowRight': target = index + 1; break;
        case 'ArrowLeft': target = index - 1; break;
        case 'ArrowDown': if (!rows) return; target = index + 2; break;
        case 'ArrowUp': if (!rows) return; target = index - 2; break;
        case 'Home': target = 0; break;
        case 'End': target = tabs.length - 1; break;
        default: return;
      }
      e.preventDefault();
      target = (target + tabs.length) % tabs.length;
      selectService(target);
      tabs[target].focus({preventScroll:true});
    });
  });
  all('[data-jump]').forEach(link => link.addEventListener('click',() => {
    selectService(tabs.findIndex(tab => tab.dataset.service === link.dataset.jump));
  }));

  const {PI} = Math;
  const show=(row,active)=>{
    row.querySelector('h3 button').setAttribute('aria-expanded',String(active));
    row.querySelector('.expansion').inert=!active;
  };
  all('.question').forEach(row=>{
    row.querySelector('button').addEventListener('click',()=>show(row,row.querySelector('.expansion').inert));
  });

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
    ctx.fillStyle='#304b79';
    for(let x=8;x<480;x+=16)for(let y=12;y<280;y+=16){
      ctx.beginPath(); ctx.arc(x,y,1.1,0,2*PI); ctx.fill();
    }
    ctx.fillStyle='#82b3ff';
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
  all('.tools-list,.service-choices,.answers,.banner').forEach(group=>{
    Array.from(group.children).forEach((child,i)=>child.style.setProperty('--order',Math.min(i,8)));
  });
  all('[data-reveal],main > section h2,.review-grid,.banner').forEach(node=>reveal.observe(node));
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
        movie.poster='assets/reel-cover.jpg?v=5';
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

  let requested=false;
  function update(){
    requested=false;
    const h=innerHeight;
    const positions=stages.map(li=>li.getBoundingClientRect().top+16);
    const box=timeline.getBoundingClientRect();
    if(box.bottom>0 && box.top<h){
      const cursor=h*.48;
      activate(Math.max(0,positions.filter(top=>top<=cursor).length-1));
      timeline.style.setProperty('--progress',clamp((cursor-positions[0])/(box.height-36)));
    }
    const frozen=quiet();
    if(!frozen && scrollY<=h){
      const travel=clamp(scrollY/h);
      scene.style.setProperty('--lift',-72*travel+'px');
      scene.style.setProperty('--zoom',1+travel*.21);
    }
  }
  function request(){if(!requested){requested=true;requestAnimationFrame(update)}}
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',request);
  addEventListener('pageshow',request);
  reduce.addEventListener('change',request);
  new ResizeObserver(request).observe(document.body);
  update();
})();

// Show one row of feedback at a time and keep every review reachable.
(() => {
  const tools=document.querySelector('.review-tools');
  const cards=Array.from(document.querySelectorAll('.review-card'));
  const buttons=tools.querySelectorAll('[data-review]');
  const narrow=matchMedia('(max-width:650px)'), medium=matchMedia('(max-width:960px)');
  let start=0, filtered=cards;
  function size(){return narrow.matches ? 1 : medium.matches ? 2 : 3}
  function show(){
    const count=size();
    start=Math.floor(start/count)*count;
    cards.forEach(card=>card.hidden=true);
    filtered.slice(start,start+count).forEach((card,i)=>{
      card.style.setProperty('--delay',i*65+'ms');
      card.hidden=false;
    });
    const end=Math.min(filtered.length,start+count);
    document.getElementById('review-count').textContent=(start+1===end?end:(start+1)+'–'+end)+' of '+filtered.length;
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const group=button.dataset.review;
    filtered=cards.filter(card=>group==='all'||card.dataset.group===group);
    start=0;
    show();
  }));
  const grid=document.querySelector('.review-grid');
  function slide(distance){
    grid.style.setProperty('--direction',distance+'px');
    grid.style.setProperty('--rise','0px');
  }
  document.getElementById('review-prev').onclick=()=>{
    slide(-36);
    start=start===0?filtered.length-1:start-size();
    show();
  };
  document.getElementById('review-next').onclick=()=>{
    slide(36);
    start=start+size()>=filtered.length?0:start+size();
    show();
  };
  [narrow,medium].forEach(query=>query.addEventListener('change',show));
  show();
  tools.hidden=false;
})();

// Keep the still image until a decoded frame is ready.
(() => {
  const media = document.querySelector('.studio-media');
  const video = media.querySelector('video');
  const toggle = document.querySelector('.motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, paused = false;
  function syncFilm(){
    if(reduced.matches || navigator.connection?.saveData){
      video.pause();
      toggle.hidden = true;
      media.classList.remove('playing');
      return;
    }
    if(paused) toggle.hidden = false;
    if(!visible || document.hidden || paused){
      video.pause();
      return;
    }
    if(!video.src) video.src = 'assets/studio-motion.mp4';
    video.play().catch(error => {
      if(error.name === 'NotAllowedError') setPaused(true);
    });
  }
  function setPaused(value){
    paused = value;
    toggle.hidden = false;
    toggle.setAttribute('aria-label', (paused ? 'Play' : 'Pause') + ' background video');
    toggle.querySelector('path').setAttribute('d', paused ? 'M5 2l11 7-11 7z' : 'M4 3h3v12H4zm7 0h3v12h-3z');
  }
  toggle.addEventListener('click', () => { setPaused(!paused); syncFilm(); });
  video.addEventListener('playing', () => {
    if(video.paused) return;
    media.classList.add('playing');
    toggle.hidden = false;
  });
  video.addEventListener('error', () => { toggle.hidden = true; media.classList.remove('playing'); });
  reduced.addEventListener('change', syncFilm);
  document.addEventListener('visibilitychange', syncFilm);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncFilm();
  }).observe(media);
})();
