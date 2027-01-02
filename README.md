# Campex 27 · Campus Expo

[Campus Expo 2027 SMA Negeri 1 Gresik](https://campexsmansa.id) memuat denah stand 3D, direktori kampus, kuis jurusan, profil panitia, dan Wall of Dream.

## Menjalankan situs di komputer

Gunakan Node.js 24 dan npm. Dari folder utama repo, jalankan perintah berikut.

```sh
npm ci --prefix server
node server/start.cjs
```

Buka [Home](http://localhost:3000/), [Wall of Dream](http://localhost:3000/dream), atau [Panel admin](http://localhost:3000/dream/admin).

Server membuat database SQLite khusus Dream di `../dream-private`. Instalasi baru memiliki database kosong dan sandi acak sendiri. Simpan `Sandi-Dream.txt` di tempat pribadi. Setelah menyimpan sandi di pengelola kata sandi, Anda bisa mengeluarkan berkas itu dari direktori. Server memeriksa sandi dengan scrypt dan menggunakan cookie HttpOnly untuk sesi delapan jam. Logout atau memulai ulang server mengakhiri sesi. Server hanya menyajikan berkas web yang diizinkan dan tidak menyajikan direktori data.

## Produksi

Wall of Dream dan kontrol denah memakai Vercel Functions (`api/dreams.js`) serta skema terpisah `campex_wall` pada Supabase. Pratinjau lokal tetap memakai database tersendiri di `server/start.cjs`. Sandi admin produksi dan kunci server tidak disimpan di repo.

Untuk pemasangan baru, jalankan migrasi `campex_wall.sql` lalu `campex_oidc.sql` di `server/migrations`. Pasang `server/functions/campex-identity.ts` sebagai fungsi Supabase `campex-identity` dengan verifikasi token Vercel di fungsi itu sendiri. Periksa ID dan nama tim serta proyek, URL Supabase, dan kunci publishable. Pertahankan `DREAM_ADMIN_AUTH` di Vercel. Hanya deployment production yang bisa menukar identitas Vercel dengan kunci berumur 10 menit.

Produksi mengutamakan kunci server `CAMPEX_WALL_SECRET` untuk mengurangi permintaan ke fungsi identitas. Saat variabel ini kosong, server memakai pertukaran token Vercel. Untuk membuat kunci server, gunakan 32 byte acak yang ditulis sebagai 64 karakter heksadesimal. Daftarkan hanya SHA-256 dari teks kunci tersebut sebagai bytea di `campex_wall.keys.digest` dan cabut kunci lama setelah rotasi terverifikasi.

Arsip di Blob privat `campexsmansa-dream` tetap terpisah. Jangan menghapusnya sebelum semua kiriman, foto, visibilitas, dan dukungan lama selesai dipulihkan dan diverifikasi.

## Akses denah

Buka `/denah/admin` dengan sandi admin Wall of Dream. Pilih **Buka denah** atau **Tutup denah**. Pengaturan tersimpan di Supabase secara terpisah dari kartu Dream dan berlaku tanpa deploy ulang. Saat belum diatur, denah tertutup. Tautan denah dan detail stand menampilkan **Coming Soon**. Tab dengan denah aktif memeriksa status setiap menit dan saat kembali terlihat. Muat ulang halaman Coming Soon setelah denah dibuka.

## Versi offline

Denah memerlukan pemeriksaan akses ke server. Versi offline menampilkan **Coming Soon** dan tidak menyertakan skrip denah.

Jalankan `python pack.py` untuk membuat `CAMPEX27.html`. Berkas ini berisi versi offline tanpa panel admin dan tanpa sinkronisasi. Kartu versi ini hanya tersimpan di browser setempat.

## Interaksi

- Saat beranda digulir, awan, bukit, dan pepohonan bergerak dengan kecepatan berbeda. Garis di bawah navigasi menunjukkan posisi gulir. Tulisan “Campus Expo” dan “SMA Negeri 1 Gresik” bergerak terus. Jika pengurangan gerakan aktif di perangkat, teks ditampilkan statis.
- Tanggal dan jam acara mengikuti atribut `datetime` pada `#eventDate time` di `index.html` dengan zona waktu WIB. Hitung mundur berhenti saat acara dimulai. Google Maps dimuat saat bagian lokasi terlihat dan memerlukan koneksi internet.
- **Campus Showcase** menampilkan 46 kampus dalam dua baris. Pilih **Lihat semua kampus** untuk mencari nama atau singkatan. Animasi berhenti di luar layar dan saat daftar dibuka. Jika pengurangan gerakan diaktifkan, kedua baris dapat digeser secara manual.
- **Wall of Dream** menampilkan kartu mimpi pengunjung. Ketuk Tulis Mimpi untuk membuat kartu. Pilih foto dari galeri atau kamera, lalu geser foto dengan jari, mouse, atau tombol panah. Atur zoom dengan dua jari atau penggeser. Gunakan Kisi untuk melihat garis bantu dan Foto utuh untuk menampilkan seluruh foto. Hanya area dalam bingkai yang dikirim, dengan ukuran maksimal 960 × 578 piksel dan 120 KB. Versi mini di dinding maksimal 360 piksel dan 24 KB. Pengunjung dapat mendukung, menyaring berdasarkan kampus, atau mengunduh kartu PNG.
- Di `/dream/admin`, masuk menggunakan sandi admin. Kartu yang dikirim langsung tampil. Cari berdasarkan nama, isi, atau kampus. Menyembunyikan kartu juga membatasi akses ke fotonya. Menghapus kartu menghapus foto dan dukungan. Salinan yang sudah diunduh pengunjung tetap berada di perangkat mereka.

- Saat **Home** dibuka, kartu Exhibitor turun, berayun, lalu berpindah ke samping judul. Ketuk layar atau tekan Escape untuk masuk. Tautan langsung ke bagian lain dan mode pengurangan gerakan melewati pembuka.
- Seret kartu Exhibitor dengan mouse atau jari lalu lepaskan. Klik, ketuk, atau tekan Enter untuk melihat QR Instagram @campexsmansa.
- Pilih **Jelajahi Expo 3D**. Seret untuk memutar, gulir atau cubit untuk memperbesar. Pilih tenda atau nomor untuk membuka detail. Gunakan tombol di panel atau panah kiri dan kanan untuk berpindah stand. Tekan Escape untuk menutup denah.
- Di menu **Crew**, pilih tumpukan kartu untuk membuka satu divisi. Ketuk kartu anggota untuk memperbesar dan ketuk lagi untuk menutupnya. Pilih kartu pimpinan bertanda **PO** atau **KO**, tekan tombol tutup, atau gunakan Escape untuk kembali. Efek suara kartu aktif saat tumpukan dibuka. Pada layar pendek, gulir untuk melihat seluruh anggota.
- Di ponsel, buka menu lalu tekan Tab untuk masuk ke daftar tautan. Escape mengembalikan fokus ke tombol menu.
- **Stand Lineup** menyediakan kartu dan tombol **Denah 3D**. Jika WebGL tidak tersedia, pilih nomor stand untuk melihat detailnya.
- Gunakan `/`, `/stand`, `/dream`, `/panitia`, `/stories`, `/kampus`, `/kuis`, `/campus-hunt`, `/denah`, dan `/stand-1` sampai `/stand-12`. Tautan lama seperti `/info`, `/booth`, `/booth-3`, `/expo-hunt`, `/#booths` dan `/#b3` tetap membuka halaman yang sama. File HTML offline memakai tautan dengan tanda pagar agar navigasi bisa berjalan tanpa server. Tautan media sosial memerlukan internet.

## Penyesuaian

- `data.js` memuat deskripsi, kuis, panitia, dan daftar stand.
- **Stories** dibaca langsung di `/stories`. Kelola semua profil di `stories.json` sesuai urutan tampil. Salin satu entri untuk setiap alumni. Isi `name`, `university`, `major`, `pathway`, `year` (opsional), dan `paragraphs` (satu teks untuk setiap paragraf). Nama kampus yang cocok dengan daftar `kampus.js` otomatis memperoleh logo.
- Simpan potret yang sudah mendapat izin publikasi di `assets/stories/` dengan nama berkas sederhana seperti `nama-alumni.webp`. Isi `photo` dengan jalur lengkap dari akar repo. Gunakan foto vertikal, idealnya 4:5 dengan wajah dekat tengah. Kompres foto sebelum memasukkannya ke repo. Atur `zoom` sebagai faktor pembesaran dan `focusY` sebagai titik vertikal dari 0 hingga 100 persen. Hilangkan keduanya untuk tampilan standar. Data dan foto yang ada di repo akan tersedia secara publik setelah deploy.
- `COMMITTEE.divisions` di `data.js` memuat sembilan divisi. Isi `head` untuk Project Officer atau koordinator, serta `members` untuk daftar anggota. Jumlah orang dihitung dari kedua bidang ini.
- Setiap entri berisi `name` sesuai tulisan pada kartu dan `art` untuk gambar WebP lengkap di `assets/panitia/` (661 × 1027 piksel). Jalankan `node server/previews.cjs` untuk memperbarui gambar pratinjau setelah mengganti data atau gambar. Daftar divisi memakai satu lembar sampul. Saat divisi dibuka, situs memuat kartu pimpinan dan satu lembar pratinjau anggota. Kartu anggota beresolusi penuh dimuat saat diperbesar.
- Animasi pembagian kartu, efek suara dan pengelolaan fokus berada di `panitia.js`. Tata letak dan warna ada di `panitia.css`.
- Di denah awal, sisi kiri berurutan dari 6 ke 1 dan sisi kanan dari 7 ke 12, dibaca dari atas. Stand 1–3 untuk Kesehatan, 4–6 untuk Soshum, 7–8 untuk FMIPA, Pendidikan, Sastra & Budaya, dan 9–12 untuk Teknik. Setiap stand memiliki warna dan daftar jurusan sendiri di `STANDS` dalam `data.js`. Lineup dan denah 3D memakai data yang sama. Empat stand sponsor memakai tenda berwarna terang. Aula Sunan Giri berada di selatan dan gedung OSIS di utara. Gedung kelas hijau dua lantai mengapit lapangan di barat dan timur. Di sisi barat, area RTH memiliki stand Collab di utara dan Stand Foto di selatan. Lapangan biru memiliki marka putih, lingkaran tengah merah, dan busur kuning di kedua sisi.
- `index.html` memuat dua sisi kartu termasuk QR. Jika akun Instagram berubah, perbarui assets/instagram.svg (QR), teks kartu, label di `lanyard.js`, dan tautan di `data.js`. `lanyard.html` mengarahkan pengunjung ke beranda.
- `lanyard.js` dan `lanyard.css` mengatur ayunan dan rotasi perspektif kartu. Canvas menggambar dua sisi tali dari `assets/ribbon.webp` menuju satu pengait. Desain depan ada di SVG `.badge-print` di `index.html`. Jika mengganti kartu, sesuaikan juga label aksesibilitas di `index.html`.
- Setelah mengganti gambar jas `assets/alma-NN.webp`, jalankan `node server/jackets.cjs` untuk memperbarui `assets/jas-preview.webp`. Pratinjau ini mengisi tampilan selama gambar penuh dan model 3D dimuat.
- `kampus.js` berisi nama dan singkatan kampus. Setiap nomor sesuai dengan posisi di `assets/kampus.webp`, berurutan dari kiri ke kanan dalam 8 kolom dan 6 baris. Masing-masing sel berukuran 140 × 140 piksel. Dua sel terakhir kosong. Daftar sumber gambar tersimpan di `SUMBER-KAMPUS.md`. Pertahankan urutan data dan gambar agar nama tetap cocok. Untuk tampilan, gunakan `kampus.css`.
- `app.js` mengatur navigasi, kuis, dan panel stand. `meadow.css` mengatur tampilan bagian beranda, animasi perpindahan menu, dan lanskap. Berkas `skyline.svg`, `cloud.svg`, `valley.svg`, `grove.svg`, `meadow.svg`, `stag.svg` serta `fawn.svg` disimpan di folder `assets`. `stand3d.js` merender denah WebGL.
- Jalankan `python pack.py` dengan Python 3.10 atau lebih baru untuk membuat ulang `CAMPEX27.html` yang menyertakan font, skrip, CSS, dan gambar lokal. Aturan dalam `vercel.json` memastikan setiap URL menu tetap bisa dibuka langsung dan dimuat ulang.

## Sumber

Desain kartu Exhibitor mengikuti materi panitia. Logo sekolah dan rusa memakai bagian kartu asli di `assets/panitia-WD.png`. Motif tali berasal dari `Lanyard CYMK pdf.pdf`.

Data, tata letak dua baris dan gedung berasal dari CAMPEX27_Pemulihan.zip. Efek WebGL mengacu pada campexpurposes, booth3d.js, revisi 2ca699767db9fffcdc02d2e4162b70ff65f0627b. Interaksi kartu mengacu pada lanyard.mp4. Palet dan tekstur mengikuti referensi putih Campus Expo 2027.

Konsep Meet the Crew, sembilan desain asli, jumlah kartu, dan efek suara berasal dari CAMPEX27_Panitia.zip. Nama divisi mengikuti tulisan pada kartu panitia.

## Pencarian dan pratinjau tautan

Jalankan `node build.cjs` untuk membuat halaman statis di `dist/`. Vercel melakukan langkah ini setiap deploy. Untuk menambah rute publik, perbarui `build.cjs`, `vercel.json` dan rute di `app.js`. Judul dan deskripsi di setiap halaman juga dipakai saat pengunjung berpindah menu. Cerita di `stories.json` dan jurusan di `data.js` dibaca saat build.

Sitemap di https://www.campexsmansa.id/sitemap.xml hanya memuat halaman publik. Pertahankan berkas verifikasi Google di direktori utama selama properti Search Console digunakan. Gambar tautan memakai `assets/campex-27.jpg` (1200 × 630 piksel).
