// ============================================================
// CAMPUS EXPO — DATA
// Cukup edit file ini untuk mengubah isi website.
// (Bentuknya sama persis dengan data di campus_expo.js lama kamu.)
// ============================================================
window.EXPO = (function () {
 
  // ---------- 1. Info acara ----------
  var CONFIG = {
    titleTop: 'Campus',
    titleBottom: 'Expo',
    desc: 'Ngobrol langsung dengan alumni tentang pilihan jurusan dan kehidupan di kampus.',
 
    // Tanggal & jam acara untuk hitung mundur. Format: 'TAHUN-BULAN-TANGGALTJAM:MENIT:DETIK+07:00'
    // Contoh: '2026-12-20T08:00:00+07:00'. Kosongkan = tampil "Segera diumumkan".
    date: '',
 
    info: [
      { icon: '📅', l: 'Tanggal', v: 'Segera diumumkan' },
      { icon: '📍', l: 'Lokasi', v: 'Segera diumumkan' },
      { icon: '🚶', l: 'Masuk', v: 'Langsung datang, tanpa daftar' }
    ],
 
    askUrl: '',   // Tautan HTTPS resmi panitia. Jika kosong, tampilkan status kontak.
    shareTitle: 'CAMPEX ’27 · Campus Expo',
    shareText: 'Yuk ikut Campus Expo, ngobrol langsung sama kakak alumni soal jurusan & kuliah!',
 
    // Link media sosial di bagian bawah (kosongkan url untuk menyembunyikan)
    socials: [
      { label: 'Instagram', handle: '@campexsmansa', url: 'https://www.instagram.com/campexsmansa/' },
      { label: 'TikTok', handle: '@campexsmansa', url: 'https://www.tiktok.com/@campexsmansa' }
    ]
  };
 
  // ---------- 3. Bidang / rumpun ilmu ----------
  var FACULTIES = [
    { id: '01', name: 'Kedokteran & Kesehatan', en: 'Health Sciences', icon: '⚕', color: '#9982f2',
      desc: 'Menekuni dunia kesehatan, pelayanan medis, serta berbagai jenjang yang membantu meningkatkan kualitas hidup manusia.',
      majors: ['Kedokteran', 'Keperawatan', 'Farmasi', 'Gizi', 'Kesehatan Masyarakat'] },
    { id: '02', name: 'Teknik', en: 'Engineering', icon: '⚡', color: '#89adff',
      desc: 'Belajar merancang dan membangun solusi nyata, dari bangunan, mesin, sampai sistem energi.',
      majors: ['Teknik Sipil', 'Teknik Mesin', 'Teknik Elektro', 'Teknik Industri', 'Arsitektur'] },
    { id: '03', name: 'Komputer & Teknologi', en: 'Technology & Digital', icon: '⌘', color: '#b198ff',
      desc: 'Dunia pemrograman, data, keamanan siber, dan teknologi digital yang makin dibutuhkan.',
      majors: ['Informatika', 'Sistem Informasi', 'Data Science', 'Keamanan Siber'] },
    { id: '04', name: 'Ekonomi & Bisnis', en: 'Economics & Business', icon: '◆', color: '#ff9863',
      desc: 'Memahami uang, pasar, dan cara mengelola bisnis dari skala kecil sampai perusahaan besar.',
      majors: ['Manajemen', 'Akuntansi', 'Ekonomi Pembangunan', 'Bisnis Digital'] },
    { id: '05', name: 'Sains & Matematika', en: 'Natural Sciences', icon: '∑', color: '#66e6ce',
      desc: 'Mempelajari hukum alam, angka, dan eksperimen di balik banyak penemuan.',
      majors: ['Matematika', 'Fisika', 'Kimia', 'Biologi', 'Statistika'] },
    { id: '06', name: 'Pendidikan', en: 'Education', icon: '✚', color: '#ffdc65',
      desc: 'Menyiapkan calon pendidik yang tahu cara mengajar, membimbing, dan menginspirasi.',
      majors: ['PGSD', 'Pendidikan Bahasa', 'Pendidikan Matematika', 'Bimbingan Konseling'] },
    { id: '07', name: 'Sosial & Humaniora', en: 'Social Sciences', icon: '◎', color: '#d496ff',
      desc: 'Memahami manusia, masyarakat, budaya, dan komunikasi di sekitar kita.',
      majors: ['Psikologi', 'Ilmu Komunikasi', 'Sosiologi', 'Sastra', 'Hubungan Internasional'] },
    { id: '08', name: 'Hukum', en: 'Law', icon: '⚖', color: '#f69acb',
      desc: 'Belajar aturan, keadilan, dan cara membela hak orang lain lewat jalur hukum.',
      majors: ['Ilmu Hukum', 'Hukum Bisnis', 'Hukum Internasional'] },
    { id: '09', name: 'Seni & Desain', en: 'Arts & Design', icon: '✎', color: '#ff8386',
      desc: 'Wadah kreativitas: desain, visual, musik, dan karya yang bercerita.',
      majors: ['DKV', 'Desain Produk', 'Seni Musik', 'Film & Animasi'] },
    { id: '10', name: 'Pertanian & Lingkungan', en: 'Agriculture & Environment', icon: '❀', color: '#a7e134',
      desc: 'Menjaga pangan, alam, dan keberlanjutan bumi untuk masa depan.',
      majors: ['Agroteknologi', 'Kehutanan', 'Teknik Lingkungan', 'Perikanan'] }
  ];
 
  // ---------- 4. Kuis "Temukan Jurusanmu" (s = id bidang yang dapat +1 poin) ----------
  var QUIZ = [
    { q: 'Weekend paling ideal buat kamu?', o: [
      { t: 'Ngoprek gadget atau bikin project sendiri', s: ['03', '02'] },
      { t: 'Nongkrong dan jadi tempat curhat teman', s: ['07', '06', '01'] },
      { t: 'Bikin konten, gambar, atau musik', s: ['09', '07'] },
      { t: 'Eksplor alam atau eksperimen di dapur', s: ['05', '10'] } ] },
    { q: 'Pelajaran yang paling kamu tunggu?', o: [
      { t: 'Matematika & Fisika', s: ['05', '02', '03'] },
      { t: 'Ekonomi & Sosiologi', s: ['04', '07', '08'] },
      { t: 'Biologi & Kimia', s: ['01', '05', '10'] },
      { t: 'Bahasa, Seni & Budaya', s: ['09', '06', '07'] } ] },
    { q: 'Di kerja kelompok, kamu biasanya…', o: [
      { t: 'Yang nyusun strategi dan hitung-hitungan', s: ['04', '02'] },
      { t: 'Yang menjelaskan materi ke teman', s: ['06', '01'] },
      { t: 'Yang paling vokal saat diskusi dan debat', s: ['08', '07'] },
      { t: 'Yang bikin tampilan presentasinya', s: ['09', '03'] } ] },
    { q: 'Kerjaan impianmu nanti…', o: [
      { t: 'Menolong orang secara langsung', s: ['01', '06'] },
      { t: 'Membangun sesuatu yang benar-benar dipakai orang', s: ['02', '03', '10'] },
      { t: 'Memimpin bisnis atau organisasi', s: ['04', '08'] },
      { t: 'Menciptakan karya dan ide baru', s: ['09', '05'] } ] },
    { q: 'Masalah mana yang paling bikin kamu gemas?', o: [
      { t: 'Layanan kesehatan yang belum merata', s: ['01'] },
      { t: 'Aplikasi dan sistem yang ribet', s: ['03', '02'] },
      { t: 'Ketidakadilan dan aturan yang tidak jelas', s: ['08', '07'] },
      { t: 'Kerusakan lingkungan dan krisis pangan', s: ['10', '05'] } ] }
  ];
 
  // ---------- 5. Kepanitiaan ----------
  // Nama contoh sudah tercetak di desain. Isi head dan members dengan nama atau { name, photo }.
  // count termasuk satu koordinator. Urutan divisi mengikuti tumpukan kartu.
  var COMMITTEE = {
    divisions: [
      { code: 'DO', name: 'Daily Organization', count: 4, color: '#fff1d3', art: 'assets/panitia-DO.png',
        printed: 'ACHMAD DANENDRA P.', desc: '', head: '', members: [] },
      { code: 'PR', name: 'Public Relation', count: 16, color: '#ff8473', art: 'assets/panitia-PR.png',
        printed: 'LYDIA ZAHRAH FIRDAUSY', desc: 'Menjalin komunikasi dengan pihak sekolah, alumni, dan peserta.', head: '', members: [] },
      { code: 'SNL', name: 'Security and Logistic', count: 14, color: '#ffb859', art: 'assets/panitia-SNL.png',
        printed: 'RADITYA RAEZA ARHAM', desc: 'Mengatur perlengkapan, penataan lokasi, dan keamanan acara.', head: '', members: [] },
      { code: 'EV', name: 'Event', count: 8, color: '#cdff4d', art: 'assets/panitia-EV.png',
        printed: 'ABEL TSAABITA E.', desc: 'Menyusun rangkaian kegiatan dan mengatur jalannya acara.', head: '', members: [] },
      { code: 'MNP', name: 'Media and Publication', count: 8, color: '#ffa4e5', art: 'assets/panitia-MNP.png',
        printed: 'PUTRI RAIHANAH M.A.', desc: 'Menyiapkan publikasi, konten media sosial, dan dokumentasi.', head: '', members: [] },
      { code: 'DM', name: 'Data Management', count: 5, color: '#84e9dc', art: 'assets/panitia-DM.png',
        printed: 'SHAHWA NAMIRA BISRI', desc: 'Mengelola data peserta dan kebutuhan informasi acara.', head: '', members: [] },
      { code: 'WD', name: 'Web Development', count: 4, color: '#bea5ff', art: 'assets/panitia-WD.png',
        printed: 'ABDUL HARIST S.P', desc: 'Mengembangkan dan mengelola website CAMPEX.', head: '', members: [] },
      { code: 'FR', name: 'Fundraising', count: 4, color: '#ff7ead', art: 'assets/panitia-FR.png',
        printed: 'GHAILAN ABISALI YAMIN', desc: 'Menggalang dana dan menjalin kerja sama pendanaan.', head: '', members: [] },
      { code: 'CS', name: 'Consumption', count: 4, color: '#96f7d8', art: 'assets/panitia-CS.png',
        printed: 'SYIFA AUFA CAMILAH', desc: 'Menyiapkan makanan dan minuman untuk kebutuhan acara.', head: '', members: [] }
    ]
  };

  // ---------- Stand ----------
  // Dari sisi aula: kiri 1–6, kanan 12–7.
  function stand(number, name, color, faculties, majors) {
    return {
      id: 'S' + number, name: name, color: color, majors: majors, faculties: faculties,
      side: number <= 6 ? 'left' : 'right',
      row: number <= 6 ? 6 - number : number - 7
    };
  }
  var STANDS = [
    stand(1, 'Kesehatan', '#9be485', ['01'], [
      'S1 Kedokteran',
      'S1 Kedokteran Gigi',
      'S1 Kedokteran Hewan'
    ]),
    stand(2, 'Kesehatan', '#803dc8', ['01'], [
      'S1 Kesehatan Masyarakat',
      'S1 Gizi',
      'D4 Keselamatan dan Kesehatan Kerja',
      'S1 Keselamatan dan Kesehatan Kerja'
    ]),
    stand(3, 'Kesehatan', '#81d4ff', ['01'], [
      'D3 Keperawatan',
      'D4 Keperawatan',
      'S1 Keperawatan',
      'D3 Kebidanan',
      'S1 Kebidanan',
      'D3 Rekam Medis dan Informasi Kesehatan',
      'S1 Farmasi'
    ]),
    stand(4, 'Soshum', '#d6dbe2', ['04'], [
      'S1 Bisnis',
      'S1 Bisnis Digital',
      'S1 Ekonomi',
      'S1 Ekonomi Islam',
      'S1 Ekonomi Pembangunan',
      'Entrepreneurship Business Creation',
      'S1 Finance & Investment',
      'S1 Ilmu Ekonomi',
      'S1 Manajemen',
      'D4 Manajemen Bisnis',
      'Manajemen Bisnis',
      'D4 Manajemen Pemasaran',
      'D4 Manajemen Perkantoran Digital'
    ]),
    stand(5, 'Soshum', '#ff8b2b', ['08'], [
      'D3 Administrasi Bisnis',
      'S1 Administrasi Publik',
      'S1 Hukum',
      'D4 Ilmu Administrasi Negara',
      'S1 Ilmu Administrasi Negara',
      'S1 Ilmu Hukum',
      'S1 Ilmu Komunikasi',
      'S1 Ilmu Politik',
      'S1 Sosiologi'
    ]),
    stand(6, 'Soshum', '#ff91be', ['07'], [
      'S1 Ilmu Informasi dan Perpustakaan',
      'S1 Psikologi',
      'D4 Kearsipan dan Informasi Digital',
      'D3 Akuntansi',
      'D4 Akuntansi',
      'S1 Akuntansi',
      'D4 Akuntansi Bisnis Digital',
      'D3 Perpajakan'
    ]),
    stand(7, 'FMIPA, Pendidikan, Sastra & Budaya', '#905534', ['05'], [
      'S1 Statistika',
      'D4 Statistika Bisnis',
      'S1 Aktuaria',
      'S1 Matematika',
      'D4 Sains Data Terapan',
      'S1 Teknologi Sains Data',
      'D4 Sains Data',
      'S1 Akuakultur',
      'S1 Kimia',
      'S1 Pendidikan Kimia',
      'S1 Sains Analitik dan Instrumentasi Kimia',
      'S1 Biologi',
      'S1 Pendidikan Biologi'
    ]),
    stand(8, 'FMIPA, Pendidikan, Sastra & Budaya', '#126444', ['06', '09', '10'], [
      'S1 Bimbingan dan Konseling',
      'S1 Pendidikan Bahasa Jepang',
      'S1 Pendidikan Guru Sekolah Dasar',
      'S1 Pendidikan Kepelatihan',
      'S1 Teknologi Pendidikan',
      'S1 Desain Komunikasi Visual',
      'D4 Desain Grafis',
      'S1 Pendidikan Geografi',
      'S1 Pendidikan Sosiologi',
      'S1 Pendidikan Akuntansi',
      'S1 Pendidikan Sejarah',
      'S1 Sastra Inggris',
      'S1 Agribisnis',
      'S1 Agroteknologi',
      'S1 Agroekoteknologi',
      'S1 Kehutanan',
      'S1 Ilmu Kelautan',
      'D3 Produksi Tanaman Perkebunan',
      'S1 Proteksi Tanaman'
    ]),
    stand(9, 'Teknik', '#183983', ['02'], [
      'S1 Teknik Kimia',
      'S1 Teknik Industri',
      'FTI-SP',
      'D4 Teknologi Rekayasa Kimia Industri',
      'D4 Teknologi Kimia Industri',
      'Teknik Logistik',
      'S1 Teknik Material',
      'S1 Teknik Metalurgi',
      'S1 Teknik Biomedis',
      'S1 Teknik Fisika'
    ]),
    stand(10, 'Teknik', '#d62030', ['02'], [
      'S1 Teknik Mesin',
      'S1 Teknik Elektro',
      'D4 Teknik Mesin',
      'D4 Teknologi Rekayasa Perancangan Manufaktur',
      'D4 Teknologi Rekayasa Otomotif',
      'D4 Elektro Otomasi',
      'Elektro Industri',
      'Teknik Tenaga Listrik (Arus Kuat)',
      'D4 Sistem Pembangkit Energi',
      'D4 Teknik Elektronika',
      'D4 Teknologi Rekayasa Instrumentasi',
      'D4 Teknologi Rekayasa Instrumentasi dan Kontrol'
    ]),
    stand(11, 'Teknik', '#484e5a', ['02'], [
      'S1 Teknik Sipil',
      'S1 Teknik Geomatika',
      'S1 Perencanaan Wilayah dan Kota',
      'S1 Arsitektur',
      'S1 Desain Interior',
      'S1 Teknik Lingkungan',
      'S1 Teknik Sistem Perkapalan',
      'S1 Teknik Transportasi Laut',
      'S1 Teknik Kelistrikan Kapal',
      'S1 Teknik Pangan',
      'S1 Teknologi Industri Pertanian',
      'S1 Teknologi Agroindustri',
      'S1 Pendidikan Tata Boga',
      'D4 Pertanahan',
      'D4 Teknik Sipil',
      'D4 Teknologi Rekayasa Konstruksi Jalan dan Jembatan',
      'D4 Teknik Pengolahan Limbah',
      'D4 Teknik Perpipaan',
      'D4 Teknik Pengelasan',
      'D4 Teknik Kelistrikan Kapal',
      'D4 Transportasi',
      'D4 Teknik Permesinan Kapal'
    ]),
    stand(12, 'Teknik', '#ffdc29', ['03'], [
      'S1 Teknik Informatika',
      'S1 Rekayasa Perangkat Lunak',
      'S1 Sistem Informasi',
      'Sekolah Teknik Elektro dan Informatika (STEI)',
      'D4 Manajemen Informatika',
      'D4 Teknologi Rekayasa Perangkat Lunak',
      'D4 Teknik Komputer',
      'D3 Teknologi Multimedia dan Broadcasting'
    ])
  ];

  return { CONFIG: CONFIG, FACULTIES: FACULTIES, QUIZ: QUIZ, COMMITTEE: COMMITTEE, STANDS: STANDS };
})();
