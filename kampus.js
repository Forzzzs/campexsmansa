(function () {
  'use strict';
  // Urutan sama dengan sprite kampus.webp, delapan kolom dan enam baris.
  const campuses = [
    ["Universitas Airlangga", "UNAIR"],
    ["Universitas Brawijaya", "UB"],
    ["Universitas Jember", "UNEJ"],
    ["Universitas Diponegoro", "UNDIP"],
    ["Universitas Gadjah Mada", "UGM Universitas Gajah Mada"],
    ["Universitas Udayana", "UNUD"],
    ["Universitas Mataram", "UNRAM"],
    ["Universitas Negeri Surabaya", "UNESA"],
    ["Universitas Negeri Malang", "UM"],
    ["Universitas Negeri Yogyakarta", "UNY"],
    ["Universitas Negeri Manado", "UNIMA"],
    ["UPN “Veteran” Jawa Timur", "UPNVJT"],
    ["UIN Sunan Ampel Surabaya", "UINSA"],
    ["Universitas Trunojoyo Madura", "UTM"],
    ["Universitas Madura", "UNIRA"],
    ["Universitas Muhammadiyah Gresik", "UMG"],
    ["Universitas Muhammadiyah Malang", "UMM"],
    ["Universitas Muhammadiyah Surabaya", "UMSURA UMSBY"],
    ["Universitas Muhammadiyah Jakarta", "UMJ"],
    ["Universitas Nahdlatul Ulama Surabaya", "UNUSA"],
    ["Universitas Hang Tuah", "UHT"],
    ["Universitas Internasional Semen Indonesia", "UISI"],
    ["Universitas Gresik", "UNIGRES"],
    ["Universitas Wijaya Kusuma Surabaya", "UWKS"],
    ["Universitas Katolik Widya Mandala Surabaya", "UKWMS"],
    ["Universitas Kristen Petra", "UKP PCU"],
    ["Universitas Surabaya", "UBAYA"],
    ["BINUS University", "BINUS"],
    ["Telkom University", "TEL-U TELKOM"],
    ["Institut Teknologi Sepuluh Nopember", "ITS"],
    ["Institut Teknologi Bandung", "ITB"],
    ["IPB University", "IPB"],
    ["Institut Teknologi PLN", "ITPLN"],
    ["Institut Teknologi Adhi Tama Surabaya", "ITATS"],
    ["Politeknik Elektronika Negeri Surabaya", "PENS"],
    ["Politeknik Perkapalan Negeri Surabaya", "PPNS"],
    ["Politeknik Negeri Malang", "POLINEMA"],
    ["Politeknik Negeri Jember", "POLIJE"],
    ["Politeknik Negeri Madiun", "PNM"],
    ["Politeknik Batu", "POLTEKBATU POLTEK BATU"],
    ["Politeknik Agraria STPN Yogyakarta", "STPN"],
    ["Poltekkes Kemenkes Surabaya", "POLKESBAYA"],
    ["Poltekkes Kemenkes Malang", "POLKESMA"],
    ["STIKES Hang Tuah Surabaya", "STIKES SHT STIKES HANGTUAH SURABAYA"],
    ["STIE Nahdlatul Ulama Trate Gresik", "STIENU"],
    ["IBMT College Malang", "IBMT"]
  ];
  const section = document.querySelector('#kampus');
  const lanes = section.querySelectorAll('.campus-lane');
  const dialog = document.querySelector('#campusDialog');
  const list = document.querySelector('#campusList');
  const search = document.querySelector('#campusSearch');
  const status = document.querySelector('#campusStatus');
  const showAll = document.querySelector('#allCampuses');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const normalize = text => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const keywords = campuses.map(([name,alias]) => [normalize(name), normalize(alias)]);
  const split = Math.ceil(campuses.length / 2);
  let visible = false;

  function sheetPosition(i) {
    return (i % 8 * 100 / 7) + '% ' + (Math.floor(i / 8) * 20) + '%';
  }

  function campus(i, tag) {
    const item = document.createElement(tag);
    const mark = document.createElement('span');
    mark.className = 'campus-logo';
    if ([28,33,42,46].includes(i+1)) mark.classList.add('wide');
    mark.setAttribute('aria-hidden','true');
    mark.style.backgroundPosition = sheetPosition(i);
    const label = document.createElement('span');
    label.textContent = campuses[i][0];
    item.append(mark, label);
    return item;
  }

  window.EXPO.campusLogo = function (name) {
    const index = campuses.findIndex(([campusName]) => normalize(campusName) === normalize(name));
    return index < 0 ? null : campus(index, 'span').firstElementChild;
  };

  function updateMotion() {
    section.classList.toggle('running', visible && !document.hidden && !dialog.open && !reduced.matches);
  }

  function populate() {
    if (section.classList.contains('loaded')) return;
    campuses.forEach((_,i) => lanes[i < split ? 0 : 1].append(campus(i, 'div')));
    // Dua baris identik bertemu tepat di tengah lintasan tanpa memindahkan elemen saat animasi.
    lanes.forEach(lane => {
      const track = lane.parentElement;
      track.style.setProperty('--loop-time', (lane.childElementCount * 5.4) + 's');
      const copy = lane.cloneNode(true);
      copy.className = 'campus-copy';
      track.append(copy);
    });
    section.classList.add('loaded');
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) populate();
      updateMotion();
    });
    observer.observe(section.querySelector('.campus-window'));
  } else {
    visible = true;
    populate();
    updateMotion();
  }
  document.addEventListener('visibilitychange', updateMotion);
  reduced.addEventListener('change', updateMotion);

  // Satu gambar per kampus, dengan urutan yang sama seperti sprite logo.
  const jackets = campuses.map((_,i) => {
    const number = String(i+1).padStart(2, '0');
    return ['assets' + '/alma-' + number + '.webp', 'assets' + '/jas-' + number + '.glb.gz'];
  });
  // Selang-seling warna jas di bagian awal. Daftar pencarian tetap berurutan.
  const featured = [0,4,30,29,12,21,16,28];
  const order = [...featured.slice(0,4), ...campuses.map((_,i) => i).filter(i => !featured.includes(i)), ...featured.slice(4)];
  const showcase = section.querySelector('.alma');
  const stage = showcase.querySelector('.alma-stage');
  const canvas = stage.querySelector('canvas');
  let chooseCampus;
  function mountJackets() {
    const carousel = showcase;
    const [prev, next] = carousel.querySelectorAll('.alma-controls button');
    const shortName = carousel.querySelector('strong');
    const fullName = carousel.querySelector('.alma-caption span');
    const count = jackets.length;
    const wrap = i => ((i % count) + count) % count;
    const mobile = matchMedia('(max-width: 600px)');
    // Satu pratinjau untuk semua pilihan, termasuk saat melewati banyak jas sekaligus.
    const sheet = new Image();
    sheet.onload = () => {
      stage.style.setProperty('--jackets', 'url("' + sheet.src + '")');
      stage.classList.remove('preview-error');
      stage.classList.add('previews');
    };
    sheet.onerror = () => stage.classList.add('preview-error');
    sheet.src = 'assets/jas-preview.webp';
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.className = 'alma-retry';
    retryButton.textContent = 'Muat ulang jas';
    retryButton.onclick = resume;
    stage.append(retryButton);
    const slots = Array.from({length:7}, () => {
      const slot = document.createElement('span');
      slot.className = 'alma-slot';
      slot.setAttribute('aria-hidden','true');
      stage.append(slot);
      return slot;
    });

    // Tampilkan gambar penuh hanya setelah selesai didekode dan slotnya masih sama.
    function loadPoster(slot, retry = true) {
      if (slot.pending || slot.firstChild || !slot.visible) return;
      const campusId = slot.campus;
      const img = new Image();
      slot.pending = img;
      img.alt = '';
      img.draggable = false;
      img.fetchPriority = slot.classList.contains('center') ? 'high' : 'low';
      slot.classList.remove('poster-error');
      img.src = jackets[campusId][0];
      img.decode().then(() => {
        if (slot.pending !== img) return;
        slot.pending = null;
        slot.append(img);
      }).catch(() => {
        if (slot.pending !== img) return;
        slot.pending = null;
        slot.classList.add('poster-error');
        if (retry) setTimeout(() => {
          if (inView && slot.campus === campusId) loadPoster(slot, false);
        }, 1500);
      });
    }
    let position = 0, target = 0, frame = 0, drag = null;
    let current = -1;

    let controller, draw, redraw = 0, yaw, pitch, loadTimer;
    let inView = false, webgl = true, failed = false;
    function release() {
      clearTimeout(loadTimer);
      loadTimer = 0;
      cancelAnimationFrame(redraw);
      redraw = 0;
      controller?.abort();
      controller = draw = null;
      stage.classList.remove('live');
      yaw = -.12;
      pitch = .045;
    }
    function rotate(dx,dy) {
      yaw += dx;
      pitch = Math.max(-.68, Math.min(.68, pitch+dy));
      if (draw && !redraw) redraw = requestAnimationFrame(() => {
        redraw = 0;
        draw?.(yaw,pitch);
      });
    }
    // Hanya jas yang sudah berhenti di tengah yang memakai WebGL.
    async function loadCenter() {
      if (!inView || !webgl || controller || position !== target) return;
      controller = new AbortController();
      const {signal} = controller;
      try {
        const load = window.bundledJacket || (await import('./almamater.js')).loadJacket;
        if (signal.aborted) return;
        const size = Math.min(850, Math.ceil(canvas.clientWidth * Math.min(2.5,Math.max(1.75,devicePixelRatio))));
        canvas.width = canvas.height = size;
        const renderJacket = await load(canvas,jackets[order[current]][1],signal);
        if (signal.aborted) return;
        draw = renderJacket;
        draw(yaw,pitch);
        stage.classList.add('live');
      } catch {
        if (!signal.aborted) {
          release();
          failed = true;
        }
      }
    }
    function settled() {
      clearTimeout(loadTimer);
      loadTimer = 0;
      if (inView && !controller && webgl) {
        failed = false;
        loadTimer = setTimeout(loadCenter,120);
      }
    }
    function resume() {
      if (document.hidden || !inView || position !== target) return;
      if (!sheet.naturalWidth && sheet.complete) sheet.src = sheet.src;
      for (const slot of slots) loadPoster(slot);
      if (draw) rotate(0,0);
      else settled();
    }
    window.addEventListener('online', resume);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      webgl = false;
      release();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      webgl = true;
      settled();
    });
    canvas.addEventListener('keydown', e => {
      const turn = {ArrowLeft:[-.32,0], ArrowRight:[.32,0], ArrowUp:[0,-.15], ArrowDown:[0,.15]}[e.key];
      if (!turn) return;
      e.preventDefault();
      e.stopPropagation();
      rotate(...turn);
    });

    function render(value) {
      position = value;
      const center = Math.round(value);
      const active = wrap(center);
      if (current !== active) {
        current = active;
        const [name, alias] = campuses[order[active]];
        canvas.setAttribute('aria-label','Putar jas ' + name);
        shortName.textContent = alias.split(' ')[0];
        fullName.textContent = name;
      }
      // Gunakan pratinjau saat bergeser. Muat gambar besar hanya di posisi tujuan.
      for (let i = center-3; i <= center+3; i++) {
        const slot = slots[(i % slots.length + slots.length) % slots.length];
        slot.classList.toggle('center',i === center);
        const d = i - value;
        const distance = Math.abs(d);
        slot.visible = distance < (mobile.matches ? 1.64 : 2.65);
        if (!slot.visible) {
          slot.style.opacity = 0;
          continue;
        }
        const campusId = order[wrap(i)];
        if (slot.campus !== campusId) {
          slot.campus = campusId;
          slot.pending = null;
          slot.classList.remove('poster-error');
          slot.replaceChildren();
          slot.style.backgroundPosition = sheetPosition(campusId);
        }
        if (value === target) loadPoster(slot);
        const scale = 1 - Math.min(.56, distance * .24);
        const x = d * (104 - 8 * distance);
        const y = Math.min(18, distance * distance * 5);
        slot.style.transform = 'translate3d(' + (x-50) + '%, ' + (y-50) + '%, 0) ' +
          'perspective(850px) rotate(' + (-d*12) + 'deg) rotateY(' + (-d*14) + 'deg) scale(' + scale + ')';
        slot.style.opacity = Math.min(1, Math.max(0, (2.65-distance)*1.8));
        slot.style.zIndex = 100 - Math.round(distance*20);
      }
    }
    function slide(to) {
      cancelAnimationFrame(frame);
      if (target !== to) release();
      target = to;
      const start = position;
      if (reduced.matches || start === to) {
        render(to);
        settled();
        return;
      }
      const now = performance.now();
      function tick(time) {
        const t = Math.min(1, Math.max(0, (time-now)/540));
        render(t === 1 ? to : start + (to-start) * (1 - (1-t)**3));
        if (t < 1) frame = requestAnimationFrame(tick);
        else settled();
      }
      frame = requestAnimationFrame(tick);
    }
    chooseCampus = index => {
      cancelAnimationFrame(frame);
      release();
      target = order.indexOf(index);
      render(target);
      settled();
      showcase.scrollIntoView({block:'center', behavior:reduced.matches ? 'instant' : 'smooth'});
      canvas.focus({preventScroll:true});
    };
    prev.onclick = () => slide(target-1);
    next.onclick = () => slide(target+1);
    carousel.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        slide(target + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    stage.addEventListener('pointerdown', e => {
      if (e.target === retryButton || !e.isPrimary || e.button !== 0 || drag) return;
      const rect = canvas.getBoundingClientRect();
      const side = (e.clientX - rect.left - rect.width/2) / rect.width;
      const spin = Math.abs(side) < .46 && e.clientY >= rect.top && e.clientY <= rect.bottom
        && Math.abs(position-target) < .4 && webgl && !failed;
      stage.setPointerCapture(e.pointerId);
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:position, step:rect.width*.95, spin, side};
      cancelAnimationFrame(frame);
      if (spin) {
        if (position !== target) render(target);
        loadCenter();
      }
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.spin) {
        rotate((e.clientX-drag.x)*5/drag.step,(e.clientY-drag.y)*3/drag.step);
        drag.x = e.clientX;
        drag.y = e.clientY;
      } else if (!reduced.matches && Math.abs(drag.x-e.clientX) >= 4) {
        if (controller || loadTimer) release();
        render(drag.start + (drag.x-e.clientX)/drag.step);
      }
    });
    stage.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.spin) {
        const delta = (drag.x-e.clientX)/drag.step;
        const tap = Math.abs(drag.x-e.clientX) < 5;
        const offset = tap ? Math.round(drag.side) : Math.sign(delta)*Math.floor(Math.abs(delta)+.78);
        slide(Math.round(drag.start) + offset);
      }
      drag = null;
    });
    stage.addEventListener('lostpointercapture', e => {
      if (e.pointerId !== drag?.id) return;
      if (!drag.spin) slide(Math.round(position));
      drag = null;
    });
    let lastWheel = -Infinity;
    stage.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp-lastWheel > 320) slide(target + Math.sign(e.deltaX));
      lastWheel = e.timeStamp;
    }, {passive:false});
    mobile.addEventListener('change', () => render(position));
    release();
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) release();
        else resume();
      });
      observer.observe(stage);
    } else inView = true;
    render(reduced.matches ? 0 : -.32);
    for (const slot of slots) loadPoster(slot);
    slide(0);
  }

  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      if (!chooseCampus) mountJackets();
    }, {rootMargin:'360px 0px'});
    near.observe(showcase);
  } else mountJackets();

  function filter() {
    const q = normalize(search.value);
    let matches = 0;
    keywords.forEach(([name,alias], i) => {
      const match = name.includes(q) || alias.includes(q);
      list.children[i].hidden = !match;
      if (match) matches++;
    });
    status.textContent = matches ? matches + ' kampus' : 'Kampus tidak ditemukan. Coba nama atau singkatan lain.';
    list.scrollTop = 0;
  }
  showAll.onclick = () => {
    if (!list.childElementCount) campuses.forEach((_,i) => {
      const row = document.createElement('li');
      const button = campus(i, 'button');
      button.setAttribute('aria-label','Pilih jas ' + campuses[i][0]);
      button.onclick = () => {
        dialog.close();
        if (!chooseCampus) mountJackets();
        chooseCampus(i);
      };
      row.append(button);
      list.append(row);
    });
    search.value = '';
    filter();
    dialog.showModal();
    list.scrollTop = 0;
    updateMotion();
  };
  search.addEventListener('input', filter);
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', updateMotion);
})();
