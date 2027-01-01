// ============================================================
// CAMPUS EXPO — logika halaman
// Data acara diambil dari data.js.
// ============================================================
(function () {
  'use strict';
  var D = window.EXPO, CFG = D.CONFIG, FAC = D.FACULTIES, QUIZ = D.QUIZ,
    STANDS = D.STANDS;
 
  // ---------- helper ----------
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function standById(id) { return STANDS.filter(function (b) { return b.id === id; })[0]; }
  function standIdx(id) { for (var i = 0; i < STANDS.length; i++) if (STANDS[i].id === id) return i; return -1; }
  function standStyle(b) {
    return '--c:' + b.color + ';--ink:' + b.ink;
  }
  STANDS.forEach(function (b) {
    var rgb = b.color.slice(1).match(/../g).map(function (part) {
      var n = parseInt(part, 16) / 255;
      return n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
    });
    b.ink = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.18 ? '#10101a' : '#fff';
  });
  var toastT;
    function say(m, type) {
      var el = $('#toast'); (sceneDialog.open ? sceneDialog : document.body).appendChild(el); el.textContent = m; el.className = 'toast';
      if (type) el.classList.add(type);
      el.classList.add('show');
      clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('show'); }, 2600);
    }
 
  var S = { stand: null, route: "hero" };
  var paths = {
    hero: '/', stands: '/stand', dream: '/dream', panitia: '/panitia', stories: '/stories',
    kuis: '/kuis', kampus: '/kampus', 'campus-hunt': '/campus-hunt', denah: '/denah'
  };
  STANDS.forEach(function (b) {
    paths[b.id.toLowerCase()] = '/stand-' + b.id.slice(1);
  });
  var localFile = !!window.bundledStories || location.protocol === 'file:' || /\/CAMPEX27\.html$/i.test(location.pathname);
  function routeURL(id) {
    return (localFile ? location.pathname : paths[id]) + location.search + (localFile ? '#' + id : '');
  }
  var seo = $('#pageMetadata');
  if (seo) seo = JSON.parse(seo.textContent);
  function syncMetadata(path) {
    if (!seo || !seo.pages[path]) return;
    var page = seo.pages[path], canonical = seo.origin + path;
    document.title = page.title;
    $('link[rel="canonical"]').href = canonical;
    $('meta[property="og:url"]').content = canonical;
    $$('meta[property="og:title"],meta[name="twitter:title"]').forEach(function (el) { el.content = page.title; });
    $$('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]').forEach(function (el) { el.content = page.description; });
    var schema = $('#eventSchema');
    if (path !== '/' && schema) schema.remove();
    if (path === '/' && !schema) {
      schema = document.createElement('script');
      schema.id = 'eventSchema';
      schema.type = 'application/ld+json';
      schema.textContent = JSON.stringify(seo.graph);
      document.head.appendChild(schema);
    }
  }
  function updateURL(id, push) {
    syncMetadata(paths[id]);
    var url = routeURL(id);
    if (location.pathname + location.search + location.hash === url) return;
    if (push) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  }
  function currentRoute() {
    var legacy = location.hash.slice(1).toLowerCase();
    if (legacy === 'info' || location.pathname === '/info') return 'stories';
    if (legacy === 'booths') return 'stands';
    if (legacy === 'expo-hunt') return 'campus-hunt';
    legacy = legacy.replace(/^b(?=[0-9]+$)/, 's');
    if (Object.prototype.hasOwnProperty.call(paths, legacy)) return legacy;
    var pathname = location.pathname.replace(/\.html$/, '');
    return Object.keys(paths).find(function (id) { return paths[id] === pathname; }) || 'hero';
  }

  var ctl = null;
  var hero = $('#scene'), panel = $('#bpanel');
 
  var sceneDialog = $('#sceneDialog'), sceneReady = false, sceneScripts;
  function loadSceneScripts() {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = '/api/dreams?denah=script';
      script.onload = resolve;
      script.onerror = function () { reject(new Error('Gagal memuat denah 3D')); };
      document.head.appendChild(script);
    });
  }
  var sceneVersion = 0, sceneTimer;
  async function mapIsOpen() {
    if (localFile) return false;
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 7000);
    try {
      var response = await fetch('/api/dreams?denah=1', {cache:'no-store',signal:controller.signal});
      return response.ok && (await response.json()).open === true;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
  function comingSoon() {
    clearTimeout(sceneTimer);
    if (S.stand) exitStand();
    hero.classList.remove('available');
    $('#sceneLoading').hidden = true;
    $('#sceneSoon').hidden = false;
    $('.scene-close').focus({preventScroll:true});
  }
  async function checkActiveMap() {
    clearTimeout(sceneTimer);
    if (document.hidden || !sceneDialog.open || !hero.classList.contains('available')) return;
    var version = sceneVersion;
    var open = await mapIsOpen();
    if (version !== sceneVersion || !sceneDialog.open) return;
    if (!open) comingSoon();
    else sceneTimer = setTimeout(checkActiveMap, 60000);
  }
  document.addEventListener('visibilitychange', checkActiveMap);
  async function openScene(id) {
    var version = ++sceneVersion;
    clearTimeout(sceneTimer);
    if (S.stand) exitStand();
    hero.classList.remove('available');
    $('#sceneSoon').hidden = true;
    $('#sceneLoading').hidden = false;
    if (!sceneDialog.open) {
      sceneDialog.showModal();
      document.documentElement.classList.add('scene-open');
    }
    updateURL(id ? id.toLowerCase() : 'denah');
    var open = await mapIsOpen();
    if (version !== sceneVersion || !sceneDialog.open) return;
    if (!open) return comingSoon();
    if (!sceneReady) {
      try {
        if (!sceneScripts) sceneScripts = loadSceneScripts();
        await sceneScripts;
      } catch {
        sceneScripts = null;
        if (version === sceneVersion && sceneDialog.open) comingSoon();
        return;
      }
      if (version !== sceneVersion || !sceneDialog.open) return;
    }
    hero.classList.add('available');
    $('#sceneLoading').hidden = true;
    if (!sceneReady) {
      init3d();
      sceneReady = true;
    }
    if (id) selectStand(id);
    sceneTimer = setTimeout(checkActiveMap, 60000);
  }
  function closeScene() { if (sceneDialog.open) sceneDialog.close(); }
  sceneDialog.addEventListener('close', function () {
    if (sceneDialog.open) return;
    sceneVersion++;
    clearTimeout(sceneTimer);
    hero.classList.remove('available');
    document.documentElement.classList.remove('scene-open');
    if (S.stand) exitStand(true);
    if (currentRoute() === 'denah' || standById(currentRoute().toUpperCase())) updateURL(S.route);
    if (ctl) ctl.reset();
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
    $('#rail').innerHTML = STANDS.map(function (b) {
      return '<button class="rchip" style="' + standStyle(b) + '" data-act="stand" data-id="' + b.id + '" aria-label="Stand ' + b.id.slice(1) + '">' + b.id.slice(1) + '</button>';
    }).join('');
  }
 
  // ---------- isi panel stand ----------
  function standPanel(b) {
    var idx = standIdx(b.id);
    var majors = b.majors.map(function (major) {
      return '<li>' + esc(major) + '</li>';
    }).join('');
    return '<div class="bp-top"><span class="bp-id">Stand ' + pad(idx + 1) + '</span><button class="bp-x" data-act="exit">Keluar stand</button></div>' +
      '<div class="bp-name">' + esc(b.name) + '</div>' +
      '<div class="bp-sec"><div class="bp-lbl">Jurusan</div><ul class="bp-majors">' + majors + '</ul></div>' +
      '<div class="bp-nav"><button data-act="navb" data-d="-1">‹ Sebelumnya</button><button data-act="navb" data-d="1">Berikutnya ›</button></div>';
  }

  // ---------- pilih / keluar stand ----------
  function selectStand(id, fromCtl) {
    var b = standById(id); if (!b) return;
    if (!sceneDialog.open || !hero.classList.contains('available')) return;
    S.stand = b.id;
    hero.classList.add('in-stand');
    panel.style.setProperty('--c', b.color);
    panel.style.setProperty('--ink', b.ink);
    var previous = panel.contains(document.activeElement) ? document.activeElement : null;
    panel.innerHTML = standPanel(b); panel.classList.add('show'); panel.scrollTop = 0;
    if (previous) {
      var selector = previous.dataset.d ? '.bp-nav [data-d="' + previous.dataset.d + '"]' : '.bp-x';
      $(selector, panel).focus();
    }
    if (!previous) $('.bp-x', panel).focus({preventScroll:true});
    if (ctl && !fromCtl) ctl.select(b.id);
    syncUI();
    updateURL(b.id.toLowerCase());
  }
  function exitStand(fromCtl) {
    if (sceneDialog.open && panel.contains(document.activeElement)) {
      $('.scene-close').focus({preventScroll:true});
    }
    S.stand = null; syncUI();
    hero.classList.remove('in-stand'); panel.classList.remove('show');
    if (ctl && !fromCtl) ctl.select(null);
    if (standById(currentRoute().toUpperCase())) updateURL(sceneDialog.open ? 'denah' : S.route);
  }
  function navStand(d) {
    var i = standIdx(S.stand), n = STANDS.length;
    i = i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n;
    selectStand(STANDS[i].id);
  }
 
  // ---------- sinkron tampilan ----------
  function syncUI() {
    $$('.rchip').forEach(function (c) { c.classList.toggle('on', c.dataset.id === S.stand); });
    $$('.tile').forEach(function (c) { c.classList.toggle('on', c.dataset.id === S.stand); });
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
      if (!window.Expo3D) throw new Error('stand3d.js tidak termuat');
      ctl = window.Expo3D.init({
        container: host,
        stands: STANDS,
        onSelect: function (id) { if (id) selectStand(id, true); else exitStand(true); }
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
  // STORIES
  // ============================================================
  function storyArticle(story, index) {
    var article = document.createElement('article');
    article.className = 'alumni-story';
    if (story.photo) {
      var photo = document.createElement('img');
      photo.loading = index ? 'lazy' : 'eager';
      photo.decoding = 'async';
      if (!index) photo.fetchPriority = 'high';
      photo.alt = 'Foto ' + story.name;
      photo.src = story.photo;
      var figure = document.createElement('figure');
      var frame = document.createElement('div');
      frame.className = 'story-photo';
      if (story.zoom) photo.style.setProperty('--zoom', story.zoom);
      if (story.focusY != null) photo.style.setProperty('--focus-y', story.focusY + '%');
      frame.append(photo);
      figure.append(frame);
      article.append(figure);
    } else {
      article.classList.add('text-only');
    }
    var content = document.createElement('div');
    content.className = 'story-text';
    function line(tag, style, value) {
      var el = document.createElement(tag);
      el.className = style;
      el.textContent = value;
      content.append(el);
      return el;
    }
    line('p', 'story-route', [story.pathway, story.year && 'Angkatan ' + story.year].filter(Boolean).join(' · '));
    line('h2', 'story-name', story.name);
    var campus = line('div', 'story-school', '');
    var logo = D.campusLogo(story.university);
    if (logo) campus.append(logo);
    var label = document.createElement('div');
    var university = document.createElement('strong');
    university.textContent = story.university;
    label.append(university, document.createElement('br'), story.major);
    campus.append(label);
    story.paragraphs.forEach(function (text) { line('p', 'story-body', text); });
    article.append(content);
    return article;
  }
  var readingStories = false;
  async function getStories() {
    if (window.bundledStories) return window.bundledStories;
    var response = await fetch('stories.json');
    if (!response.ok) throw Error('Stories');
    return response.json();
  }
  async function loadStories() {
    if ($('#storyFeed').hasAttribute('data-initial')) {
      $$('#storyFeed .story-school').forEach(function (campus) {
        var logo = D.campusLogo($('strong', campus).textContent);
        if (logo) campus.prepend(logo);
      });
      $('#storyFeed').removeAttribute('data-initial');
    }
    if (readingStories || $('#storyFeed').children.length) return;
    readingStories = true;
    var feed = $('#storyFeed'), status = $('#storyStatus');
    $('#storyRetry').hidden = true;
    $('#storyEmpty').hidden = true;
    status.textContent = 'Memuat cerita…';
    try {
      const rows = await getStories();
      feed.replaceChildren(...rows.map(storyArticle));
      status.textContent = '';
      $('#storyEmpty').hidden = rows.length > 0;
    } catch {
      feed.replaceChildren();
      status.textContent = 'Cerita belum bisa dimuat. Periksa koneksimu dan coba lagi.';
      $('#storyRetry').hidden = false;
    } finally { readingStories = false; }
  }
  $('#storyRetry').onclick = loadStories;

  // ============================================================
  // DAFTAR STAND
  // ============================================================
  function renderTiles() {
    $('#standTiles').innerHTML = STANDS.map(function (b, index) {
      var preview = b.majors.slice(0, 3).map(function (major) {
        return '<span>' + esc(major) + '</span>';
      }).join('');
      var more = b.majors.length - 3;
      return '<a href="' + esc(routeURL(b.id.toLowerCase())) + '" class="tile' + (S.stand === b.id ? ' on' : '') + '" style="' + standStyle(b) + '" data-act="stand" data-id="' + b.id + '" aria-haspopup="dialog">' +
        '<div class="tile-art"><b>STAND ' + pad(index + 1) + '</b></div>' +
        '<h2>' + esc(b.name) + '</h2><p class="tile-majors">' + preview + '</p>' +
        (more > 0 ? '<span class="tile-more">+' + more + ' jurusan lainnya</span>' : '') + '</a>';
    }).join('');
  }
 
  // ============================================================
  // KUIS
  // ============================================================
  var qz = { i: -1, score: {} };
  function renderQuiz() {
    var el = $('#quiz'), total = QUIZ.length;
    if (qz.i === -1) {
      el.innerHTML = '<div class="q-intro"><h3>Jurusan apa yang cocok buatmu?</h3><button class="btn" data-act="qstart">Mulai Kuis</button></div>';
      return;
    }
    if (qz.i >= total) {
      var ranked = FAC.map(function (f) { return { f: f, s: qz.score[f.id] || 0 }; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
      el.innerHTML = '<h3 class="q-step" tabindex="-1">Hasil kuismu</h3><div class="q-res-head">Tiga bidang ini paling sesuai dengan jawabanmu.</div>' +
        '<div class="q-res">' + ranked.map(function (r, i) {
          var stand = STANDS.find(function (b) { return b.faculties.indexOf(r.f.id) >= 0; });
          var destination = stand ? 'Lihat stand ' + esc(stand.id.slice(1)) : 'Lihat semua stand';
          return '<button class="q-card" style="--c:' + r.f.color + '" data-act="' + (stand ? 'stand' : 'lineup') + '" data-id="' + (stand ? stand.id : '') + '"><div class="q-rank">#' + (i + 1) + ' COCOK</div><div class="q-icon">' + r.f.icon + '</div><div class="q-name">' + esc(r.f.name) + '</div><div class="q-sub">' + r.s + ' dari ' + total + ' jawaban nyambung</div><span class="q-destination">' + destination + '</span></button>';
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
  function share() {
    var text = CFG.shareText;
    var url = location.href;
    if (navigator.share) navigator.share({ title: document.title, text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(function () { say('🔗 Teks & link disalin!'); }, function () { say('Gagal menyalin, salin link dari address bar ya'); });
    else say('Salin link dari address bar ya');
  }
  function openPhoto(src, cap) { (sceneDialog.open ? sceneDialog : document.body).appendChild($('#lightbox')); $('#lbImg').src = src; $('#lbCap').textContent = cap || ''; $('#lightbox').classList.add('open'); }
  function closePhoto() { $('#lightbox').classList.remove('open'); }
 
  // ---------- satu pintu untuk semua klik ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act],[data-go]');
    if (!b) { if (e.target.closest('#lightbox')) closePhoto(); return; }
    if (b.matches('a[href]')) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
    }
    var a = b.dataset.act || b.dataset.go, id = b.dataset.id;
    switch (a) {
      case 'lineup': navigate('stands'); break;
      case 'stand':
        if (sceneDialog.open) selectStand(id);
        else openScene(id);
        break;
      case 'exit': exitStand(); break;
      case 'navb': navStand(+b.dataset.d); break;
      case 'gohero': openScene(); break;
      case 'overview': exitStand(); break;
      case 'close-scene': closeScene(); break;
      case 'share': share(); break;
      case 'qstart': qz.i = 0; qz.score = {}; renderQuiz(); break;
      case 'qpick': var o = QUIZ[qz.i] && QUIZ[qz.i].o[+b.dataset.i]; if (o) { o.s.forEach(function (x) { qz.score[x] = (qz.score[x] || 0) + 1; }); qz.i++; renderQuiz(); } break;
      case 'photo': openPhoto(b.dataset.src, b.dataset.cap); break;
    }
  });
  $('#ctrls').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !ctl) return;
    if (b.dataset.k === 'in') ctl.zoom(0.8); else if (b.dataset.k === 'out') ctl.zoom(1.25); else exitStand();
  });
  document.addEventListener('keydown', function (e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { closePhoto(); }
    else if (S.stand && sceneDialog.open) {
      if (e.key === 'ArrowRight') navStand(1); else if (e.key === 'ArrowLeft') navStand(-1);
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
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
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
      {opacity:.14,transform:'translate3d('+(direction*6)+'vw,0,0)'},
      {opacity:1,transform:'translate3d(0,0,0)'}
    ],{duration:480,easing:'cubic-bezier(.2,.82,.25,1)'});
    $$('.tile,#committee .deck',page).slice(0,12).forEach(function(item,i){
      item.animate([{opacity:0,translate:'0 28px'},{opacity:1,translate:'0 0'}],
        {duration:400,delay:50+Math.min(i*38,245),fill:'backwards',easing:'cubic-bezier(.2,.82,.25,1)'});
    });
  }
  function setupEvent() {
    const info = $('.event-info');
    const clock = $('.event-count');
    const fields = $$('b', clock);
    const start = Date.parse($('#eventDate time').dateTime);
    const map = $('.event-map');
    let timer, mapTimer, visible = false;
    // Sisihkan ruang jam sejak awal agar peta tidak bergeser ketika digulir.
    clock.hidden = !(start > Date.now());

    function updateClock() {
      clearTimeout(timer);
      if (!visible || document.hidden) return;
      const left = start - Date.now();
      clock.hidden = !(left > 0);
      if (clock.hidden) return;
      const seconds = Math.ceil(left / 1000);
      const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60, seconds % 60];
      fields.forEach((field, i) => {
        const value = pad(parts[i]);
        if (field.textContent !== value) field.textContent = value;
      });
      timer = setTimeout(updateClock, (left - 1) % 1000 + 1);
    }

    // Tunda pembuatan iframe agar Google Maps tidak dimuat saat membuka Home.
    function loadMap() {
      const template = $('template', map);
      map.replaceChild(template.content, template);
    }
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target === info) {
            visible = entry.isIntersecting;
            updateClock();
          } else {
            // Lewati unduhan jika pengunjung hanya menggulir melewati lokasi.
            clearTimeout(mapTimer);
            if (entry.isIntersecting) {
              mapTimer = setTimeout(() => {
                observer.unobserve(map);
                loadMap();
              }, 250);
            }
          }
        }
      });
      observer.observe(info);
      observer.observe(map);
    } else {
      visible = true;
      updateClock();
      loadMap();
    }
    document.addEventListener('visibilitychange', updateClock);
  }

  function setupReveal() {
    var els = $$('.sec:not(#kuis) .rv');
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  if (localFile) $$('a[data-act="gohero"]').forEach(function (a) { a.href = '#denah'; });
  renderHero(); renderRail();
  renderTiles();
  renderQuiz();
  var socials = (CFG.socials || []).filter(function (s) { return s.url; });
  $('.foot-social').hidden = !socials.length;
  $('#footLinks').innerHTML = socials.map(function (s) {
    var label = esc(s.label + ' ' + s.handle);
    var icon = s.label.toLowerCase();
    var content = ['instagram', 'tiktok'].includes(icon)
      ? '<svg width="32" height="32" aria-hidden="true"><use href="#i-' + icon + '"/></svg>'
      : esc(s.label);
    return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + label + '" title="' + label + '">' + content + '</a>';
  }).join('');
  setupReveal();
  setupEvent();


  var pages = $$('main > [data-page]');
  var navAnchors = $$('#navLinks a');
  var initialPage = true;
  var dreamLoading = false, dreamAttempts = 0;
  async function loadDream() {
    var host = $('#dreamWall');
    if (dreamLoading || host.shadowRoot) return;
    dreamLoading = true;
    var status = $('.dream-loading p', host);
    var retry = $('.dream-loading button', host);
    status.textContent = 'Memuat Wall of Dream…';
    retry.hidden = true;
    var timer;
    try {
      if (window.loadBundledDream) {
        window.loadBundledDream(host);
        return;
      }
      // Ambil modul dan gaya bersamaan agar SVG tidak tampil tanpa ukuran.
      var suffix = dreamAttempts++ ? '?retry=' + Date.now() : '';
      var timeout = new Promise(function (_, reject) {
        timer = setTimeout(reject, 12000);
      });
      var assets = Promise.all([
        import('./dream.js' + suffix),
        fetch('dream.css' + suffix).then(function (response) {
          if (!response.ok || !response.headers.get('content-type')?.includes('text/css')) throw Error('dream.css');
          return response.text();
        })
      ]);
      var [module, css] = await Promise.race([assets, timeout]);
      if (!css.trim()) throw Error('dream.css');
      module.mountDream(host, css);
    } catch {
      // Jika inisialisasi terputus, tampilkan kembali tombol di luar Shadow DOM.
      if (host.shadowRoot) {
        var fresh = host.cloneNode(false);
        fresh.appendChild($('.dream-loading', host));
        host.replaceWith(fresh);
      }
      status.textContent = 'Wall of Dream belum berhasil dimuat.';
      retry.hidden = false;
      retry.onclick = loadDream;
    } finally {
      clearTimeout(timer);
      dreamLoading = false;
    }
  }
  // Gambar Beranda tidak diperlukan saat membuka tautan ke halaman lain.
  function loadHomeArt() {
    $$('[data-page="hero"] [data-src]').forEach(function (image) {
      image.setAttribute(image instanceof SVGElement ? 'href' : 'src', image.dataset.src);
      image.removeAttribute('data-src');
    });
  }
  function showPage(id) {
    var previous=S.route;
    var change=!initialPage && previous!==id;
    initialPage=false;
    if (id !== 'panitia' && $('#crewCard').open) $('#crewCard').close();
    if (id !== 'panitia' && $('#crewDialog').open) $('#crewDialog').close();
    S.route = id;
    if (id === 'hero') loadHomeArt();
    if (id === 'stories') loadStories();
    if (id === 'dream') loadDream();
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
    if (id === 'denah') { showPage('stands'); if (S.stand) exitStand(); openScene(); return; }
    if (id==='kuis' || id==='kampus' || id==='campus-hunt') {
      closeScene();
      if(initialPage || S.route!=='hero') showPage('hero');
      $('#'+id).scrollIntoView({behavior:motion.matches?'instant':'smooth'});
      return;
    }
    var stand = standById(id.toUpperCase());
    if (stand) {
      showPage('stands');
      openScene(stand.id);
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
