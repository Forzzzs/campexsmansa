(function () {
  'use strict';
  const root = document.documentElement;
  const home = document.querySelector('.key-art');
  const trigger = document.querySelector('.intro-actions [data-act="gohero"]');
  const hang = document.querySelector('#idHang');
  const arm = document.querySelector('#idArm');
  const card = document.querySelector('#idCard');
  const pass = card.closest('.pass');
  const face = pass.querySelector('.plastic');
  const frontLabel = card.getAttribute('aria-label');
  const clip = arm.querySelector('.hardware');
  const canvas = hang.querySelector('.ribbon');
  const ctx = canvas.getContext('2d');
  const print = document.querySelector('#strapPrint');
  const welcome = document.querySelector('#welcome');
  const nav = document.querySelector('#nav');
  const background = [nav, document.querySelector('main'), document.querySelector('footer.foot')];
  const curtain = welcome.querySelector('.curtain');
  const nameplate = welcome.querySelector('.welcome-name');
  const aura = welcome.querySelector('.aura');
  const scene = document.querySelector('#sceneDialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  const clamp = (x,a,b)=>Math.min(b,Math.max(a,x));
  const lerp = (a,b,t)=>a+(b-a)*t;
  function smooth(t,a,b) {
    const n = clamp((t-a)/(b-a),0,1);
    return n*n*(3-2*n);
  }
  let openingButton;
  let box, width, length, homeX, left, rise, anchor, span, dpr, frameId, last, started, timer;
  let visible = true, opening = false, drag = null, moved = false;
  let x=0, y=1, vx=0, vy=0, roll=0, spin=0, yaw=0;

  function measure() {
    box = home.getBoundingClientRect();
    if (!box.width) return;
    width = Math.min(box.height*.346, box.width*(mobile.matches?.49:.47), 306);
    length = box.height/width - 1.79;
    homeX = box.width * (mobile.matches?.5:.535);
    if (!drag) y=length;
    // Di HP tali masuk sedikit ke balik tepi bawah tombol.
    const button = trigger.getBoundingClientRect();
    anchor = mobile.matches ? box.top-button.bottom+5 : nav.offsetHeight;
    span = mobile.matches ? Math.min(button.width*.28,width*.38) : box.width-homeX-width*.07;
    rise = opening ? 0 : anchor;
    left = opening ? 0 : box.left;
    const cw = opening ? welcome.clientWidth : box.right;
    const ch = opening ? welcome.clientHeight : box.height + rise;
    dpr = Math.min(devicePixelRatio||1,2,Math.sqrt(2200000/(cw*ch)));
    canvas.style.top = -rise+'px';
    canvas.style.left = -left+'px';
    canvas.style.width = cw+'px';
    canvas.style.height = ch+'px';
    canvas.width = Math.round(cw*dpr);
    canvas.height = Math.round(ch*dpr);
    if (ctx) ctx.setTransform(dpr,0,0,dpr,left*dpr,rise*dpr);
    start();
  }

  // Each side uses the matching printed part of the long PDF strip.
  // Follow a curved centreline, with a little slack on the inner side of a swing.
  function ribbon(ax,ay,bx,by,breadth,side,bend) {
    const distance = Math.hypot(bx-ax,by-ay);
    if (distance < 2 || by<ay) return;
    const ready = print.complete && print.naturalWidth>0;
    const offset = side<0 ? 0 : .5;
    const segments = Math.abs(bend)<.15 ? 1 : Math.min(24,Math.ceil(Math.sqrt(Math.abs(bend)*5)));
    const sw = print.naturalWidth*.5;
    const shade=ctx.createLinearGradient(0,-breadth/2,0,breadth/2);
    shade.addColorStop(0,'#10091e95');
    shade.addColorStop(.045,'#fff6');
    shade.addColorStop(.11,'#0001');
    shade.addColorStop(.44,'#fff0');
    shade.addColorStop(.90,'#1e133522');
    shade.addColorStop(.97,'#fff4');
    shade.addColorStop(1,'#1a1027aa');
    let px=ax,py=ay;
    for(let i=1;i<=segments;i++){
      const t=i/segments;
      const nx=lerp(ax,bx,t)+4*t*(1-t)*bend, ny=lerp(ay,by,t);
      const h=Math.hypot(nx-px,ny-py)+.58;
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(Math.atan2(ny-py,nx-px));
      if (ready) {
        if (side>0) {ctx.translate(h,0);ctx.rotate(Math.PI);}
        const src=print.naturalWidth*offset+sw*(side<0?i-1:segments-i)/segments;
        ctx.drawImage(print,src,1,sw/segments,print.naturalHeight-3,0,-breadth/2,h,breadth);
      } else {
        ctx.fillStyle='#572aac';
        ctx.fillRect(0,-breadth/2,h,breadth);
      }
      ctx.fillStyle=shade;
      ctx.fillRect(0,-breadth/2,h,breadth);
      ctx.restore();
      px=nx;py=ny;
    }
  }

  function draw(cx,top,w,dx,dy,angle,twist,tilt,flex,shine,travel=1) {
    const X=cx+dx*w, Y=top+dy*w;
    const joint=clamp(-Math.atan2(dx,Math.max(.25,dy))*.7+angle*.3,-1,1);
    const bx=X+Math.sin(joint)*w*.171, by=Y-Math.cos(joint)*w*.171;
    const stacked = mobile.matches;
    const attach = stacked ? top-anchor*travel-24*(1-travel) : -rise;
    const spread = Math.max(.36*w,((length-.17)*w+top-attach)*.40);
    const half = lerp(spread,Math.min(span,spread),stacked?smooth(travel,0,.075):travel);
    if(opening && stacked) openingButton.style.transform='translateY('+(attach+5)+'px)';
    const anchorY = attach-w*.06;
    if(ctx){
      ctx.clearRect(-left,-rise,canvas.width/dpr,canvas.height/dpr);
      for(const side of [-1,1]){
        const slack=Math.max(0,dx*side)*.16;
        ribbon(cx+side*half,anchorY,bx+side*w*.024,by,
          w*.116,side,w*(flex+side*slack));
      }
    }
    clip.style.transform='rotate('+(joint-angle)+'rad)';
    arm.style.transform='translate3d('+(X-150)+'px,'+Y+'px,0) rotate('+angle+'rad) scale('+(w/300)+')';
    pass.style.transform='perspective(1050px) rotateY('+twist+'rad) rotateX('+tilt+'rad)';
    face.style.setProperty('--shine',shine+'%');
  }

  // Damped pendulum, with a separate spring for the pivoting holder.
  function step(dt) {
    const held=drag&&moved;
    const tx=held?drag.x:0;
    const ty=held?drag.y:length-Math.min(.3,x*x*.35);
    vx+=((tx-x)*(held?620:35)-vx*(held?45:3.7))*dt;
    vy+=((ty-y)*(held?620:97)-vy*(held?45:7.4))*dt;
    x+=vx*dt; y+=vy*dt;
    const lean=held?clamp(-x*.28,-.72,.72):.065-x*.63;
    spin+=((lean-roll)*74-spin*6.8+clamp(vx,-4,4)*4.5)*dt;
    roll=clamp(roll+spin*dt,-1.15,1.15);
    yaw+=(clamp(-vx*.13-spin*.09,-.7,.7)-yaw)*dt*9;
  }

  function showOpening(time) {
    if (!started) started=time;
    const t=(time-started)/1000;
    const stacked=mobile.matches;
    const move=smooth(t,2.58,stacked?3.45:3.82);
    const W=welcome.clientWidth,H=welcome.clientHeight;
    const size=Math.min(W*.54,H*.276,335);
    const w=lerp(size,width,move);
    const cx=lerp(W/2,box.left+homeX,move);
    const top=box.top*move;
    const age=Math.max(0,t-.71);
    const drop=smooth(t,-.08,.79);
    const fall=lerp(-1.68*size,H*.475-size*.78,drop);
    const bounce=.146*Math.exp(-age*3.8)*Math.sin(age*10.4);
    const dy=lerp(fall/size+bounce,length,move);
    const swing=Math.exp(-t*1.16)*Math.sin(5.45*t+.58);
    const dx=(1-move)*.35*swing-.070*Math.sin(move*Math.PI);
    const turn=Math.sin(move*Math.PI);
    const angle=-swing*.47*(1-move)+.085*turn+.065*move;
    const twist=-1.02*Math.cos(4.46*t)*Math.exp(-t*.88)*(1-move)+turn*.26;
    const light=smooth(t,.85,1.52);
    const bloom=Math.exp(-Math.pow((t-1.43)/.35,2));
    const fade=stacked?smooth(t,3.35,3.8):smooth(t,2.58,3.6);
    const title=smooth(t,1.12,1.72);
    curtain.style.opacity=1-fade;
    nav.style.setProperty('--menu-y',((fade-1)*115)+'%');
    nameplate.style.opacity=title*(1-smooth(t,2.45,2.99));
    nameplate.style.transform='translateY('+(1-title)*23+'px)';
    aura.style.opacity=light*.68+bloom*.32;
    aura.style.transform='translate(-50%,-50%) scale('+(.65+.35*light+.21*bloom)+')';
    pass.style.filter='brightness('+(.56+.44*light+.18*bloom)+')';
    face.style.setProperty('--gloss',.1+.5*bloom);
    draw(cx,top,w,dx,dy,angle,twist,Math.exp(-t*2.7)*.55,-swing*.08,
      lerp(-24,129,smooth(t,.91,1.96))*(1-move)+30*move,move);
    if (t>=3.82) finish();
  }
  function finish() {
    if (!opening) return;
    opening=false;
    clearTimeout(timer);
    openingButton.remove();
    home.prepend(hang);
    card.inert=false;
    pass.style.filter='';
    face.style.removeProperty('--gloss');
    root.classList.remove('opening-active');
    nav.style.removeProperty('--menu-y');
    for(const element of background) element.inert=false;
    if(welcome.open)welcome.close();
    x=vx=vy=spin=yaw=0; roll=.065;
    measure();
    if (box.width) draw(homeX,0,width,0,length,roll,0,0,0,30);
    last=0;
    start();
  }
  function frame(time) {
    frameId=0;
    if (opening) {
      showOpening(time);
      start();
      return;
    }
    if (!visible || !box.width || document.hidden || scene.open) return;
    let remaining=Math.min(.05,(time-(last||time))/1000);
    last=time;
    while(remaining>0) {
      const dt=Math.min(remaining,1/120);
      step(dt);
      remaining-=dt;
    }
    const still=!drag && Math.max(Math.abs(x),Math.abs(y-length),Math.abs(vx),Math.abs(vy),
      Math.abs(roll-.065),Math.abs(spin),Math.abs(yaw))<.002;
    if(still) {
      x=vx=vy=spin=yaw=0; y=length; roll=.065; last=0;
    }
    draw(homeX,0,width,x,y,roll,yaw,clamp(vy*.04,-.23,.23),clamp(-vx*.045,-.18,.18),30+yaw*70+roll*12);
    if (!still) start();
  }
  function start(){ if(!frameId) frameId=requestAnimationFrame(frame); }
  card.addEventListener('pointerdown',e=>{
    if(opening||drag||e.button!==0) return;
    moved=false;
    drag={id:e.pointerId,left:e.clientX,top:e.clientY,x0:x,y0:y,x,y};
    card.setPointerCapture(e.pointerId);
    start();
  });
  card.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId) return;
    const dx=(e.clientX-drag.left)/width,dy=(e.clientY-drag.top)/width;
    if(Math.hypot(dx,dy)*width>6) moved=true;
    if(!moved) return;
    drag.x=clamp(drag.x0+dx,mobile.matches?-.67:-3.05,mobile.matches?.64:1.16);
    drag.y=clamp(drag.y0+dy,.39,length+.32);
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    drag=null;
    if(reduced.matches){
      x=vx=vy=spin=yaw=0;y=length;roll=.065;
      start();
    }
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>card.addEventListener(type,release));
  card.addEventListener('click',e=>{
    if(moved&&e.detail)return;
    const turned=face.classList.toggle('turned');
    card.setAttribute('aria-pressed',String(turned));
    card.setAttribute('aria-label',turned?'Instagram @campexsmansa · Kode QR. Kembali ke sisi depan kartu panitia':frontLabel);
  });
  welcome.addEventListener('cancel',e=>{e.preventDefault();finish();});
  welcome.addEventListener('click',finish);
  welcome.addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key==='Enter'||e.key===' ') {e.preventDefault();finish();}
  });
  window.addEventListener('popstate',finish);
  window.addEventListener('hashchange',finish);
  window.addEventListener('resize',measure);
  window.addEventListener('pagehide',finish);
  document.addEventListener('visibilitychange',start);
  scene.addEventListener('close',start);
  print.addEventListener('load',start);
  reduced.addEventListener('change',()=>{
    if(reduced.matches) {
      finish();
      x=vx=vy=spin=yaw=0; y=length; roll=.065;
    }
    start();
  });
  const layout = new ResizeObserver(measure);
  layout.observe(home);
  layout.observe(trigger);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(home);
  if(root.classList.contains('opening-pending') && !reduced.matches && welcome.show && !scene.open && !scrollY){
    opening=true;
    root.classList.add('opening-active');
    card.inert=true;
    // Salinan visual menyertai tali sampai bertemu tombol asli di HP.
    openingButton = trigger.parentElement.cloneNode(true);
    openingButton.inert=true;
    openingButton.querySelector('a').removeAttribute('data-act');
    welcome.append(hang,openingButton);
    // Menu muncul di atas tali selama transisi, tanpa menerima klik lebih awal.
    for(const element of background) element.inert=true;
    welcome.show();
    timer=setTimeout(finish,5300);
  }
  root.classList.remove('opening-pending');
  roll=.065;
  measure();
})();
