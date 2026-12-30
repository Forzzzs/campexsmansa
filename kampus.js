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
    if (!list.childElementCount) campuses.forEach((_,i) => list.append(campus(i, 'li')));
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
