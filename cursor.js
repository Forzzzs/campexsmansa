// Kursor desktop. Tanpa gerakan atau bila gambar gagal dimuat, CSS tetap memakai kursor statis.
(() => {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none) and (prefers-reduced-motion:no-preference)');
  const root = document.documentElement;
  const deer = new Image(), ribbon = new Image();
  const canvas = document.createElement('canvas');
  canvas.id = 'deerTrail';
  canvas.setAttribute('aria-hidden','true');
  canvas.setAttribute('popover','manual');
  const radius = 132, length = 120, count = 20, step = length/count;
  const points = Array.from({length:count+1}, (_, i) => {
    const angle = .54 - .5*Math.cos(i*.47);
    return {x:0,y:0,oldX:0,oldY:0,dx:Math.sin(angle)*step,dy:Math.cos(angle)*step};
  });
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
    let px = x, py = y;
    for (const [i,p] of points.entries()) {
      if (i) { px += p.dx; py += p.dy; }
      p.oldX = p.x = px;
      p.oldY = p.y = py;
    }
  }

  // Tiap ruas mempertahankan panjangnya. Ujung bebas mengikuti tarikan dengan sedikit inersia.
  function simulate() {
    points[0].x = x;
    points[0].y = y;
    let tangent;
    for (let i=1; i<=count; i++) {
      const p = points[i], prev = points[i-1];
      const vx = (p.x-p.oldX)*.68, vy = (p.y-p.oldY)*.68;
      p.oldX = p.x; p.oldY = p.y;
      const dx = p.x + vx - prev.x + p.dx*.25;
      const dy = p.y + vy - prev.y + p.dy*.25;
      const angle = Math.atan2(dy,dx);
      if (i === 1) tangent = angle;
      else {
        // Batasi tekukan agar pita tidak terlipat tajam ketika arah mouse berbalik.
        const delta = angle-tangent;
        const bend = Math.atan2(Math.sin(delta),Math.cos(delta));
        tangent += Math.max(-.34,Math.min(.34,bend*.8));
      }
      p.x = prev.x + step*Math.cos(tangent);
      p.y = prev.y + step*Math.sin(tangent);
    }
  }

  const arrow = new Path2D('M1.6 1.6 L11.8 6.1 L7.3 7.4 L5.6 12.2 Z');
  const clasp = new Path2D('M17 30 Q17 36 21 36 Q25 36 24 31');
  function draw() {
    ctx.clearRect(-radius,-radius,2*radius,2*radius);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0,0);
    for (const p of points) ctx.lineTo(p.x-x,p.y-y);
    ctx.strokeStyle = '#28134f42';
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 11;
    ctx.stroke();
    const sw = ribbon.naturalWidth/(2*count);
    for (let i=count; i>0; i--) {
      const p = points[i], prev = points[i-1];
      ctx.save();
      ctx.translate(prev.x-x,prev.y-y);
      ctx.rotate(Math.atan2(p.y-prev.y,p.x-prev.x));
      ctx.drawImage(ribbon,(i-1)*sw,0,sw,ribbon.naturalHeight,0,-4.8,step+.65,9.6);
      ctx.restore();
    }
    ctx.save();
    ctx.lineCap = 'round';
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
    lastTime = Math.max(lastTime,now-50);
    while (now-lastTime >= 1000/120) {
      simulate();
      lastTime += 1000/120;
    }
    draw();
    if (now-lastMove < 900) frame = requestAnimationFrame(tick);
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
    canvas.style.transform = 'translate3d('+(x-radius)+'px,'+(y-radius)+'px,0)';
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
