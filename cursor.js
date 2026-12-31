// Kursor desktop. Tanpa gerakan atau bila gambar gagal dimuat, CSS tetap memakai kursor statis.
(() => {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none) and (prefers-reduced-motion:no-preference)');
  const root = document.documentElement;
  const deer = new Image(), ribbon = new Image();
  const canvas = document.createElement('canvas');
  canvas.id = 'deerTrail';
  canvas.setAttribute('aria-hidden','true');
  canvas.setAttribute('popover','manual');
  const radius = 132, length = 120, count = 12, step = length/count;
  const points = Array.from({length:count+1}, () => ({x:0,y:0,vx:0,vy:0,startX:0,startY:0}));
  let ctx, ready = false, frame = 0, active = false, held = false, link = false;
  let x, y, lastTime, lastMove, target, modal;

  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
    target = modal = null;
    root.classList.remove('deer-moving');
    if (canvas.matches(':popover-open')) canvas.hidePopover();
  }

  function reset() {
    for (const [i,p] of points.entries()) {
      p.x = x;
      p.y = y + i*step;
      p.vx = p.vy = 0;
    }
  }

  // Inersia tiap titik dan gravitasi membuat ujung pita menyusul saat mouse berbelok.
  function simulate(ax,ay,dt) {
    const drag = Math.exp(-22*dt);
    const gravity = 1650*dt*dt;
    const bend = Math.min(.3,3120*dt*dt);
    // Saat mouse turun cepat, bawa sebagian pita agar tidak menumpuk di kepala rusa.
    const dy = Math.max(0,ay-points[0].y);
    const down = dy - Math.min(dy*.48,300*dt);
    points[0].x = ax;
    points[0].y = ay;
    for (let i=1; i<=count; i++) {
      const p = points[i];
      const prev = points[i-1];
      const follow = (1440-1100*i/count)*dt*dt;
      p.startX = p.x;
      p.startY = p.y + down;
      p.x += p.vx*dt*drag + follow*(prev.x-p.startX);
      p.y = p.startY + p.vy*dt*drag + gravity + follow*(prev.y+step-p.startY);
    }

    // Sebarkan tarikan ke dua sisi. Pita boleh mengendur ketika pengait turun.
    for (let pass=0; pass<7; pass++) {
      for (let i=count; i>0; i--) {
        const p = points[i], prev = points[i-1];
        const dx = p.x-prev.x, dy = p.y-prev.y;
        const distance = Math.sqrt(dx*dx+dy*dy);
        if (distance <= step) continue;
        const share = (1-step/distance)*(i===1 ? 1 : .5);
        p.x -= dx*share;
        p.y -= dy*share;
        if (i!==1) {
          prev.x += dx*share;
          prev.y += dy*share;
        }
      }
    }
    // Ratakan lipatan dan batasi regangan saat mouse berpindah jauh dalam satu frame.
    for (let i=1; i<=count; i++) {
      const p = points[i], prev = points[i-1], next = points[i+1];
      if (next) {
        p.x += (prev.x+next.x-2*p.x)*bend;
        p.y += (prev.y+next.y-2*p.y)*bend;
      }
      const dx = p.x-prev.x, dy = p.y-prev.y;
      const distance = Math.sqrt(dx*dx+dy*dy);
      if (distance > step*1.04) {
        p.x = prev.x + dx*step*1.04/distance;
        p.y = prev.y + dy*step*1.04/distance;
      }
      // Batasi momentum ketika posisi mouse melompat jauh.
      const mx = p.x-p.startX, my = p.y-p.startY;
      const duration = Math.max(dt,Math.sqrt(mx*mx+my*my)/1450);
      p.vx = mx/duration;
      p.vy = my/duration;
    }
  }

  const arrow = new Path2D('M1.6 1.6 L11.8 6.1 L7.3 7.4 L5.6 12.2 Z');
  const clasp = new Path2D('M17 30 Q17 36 21 36 Q25 36 24 31');
  function draw() {
    canvas.style.transform = 'translate3d('+(x-radius)+'px,'+(y-radius)+'px,0)';
    ctx.clearRect(-radius,-radius,2*radius,2*radius);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0,0);
    for (let i=1; i<count; i++) {
      const p = points[i], next = points[i+1];
      ctx.quadraticCurveTo(p.x-x,p.y-y,(p.x+next.x)/2-x,(p.y+next.y)/2-y);
    }
    ctx.lineTo(points[count].x-x,points[count].y-y);
    ctx.strokeStyle = '#28134f42';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 8.5;
    ctx.stroke();
    const sw = ribbon.naturalWidth/(2*count);
    for (let i=count; i>0; i--) {
      const p = points[i], prev = points[i-1];
      ctx.save();
      ctx.translate(prev.x-x,prev.y-y);
      ctx.rotate(Math.atan2(p.y-prev.y,p.x-prev.x));
      ctx.drawImage(ribbon,(i-1)*sw,0,sw,ribbon.naturalHeight,-.65,-3.5,Math.hypot(p.x-prev.x,p.y-prev.y)+1.3,7);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(-21,-35);
    ctx.strokeStyle = '#39264d';
    ctx.lineWidth = 3.5;
    ctx.stroke(clasp);
    ctx.strokeStyle = '#e5e3ff';
    ctx.lineWidth = 1.6;
    ctx.stroke(clasp);
    ctx.save();
    ctx.translate(21,19.5);
    ctx.rotate(held ? .16 : link ? -.13 : 0);
    const size = held ? 29 : link ? 34 : 31;
    ctx.drawImage(deer,-size/2,-size/2,size,size);
    ctx.restore();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.stroke(arrow);
    ctx.fillStyle = held ? '#35215c' : link ? '#e02676' : '#582bae';
    ctx.fill(arrow);
    ctx.restore();
  }

  function tick(now) {
    frame = 0;
    const elapsed = Math.min(50,Math.max(3,now-lastTime));
    lastTime = now;
    const steps = Math.ceil(elapsed/10);
    const startX = points[0].x, startY = points[0].y;
    // Gerakkan pengait bertahap, termasuk pada layar dengan laju frame rendah.
    for (let i=1; i<=steps; i++) {
      simulate(startX+(x-startX)*i/steps,startY+(y-startY)*i/steps,elapsed/steps/1000);
    }
    draw();
    const moving = points.some(p => Math.abs(p.vx)+Math.abs(p.vy) > 2);
    if (now-lastMove < 100 || (moving && now-lastMove < 2000)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function move(e) {
    if (!enabled.matches || !ready || e.pointerType !== 'mouse') return;
    const path = e.composedPath();
    if (target !== path[0] || e.type !== 'pointermove') {
      target = path[0];
      if (!(target instanceof Element)) return hide();
      const mode = getComputedStyle(target).getPropertyValue('--deer-mode').trim();
      if (!mode || mode === 'system') return hide();
      link = mode === 'link';
      const dialog = path.find(el => el instanceof HTMLDialogElement);
      if (!active || dialog !== modal) {
        modal = dialog;
        if (canvas.matches(':popover-open')) canvas.hidePopover();
        canvas.showPopover();
      }
    }
    held = !!(e.buttons & 1);
    // Ujung panah berada di (2,2), pengait di (21,35).
    x = e.clientX+19;
    y = e.clientY+33;
    lastMove = performance.now();
    if (!active) {
      reset();
      draw();
      root.classList.add('deer-moving');
      active = true;
    }
    if (!frame) {
      lastTime = lastMove-1000/120;
      frame = requestAnimationFrame(tick);
    }
  }

  async function configure() {
    if (!enabled.matches) return hide();
    if (ready || !canvas.showPopover) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    const scale = Math.min(2,devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(2*radius*scale);
    ctx.setTransform(scale,0,0,scale,radius*scale,radius*scale);
    deer.src = 'assets/dream-deer.webp';
    ribbon.src = 'assets/ribbon.webp';
    try { await Promise.all([deer.decode(),ribbon.decode()]); }
    catch { return; }
    document.body.append(canvas);
    ready = true;
    for (const type of ['pointermove','pointerdown','pointerup','pointerover']) {
      document.addEventListener(type,move,{capture:true,passive:true});
    }
    document.addEventListener('pointerout',e=>{if (!e.relatedTarget) hide();},true);
    document.addEventListener('pointercancel',hide,true);
    document.addEventListener('dragstart',hide,true);
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('blur',hide);
    window.addEventListener('pagehide',hide);
  }
  enabled.addEventListener('change',configure);
  configure();
})();
