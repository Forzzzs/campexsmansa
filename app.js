// ============================================================
// CAMPUS EXPO — logika halaman
// Data acara diambil dari data.js.
// ============================================================
(function () {
  'use strict';
  var D = window.EXPO, CFG = D.CONFIG, FAC = D.FACULTIES, QUIZ = D.QUIZ,
    ASK = D.ASK_DEFAULT, BOOTHS = D.BOOTHS;
 
  // ---------- helper ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function byId(id) { return FAC.filter(function (f) { return f.id === id; })[0]; }
  function boothById(id) { return BOOTHS.filter(function (b) { return b.id === id; })[0]; }
  function boothIdx(id) { for (var i = 0; i < BOOTHS.length; i++) if (BOOTHS[i].id === id) return i; return -1; }
  function boothColor(b) { var f = byId(b.faculties[0]); return b.color || (f ? f.color : '#7972df'); }
  function person(p) { return typeof p === 'string' ? { name: p } : (p || {}); }
  var toastT;
    function say(m, type) {
      var el = $('#toast'); (sceneDialog.open ? sceneDialog : document.body).appendChild(el); el.textContent = m; el.className = 'toast';
      if (type) el.classList.add(type);
      el.classList.add('show');
      clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2600);
    }
 
  var S = { booth: null, route: "hero" };
  var paths = {
    hero: '/', booths: '/booth', dream: '/dream', panitia: '/panitia', info: '/info',
    kuis: '/kuis', kampus: '/kampus', 'expo-hunt': '/expo-hunt', denah: '/denah'
  };
  BOOTHS.forEach(function (b) {
    paths[b.id.toLowerCase()] = '/booth-' + b.id.slice(1);
  });
  var localFile = location.protocol === 'file:' || /\/CAMPEX27\.html$/i.test(location.pathname);
  function routeURL(id) {
    return (localFile ? location.pathname : paths[id]) + location.search + (localFile ? '#' + id : '');
  }
  function updateURL(id, push) {
    var url = routeURL(id);
    if (location.pathname + location.search + location.hash === url) return;
    if (push) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  }
  function currentRoute() {
    var legacy = location.hash.slice(1).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(paths, legacy)) return legacy;
    return Object.keys(paths).find(function (id) { return paths[id] === location.pathname; }) || 'hero';
  }

  var ctl = null;
  var hero = $('#scene'), panel = $('#bpanel');
 
  var sceneDialog = $('#sceneDialog'), sceneReady = false, sceneScripts;
  function loadSceneScripts() {
    if (window.loadBundledScene) return Promise.resolve().then(window.loadBundledScene);
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = 'booth3d.js';
      script.onload = resolve;
      script.onerror = function () { reject(new Error('Gagal memuat denah 3D')); };
      document.head.appendChild(script);
    });
  }
  async function prepareScene() {
    $('#sceneLoading').hidden = false;
    $('#ctrls').hidden = true;
    $('#heroFallback').hidden = true;
    try {
      if (!sceneScripts) sceneScripts = loadSceneScripts();
      await sceneScripts;
      if (!sceneDialog.open || sceneReady) return;
      init3d();
      sceneReady = true;
      if (ctl && S.booth) ctl.select(S.booth);
    } catch (error) {
      sceneScripts = null;
      showFallback();
      console.warn('[3D]', error.message);
    } finally {
      $('#sceneLoading').hidden = true;
    }
  }
  function openScene() {
    if (!sceneDialog.open) {
      sceneDialog.showModal();
      document.documentElement.classList.add('scene-open');
    }
    if (!sceneReady && $('#sceneLoading').hidden) prepareScene();
    if (!S.booth && !boothById(currentRoute().toUpperCase())) updateURL('denah');
  }
  function closeScene() { if (sceneDialog.open) sceneDialog.close(); }
  sceneDialog.addEventListener('close', function () {
    document.documentElement.classList.remove('scene-open');
    if (!sceneDialog.open && S.booth) exitBooth(true);
    if (!sceneDialog.open && currentRoute() === 'denah') updateURL(S.route);
    if (!sceneDialog.open && ctl) ctl.reset();
  });

 
  // ============================================================
  // HERO
  // ============================================================
  function renderHero() {
    var title = $('#hero h1');
    title.firstChild.nodeValue = CFG.titleTop;
    title.querySelector('span').firstChild.nodeValue = CFG.titleBottom + ' ';
    $('#introText').textContent = CFG.desc;
  }

  var motion = matchMedia('(prefers-reduced-motion: reduce)');
  function renderRail() {
    $('#rail').innerHTML = BOOTHS.map(function (b) {
      return '<button class="rchip" style="--c:' + boothColor(b) + '" data-act="booth" data-id="' + b.id + '" aria-label="Booth ' + b.id.slice(1) + '">' + b.id.slice(1) + '</button>';
    }).join('');
  }
 
  // ---------- isi panel booth ----------
  function boothPeople(b, color) {
    var list = (b.people || []).map(person).filter(function (p) { return p.name; });
    if (!list.length) return '<div class="bp-person soon"><div class="bp-av">?</div><div>Segera diumumkan</div></div>';
    return list.map(function (p) {
      var has = !!p.photo, sub = [p.major, p.campus].filter(Boolean).join(' · ') || p.role || '';
      return '<div class="bp-person"><div class="bp-av' + (has ? ' has' : '') + '" style="--c:' + color + '"' + (has ? ' data-act="photo" data-src="' + esc(p.photo) + '" data-cap="' + esc(p.name + (sub ? ' · ' + sub : '')) + '"' : '') + '>' +
        '<span>' + esc(p.name.trim().charAt(0).toUpperCase()) + '</span>' + (has ? '<img width="160" height="160" src="' + esc(p.photo) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.remove()">' : '') + '</div>' +
        '<div><div class="bp-pn">' + esc(p.name) + '</div>' + (sub ? '<div class="bp-ps">' + esc(sub) + '</div>' : '') + '</div></div>';
    }).join('');
  }
  function boothPanel(b) {
    var color = boothColor(b), facs = b.faculties.map(byId).filter(Boolean), topics = b.topics || (facs.length ? ASK : []);
    var jur = facs.length
      ? '<div class="bp-sec"><div class="bp-lbl">Contoh jurusan dalam rumpun ini</div>' + facs.map(function (f) {
        return '<div class="bp-fac" style="--fc:' + f.color + '"><div class="bp-fac-h"><i>' + esc(f.icon) + '</i>' + esc(f.name) + '</div>' +
          '<div class="bp-chips">' + f.majors.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div></div>';
      }).join('') + '</div>'
      : '<div class="bp-sec"><div class="bp-lbl">Tentang booth ini</div><div class="bp-note">' + esc(b.note || 'Booth umum. Detail segera diumumkan.') + '</div></div>';
    var ask = topics.length ? '<div class="bp-sec"><div class="bp-lbl">Bisa kamu tanyakan</div><div class="bp-chips ask">' + topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div>' : '';
    var idx = boothIdx(b.id);
    return '<div class="bp-top"><span class="bp-id">' + esc(b.id) + '</span><span class="bp-cnt">' + (idx + 1) + ' / ' + BOOTHS.length + '</span><button class="bp-x" data-act="exit">Keluar booth</button></div>' +
      '<div class="bp-name">' + esc(b.name.replace(/^Booth\s+/i, '')) + '</div>' + jur +
      '<div class="bp-sec"><div class="bp-lbl">Kakak yang berjaga</div>' + boothPeople(b, color) + '</div>' + ask +
      '<div class="bp-nav"><button data-act="navb" data-d="-1">‹ Sebelumnya</button><button data-act="navb" data-d="1">Berikutnya ›</button></div>';
  }
 
  // ---------- pilih / keluar booth ----------
  function selectBooth(id, fromCtl) {
    var b = boothById(id); if (!b) return;
    openScene();
    S.booth = b.id;
    hero.classList.add('in-booth');
    panel.style.setProperty('--c', boothColor(b));
    var previous = panel.contains(document.activeElement) ? document.activeElement : null;
    panel.innerHTML = boothPanel(b); panel.classList.add('show'); panel.scrollTop = 0;
    if (previous) {
      var selector = previous.dataset.d ? '.bp-nav [data-d="' + previous.dataset.d + '"]' : '.bp-x';
      $(selector, panel).focus();
    }
    if (!previous) $('.bp-x', panel).focus({preventScroll:true});
    if (ctl && !fromCtl) ctl.select(b.id);
    syncUI();
    updateURL(b.id.toLowerCase());
  }
  function exitBooth(fromCtl) {
    if (sceneDialog.open && panel.contains(document.activeElement)) {
      $('.scene-close').focus({preventScroll:true});
    }
    S.booth = null; syncUI();
    hero.classList.remove('in-booth'); panel.classList.remove('show');
    if (ctl && !fromCtl) ctl.select(null);
    if (boothById(currentRoute().toUpperCase())) updateURL(sceneDialog.open ? 'denah' : S.route);
  }
  function navBooth(d) {
    var i = boothIdx(S.booth), n = BOOTHS.length;
    i = i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n;
    openScene(); selectBooth(BOOTHS[i].id);
  }
 
  // ---------- sinkron tampilan ----------
  function syncUI() {
    $$('.rchip').forEach(function (c) { c.classList.toggle('on', c.dataset.id === S.booth); });
    $$('.tile').forEach(function (c) { c.classList.toggle('on', c.dataset.id === S.booth); });
  }
  // ---------- inisialisasi 3D ----------
  function showFallback() {
    ctl = null;
    $('#heroFallback').hidden = false;
    $('#ctrls').hidden = true;
  }
  function init3d() {
    var host = $('#hero3d');
    try {
      if (!window.Expo3D) throw new Error('booth3d.js tidak termuat');
      ctl = window.Expo3D.init({
        container: host,
        booths: BOOTHS.map(function (b) { return { id: b.id, name: b.name, color: boothColor(b) }; }),
        onSelect: function (id) { if (id) selectBooth(id, true); else exitBooth(true); }
      });
    } catch (e) {
      showFallback();
      if (window.console) console.warn('[3D]', e.message || e);
    }
    if (ctl) {
      $('#heroFallback').hidden = true;
      $('#ctrls').hidden = false;
    }
    host.addEventListener('webglcontextlost', function (event) {
      event.preventDefault();
      showFallback();
    }, true);
    host.addEventListener('pointerdown', function () { hero.classList.add('touched'); });
  }
 
  // ============================================================
  // INFO DAN HITUNG MUNDUR
  // ============================================================
  function renderInfo() {
    $('#eventContact').innerHTML = contactMarkup('btn ghost');
    var date = new Date(CFG.date);
    var items = CFG.info.map(function (item) {
      if (item.l !== 'Tanggal' || !CFG.date || isNaN(date.getTime()) || item.v !== 'Segera diumumkan') return item;
      return Object.assign({}, item, { v: date.toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
      }) });
    });
    var pending = items.filter(function (item) { return item.v === 'Segera diumumkan'; });
    if (pending.length === 2 && pending[0].l === 'Tanggal' && pending[1].l === 'Lokasi') {
      items = [{ icon: pending[0].icon, l: 'Tanggal dan lokasi', v: pending[0].v }].concat(
        items.filter(function (item) { return !pending.includes(item); })
      );
    }
    $('#infoCards').innerHTML = items.map(function (i) {
      return '<div class="info-item"><div class="info-ic">' + i.icon + '</div><div><div class="info-l">' + esc(i.l) + '</div><div class="info-v">' + esc(i.v) + '</div></div></div>';
    }).join('');
  }
  function tick() {
    var box = $('#count'), t = CFG.date ? new Date(CFG.date).getTime() : NaN;
    box.hidden = isNaN(t);
    if (box.hidden) return;
    var diff = Math.max(0, t - Date.now());
    var v = { d: Math.floor(diff / 86400000), h: Math.floor(diff % 86400000 / 3600000), m: Math.floor(diff % 3600000 / 60000), s: Math.floor(diff % 60000 / 1000) };
    Object.keys(v).forEach(function (k) { var n = box.querySelector('[data-u="' + k + '"]'); if (n) n.textContent = pad(v[k]); });
    $('#countTitle').textContent = diff === 0 ? 'Hari-H! Yuk gabung' : 'Menuju Campus Expo';
  }
 
  // ============================================================
  // DAFTAR BOOTH
  // ============================================================
  function renderTiles() {
    $('#boothTiles').innerHTML = BOOTHS.map(function (b) {
      var fields = b.faculties.map(byId).filter(Boolean);
      var examples = fields.flatMap(function (field) {
        return field.majors.slice(0, fields.length === 1 ? 3 : 1);
      });
      var sub = examples.slice(0, 3).join(', ') || b.note || '';
      return '<button class="tile' + (S.booth === b.id ? ' on' : '') + '" style="--c:' + boothColor(b) + '" data-act="booth" data-id="' + esc(b.id) + '">' +
        '<div class="tile-art" style="background-image:url(assets/cover-' + ((boothIdx(b.id) % 5) + 1) + '.webp)"><b>BOOTH ' + esc(b.id) + '</b></div>' +
        '<h2>' + esc(b.name.replace(/^Booth\s+/i, '')) + '</h2><p>' + esc(sub) + '</p></button>';
    }).join('');
  }
 
  // ============================================================
  // KUIS
  // ============================================================
  var qz = { i: -1, score: {} };
  function renderQuiz() {
    var el = $('#quiz'), total = QUIZ.length;
    if (qz.i === -1) {
      el.innerHTML = '<div class="q-intro"><h3>Bidang apa yang cocok buatmu?</h3><button class="btn" data-act="qstart">Mulai Kuis</button></div>';
      return;
    }
    if (qz.i >= total) {
      var ranked = FAC.map(function (f) { return { f: f, s: qz.score[f.id] || 0 }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
      el.innerHTML = '<h3 class="q-step" tabindex="-1">Hasil kuismu</h3><div class="q-res-head">Tiga bidang ini paling sesuai dengan jawabanmu.</div>' +
        '<div class="q-res">' + ranked.map(function (r, i) {
          var booth = BOOTHS.find(function (b) { return b.faculties.indexOf(r.f.id) >= 0; });
          var destination = booth ? 'Lihat booth ' + esc(booth.id) : 'Lihat semua booth';
          return '<button class="q-card" style="--c:' + r.f.color + '" data-act="' + (booth ? 'booth' : 'lineup') + '" data-id="' + (booth ? booth.id : '') + '"><div class="q-rank">#' + (i + 1) + ' COCOK</div><div class="q-icon">' + r.f.icon + '</div><div class="q-name">' + esc(r.f.name) + '</div><div class="q-sub">' + r.s + ' dari ' + total + ' jawaban nyambung</div><span class="q-destination">' + destination + '</span></button>';
        }).join('') + '</div><button class="btn ghost" data-act="qstart">↻ Ulangi Kuis</button>';
      $('h3', el).focus();
      return;
    }
    var q = QUIZ[qz.i];
    el.innerHTML = '<div class="q-dots">' + QUIZ.map(function (_, i) { return '<i class="' + (i <= qz.i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="q-step" id="questionStep">Pertanyaan ' + (qz.i + 1) + ' / ' + total + '</div><h3 class="q-q" tabindex="-1" aria-describedby="questionStep">' + esc(q.q) + '</h3>' +
      '<div class="q-opts">' + q.o.map(function (o, i) { return '<button class="q-opt" data-act="qpick" data-i="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>';
    $('h3', el).focus();
  }
 
  // ============================================================
  // AKSI UMUM
  // ============================================================
  function contactMarkup(className) {
    var url = (CFG.askUrl || '').trim();
    if (!/^https:\/\/[^/\s]+/i.test(url)) return '<span class="contact-note">Kontak panitia menyusul.</span>';
    return '<a class="' + className + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Tanya Panitia</a>';
  }
  function share() {
    var text = CFG.shareText;
    var url = location.href;
    if (navigator.share) navigator.share({ title: CFG.shareTitle, text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(function () { say('🔗 Teks & link disalin!'); }, function () { say('Gagal menyalin, salin link dari address bar ya'); });
    else say('Salin link dari address bar ya');
  }
  function openPhoto(src, cap) { (sceneDialog.open ? sceneDialog : document.body).appendChild($('#lightbox')); $('#lbImg').src = src; $('#lbCap').textContent = cap || ''; $('#lightbox').classList.add('open'); }
  function closePhoto() { $('#lightbox').classList.remove('open'); }
 
  // ---------- satu pintu untuk semua klik ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-go]');
    if (!b) { if (e.target.closest('#lightbox')) closePhoto(); return; }
    var a = b.dataset.act || b.dataset.go, id = b.dataset.id;
    switch (a) {
      case 'lineup': navigate('booths'); break;
      case 'booth': selectBooth(id); break;
      case 'exit': exitBooth(); break;
      case 'navb': navBooth(+b.dataset.d); break;
      case 'gohero': openScene(); break;
      case 'overview': exitBooth(); break;
      case 'close-scene': closeScene(); break;
      case 'share': share(); break;
      case 'qstart': qz.i = 0; qz.score = {}; renderQuiz(); break;
      case 'qpick': var o = QUIZ[qz.i] && QUIZ[qz.i].o[+b.dataset.i]; if (o) { o.s.forEach(function (x) { qz.score[x] = (qz.score[x] || 0) + 1; }); qz.i++; renderQuiz(); } break;
      case 'photo': openPhoto(b.dataset.src, b.dataset.cap); break;
    }
  });
  $('#ctrls').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !ctl) return;
    if (b.dataset.k === 'in') ctl.zoom(0.8); else if (b.dataset.k === 'out') ctl.zoom(1.25); else exitBooth();
  });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { closePhoto(); }
    else if (S.booth && sceneDialog.open) {
      if (e.key === 'ArrowRight') navBooth(1); else if (e.key === 'ArrowLeft') navBooth(-1);
    }
  });
 
  // ---------- navigasi atas ----------
  var nav = $('#nav'), links = $('#navLinks'), burger = $('#navBurger');
  var scenery = $('.landscape'), scrollFrame = 0;
  var skies = $$('main > section > .sky');
  var quizSection = $('#kuis');
  function lift(section, top, height) {
    // Gerak berakhir sebelum kontrol mencapai bagian tengah layar.
    var entry = motion.matches ? 0 : Math.max(0, Math.min(1, (top/height-.38)/.62));
    section.style.setProperty('--enter', (entry*entry).toFixed(4));
  }
  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(function(){
      scrollFrame=0;
      var y = Math.max(0,window.scrollY);
      var height = Math.max(1,innerHeight);
      var range = document.documentElement.scrollHeight-height;
      var navHeight = nav.offsetHeight;
      var sections = skies.filter(function(sky){return !sky.parentElement.hidden;}).map(function(sky){
        return {sky:sky,top:sky.getBoundingClientRect().top};
      });
      nav.classList.toggle('scrolled',y>40);
      nav.style.setProperty('--progress',range>0?Math.min(y/range,1):0);
      sections.forEach(function(item) {
        var offset = motion.matches ? 0 : Math.min(1,Math.max(-1,(item.top-navHeight)/height));
        item.sky.style.setProperty('--shift',offset.toFixed(4));
        var section=item.sky.parentElement;
        if(section===quizSection) lift(section,item.top,height);
      });
      if(S.route!=='hero') return;
      var travel=motion.matches ? 0 : Math.min(y,height);
      scenery.style.setProperty('--hills', Math.min(84,travel*.19)+'px');
      scenery.style.setProperty('--trees', Math.min(44,travel*.10)+'px');
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  window.addEventListener('resize', onScroll, {passive:true});
  if('ResizeObserver' in window) new ResizeObserver(onScroll).observe($('main'));
  function setMenu(open) {
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  }
  burger.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) {
    if (e.target.closest('a') && links.classList.contains('open')) {
      setMenu(false);
      burger.focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && links.classList.contains('open')) {
      setMenu(false);
      burger.focus({ preventScroll: true });
    }
  });
  function dismissMenu(e) {
    if (!links.contains(e.target) && !burger.contains(e.target) && links.classList.contains('open')) setMenu(false);
  }
  document.addEventListener('focusin', dismissMenu);
  document.addEventListener('pointerdown', dismissMenu);
  matchMedia('(max-width: 1000px)').addEventListener('change', function () { setMenu(false); });
  $('.lb-x').addEventListener('click', closePhoto);
 
  var line=$('.marquee-line'), pill=$('#navPill');
  var pair=line.firstElementChild;
  // Dua kelompok identik membuat akhir gerakan tersambung kembali ke awal.
  for(var i=1;i<10;i++){
    var copy=pair.cloneNode(true);
    copy.setAttribute('aria-hidden','true');
    line.appendChild(copy);
  }
  motion.addEventListener('change',function(){
    onScroll();
  });
  function movePill(animate) {
    var current=$('a.on',links);
    if(!current || !current.offsetWidth) return;
    links.classList.toggle('pill-ready',animate && !motion.matches);
    pill.style.width=current.offsetWidth+'px';
    pill.style.transform='translateX('+current.offsetLeft+'px)';
  }
  if ('ResizeObserver' in window) new ResizeObserver(function(){movePill(false);}).observe(links);
  window.addEventListener('resize',function(){movePill(false);});
  document.fonts.ready.then(function(){movePill(false);});
  links.addEventListener('click', function(event){
    var link=event.target.closest('a');
    if (!link || motion.matches || !link.animate) return;
    link.animate([{scale:1},{scale:.9,offset:.28},{scale:1.07,offset:.69},{scale:1}],{duration:420,easing:'ease-out'});
  });

  var pageAnimation;
  function enterPage(id,direction) {
    if (motion.matches || !document.body.animate) return;
    if (pageAnimation) pageAnimation.cancel();
    var page=$('#'+id);
    pageAnimation=page.animate([
      {opacity:.14,transform:'translate3d('+(direction*6)+'vw,0,0)',clipPath:'inset(0 0 0 0 round 52px)'},
      {opacity:1,transform:'translate3d(0,0,0)',clipPath:'inset(0 0 0 0 round 0px)'}
    ],{duration:480,easing:'cubic-bezier(.2,.82,.25,1)'});
    $$('.tile,.info-item,#committee .deck',page).slice(0,12).forEach(function(item,i){
      item.animate([{opacity:0,translate:'0 28px'},{opacity:1,translate:'0 0'}],
        {duration:400,delay:50+Math.min(i*38,245),fill:'backwards',easing:'cubic-bezier(.2,.82,.25,1)'});
    });
  }
  function setupReveal() {
    var els = $$('.sec:not(#kuis) .rv');
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  renderHero(); renderRail(); renderInfo();
  renderTiles();
  renderQuiz();
  $('#footLinks').innerHTML = (CFG.socials || []).filter(function (s) { return s.url; }).map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + ' · ' + esc(s.handle) + '</a>'; }).join('');
  setupReveal();
  tick();
  if (!$('#count').hidden) setInterval(tick, 1000);

  var pages = $$('main > [data-page]');
  var navAnchors = $$('#navLinks a');
  var initialPage = true;
  function loadDream() {
    if (window.loadBundledDream) return window.loadBundledDream();
    var script = document.createElement('script');
    script.id = 'dream-script';
    script.src = 'dream.js';
    script.onerror = function () {
      script.remove();
      var retry = document.createElement('button');
      retry.className = 'btn';
      retry.textContent = 'Muat ulang Dream Wall';
      retry.onclick = loadDream;
      $('#dreamWall .wrap').replaceChildren(retry);
    };
    document.head.appendChild(script);
  }
  function showPage(id) {
    var previous=S.route;
    var change=!initialPage && previous!==id;
    initialPage=false;
    if (id !== 'panitia' && $('#crewDialog').open) $('#crewDialog').close();
    S.route = id;
    if (id === 'dream' && !$('#dream-script') && !$('#dreamWall').shadowRoot) loadDream();
    pages.forEach(function (section) { section.hidden = section.dataset.page !== id; });
    navAnchors.forEach(function (link) {
      var active = link.dataset.route === id;
      link.classList.toggle('on', active);
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    movePill(change);
    window.scrollTo({top:0,behavior:'instant'});
    onScroll();
    if(change){
      var order=navAnchors.map(function(a){return a.dataset.route;});
      enterPage(id,order.indexOf(id)>order.indexOf(previous)?1:-1);
    }
  }

  function navigate(id) {
    updateURL(id, true);
    renderRoute(id);
  }
  $$('a[data-route]').forEach(function (link) {
    if (localFile) link.href = '#' + link.dataset.route;
    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(link.dataset.route);
    });
  });
  function renderRoute(id) {
    if ($('#campusDialog').open) $('#campusDialog').close();
    if (id === 'denah') { showPage('booths'); if (S.booth) exitBooth(); openScene(); return; }
    if (id==='kuis' || id==='kampus' || id==='expo-hunt') {
      closeScene();
      if(initialPage || S.route!=='hero') showPage('hero');
      $('#'+id).scrollIntoView({behavior:motion.matches?'instant':'smooth'});
      return;
    }
    var booth = boothById(id.toUpperCase());
    if (booth) {
      showPage('booths');
      selectBooth(booth.id);
      return;
    }
    closeScene();
    showPage(pages.some(function (section) { return section.dataset.page === id; }) ? id : 'hero');
    syncUI();
  }
  function restoreRoute() {
    var id = currentRoute();
    if (!localFile) updateURL(id);
    renderRoute(id);
  }
  restoreRoute();
  window.addEventListener('popstate', restoreRoute);
  window.addEventListener('hashchange', function () {
    if (location.hash && !localFile) restoreRoute();
  });
})();
