(() => {
  'use strict';
  // The same game can be opened from its card or a direct link.
  const byId = id => document.getElementById(id);
  const game = byId('case-drift'), canvas = byId('space'), launch = byId('fly');
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const message = byId('flight-status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let state = 'ready', player, points, hits, invincible, elapsed, objects, due, sequence;
  let frame, prev, target, held = new Set();
  const stars = Array.from({length:180}, () => [Math.random()*W,Math.random()*H,Math.random()*1.6+.4]);
  const sky = document.createElement('canvas');
  sky.width = W; sky.height = H;
  const bg = sky.getContext('2d');
  const haze = bg.createLinearGradient(0,0,W,H);
  ['#0c122f','#272772','#49449a','#0e2154','#071226'].forEach((c,i)=>haze.addColorStop(i/4,c));
  bg.fillStyle = haze; bg.fillRect(0,0,W,H);
  const planet = bg.createRadialGradient(608,110,12,730,70,226);
  planet.addColorStop(0,'#fece9e');planet.addColorStop(.45,'#f47a85');planet.addColorStop(1,'#6f4288');
  bg.beginPath();bg.arc(715,74,176,0,2*Math.PI);
  bg.fillStyle=planet;bg.fill();
  bg.save();bg.clip();
  for(let i=0;i<13;i++){
    bg.beginPath();bg.ellipse(668,-40,290,65+i*14,-.34,0,Math.PI*2);
    bg.strokeStyle=i%3?'#ee818b55':'#8d438566';bg.lineWidth=5+i%4;bg.stroke();
  }
  bg.restore();
  bg.beginPath();bg.ellipse(715,74,315,50,-.36,0,Math.PI);
  bg.lineWidth=13;bg.strokeStyle='#ffcaa8b0';bg.stroke();
  bg.lineWidth=2;bg.beginPath();bg.ellipse(715,74,333,63,-.36,0,Math.PI);bg.stroke();
  function polygon(points, color) {
    ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  }
  function asteroid(o) {
    ctx.save();ctx.translate(o.x,o.y);ctx.scale(o.r,o.r);ctx.rotate(o.angle);
    const pts=Array.from({length:10},(_,i)=>{
      const a=i*Math.PI/5, r=.88+.12*Math.sin(i*13+o.phase);
      return [Math.cos(a)*r,Math.sin(a)*r];
    });
    const colors=['#3a3a60','#232945','#282748','#1a2141','#34426c','#596089','#a4a4c7','#c2bad1','#8385b5','#505581'];
    pts.forEach((p,i)=>polygon([p,pts[(i+1)%10],[-.33,-.12]],colors[i]));
    polygon([pts[2],pts[4],[-.33,-.12]],'#3c4267');
    polygon([pts[6],pts[8],[-.33,-.12]],'#767ca8');
    ctx.restore();
  }
  function crystal(x,y) {
    ctx.save();ctx.translate(x,y);ctx.shadowColor='#36ffe8';ctx.shadowBlur=14;
    polygon([[0,-21],[15,0],[0,21],[-15,0]],'#c3fffe');ctx.shadowBlur=0;
    polygon([[0,-15],[10,0],[0,14],[-10,0]],'#12eed3');polygon([[0,-15],[10,0],[0,14]],'#03999f');ctx.restore();
  }
  function draw() {
    ctx.drawImage(sky,0,0);
    for(const [x,y,r] of stars) {
      ctx.fillStyle=r>1.6?'#ffffffcc':'#b8caff88';
      ctx.fillRect(x,(y+(motion.matches?0:elapsed*22*r))%H,r,r*1.35);
    }
    for(const o of objects) o.gem ? crystal(o.x,o.y) : asteroid(o);
    ctx.save();ctx.translate(player,H-82);
    if(invincible>0){ctx.strokeStyle='#7fffea';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,41,0,Math.PI*2);ctx.stroke()}
    const fire=motion.matches?0:Math.sin(elapsed*28)*6;
    polygon([[-10,18],[0,73+fire],[10,18]],'#4cd8ff');polygon([[-6,18],[0,55+fire],[6,18]],'#eaffff');
    polygon([[-11,-6],[-39,30],[-9,19],[9,19],[39,30],[11,-6]],'#5c89fb');
    polygon([[0,-43],[-15,22],[15,22]],'#eef7ff');polygon([[0,-43],[0,22],[15,22]],'#a5bcf5');
    polygon([[0,-23],[-7,4],[7,4]],'#152459');
    polygon([[-36,28],[-18,8],[-18,21]],'#ff916d');polygon([[36,28],[18,8],[18,21]],'#ff916d');ctx.restore();
  }
  function status(){
    byId('score').textContent='Crystals '+points;
    byId('hull').textContent='Hull '+(3-hits);
    byId('time').textContent=Math.max(0,45-Math.floor(elapsed))+'s';
  }
  function clearInput(){held.clear();target=null}
  function pause(){
    clearInput();
    if(state!=='flying')return;
    state='paused';cancelAnimationFrame(frame);launch.textContent='Resume';message.textContent='Flight paused.';
  }
  function ready(){
    cancelAnimationFrame(frame);clearInput();state='ready';player=W*.48;
    points=hits=elapsed=invincible=sequence=0;due=.5;
    objects=[[145,102,63],[383,182,19],[655,335,52],[265,353,35],[800,475,19],[455,288,19],[81,493,46]].map(([x,y,r],i)=>({x,y,r,gem:r===19,phase:i,angle:i}));
    launch.textContent='Start flight';message.textContent='Collect crystals and dodge asteroids for 45 seconds.';status();draw();
  }
  function tick(now){
    if(state!=='flying')return;
    const dt=Math.min((now-prev)/1000,.05);prev=now;elapsed+=dt;invincible=Math.max(0,invincible-dt);
    const direction=Number(held.has(1))-Number(held.has(-1));
    player+=target===null?direction*dt*585:Math.sign(target-player)*Math.min(Math.abs(target-player),dt*900);
    player=Math.max(37,Math.min(W-37,player));due-=dt;
    if(due<=0){
      const gem=++sequence%3===0,r=gem?19:31+Math.random()*26;
      objects.push({x:r+Math.random()*(W-2*r),y:-r,r,gem,phase:sequence,angle:Math.random()*6});
      due=.56-elapsed*.005;
    }
    objects=objects.filter(o=>{
      o.y+=(192+elapsed*4.1)*dt;if(!motion.matches)o.angle+=dt*.53;
      if(Math.hypot(o.x-player,o.y-(H-82)) < o.r*.86+(o.gem?32:19)){
        if(o.gem)points++;
        else if(invincible===0){hits++;invincible=1.55}
        return false;
      }
      return o.y<H+o.r;
    });
    draw();status();
    if(hits===3||elapsed>=45){
      state='over';clearInput();launch.textContent='Play again';
      message.textContent=(hits===3?'Ship lost. ':'Flight complete! ')+points+(points===1?' crystal collected.':' crystals collected.');return;
    }
    frame=requestAnimationFrame(tick);
  }
  function toggle(){
    if(state==='flying'){pause();return}
    if(state!=='paused'){ready();objects=[]}
    state='flying';prev=performance.now();launch.textContent='Pause';
    message.textContent='Collect the turquoise crystals. Avoid the rocks.';
    frame=requestAnimationFrame(tick);
  }
  launch.addEventListener('click',toggle);
  game.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()==='p'&&!e.repeat){toggle();return}
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();target=null;held.add(e.key==='ArrowLeft'?-1:1);
  });
  game.addEventListener('keyup',e=>{
    if(e.key==='ArrowLeft')held.delete(-1);
    if(e.key==='ArrowRight')held.delete(1);
  });
  game.querySelectorAll('[data-dir]').forEach(btn=>{
    const dir=Number(btn.dataset.dir);
    btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);target=null;held.add(dir)};
    btn.onlostpointercapture=()=>held.delete(dir);
    btn.onclick=e=>{if(!e.detail&&state==='flying')target=player+dir*80};
  });
  function steer(e){
    const rect=canvas.getBoundingClientRect();target=(e.clientX-rect.left)*W/rect.width;
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))steer(e)};
  game.addEventListener('close',ready);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  window.addEventListener('blur',pause);
  ready();

  // A seeded spanning tree guarantees a connected solution at every level.
  const grid=byId('grid'), next=byId('advance'), hint=byId('hint'), info=byId('relay-status');
  const turn=m=>((m<<1)&15)|(m>>3);
  const opposite=d=>(d+2)%4;
  const directions=['north','east','south','west'];
  let level=1,n,core,solution,tiles,moves,won;
  function neighbor(i,d){
    const x=i%n+[0,1,0,-1][d],y=Math.floor(i/n)+[-1,0,1,0][d];
    return x<0||x>=n||y<0||y>=n?-1:y*n+x;
  }
  function board(){
    let seed=level*7109;
    const random=k=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(k*seed/4294967296)};
    n=level<3?3:level<6?4:5;core=Math.floor(n/2)*n+Math.floor(n/2);moves=0;
    solution=Array(n*n).fill(0);
    const used=[core];
    while(used.length<n*n){
      const edges=[];
      for(const a of used) for(let d=0;d<4;d++){
        const b=neighbor(a,d);
        if(b!==-1&&!used.includes(b))edges.push([a,b,d]);
      }
      const [a,b,d]=edges[random(edges.length)];
      solution[a]|=1<<d;solution[b]|=1<<opposite(d);used.push(b);
    }
    tiles=solution.map(m=>{for(let i=random(4);i>0;i--)m=turn(m);return m});
    if(tiles.every((m,i)=>m===solution[i]))tiles[0]=turn(tiles[0]);
    grid.style.setProperty('--n',n);grid.replaceChildren();
    tiles.forEach((m,i)=>{
      const tile=document.createElement('button');tile.type='button';
      tile.addEventListener('click',()=>{if(!won){tiles[i]=turn(tiles[i]);moves++;render()}});
      grid.append(tile);
    });
    render();
  }
  function render(){
    const live=new Set([core]);
    for(const i of live)for(let d=0;d<4;d++){
      const j=neighbor(i,d);
      if(j>=0&&(tiles[i]&(1<<d))&&(tiles[j]&(1<<opposite(d))))live.add(j);
    }
    won=live.size===tiles.length;
    tiles.forEach((mask,i)=>{
      const tile=grid.children[i];
      tile.className=(live.has(i)?'lit ':'')+(i===core?'source':'');
      const sides=directions.filter((_,d)=>mask&(1<<d));
      tile.setAttribute('aria-label','Row '+(Math.floor(i/n)+1)+', column '+(i%n+1)+(i===core?', core':'')+(live.has(i)?', powered, ':', unpowered, ')+sides.join(', '));
      tile.innerHTML='<svg aria-hidden="true" viewBox="0 0 100 100">'+[0,1,2,3].map(d=>mask&(1<<d)?'<path transform="rotate('+d*90+' 50 50)" d="M50 50V0" />':'').join('')+'<circle cx="50" cy="50" r="'+(i===core?21:sides.length===1?14:6)+'"/></svg>';
    });
    byId('level').textContent='Level '+level+'/8';byId('moves').textContent=moves+(moves===1?' move':' moves');
    byId('connected').textContent=live.size+'/'+tiles.length+' lit';
    next.disabled=!won;next.textContent=level===8?'Replay':'Next';hint.disabled=won;
    info.textContent=won?(level===8?'All eight circuits powered!':'Circuit complete. Try the next level.'):'Connect every tile to the gold core.';
  }
  hint.onclick=()=>{
    const i=tiles.findIndex((m,j)=>m!==solution[j]);if(i<0)return;
    grid.querySelector('.suggest')?.classList.remove('suggest');
    grid.children[i].classList.add('suggest');
    info.textContent='Rotate the highlighted tile once, then check the connections.';
  };
  byId('reset').onclick=board;
  next.onclick=()=>{level=level===8?1:level+1;board();grid.children[0].focus()};
  board();
  function openGame() {
    if (!['#case-relay','#case-drift'].includes(location.hash)) return;
    const dialog = byId(location.hash.slice(1));
    if (!dialog.open) dialog.showModal();
  }
  window.addEventListener('hashchange',openGame);
  openGame();
})();
