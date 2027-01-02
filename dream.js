export function mountDream(host, css) {
const section = document.getElementById('dream');
const root = host.attachShadow({mode:'open'});
const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
const fonts = document.createElement('style');
fonts.textContent = `@font-face {
  font-family: Round;
  font-display: swap;
  src: url(assets/dream-round.woff2);
  font-weight: 700;
}
@font-face {
  font-family: Note;
  font-display: swap;
  src: url(assets/dream-note.woff2);
}
@font-face {
  font-family: DM;
  font-display: swap;
  src: url(assets/dream-dm.woff2);
  font-weight: 100 1000;
}
html.dream-modal {overflow:hidden}`;
document.head.appendChild(fonts);
root.innerHTML = `
<style></style>
    <main class="wrap">
      <div class="hero">
        <div class="headline">
          <svg class="glints" viewBox="0 0 120 100" aria-hidden="true">
            <g
              fill="#ffdc59"
              stroke="white"
              stroke-width="3"
              stroke-linejoin="round"
            >
              <path
                d="M45 11Q46 41 72 46Q45 52 40 81Q39 52 14 48Q39 42 45 11Z"
              />
              <path d="M82 3Q84 18 97 19Q82 23 81 36Q79 23 67 21Q80 18 82 3Z" />
            </g>
            <path
              fill="#fff"
              d="M81 61Q82 75 96 78Q82 79 80 94Q78 79 66 77Q78 75 81 61"
            />
          </svg>
          <h1 lang="en">
            Wall of
            <span>Dream<svg aria-hidden="true" viewBox="0 0 242 28">
                <path
                  d="M4 19Q107 -4 237 9Q238 12 221 13Q97 11 5 25Z"
                  fill="#ffdc52"
                />
                <path
                  d="M72 26Q173 9 214 20"
                  fill="none"
                  stroke="#ffdc52"
                  stroke-linecap="round"
                  stroke-width="4"
                /></svg
            ></span>
          </h1>
          <svg aria-hidden="true" class="plane" viewBox="0 0 244 126">
            <path
              d="M4 96C47 133 119 87 88 66C53 42 38 124 145 71"
              stroke="white"
              stroke-width="3"
              fill="none"
              stroke-linecap="round"
              stroke-dasharray="7 8"
            />
            <g stroke="#215398" stroke-linejoin="round" stroke-width="2.4">
              <path fill="#d6eaff" d="M131 44L228 7L169 84L161 56Z" />
              <path fill="#fff" d="M131 44L228 7L161 56Z" />
              <path fill="#91beff" d="M169 84L177 60L195 65Z" />
              <path fill="#fff" d="M172 59L228 7L210 79Z" />
            </g>
          </svg>
        </div>
        <p>Torehkan harapan, wujudkan impian</p>
        <nav aria-label="Wall of Dream">
          <button class="primary compose"><i data-i="pen"></i>Tulis Mimpi</button>
        </nav>
      </div>
      <button id="summary" hidden aria-label="Tampilkan semua kampus">
        <span></span><i data-i="close"></i>
      </button>
      <div id="wall" aria-label="Wall of Dream"></div>
      <div class="nothing" hidden></div>
      <div class="more">
        <button id="more" class="white" hidden>
          Muat lebih banyak<i data-i="down"></i>
        </button>
      </div>
      <div class="connection"><span id="status" role="status">Memuat kartu…</span>
      </div>
    </main>
    <dialog id="write" aria-label="Tulis Mimpi" aria-describedby="warning">
      <div class="bar">
        <h2>Tulis Mimpi</h2>
        <button class="x" aria-label="Tutup"><i data-i="close"></i></button>
      </div>
      <form id="post">
        <div class="notice" id="warning">
          <i data-i="notice"></i>
          <div>
            <strong>Panitia bisa melihat siapa pengirimnya.</strong>
            Nama yang terlihat adalah nama panggilan yang kamu isi.
            Jangan pakai nama orang lain. Panitia dapat menghapus kartu yang berisi hinaan, kata kasar, atau foto tidak pantas.
          </div>
        </div>
        <div class="pair">
          <label
            >Nama panggilan<input
              name="author"
              maxlength="32"
              required
              autocomplete="off"
              placeholder="Namamu"
          /></label>
          <label
            >Kampus <small>(opsional)</small
            ><input
              name="school"
              maxlength="42"
              type="text"
              autocomplete="off"
              placeholder="Contoh ITS"
          /></label>
        </div>
        <label class="noteField"
          ><span>Mimpimu <small id="count">0/250</small></span
          ><textarea
            name="message"
            required
            maxlength="250"
            rows="3"
            placeholder="Aku ingin..."
          ></textarea>
        </label>
        <div id="media" hidden>
          <video muted playsinline autoplay hidden></video>
          <div id="frame" hidden>
            <canvas id="thumb" width="960" height="578" tabindex="0"
              aria-label="Posisi foto" aria-describedby="moveHint"></canvas>
            <div class="sticker" aria-hidden="true"></div>
          </div>
          <button
            class="x"
            id="removePhoto"
            type="button"
            aria-label="Hapus foto atau tutup kamera"
          >
            <i data-i="close"></i>
          </button>
          <button
            id="snap"
            type="button"
            aria-label="Ambil foto"
            hidden
          ></button>
        </div>
        <div id="framing" hidden>
          <div class="frameHeader">
            <span id="moveHint">Geser foto untuk mengatur posisi.</span>
            <button type="button" id="guides" aria-pressed="false" aria-label="Tampilkan kisi foto">
              <i data-i="grid"></i>Kisi
            </button>
          </div>
          <div class="zoomRow">
            <label for="zoom">Zoom</label>
            <input id="zoom" type="range" min="1" max="300" value="100" step="any" />
            <span id="scaleValue"></span>
          </div>
          <div class="frameActions">
            <button type="button" id="fitPhoto">Foto utuh</button>
            <button type="button" id="fillPhoto">Isi bingkai</button>
            <button type="button" id="centerPhoto">Tengahkan</button>
          </div>
          <small id="quality" hidden></small>
        </div>
        <div class="pair photoButtons">
          <button type="button" id="camera">
            <i data-i="camera"></i>Buka kamera</button
          ><button type="button" id="gallery">
            <i data-i="image"></i>Pilih foto
          </button>
        </div>
        <input
          type="file"
          id="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          hidden
        />
        <small id="photoHint" role="status">Foto opsional</small>
        <div class="options">
          <div>
            Warna kertas
            <div id="colors"></div>
          </div>
          <div>
            Stiker
            <div id="stickers"></div>
          </div>
        </div>
        <small id="privacy">Kartumu akan langsung ditampilkan di halaman utama Wall of Dream. Hindari memasukkan informasi pribadi ke dalam unggahan foto.</small>
        <p role="alert" id="error"></p>
        <button class="primary" id="send">
          <i data-i="send"></i>Tempel di Wall of Dream
        </button>
      </form>
    </dialog>
    <dialog id="detail" aria-label="Dream Pass">
      <button class="x" aria-label="Tutup"><i data-i="close"></i></button>
      <div id="large"></div>
      <div class="actions">
        <button class="primary" id="download">
          <i data-i="save"></i>Unduh kartu
        </button>
      </div>
    </dialog>
    <div id="toast" role="status" hidden></div>
`;
$('style').textContent = css;
const shapes = {
  grid: 'M3 3H21V21H3Z M9 3V21 M15 3V21 M3 9H21 M3 15H21',
  pen: 'M14 5l5 5 M4 15 16 3q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20l-6 1z M13 21h8',
  heart:
    'M20.7 5.8C18.4 3.3 14.3 3.6 12 6.4 9.6 3.6 5.6 3.3 3.3 5.8-.6 10.3 4.4 15.6 12 21 19.6 15.6 24.6 10.3 20.7 5.8Z',
  notice:
    'M12 3Q13 3 14 5L22 19Q23 21 20 21H4Q1 21 2 19L10 5Q11 3 12 3Z M12 9V14 M12 17h.01',
  cap: 'M1 9l11-5 11 5-11 5Z M5 11v6q7 5 14 0v-6 M22 10v6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M6 18 18 6',
  camera:
    'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  image:
    'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M3 18l6-6 5 5 3-3 4 4 M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  send: 'M2 10L22 2l-8 20-4-8Z M22 2 10 14',
  save: 'M12 3v12m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><path d="' +
  shapes[k] +
  '"/></svg>';
$$('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const papers = [
  '#fffefa',
  '#fff7d8',
  '#ffedf1',
  '#e6f7ef',
  '#f1edff',
  '#dfefff',
];
const deer = 'assets/dream-deer.webp';
const decals = [
  '<path fill="#ffda3e" d="M37 7Q40 1 44 8L53 26 72 29Q78 30 73 36L59 50 62 70Q62 75 55 72L40 63 21 72Q16 74 17 68L21 49 7 35Q2 29 9 28L28 25Z"/>',
  '<path fill="#fb789a" d="M40 72C-26 32 18 -13 40 20 66 -13 104 33 40 72Z"/>',
  '<g fill="#fffdf1"><path d="M29 21C21 1 56 -3 53 21 76 9 84 36 64 41 88 55 62 80 51 60 53 85 22 78 29 59 9 76 -5 47 17 40 -6 32 9 7 29 21Z"/><circle cx="40" cy="40" r="17" fill="#ffcf35"/></g>',
  '<path d="M22 57C0 59 1 30 20 31 23 5 58 4 59 28 81 24 84 57 63 57Z" fill="#a8e1ff"/>',
  '<circle cx="40" cy="40" r="33" fill="#ffdc46"/>',
  deer,
];
function sticker(i) {
  if (i === 5)
    return '<img src="' + deer + '" alt="Rusa bertanduk" class="deer">';
  let face =
    '<path d="M34 40v3m12-3v3M36 47q4 5 8 0" stroke="#243557" stroke-width="2.7" stroke-linecap="round" fill="none"/><path d="M29 46h2m18 0h2" stroke="#f48e77" stroke-width="3.8" stroke-linecap="round"/>';
  return (
    '<svg aria-hidden="true" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><g stroke-linejoin="round"><g stroke="#fff" stroke-width="8">' +
    decals[i] +
    '</g><g stroke="#283d60" stroke-width="2.5">' +
    decals[i] +
    '</g></g><g transform="translate(0 ' +
    [0, -4, -3, -4, -5][i] +
    ')">' +
    face +
    '</g></svg>'
  );
}

const demo = location.protocol === 'file:' || Boolean(window.loadBundledScene);
const samples = [];
const pageSize = 20;
const key = 'campex-dream-offline-1';
const refreshInterval = 15 * 60 * 1000;
let transient = false, nextCheck = 0, refreshTimer;
let cursor = null;
let rows = [],
  campus = '',
  limit = pageSize,
  selected = null,
  chosen = 0,
  decal = 0,
  photo = '',
  stream = null,
  timer,
  loaded = false,
  epoch = 0,
  sending = false,
  busy = false,
  loadVersion = 0;
const form = $('#post'),
  els = form.elements,
  video = $('video'),
  dialog = $('#write'),
  detail = $('#detail'),
  wall = $('#wall');
const say = (msg) => {
  clearTimeout(timer);
  $('#toast').textContent = msg;
  $('#toast').hidden = false;
  timer = setTimeout(() => ($('#toast').hidden = true), 3300);
};
const safe = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
function elapsed(s) {
  const n = Math.floor((Date.now() - Date.parse(s)) / 60000);
  return n < 1
    ? 'Baru saja'
    : n < 60
      ? n + ' menit lalu'
      : n < 1440
        ? Math.floor(n / 60) + ' jam lalu'
        : new Date(s).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
          });
}
const passColors = [
  '#255bce',
  '#b56d11',
  '#d24778',
  '#16877c',
  '#7956be',
  '#2477a5',
];
const jet =
  '<svg aria-hidden="true" viewBox="0 0 156 50"><path d="M6 33Q27 17 53 18M101 18Q126 19 150 33" stroke="currentColor" fill="none" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="4 7"/><g fill="currentColor"><circle cx="6" cy="33" r="4.5"/><circle cx="150" cy="33" r="4.5"/><path d="M57 12h5l6 6h9L68 2h7l14 16h9c8 0 8 7 0 7h-9L75 41h-7l9-16h-9l-6 6h-5l3-9Z"/></g></svg>';
function card(r, i, large = false) {
  const box = document.createElement('article');
  if (r.id) box.dataset.dream = r.id;
  box.className = 'card' + (r.photo ? '' : ' paper');
  box.style.setProperty(
    '--tilt',
    [-2.3, 1.6, -1.3, 1.8, 1.1, -1.7, 1.4, -1.5][i % 8] + 'deg',
  );
  box.style.setProperty('--paper', papers[r.color]);
  box.style.setProperty('--air', passColors[r.color]);
  if (!large) {
    box.tabIndex = 0;
    box.setAttribute('aria-label', 'Buka mimpi ' + r.author);
    box.onclick = () => openDetail(r);
    box.onkeydown = (e) => {
      if (e.target === box && ['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openDetail(r);
      }
    };
  }
  const stamp = '<div class="sticker">' + sticker(r.sticker) + '</div>';
  const campusName = r.school || 'Impian';
  const length = campusName.length;
  const scale =
    length > 12 ? 'long' : length > 6 ? 'medium' : length > 4 ? 'short' : '';
  box.innerHTML = `<div class="pass">
   <div class="mast"><strong>Dream Pass</strong></div>
   <div class="inside">
    <div class="flight" role="group" aria-label="Rute dari SMA ke ${safe(campusName)}">
     <div class="station"><strong>SMA</strong></div>
     <div class="path">${jet}</div>
     <div class="station ${scale}"><strong class="tag"><span>${safe(campusName)}</span></strong></div>
    </div>
    ${r.photo ? '<div class="snapshot"><img alt="Foto pada kartu" loading="lazy" decoding="async" src="' + safe((large && r.full) || r.photo) + '">' + stamp + '</div>' : ''}
    <div class="message"><p>${safe(r.message)}</p></div>
    <div class="by"><div class="sender"><b dir="auto">${safe(r.author)}</b><time>${r.id?.startsWith('example-') ? 'Contoh' : elapsed(r.created_at)}</time></div>${r.photo ? '' : stamp}</div>
   </div>
   <div class="stub">
     <div class="barcode" aria-hidden="true"></div>

     <button class="like${r.liked ? ' liked' : ''}" aria-label="Sukai mimpi ${safe(r.author)}" aria-pressed="${r.liked}">${icon('heart')}<span>${r.likes}</span></button>
   </div>
 </div>`;
  if (!large && r.school) {
    const tag = box.querySelector('.tag');
    const filter = document.createElement('button');
    filter.className = 'tag';
    filter.setAttribute('aria-label', 'Tampilkan mimpi dari ' + r.school);
    filter.append(...tag.childNodes);
    filter.onclick = (e) => {
      e.stopPropagation();
      changeCampus(r.school);
      $('#summary').scrollIntoView({ block: 'center' });
    };
    tag.replaceWith(filter);
  }
  box.querySelector('.like').onclick = (e) => {
    e.stopPropagation();
    toggle(r);
  };
  return box;
}
function render(append = false) {
  const visible = rows.filter((r) => !r.hidden);
  const matches = (r) => r.school.toLowerCase() === campus.toLowerCase();
  if (demo && campus && !visible.some(matches)) campus = '';
  $('#summary').hidden = !campus;
  $('#summary span').textContent = campus;
  const list = demo && campus ? visible.filter(matches) : visible;
  const cols = parseInt(getComputedStyle(wall).getPropertyValue('--cols')) || 3;
  // Saat memuat halaman berikutnya, pertahankan foto dan kartu yang sudah ada.
  const extend = append === true && wall.childElementCount === cols;
  const boards = extend
    ? Array.from(wall.children)
    : Array.from({ length: cols }, () => {
        const el = document.createElement('div');
        el.className = 'column';
        return el;
      });
  const height = boards.map(() => 0);
  list.slice(0, limit).forEach((r, i) => {
    const j = height.indexOf(Math.min(...height));
    if (!extend || i >= limit - pageSize) boards[j].append(card(r, i));
    height[j] +=
      100 +
      Math.min(
        4,
        r.message
          .split('\n')
          .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / 25)), 0),
      ) *
        9 +
      (r.photo ? 53 : 0) +
      (r.author.length > 20 ? 6 : 0) +
      (r.school.length > 17 ? 6 : 0);
  });
  if (!extend) wall.replaceChildren(...boards);
  $('#more').hidden = demo ? list.length <= limit : !cursor;
  const empty = $('.nothing');
  empty.hidden = list.length > 0 || !loaded;
  empty.innerHTML =
    '<div class="example" aria-hidden="true"></div><p>Belum ada kartu. Jadilah yang pertama!</p>';
  if (!empty.hidden) {
    const example = card({author:'',school:'Kampus impian',message:'',color:4,sticker:5,created_at:new Date().toISOString(),likes:0,liked:false},0,true);
    example.querySelector('.by').remove();
    example.querySelector('.message').remove();
    example.querySelector('.like').replaceWith(Object.assign(document.createElement('span'), {textContent:'Campex 27'}));
    empty.querySelector('.example').append(example);
  }
  if (detail.open) {
    selected = visible.find((r) => r.id === selected?.id);
    if (selected) $('#large').replaceChildren(card(selected, 0, true));
    else detail.close();
  }
}
function changeCampus(school) {
  if (!demo) return refresh({school, reset:true});
  campus = school;
  limit = pageSize;
  render();
}
$('#summary').onclick = () => changeCampus('');
$('#more').onclick = () => {
  if (!demo) return refresh({append:true});
  limit += pageSize;
  render(true);
};
// Ikuti jumlah kolom CSS, tanpa menggambar ulang saat hanya tinggi dinding berubah.
function syncColumns() {
  if (!loaded || section.hidden) return;
  const count = Number(getComputedStyle(wall).getPropertyValue('--cols'));
  if (count && count !== wall.childElementCount) render();
}
if (window.ResizeObserver) new ResizeObserver(syncColumns).observe(wall);
else window.addEventListener('resize', syncColumns);
$$('dialog').forEach((d) => {
  d.querySelector('.x').onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d && e.clientX) {
      const b = d.getBoundingClientRect();
      if (
        e.clientX < b.left ||
        e.clientX > b.right ||
        e.clientY < b.top ||
        e.clientY > b.bottom
      )
        d.close();
    }
  };
});
function openDetail(r) {
  selected = r;
  $('#large').replaceChildren(card(r, 0, true));
  detail.showModal();
  detail.scrollTop = 0;
}
async function api(action, data = {}) {
  const query = action ? '' : new URLSearchParams(data).toString();
  const controller = new AbortController();
  const timer = action ? null : setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(
      '/api/dreams' + (query ? '?' + query : ''),
      action
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, ...data }),
          }
        : { cache: 'no-store', signal: controller.signal },
    );
    const out = await res.json().catch(() => ({}));
    if (!res.ok || (!action && !Array.isArray(out.rows))) throw Error(out.error || 'Koneksi gagal. Coba lagi.');
    return out;
  } finally {
    clearTimeout(timer);
  }
}
function saveLocal(next) {
  try {
    if (!transient) localStorage.setItem(key, JSON.stringify(next));
  } catch (e) {
    if (e.name === 'SecurityError') transient = true;
    else throw Error('Penyimpanan browser penuh. Coba kirim tanpa foto.');
  }
  rows = next;
  render();
}
// Keep the same deadline across tab and menu changes. Writes still refresh immediately.
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  if (demo || nextCheck === null || section.hidden || document.hidden || dialog.open || busy || sending) return;
  refreshTimer = setTimeout(() => {
    if (!dialog.open && !busy && !sending) refresh();
  }, Math.max(0, nextCheck - Date.now()));
}
function updateCounters() {
  const byId = new Map(rows.map(r => [r.id, r]));
  $$('.card[data-dream]').forEach(box => {
    const r = byId.get(box.dataset.dream);
    if (!r) return;
    const like = box.querySelector('.like');
    like.classList.toggle('liked',r.liked);
    like.setAttribute('aria-pressed',String(r.liked));
    like.querySelector('span').textContent = r.likes;
    box.querySelector('time').textContent = elapsed(r.created_at);
  });
}
async function refresh({append=false, school=campus, reset=false} = {}) {
  if (append && (!cursor || nextCheck === null)) return;
  if (section.hidden || document.hidden) {
    if (reset) {
      ++loadVersion;
      nextCheck = 0;
    }
    return;
  }
  const seq = ++loadVersion;
  clearTimeout(refreshTimer);
  nextCheck = null;
  $('#more').disabled = true;
  if (!loaded) $('.nothing').hidden = true;
  if (!loaded || append || reset) $('#status').textContent = 'Memuat kartu…';
  try {
    let next, after = append ? cursor : null;
    const pages = reset || append ? 1 : limit / pageSize;
    if (demo) {
      next = transient ? rows : JSON.parse(localStorage.getItem(key) || 'null') || samples;
    } else {
      next = append ? rows.slice() : [];
      // A refresh only revisits pages already opened, using the same stable sort.
      for (let i=0; i<pages; i++) {
        const params = {};
        if (school) params.school = school;
        if (after) params.after = after;
        const page = await api(null, params);
        if (seq !== loadVersion) return;
        next.push(...page.rows);
        after = page.next || null;
        if (!after || page.rows.length < pageSize) break;
      }
    }
    if (seq !== loadVersion) return;
    cursor = after;
    if (!demo) limit = Math.max(1,Math.ceil(next.length / pageSize)) * pageSize;
    const same = loaded && !reset && next.length === rows.length && next.every((r,i) => r.id === rows[i].id);
    campus = school;
    if (same) {
      rows.forEach((r,i) => Object.assign(r,next[i]));
      updateCounters();
      $('#more').hidden = demo ? rows.length <= limit : !cursor;
    } else {
      const extend = append && next.length > rows.length;
      rows = next;
      loaded = true;
      render(extend);
    }
    $('#status').textContent = '';
  } catch {
    if (seq !== loadVersion) return;
    if (!loaded && demo) {
      transient = true;
      rows = samples;
      loaded = true;
      render();
    }
    $('#status').textContent = demo
      ? 'Penyimpanan lokal tidak tersedia'
      : loaded ? 'Gagal memperbarui kartu. Akan dicoba lagi otomatis.' : '';
    if (!loaded) {
      $('.nothing').hidden = false;
      $('.nothing').innerHTML =
        '<p>Wall of Dream belum terhubung.</p><button class="white">Coba lagi</button>';
      $('.nothing button').onclick = refresh;
    }
  } finally {
    if (seq === loadVersion) {
      $('#more').disabled = false;
      nextCheck = Date.now() + refreshInterval;
      scheduleRefresh();
    }
  }
}
async function toggle(r) {
  if (busy) return;
  // A read started before this action must never undo a successful like.
  if (!demo && nextCheck === null) {
    ++loadVersion;
    nextCheck = Date.now();
    $('#more').disabled = false;
    $('#status').textContent = '';
  }
  busy = true;
  try {
    if (demo)
      saveLocal(
        rows.map((x) =>
          x.id === r.id
            ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) }
            : x,
        ),
      );
    else {
      const want = !r.liked;
      await api('like', { id: r.id, want });
      // Avoid downloading all previously opened pages for one change.
      const current = rows.find(item => item.id === r.id);
      if (current && current.liked !== want) {
        current.likes = Math.max(0, current.likes + (want ? 1 : -1));
        current.liked = want;
        updateCounters();
      }
    }
  } catch (e) {
    if (detail.open) detail.close();
    say(e.message);
  } finally {
    busy = false;
    scheduleRefresh();
  }
}
if (demo) {
  $('#warning').hidden = true;
  $('#write').removeAttribute('aria-describedby');
  $('#privacy').textContent = 'Kartu hanya tersimpan di perangkat ini.';
}
function choices() {
  $('#colors').innerHTML = papers
    .map(
      (c, i) =>
        '<button type="button" aria-label="' +
        ['Putih', 'Kuning', 'Merah muda', 'Hijau', 'Ungu', 'Biru'][i] +
        '" aria-pressed="' +
        (i === chosen) +
        '" style="background:' +
        c +
        '"></button>',
    )
    .join('');
  $('#stickers').innerHTML = decals
    .map(
      (_, i) =>
        '<button type="button" aria-label="' +
        ['Bintang', 'Hati', 'Bunga', 'Awan', 'Senyum', 'Rusa bertanduk'][i] +
        '" aria-pressed="' +
        (i === decal) +
        '">' +
        sticker(i) +
        '</button>',
    )
    .join('');
  $$('#colors button').forEach(
    (b, i) =>
      (b.onclick = () => {
        chosen = i;
        choices();
      }),
  );
  $$('#stickers button').forEach(
    (b, i) =>
      (b.onclick = () => {
        decal = i;
        choices();
      }),
  );
  els.message.style.setProperty('--paper', papers[chosen]);
  $('#frame .sticker').innerHTML = sticker(decal);
}
els.message.oninput = () =>
  ($('#count').textContent = els.message.value.length + '/250');
$('.compose').onclick = () => {
  choices();
  dialog.showModal();
  dialog.scrollTop = 0;
};
function stop() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  video.hidden = true;
  $('#snap').hidden = true;
}
function clearPhoto() {
  epoch++;
  clearTimeout(encodeTimer);
  cancelAnimationFrame(paintFrame);
  pointers.clear();
  if (crop) thumb.getContext('2d', {alpha:false})?.clearRect(0, 0, thumb.width, thumb.height);
  crop = null;
  frame.classList.remove('adjusting', 'guides');
  $('#guides').setAttribute('aria-pressed', 'false');
  frame.hidden = $('#framing').hidden = true;
  stop();
  photo = '';
  $('#media').hidden = true;
  $('#photoHint').textContent = 'Foto opsional';
  $('#send').disabled = sending;
}
dialog.onclose = () => {
  clearPhoto();
  form.reset();
  els.message.oninput();
  $('#error').textContent = '';
  chosen = 0;
  decal = 0;
  scheduleRefresh();
};
$('#removePhoto').onclick = clearPhoto;
$('#camera').onclick = async () => {
  clearPhoto();
  const id = epoch;
  $('#error').textContent = '';
  $('#send').disabled = true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 } },
      audio: false,
    });
    if (id !== epoch || !dialog.open) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    $('#media').hidden = video.hidden = false;
    video.srcObject = s;
    await video.play();
    if (id !== epoch) return;
    $('#snap').hidden = false;
    $('#snap').scrollIntoView({ block: 'nearest' });
    $('#photoHint').textContent = 'Tekan tombol bulat untuk memotret.';
  } catch {
    if (id === epoch) {
      clearPhoto();
      $('#error').textContent =
        'Kamera belum bisa dibuka. Izinkan akses kamera atau gunakan Pilih foto.';
    }
  }
};
$('#gallery').onclick = () => $('#file').click();
$('#file').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  if (
    f.size > 20 * 1024 * 1024 ||
    !/^image\/(jpeg|png|webp|avif)$/.test(f.type)
  ) {
    $('#error').textContent = f.size > 20 * 1024 * 1024
      ? 'Foto terlalu besar. Pilih berkas yang lebih kecil.'
      : 'Gunakan foto JPG, WebP, PNG, atau AVIF.';
    return;
  }
  clearPhoto();
  const id = epoch;
  $('#send').disabled = true;
  try {
    $('#error').textContent = '';
    $('#photoHint').textContent = 'Memuat foto…';
    let img, url;
    try {
      if (window.createImageBitmap) img = await createImageBitmap(f, { imageOrientation: 'from-image' });
      else {
        url = URL.createObjectURL(f);
        img = new Image();
        img.src = url;
        await img.decode();
      }
      if (id === epoch) startCrop(img);
    } finally {
      img?.close?.();
      if (url) URL.revokeObjectURL(url);
    }
  } catch {
    if (id === epoch) {
      clearPhoto();
      $('#error').textContent = 'Foto tidak terbaca. Coba format JPG.';
    }
  }
};
$('#snap').onclick = () => {
  if (!video.videoWidth) return;
  try {
    startCrop(video);
  } catch {
    clearPhoto();
    $('#error').textContent = 'Foto tidak terbaca. Coba ambil foto lagi.';
  }
};

// Koordinat tetap mengikuti foto pada Dream Pass, termasuk saat layar diputar.
const frame = $('#frame'), thumb = $('#thumb'), zoom = $('#zoom');
const pointers = new Map();
let crop, paintFrame, encodeTimer;
function startCrop(img) {
  const w = img.videoWidth || img.width, h = img.videoHeight || img.height;
  const source = document.createElement('canvas');
  const factor = Math.min(1, 2560 / Math.max(w, h));
  source.width = Math.max(1, Math.round(w * factor));
  source.height = Math.max(1, Math.round(h * factor));
  const ctx = source.getContext('2d');
  if (img === video) {
    ctx.translate(source.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, source.width, source.height);
  stop();
  const sx = thumb.width / source.width, sy = thumb.height / source.height;
  const fill = Math.max(sx, sy);
  crop = {source, fill, fit: Math.min(sx, sy) / fill, scale: 1, x: 0, y: 0};
  $('#photoHint').textContent = '';
  zoom.min = crop.fit * 100;
  $('#quality').textContent = fill > 1.6
    ? 'Foto bisa terlihat buram. Pilih foto beresolusi lebih tinggi.'
    : 'Foto bisa terlihat buram. Kurangi zoom agar lebih jelas.';
  $('#media').hidden = frame.hidden = $('#framing').hidden = false;
  adjust(1, 0, 0);
  $('#framing').scrollIntoView({block:'nearest'});
}
function paint() {
  const {source, scale, fill, x, y} = crop;
  const ctx = thumb.getContext('2d', {alpha:false});
  const w = source.width * fill * scale, h = source.height * fill * scale;
  ctx.fillStyle = '#f1edff';
  ctx.fillRect(0, 0, thumb.width, thumb.height);
  ctx.imageSmoothingQuality = pointers.size ? 'low' : 'high';
  ctx.drawImage(source, (thumb.width - w) / 2 + x, (thumb.height - h) / 2 + y, w, h);
}
function adjust(scale, x, y) {
  if (!crop || sending) return;
  const id = ++epoch;
  const {source, fill, fit} = crop;
  const clamp = (value, bound) => Math.max(-bound, Math.min(bound, value));
  crop.scale = Math.max(fit, Math.min(3, scale));
  const factor = fill * crop.scale;
  crop.x = clamp(x, Math.abs(source.width * factor - thumb.width) / 2);
  crop.y = clamp(y, Math.abs(source.height * factor - thumb.height) / 2);
  zoom.value = crop.scale * 100;
  $('#scaleValue').textContent = Math.round(crop.scale * 100) + '%';
  $('#quality').hidden = factor <= 1.6;
  photo = '';
  $('#send').disabled = true;
  frame.classList.add('adjusting');
  cancelAnimationFrame(paintFrame);
  paintFrame = requestAnimationFrame(paint);
  clearTimeout(encodeTimer);
  if (!pointers.size) encodeTimer = setTimeout(() => {
    frame.classList.remove('adjusting');
    paint();
    compress(id);
  }, 240);
}
$('#guides').onclick = (event) => {
  event.currentTarget.setAttribute('aria-pressed', String(frame.classList.toggle('guides')));
};
$('#fitPhoto').onclick = () => adjust(crop.fit, 0, 0);
$('#fillPhoto').onclick = () => adjust(1, 0, 0);
$('#centerPhoto').onclick = () => adjust(crop.scale, 0, 0);
zoom.oninput = () => {
  const next = Number(zoom.value) / 100, ratio = next / crop.scale;
  adjust(next, crop.x * ratio, crop.y * ratio);
};
thumb.onkeydown = (event) => {
  const move = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[event.key];
  if (!move) return;
  event.preventDefault();
  const step = event.shiftKey ? 60 : 12;
  adjust(crop.scale, crop.x + move[0] * step, crop.y + move[1] * step);
};
function gesture() {
  const [a, b = a] = pointers.values();
  const rect = thumb.getBoundingClientRect();
  return {
    x: (((a.clientX + b.clientX) / 2 - rect.left) / rect.width - .5) * thumb.width,
    y: (((a.clientY + b.clientY) / 2 - rect.top) / rect.height - .5) * thumb.height,
    span: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  };
}
thumb.onpointerdown = (event) => {
  if (!crop || sending || event.button !== 0 || pointers.size >= 2) return;
  thumb.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, event);
  adjust(crop.scale, crop.x, crop.y);
};
thumb.onpointermove = (event) => {
  if (!pointers.has(event.pointerId)) return;
  const before = gesture();
  pointers.set(event.pointerId, event);
  const after = gesture();
  const scale = Math.max(crop.fit, Math.min(3, crop.scale * after.span / before.span));
  const ratio = scale / crop.scale;
  adjust(scale, after.x + (crop.x - before.x) * ratio, after.y + (crop.y - before.y) * ratio);
};
thumb.onpointerup = thumb.onpointercancel = thumb.onlostpointercapture = (event) => {
  if (pointers.delete(event.pointerId)) adjust(crop.scale, crop.x, crop.y);
};
async function compress(id) {
  $('#send').disabled = true;
  $('#error').textContent = '';
  try {
    let c = thumb;
    let blob;
    for (let n = 0; n < 3; n++) {
      for (const q of [0.84, 0.73, 0.6, 0.46]) {
        if (id !== epoch) return;
        blob = await new Promise((resolve) =>
          c.toBlob(resolve, 'image/webp', q),
        );
        if (blob?.type !== 'image/webp')
          blob = await new Promise((resolve) =>
            c.toBlob(resolve, 'image/jpeg', q),
          );
        if (blob && blob.size <= 122880) break;
      }
      if (blob && blob.size <= 122880) break;
      if (id !== epoch) return;
      if (c === thumb) c = document.createElement('canvas');
      c.width = Math.round(thumb.width * 0.76 ** (n + 1));
      c.height = Math.round(thumb.height * 0.76 ** (n + 1));
      c.getContext('2d').drawImage(thumb, 0, 0, c.width, c.height);
    }
    if (!blob || blob.size > 122880) throw Error();
    const url = await new Promise((ok, fail) => {
      const reader = new FileReader();
      reader.onload = () => ok(reader.result);
      reader.onerror = fail;
      reader.readAsDataURL(blob);
    });
    if (id !== epoch) return;
    photo = url;
  } catch {
    if (id === epoch) {
      clearPhoto();
      $('#error').textContent = 'Gagal memproses foto. Coba foto lain.';
    }
  } finally {
    if (id === epoch) $('#send').disabled = false;
  }
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (sending || stream || $('#send').disabled) return;
  const author = els.author.value.trim(),
    message = els.message.value.trim(),
    school = els.school.value.trim().replace(/\s+/g, ' ');
  if (!author || !message) {
    $('#error').textContent = 'Lengkapi nama dan isi mimpi dulu.';
    return;
  }
  const data = {
    author,
    message,
    school,
    color: chosen,
    sticker: decal,
    photo,
  };
  sending = true;
  $('#send').disabled = true;
  $('#send').textContent = 'Menempel…';
  $('#error').textContent = '';
  try {
    if (demo)
      saveLocal([
        {
          ...data,
          id: crypto.randomUUID?.() || 'preview-' + Date.now(),
          created_at: new Date().toISOString(),
          likes: 0,
          liked: false,
        },
        ...rows,
      ]);
    else await api('post', data);
    dialog.close();
    campus = '';
    limit = pageSize;
    if (demo) render();
    else await refresh({reset:true});
    window.scrollTo({ top: 0, behavior: 'smooth' });
    say(
      demo
        ? transient
          ? 'Kartu hanya tersimpan sampai halaman ini ditutup.'
          : 'Kartu tersimpan di perangkat ini.'
        : 'Mimpimu sudah ditempel!',
    );
  } catch (e) {
    $('#error').textContent = e.message;
  } finally {
    sending = false;
    scheduleRefresh();
    $('#send').disabled = false;
    $('#send').innerHTML = icon('send') + 'Tempel di Wall of Dream';
  }
};
window.addEventListener('pagehide', () => {
  if (stream) clearPhoto();
});
detail.onclose = () => {
  if (!detail.open) $('#large').replaceChildren();
};
if (demo)
  window.addEventListener('storage', (e) => {
    if (e.key === key) refresh();
  });
else document.addEventListener('visibilitychange', scheduleRefresh);
new MutationObserver(() => {
  if (!section.hidden) {
    syncColumns();
    if (demo) refresh();
    else scheduleRefresh();
  }
  else {
    clearTimeout(refreshTimer);
    $$('dialog[open]').forEach(d => d.close());
    stop();
  }
}).observe(section, {attributes:true, attributeFilter:['hidden']});
$$('dialog').forEach(d => d.addEventListener('toggle', () => {
  document.documentElement.classList.toggle('dream-modal', !!$('dialog[open]'));
}));
window.addEventListener('pageshow', (e) => {
  if (e.persisted) demo ? refresh() : scheduleRefresh();
});
refresh();
async function drawImage(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  await img.decode();
  return img;
}
$('#download').onclick = async () => {
  const r = selected,
    btn = $('#download');
  btn.disabled = true;
  try {
    await document.fonts.ready;
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = 1920;
    const ctx = c.getContext('2d'),
      g = ctx.createLinearGradient(0, 0, 0, 1920);
    g.addColorStop(0, '#c0e9f8');
    g.addColorStop(1, '#ffd9ec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);
    const sky = await drawImage('assets/skyline.svg');
    ctx.drawImage(sky, -300, 0, 1680, 200);
    const ink = '#142e5d',
      accent = passColors[r.color];
    const drawLogo = async (markup, w, h) => {
      const svg = markup.replace(
        '<svg ',
        '<svg width="' +
          w +
          '" height="' +
          h +
          '" xmlns="http://www.w3.org/2000/svg" ',
      );
      return drawImage(
        'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
      );
    };
    const [flight, stamp, portrait] = await Promise.all([
      drawLogo(jet.replaceAll('currentColor', accent), 468, 150),
      drawImage(
        r.sticker === 5
          ? deer
          : 'data:image/svg+xml;charset=utf-8,' +
              encodeURIComponent(sticker(r.sticker)),
      ),
      r.photo ? drawImage(r.full || r.photo) : null,
    ]);
    await Promise.all([
      document.fonts.load('900 90px DM'),
      document.fonts.load('700 48px Round'),
      document.fonts.load('54px Note'),
    ]);
    const block = (x, y, w, h, rad, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.fill();
    };
    const left = 54, right = 800, inner = right - left;
    const routeY = 210, photoY = 288, photoH = 449;
    const normalized = text => text.trim().replace(/\s+/g, ' ');
    const bold = size => '900 ' + size + 'px DM';
    const senderFont = size => '800 ' + size + 'px DM';
    const noteFont = size => size + 'px Note';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Rata tepi tinta huruf dengan foto, termasuk huruf yang melewati lebar ketikan.
    function width(text) {
      const m = ctx.measureText(text);
      return Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    }
    function line(text, x, center, font, color, end = false, optical = false) {
      ctx.font = font;
      ctx.fillStyle = color;
      const m = ctx.measureText(text);
      const start = x + (end ? -m.actualBoundingBoxRight : m.actualBoundingBoxLeft);
      const baseline = optical ? m : ctx.measureText('Ag');
      ctx.fillText(text, start, center + (baseline.actualBoundingBoxAscent - baseline.actualBoundingBoxDescent) / 2);
    }
    const segmenter = typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter('id', {granularity:'grapheme'}) : null;
    function wrap(text, limit, splitWords) {
      const rows = [];
      let part = '';
      for (const word of text.split(' ')) {
        const next = part ? part + ' ' + word : word;
        if (width(next) <= limit) {
          part = next;
          continue;
        }
        if (part) rows.push(part);
        part = word;
        if (width(word) <= limit) continue;
        if (!splitWords) return null;
        part = '';
        const chars = segmenter ? Array.from(segmenter.segment(word), s => s.segment) : Array.from(word);
        for (const ch of chars) {
          if (part && width(part + ch) > limit) {
            rows.push(part);
            part = '';
          }
          part += ch;
        }
      }
      return rows.concat(part);
    }
    function fitText(text, font, maxSize, minSize, limit, maxHeight, leading, maxRows = Infinity) {
      const paragraphs = text.trim().split(/\n+/).map(normalized);
      for (let size = maxSize; size >= minSize; size--) {
        ctx.font = font(size);
        const rows = paragraphs.flatMap(p => wrap(p, limit, size === minSize));
        if (rows.includes(null)) continue;
        const step = size * leading;
        if (rows.length <= maxRows && rows.length * step <= maxHeight)
          return {rows, step, font: ctx.font, height: rows.length * step};
      }
      if (maxRows === 1) return null;
      // Gabungkan jeda baris berlebih agar pesan tetap utuh di dalam kartu.
      const rows = wrap(normalized(text), limit, true);
      const step = Math.min(minSize * leading, maxHeight / rows.length);
      return {rows, step, font: ctx.font, height: rows.length * step};
    }
    // Sisakan ruang untuk pesawat di antara kedua stasiun.
    const school = normalized(r.school || '') || 'Impian';
    ctx.font = bold(96);
    const originEnd = left + width('SMA');
    const schoolWidth = right - originEnd - 150;
    const destination = fitText(school, bold, 96, 48, schoolWidth, 110, 1.1, 1)
      || fitText(school, bold, 48, 20, schoolWidth, 116, 1.1);
    ctx.font = destination.font;
    const schoolStart = right - Math.max(...destination.rows.map(width));
    const planeWidth = Math.min(276, schoolStart - originEnd - 44);
    const planeHeight = planeWidth * 50 / 156;

    const name = fitText(normalized(r.author), senderFont, 44, 24, portrait ? inner : 530, 110, 1.2);
    const messageY = portrait ? photoY + photoH + 84 : photoY + 18;
    const note = fitText(r.message, noteFont, portrait ? 62 : 70, 24,
      inner, portrait ? 436 : 830, 1.3);
    const byY = messageY + note.height + 44;
    const dateY = byY + name.height + 27;
    const seam = Math.max(dateY + 60, byY + (portrait ? 0 : 186));
    const height = seam + 156;
    ctx.save();
    ctx.translate(540, 960);
    ctx.rotate(-0.047);
    ctx.translate(-427, -height / 2);
    const shape = new Path2D();
    shape.moveTo(42, 0);
    shape.lineTo(812, 0);
    shape.arcTo(854, 0, 854, 42, 42);
    shape.lineTo(854, seam - 27);
    shape.arc(854, seam, 27, -Math.PI / 2, Math.PI / 2, true);
    shape.lineTo(854, height - 42);
    shape.arcTo(854, height, 812, height, 42);
    shape.lineTo(42, height);
    shape.arcTo(0, height, 0, height - 42, 42);
    shape.lineTo(0, seam + 27);
    shape.arc(0, seam, 27, Math.PI / 2, -Math.PI / 2, true);
    shape.lineTo(0, 42);
    shape.arcTo(0, 0, 42, 0, 42);
    shape.closePath();
    ctx.shadowColor = '#133d7655';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = papers[r.color];
    ctx.fill(shape);
    ctx.shadowColor = 'transparent';
    ctx.clip(shape);
    block(0, 0, 854, 132, 0, accent);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 854, 132);
    ctx.clip();
    ctx.strokeStyle = '#ffffff21';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse(844, -55, 90 + 21 * i, 200 + 23 * i, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    line('Dream Pass', left, 66, '700 56px Round', '#fff', false, true);
    line('SMA', left, routeY, bold(96), ink, false, true);
    ctx.drawImage(flight, (originEnd + schoolStart - planeWidth) / 2,
      routeY - planeHeight / 2, planeWidth, planeHeight);
    destination.rows.forEach((text, i) => {
      const y = routeY - destination.height / 2 + (i + .5) * destination.step;
      line(text, right, y, destination.font, ink, true, true);
    });
    if (portrait) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(left, photoY, inner, photoH, 24);
      ctx.clip();
      const cropH = portrait.width * photoH / inner;
      ctx.drawImage(portrait, 0, (portrait.height - cropH) / 2, portrait.width, cropH,
        left, photoY, inner, photoH);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(portrait ? 733 : 715, portrait ? photoY + photoH - 29 : byY + 60);
    ctx.rotate(0.16);
    ctx.shadowColor = '#142e5d55';
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 6;
    ctx.drawImage(stamp, -91, -91, 182, 182);
    ctx.restore();
    note.rows.forEach((text, i) => {
      const y = messageY + (i + .5) * note.step;
      if (!portrait) block(left, y + note.step / 2, inner, 2, 1, '#16315c20');
      line(text, left, y, note.font, ink);
    });
    name.rows.forEach((text, i) => {
      line(text, left, byY + (i + .5) * name.step, name.font, ink);
    });
    line(
      new Date(r.created_at).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      left,
      dateY,
      '550 30px DM',
      '#536786',
    );
    block(0, seam, 854, 156, 0, accent + '1b');
    for (let x = 37; x < 813; x += 31) block(x, seam, 19, 4, 0, '#38557580');
    for (let x = left, i = 0; x < right; i++) {
      const w = [4, 8, 3, 4, 11, 5, 2, 8, 9][i % 9];
      block(x, seam + 42, Math.min(w, right - x), 74, 0, ink);
      x += w + [4, 7, 3, 6, 4][i % 5];
    }

    ctx.restore();
    const link = document.createElement('a');
    link.download = 'DreamPass-Campex-27.png';
    link.href = c.toDataURL('image/png');
    link.click();
  } catch (e) {
    console.error(e);
    btn.textContent = 'Coba lagi';
    setTimeout(() => (btn.innerHTML = icon('save') + 'Unduh kartu'), 2400);
  } finally {
    btn.disabled = false;
  }
};

}
