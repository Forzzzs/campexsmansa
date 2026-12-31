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
  const viewer = document.querySelector('#jacketDialog');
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

  function campus(i, tag) {
    const item = document.createElement(tag);
    const mark = document.createElement('span');
    mark.className = 'campus-logo';
    if ([28,33,42,46].includes(i+1)) mark.classList.add('wide');
    mark.setAttribute('aria-hidden','true');
    mark.style.backgroundPosition = (i % 8 * 100 / 7) + '% ' + (Math.floor(i / 8) * 20) + '%';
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
    section.classList.toggle('running', visible && !document.hidden && !dialog.open && !viewer.open && !reduced.matches);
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
  const canvas = viewer.querySelector('canvas');
  const poster = viewer.querySelector('img');
  const help = viewer.querySelector('p');
  let controller, draw, redraw = 0, pointer, yaw, pitch;

  function rotate(dx,dy) {
    yaw += dx;
    pitch = Math.max(-.68, Math.min(.68, pitch+dy));
    if (!redraw) redraw = requestAnimationFrame(() => {
      redraw = 0;
      draw?.(yaw,pitch);
    });
  }
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = e;
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== pointer?.pointerId) return;
    rotate((e.clientX-pointer.clientX)*5/canvas.clientWidth,(e.clientY-pointer.clientY)*3/canvas.clientHeight);
    pointer = e;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  canvas.addEventListener('keydown', e => {
    const turn = {ArrowLeft:[-.32,0], ArrowRight:[.32,0], ArrowUp:[0,-.15], ArrowDown:[0,.15]}[e.key];
    if (turn) { e.preventDefault(); rotate(...turn); }
  });
  function fallback() {
    poster.hidden = false;
    canvas.hidden = true;
    help.textContent = 'Tampilan 3D belum tersedia. Coba buka lagi.';
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclick = e => {
    if (e.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) viewer.close();
  };
  viewer.addEventListener('close', () => {
    controller?.abort();
    draw = null;
    pointer = null;
    updateMotion();
  });

  async function showJacket(index) {
    const [image,model] = jackets[index];
    poster.src = image;
    poster.hidden = false;
    canvas.hidden = true;
    viewer.querySelector('h2').textContent = campuses[index][0];
    help.textContent = 'Memuat 3D…';
    viewer.showModal();
    updateMotion();
    controller = new AbortController();
    const {signal} = controller;
    try {
      const load = window.bundledJacket || (await import('./almamater.js')).loadJacket;
      if (signal.aborted) return;
      canvas.width = canvas.height = Math.min(1100, Math.ceil(canvas.parentElement.clientWidth*devicePixelRatio));
      const render = await load(canvas,model,signal);
      if (signal.aborted) return;
      draw = render;
      yaw = -.12;
      pitch = .045;
      draw(yaw,pitch);
      canvas.hidden = false;
      poster.hidden = true;
      help.textContent = 'Geser untuk memutar jas';
      if (matchMedia('(pointer:fine)').matches) canvas.focus({preventScroll:true});
    } catch {
      if (!signal.aborted) fallback();
    }
  }

  function mountJackets() {
    const carousel = showcase;
    const stage = carousel.querySelector('.alma-stage');
    const [prev, next] = carousel.querySelectorAll('.alma-controls button');
    const open = carousel.querySelector('.alma-open');
    const shortName = carousel.querySelector('strong');
    const fullName = carousel.querySelector('.alma-caption span');
    const count = jackets.length;
    const wrap = i => ((i % count) + count) % count;
    const mobile = matchMedia('(max-width: 600px)');
    const slots = Array.from({length:7}, () => {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.hidden = true;
      img.onload = () => { img.hidden = false; };
      img.onerror = () => { img.hidden = true; };
      stage.append(img);
      return img;
    });
    let position = 0, target = 0, frame = 0, drag = null;
    let current = -1;

    function render(value) {
      position = value;
      const center = Math.round(value);
      const active = wrap(center);
      if (current !== active) {
        current = active;
        const [name, alias] = campuses[order[active]];
        open.setAttribute('aria-label','Lihat 3D jas ' + name);
        shortName.textContent = alias.split(' ')[0];
        fullName.textContent = name;
      }
      // Masing-masing slot bertukar gambar hanya di luar tepi panggung.
      for (let i = center-3; i <= center+3; i++) {
        const img = slots[(i % slots.length + slots.length) % slots.length];
        const d = i - value;
        const distance = Math.abs(d);
        if (distance >= (mobile.matches ? 1.64 : 2.65)) {
          img.style.opacity = 0;
          continue;
        }
        const index = wrap(i);
        if (img.index !== index) {
          img.index = index;
          img.hidden = true;
          img.fetchPriority = distance < .5 ? 'auto' : 'low';
          img.src = jackets[order[index]][0];
        }
        const scale = 1 - Math.min(.56, distance * .24);
        const x = d * (104 - 8 * distance);
        const y = Math.min(18, distance * distance * 5);
        img.style.transform = 'translate3d(' + (x-50) + '%, ' + (y-50) + '%, 0) ' +
          'perspective(850px) rotate(' + (-d*12) + 'deg) rotateY(' + (-d*14) + 'deg) scale(' + scale + ')';
        img.style.opacity = Math.min(1, Math.max(0, (2.65-distance)*1.8));
        img.style.zIndex = 100 - Math.round(distance*20);
      }
    }
    function slide(to) {
      cancelAnimationFrame(frame);
      target = to;
      const start = position;
      if (reduced.matches || start === to) return render(to);
      const now = performance.now();
      function tick(time) {
        const t = Math.min(1, Math.max(0, (time-now)/540));
        render(start + (to-start) * (1 - (1-t)**3));
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    open.onclick = () => showJacket(order[current]);
    prev.onclick = () => slide(target-1);
    next.onclick = () => slide(target+1);
    carousel.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        slide(target + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    stage.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      stage.setPointerCapture(e.pointerId);
      cancelAnimationFrame(frame);
      drag = {id:e.pointerId, x:e.clientX, start:position, step:parseFloat(getComputedStyle(slots[0]).width) * .95};
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!reduced.matches) render(drag.start + (drag.x-e.clientX)/drag.step);
    });
    stage.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const delta = (drag.x-e.clientX)/drag.step;
      const tap = Math.abs(drag.x-e.clientX) < 5;
      const side = (e.clientX - stage.getBoundingClientRect().left - stage.clientWidth/2) / drag.step;
      const offset = tap ? Math.round(side) : Math.sign(delta)*Math.floor(Math.abs(delta)+.78);
      if (tap && offset === 0) {
        slide(Math.round(position));
        open.click();
      } else slide(Math.round(drag.start) + offset);
      drag = null;
    });

    stage.addEventListener('lostpointercapture', e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      slide(Math.round(position));
    });
    let lastWheel = -Infinity;
    stage.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp-lastWheel > 320) slide(target + Math.sign(e.deltaX));
      lastWheel = e.timeStamp;
    }, {passive:false});
    mobile.addEventListener('change', () => render(position));
    render(reduced.matches ? 0 : -.32);
    slide(0);
  }

  const showcase = section.querySelector('.alma');
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      mountJackets();
    }, {rootMargin:'48px 0px'});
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
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-label','Lihat 3D jas ' + campuses[i][0]);
      button.onclick = () => showJacket(i);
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
