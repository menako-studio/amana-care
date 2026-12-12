# Audit UI/UX, Animasi, SEO, Aksesibilitas & Performa — amanacare.id

Tanggal audit: 12 Desember 2026
Basis kode: `main` @ `38db85d` (Next.js 16.4.6, React 19.2.4)
Cakupan: seluruh halaman publik (`/`, `/tentang-kami`, `/layanan`, `/fasilitas`, `/galeri`, `/kontak`, 404), layout global, komponen, konfigurasi, aset.

Lensa yang dipakai: `superpowers:systematic-debugging` (untuk build yang gagal dan CLS), `frontend-design` (arah visual, tipografi, motion, copy), serta checklist UX/aksesibilitas setara `ui-ux-pro-max` / `impeccable` (keduanya tidak terpasang di sesi ini, jadi checklist-nya diterapkan manual: WCAG 2.2 AA, touch target, pola ARIA, motion, anti-pattern desain).

Setiap temuan diberi tanda bukti:
- **[Diukur]**: dibuktikan lewat build produksi, Lighthouse, axe-core, Playwright, atau HTML hasil render.
- **[Kode]**: terlihat langsung dari kode sumber, belum diukur di browser.

---

## 1. Ringkasan

Situs ini sudah punya fondasi SEO teknis yang baik (title/description unik per halaman, canonical, sitemap, robots, JSON-LD lengkap; Lighthouse SEO 100). Masalah terbesarnya ada di empat tempat:

1. **Build produksi `main` sedang gagal.** Dependabot menaikkan `@sentry/nextjs` ke v11 dan `withSentryConfig` pindah modul. CI `main` merah sejak merge PR #4. Sudah diperbaiki di branch ini (satu baris).
2. **Pengalaman muat halaman rusak oleh dua "loading screen".** `app/loading.tsx` membuat konten statis dikirim sebagai fallback Suspense sehingga footer tampil di atas lalu melompat (CLS 1.0). `LoadingScreen` lalu menutupi konten yang sudah terlihat selama ~1 detik. Menghapus `loading.tsx` saja menaikkan skor Performance beranda dari **67 ke 94**.
3. **Kontras warna gagal WCAG di hampir semua elemen konversi.** Tombol utama (putih di atas `#39C2E7`) hanya 2.09:1, harga "Rp 285.000 / hari" kuning di atas putih 1.44:1, tab program aktif putih di atas kuning 1.44:1.
4. **`og:image` hilang di semua halaman.** Preview link di WhatsApp (kanal utama calon orang tua) tampil tanpa gambar.

Di luar itu: tidak ada `prefers-reduced-motion` sama sekali, beberapa komponen interaktif tidak bisa dipakai dengan keyboard, form pendaftaran bisa dikirim kosong, video 3–19 MB tanpa poster (tiga pemutar autoplay di `/layanan` dan `/tentang-kami`), monitoring error di browser ternyata tidak berjalan, dan identitas visual brand (supergrafis, palet resmi) hampir tidak dipakai sehingga situs terasa seperti template.

### Angka kunci

| Metrik (Lighthouse mobile, build produksi lokal) | Beranda saat ini | Beranda tanpa `app/loading.tsx` | `/layanan` saat ini |
|---|---|---|---|
| Performance | 67 | **94** | 97 |
| Cumulative Layout Shift | **1.0** | 0 | 0 |
| Largest Contentful Paint | 3.2 s | 3.0 s | 2.6 s |
| Total Blocking Time | 140 ms | 50 ms | 50 ms |
| Accessibility | 90 | – | 90 |
| SEO | 100 | – | 100 |
| Total transfer | – | – | **9.0 MB** |

Catatan: skor CLS dari `loading.tsx` bergantung waktu (race antara paint pertama dan skrip swap Suspense). Di Playwright, CLS terukur 0.61 (desktop) sampai 1.0 (mobile) pada `/layanan` dan `/kontak`, dan di jaringan seluler nyata kemungkinan besar selalu terjadi karena HTML ~100 KB.

---

## 2. P0 — Kritis (kerjakan minggu ini)

### P0-1. Build produksi gagal karena Sentry v11 [Diukur] — sudah diperbaiki di branch ini
- `next build` berhenti dengan `TypeError: withSentryConfig is not a function`.
- Penyebab: commit `4de9022` ("bump glob") ikut menaikkan `@sentry/nextjs` `^10.76.2` → `^11.20.0`. Di v11, `withSentryConfig` diekspor dari `@sentry/nextjs/config`.
- Bukti CI: run `main` @ `38db85d` berstatus *failure*.
- Perbaikan (sudah di-commit): `next.config.ts:2` → `import { withSentryConfig } from "@sentry/nextjs/config"`. Build, `tsc`, lint (0 error), dan 18/18 test lolos setelahnya.
- Tindak lanjut: tambahkan aturan Dependabot agar major bump `@sentry/*` dan `next` dipisah dari grup keamanan, supaya tidak ikut ter-merge tanpa sadar.

### P0-2. `app/loading.tsx` menyebabkan layout shift masif [Diukur]
- HTML statis `/layanan` berurutan: `<main>` → `<!--$?--><template id="B:0">` (fallback kosong, karena `loading.tsx` me-render `null` sebelum mount) → `<footer>` → baru kemudian `<div hidden id="S:0">` berisi seluruh konten halaman.
- Browser bisa melukis footer di posisi atas, lalu konten disisipkan dan footer terdorong ke bawah. Sumber shift yang tercatat: `footer y0→0 h488→0`.
- Eksperimen: build ulang tanpa `app/loading.tsx` → urutan HTML menjadi `<main>` → `<h1>` → `<footer>`, CLS 0, Performance 67 → 94.
- Rekomendasi: hapus `app/loading.tsx`. Semua halaman statis (`○`), jadi tidak ada data yang perlu ditunggu. Bila nanti ada halaman dinamis, pakai skeleton yang punya tinggi nyata (bukan overlay layar penuh) dan letakkan `loading.tsx` hanya di segmen itu.

### P0-3. `LoadingScreen` menutupi konten yang sudah tampil [Diukur]
- `components/layout/LoadingScreen.tsx`: overlay baru muncul setelah hydration (state `mounted`). Urutan nyata di Playwright: 0–150 ms konten SSR terlihat, ±450 ms overlay muncul menutupi, ±1.4 s baru memudar. Pengguna melihat konten, lalu konten "hilang", lalu muncul lagi.
- Overlay menunggu event `load` (menunggu semua gambar/video metadata) + 800 ms + 500 ms fade; fallback 3 detik. Di jaringan lambat ini bisa >4 detik konten tertutup.
- Logo overlay menjadi elemen LCP (Playwright mencatat LCP = logo loader), sehingga metrik LCP tidak lagi mewakili konten.
- `role="alert"` membuat pembaca layar mengumumkan "Loading Amana Care" di setiap kunjungan.
- Rekomendasi: hapus komponen ini. Jika ingin momen brand saat pertama masuk, jadikan satu animasi masuk pada hero (lihat §6) yang tidak menutupi apa pun.

### P0-4. Kontras warna gagal WCAG AA pada elemen konversi [Diukur, axe-core + perhitungan]

| Pasangan warna | Rasio | Dipakai di | Syarat AA |
|---|---|---|---|
| Putih di atas `#39C2E7` | 2.09 | Semua `.btn-primary`, announcement bar, TrustTicker | 4.5 (teks kecil), 3.0 (teks besar) |
| `#FFD166` di atas putih | 1.44 | Harga "Rp 285.000 / hari", label usia, subtitle tab | 4.5 |
| Putih di atas `#FFD166` | 1.44 | Tab "Batita 1–3 Thn" aktif (tab default!) | 4.5 |
| `#06D6A0` di atas putih | 1.89 | Harga After-School, label usia, tab Pra-sekolah | 4.5 |
| `#F27455`/`#EF8C8C` di atas putih | ≤2.84 | Harga Baby Daycare | 4.5 |
| `#86DDF4` di atas putih | 1.53 | Angka "01/02" di `/fasilitas` | 4.5 |
| `#39C2E7` di atas cream | 1.99 | Menu mobile aktif, `.section-label`, aksen judul | 4.5 |
| `#1988A7` di atas cream | 3.92 | Link alamat di kontak, badge | 4.5 |
| Putih di atas `#25D366` | 1.98 | Tombol WhatsApp melayang (ikon) | 3.0 (grafis) |

- Lokasi utama: `app/globals.css:178` (`.btn-primary`), `app/layanan/page.tsx:145` dan kartu harga (inline `color: pkg.color`), `components/home/ProgramTabs.tsx:42` dan `:96` (tab aktif `background: prog.color`, teks putih).
- Solusi yang tetap setia pada brand:
  - Pertahankan `#39C2E7` sebagai **isi** tombol, tapi ganti teksnya ke charcoal `#1A1A2E` → **8.16:1**.
  - Warna sekunder brand (`#30F2B2`, `#E371FF`, `#86DDF4`) dan kuning hanya untuk **latar/isi** dengan teks charcoal (11–12:1), tidak pernah sebagai warna teks.
  - Untuk teks berwarna, buat varian "ink": biru `#0B6A85` (5.88:1 di cream), oranye `#B4452B` (5.49:1), ungu `#9C27B0` (6.30:1).
  - Harga ditulis charcoal; warna paket cukup di aksen kecil (garis/ikon).

### P0-5. `og:image` hilang di semua halaman [Diukur, HTML hasil build]
- Setiap halaman mendefinisikan `openGraph` sendiri tanpa `images`. Next.js mengganti (bukan menggabungkan) objek `openGraph` milik root, sehingga `og:image`, `og:site_name`, dan `og:locale` hilang di semua halaman, termasuk beranda.
- Selain itu `twitter:title` dan `twitter:description` di semua halaman masih memakai teks default root.
- Lokasi: `app/page.tsx:22`, `app/*/page.tsx` (openGraph), `app/galeri/layout.tsx:12`, `app/kontak/layout.tsx:12`.
- Rekomendasi: buat helper `buildMetadata({ title, description, path, image })` di `lib/seo.ts` yang selalu menyertakan `images`, `siteName`, `locale`, dan blok `twitter`. Lebih baik lagi, gunakan `opengraph-image.tsx` per segmen (file convention Next) agar tiap halaman punya gambar share sendiri (mis. foto hero + judul halaman). Kompres `og-amanacare.jpg` (512 KB) ke <200 KB.

### P0-6. Form pendaftaran bisa dikirim kosong [Kode]
- Keempat form memakai `noValidate` tetapi tidak ada validasi di JavaScript: `components/home/ContactSection.tsx:120`, `:246`, `app/kontak/KontakClient.tsx:285`, `:409`.
- Akibat: klik "Kirim via WhatsApp" pada form kosong tetap membuka WhatsApp berisi "Nama Orang Tua: (kosong)" dan menampilkan "Terima kasih!".
- Field "Nomor WhatsApp" di form pendaftaran diisi tetapi tidak dimasukkan ke pesan (lihat `handleSubmit`). Karena pesan memang dikirim dari WhatsApp pengguna, field ini hanya menambah friksi: hapus, atau kirim ke `/api/contact` agar lead tersimpan.
- `react-hook-form`, `zod`, `@hookform/resolvers`, dan `/api/contact` (dengan rate limit, Supabase, Resend) sudah ada tetapi tidak dipakai UI. Rekomendasi: satu komponen `RegistrationForm` berbasis `useForm` + `zodResolver(contactSchema)`; saat submit, simpan lead via `/api/contact` (non-blocking) lalu buka WhatsApp. Ini juga menghapus ±450 baris duplikat antara `ContactSection` dan `KontakClient`.
- Input tanggal kunjungan tidak punya `min` (bisa pilih tanggal lampau) dan tidak membatasi hari operasional.
- Copy sukses "Pengajuan Kunjungan Terkirim!" mengklaim sesuatu yang belum terjadi. Lebih jujur: "WhatsApp sudah terbuka. Tekan Kirim di WhatsApp untuk menyelesaikan pendaftaran."

---

## 3. P1 — SEO

### 3.1 Heading & konten on-page
- **H1 beranda tanpa spasi dan tanpa kata kunci** [Diukur]. Teks H1 yang dibaca crawler/pembaca layar: `Your No. 1Childcare Support &ParentingPartner` (setiap baris adalah `<span>` block tanpa spasi). H1 juga berbahasa Inggris pada situs `lang="id"` dan tidak memuat "daycare Bintaro". Rekomendasi: H1 berbahasa Indonesia yang memuat kata kunci utama, mis. "Daycare di Bintaro Sektor 7 untuk anak 6 bulan–6 tahun", dengan tagline Inggris sebagai elemen visual sekunder (bukan H1). Jika tetap per baris, tambahkan spasi `{' '}` di antara span.
- **H1 halaman dalam generik** [Diukur]: "Layanan Kami", "Tur Fasilitas Kami", "Galeri Momen", "Hubungi Amana Care". Title `/layanan` menjanjikan "Biaya & Paket Daycare Bintaro" tetapi H1 tidak menyebut biaya. Selaraskan H1 dengan intent title.
- **Urutan heading lompat** [Diukur]: `/fasilitas` H1→H3 (kartu area), `/kontak` H1→H3, `/layanan` H2→H4 (fitur workspace), `/tentang-kami` H3→H4 (misi). Footer memakai H3 tanpa H2.
- **Konten yang saling bertentangan** [Kode] (berbahaya untuk kepercayaan dan untuk mesin penjawab/AI overview):
  - Usia: "0 hingga 6 tahun" (`app/layanan/page.tsx:279`) vs "6 bulan – 6 tahun" di tempat lain.
  - Sensory School: "Kelas dilaksanakan setiap Sabtu" (`:542`) padahal Toddler Class "Senin, Rabu, Jumat"; usia Toddler Class "2-4 tahun" (`:220`) vs catatan proyek "12–24 bulan".
  - Jam survei: FAQ menyebut Sabtu 09:00–12:00, tapi `openingHoursSpecification` dan footer hanya Senin–Jumat; form kunjungan menawarkan sesi 09–11 dan 13–15.
  - Announcement bar masih "Pendaftaran Agustus 2026 Dibuka!" (`components/layout/AnnouncementBar.tsx:30`), sudah kedaluwarsa. Pindahkan ke konfigurasi dengan tanggal berakhir otomatis.

### 3.2 Structured data (JSON-LD)
- **FAQPage ganda di halaman yang sama** [Diukur]: `/kontak` memuat dua blok `ContactPage + FAQPage` (dari `app/kontak/layout.tsx` dan `app/kontak/page.tsx`). Beranda juga memuat FAQPage dengan pertanyaan yang sama. Sisakan satu FAQPage di `/kontak` (halaman tempat FAQ benar-benar tampil). Catatan: sejak 2023 Google hanya menampilkan rich result FAQ untuk situs pemerintah/kesehatan otoritatif, jadi nilainya kini lebih ke pemahaman konten, bukan snippet.
- **`ImageGallery` ganda di `/galeri`** [Diukur] (layout + page). Hapus JSON-LD dan `metadata` duplikat di `app/galeri/layout.tsx` dan `app/kontak/layout.tsx`.
- **Domain tidak konsisten** [Kode]: `app/kontak/layout.tsx:26–32` memakai `https://amanacare.id/...` (tanpa `www`), sehingga `@id` tidak tersambung ke entitas `https://www.amanacare.id/#organization`.
- **Offer tanpa harga** [Kode]: `Service.hasOfferCatalog` di `/layanan` tidak memuat `price`/`priceCurrency` padahal harga tampil di halaman. Tambahkan `priceSpecification` (`price`, `priceCurrency: "IDR"`, `unitText: "MONTH"/"DAY"`). Ambil dari satu sumber data yang sama dengan kartu harga agar tidak bisa berbeda.
- `priceRange: 'Rp Rp'` (`app/layout.tsx:152`) tidak bermakna. Pakai rentang nyata, mis. `"Rp285.000–Rp3.450.000"`.
- `Person` founder tidak punya `image` dan organisasi tidak menautkan `founder`. Tambahkan `founder: { '@id': '#founder' }` dan foto.
- `VideoObject` YouTube memakai `uploadDate: '2025-01-15'` yang tampak seperti placeholder. Isi dengan tanggal asli. Video `.webm` yang di-host sendiri (7 reels) belum punya `VideoObject`; tambahkan setelah ada poster/thumbnail.
- `sameAs` berisi link `share.google` dan Maps; `sameAs` idealnya profil (Instagram, Google Business Profile, YouTube). Link Maps di footer/kontak (`wDcVkLnHHKspT3239`) berbeda dengan JSON-LD (`YWpQNA5BRqkPgxvQ9`); samakan.

### 3.3 Teknis
- `sitemap.ts:5` memakai `new Date()` sehingga `lastModified` berubah setiap build walau konten tidak berubah. Google mengabaikan `lastmod` yang tidak bisa dipercaya. Gunakan tanggal perubahan konten nyata per halaman.
- Halaman 404 mewarisi title beranda dan `canonical` ke `/` [Diukur]. Tambahkan `metadata` di `not-found` (title "Halaman tidak ditemukan") dan jangan sertakan canonical.
- `/sentry-example-page` ikut ter-deploy dan bisa diakses publik [Diukur] (noindex, tapi siapa pun bisa memicu error ke kuota Sentry). Hapus dari produksi.
- `public/brandGuideline/Brand-Guidelines-Amana-Care.pdf` disajikan publik dan dapat terindeks. Pindahkan keluar dari `public/` bila tidak dimaksudkan untuk umum.
- Tidak ada `export const viewport` (`themeColor`), `manifest`, maupun `apple-icon`. Tambahkan untuk tampilan address bar dan "Add to Home Screen".
- `keywords` di metadata diabaikan Google; aman dibiarkan, tapi jangan dijadikan tempat optimasi.
- NAP (Name-Address-Phone) di footer hanya "Bintaro Sektor 7, Tangerang Selatan, Banten". Pakai alamat lengkap yang sama persis dengan JSON-LD dan Google Business Profile ("Ruko Kebayoran Square Blok D-01, ...").

### 3.4 Peluang konten (local SEO)
- Buat halaman FAQ biaya yang bisa dikutip ("Berapa biaya daycare di Bintaro?") dengan tabel harga HTML yang sama dengan JSON-LD.
- Ada ±25 foto aktivitas teroptimasi di `public/images/` yang tidak dipakai di halaman mana pun (lihat §6.2), sementara galeri hanya menampilkan 13 foto. Menambahkannya dengan alt deskriptif + `ImageObject` memperkaya pencarian gambar lokal.

---

## 4. P1 — Aksesibilitas & UX interaksi

### 4.1 Keyboard & ARIA
- **Menu mobile bisa difokus saat tersembunyi** [Diukur, axe `aria-hidden-focus`]. `components/layout/Navbar.tsx:98` hanya memberi `aria-hidden`; link di dalamnya tetap ada di urutan Tab. Gunakan atribut `inert` saat tertutup, tutup dengan Escape, kembalikan fokus ke tombol toggle, dan hentikan Lenis (`lenis.stop()`) saat menu terbuka. Menu juga tidak punya link "Beranda".
- **Kartu reels dan foto galeri tidak bisa dibuka dengan keyboard** [Kode]: `<div onClick>` di `components/home/VideoReels.tsx:190` dan `app/galeri/GaleriClient.tsx:126`. Ganti dengan `<button>` (atau tambahkan `role="button"`, `tabIndex={0}`, handler Enter/Space).
- **Lightbox (video & foto)** [Kode]: fokus tidak dipindah ke dialog, tidak di-trap, tidak dikembalikan saat ditutup; lightbox foto tidak bisa ditutup dengan Escape; scroll halaman di belakang tetap bergerak karena Lenis tidak dihentikan. Pertimbangkan elemen `<dialog>` native (`showModal()` memberi focus trap + Escape + `::backdrop`).
- **Tabs** [Kode]: `ProgramTabs` dan filter galeri memakai `role="tab"` tanpa navigasi panah dan tanpa `tabIndex={-1}` untuk tab non-aktif; `aria-controls` menunjuk panel yang tidak dirender. Filter galeri lebih tepat sebagai grup tombol `aria-pressed`. Tombol pemilih "Form Pendaftaran / Jadwalkan Site Visit" juga butuh `aria-pressed`.
- **FAQ accordion** [Kode]: tombol tanpa `aria-expanded`/`aria-controls`; handler klik di `<div>` pembungkus. Paling sederhana: `<details>`/`<summary>` native.
- **Rating bintang** [Diukur, axe `aria-prohibited-attr`]: `aria-label` di `<div>` tanpa role. Pakai `role="img"`.
- `AnnouncementBar` memakai `role="banner"` (`AnnouncementBar.tsx:26`), padahal landmark banner adalah header situs. Hapus role-nya.
- Tombol WhatsApp melayang berada di luar landmark [Diukur, axe `region`]. Pindahkan ke dalam `<footer>` atau bungkus `<aside aria-label>`.
- Iframe YouTube berjudul "YouTube video player". Gunakan judul deskriptif.

### 4.2 Carousel testimoni
- Autoplay setiap 5.5 detik tanpa jeda saat hover/fokus dan tanpa tombol pause (`TestimonialsCarousel.tsx:74`), melanggar WCAG 2.2.2. Untuk 3 testimoni, tampilkan statis berdampingan (desktop) dan swipe manual (mobile); itu juga lebih jujur sebagai bukti sosial.
- Titik indikator 8×8 px dengan `role="tab"` tanpa tabpanel. Target sentuh minimal 24×24 (WCAG 2.5.8), idealnya 44×44.

### 4.3 Target sentuh & detail kecil
- Toggle menu 36×36 px, tombol mute reels 36×36 px, titik carousel 8×8 px, tombol tutup announcement 32×32 px. Naikkan ke ≥44 px.
- **Tombol "Daftar Sekarang" ganda di navbar mobile** [Diukur]: aturan `.actions .btn { display:none }` di `Navbar.module.css` dikompilasi menjadi `.O8Na-a_actions .O8Na-a_btn` oleh CSS Modules, sehingga tidak pernah cocok dengan kelas global `btn`. Akibatnya header mobile sesak (logo + CTA + hamburger) dan saat menu terbuka ada dua CTA yang sama. Pakai `:global(.btn)` atau kelas lokal.
- **Celah 44 px setelah announcement ditutup** [Kode]: `--announcement-height` adalah konstanta, navbar tetap `top: 44px` (`Navbar.module.css:3`). Set variabel ke `0px` saat bar ditutup (mis. atribut `data-announcement` di `<html>`). Bar juga di-render `visible=true` lalu disembunyikan setelah hydration; baca `sessionStorage` sebelum paint (skrip inline kecil) agar tidak ada lompatan.
- Di mobile, teks announcement turun ke 2 baris di tinggi 44 px (terpotong/sesak) [Diukur, screenshot].
- Tombol WhatsApp melayang (`z-index: 200`) menimpa menu mobile (`z-index: 49`) dan footer menu [Diukur, screenshot].
- `SmoothScroll.tsx:52` memblokir klik kanan dan drag pada semua gambar/video, dan `globals.css:123` mematikan seleksi. Ini tidak melindungi aset (bisa diambil dari tab Network) tetapi mengganggu pengguna (mis. long-press "Simpan"/"Bagikan" di mobile, pembaca layar tertentu). Hapus; jika perlu perlindungan, beri watermark pada aset.

---

## 5. P1 — Animasi & motion

### 5.1 Masalah sistemik
- **Tidak ada `prefers-reduced-motion` di seluruh repo** [Kode]. Situs punya marquee tak berujung, 6 elemen melayang di hero, 2 cincin pulse WhatsApp, ikon zoom melayang, Lenis smooth scroll, dan reveal di hampir setiap blok. Tambahkan blok global:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  }
  ```
  serta lewati inisialisasi Lenis dan `ScrollReveal` bila `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- **`ScrollReveal` menyembunyikan konten yang sudah di-SSR** [Kode]. Inline style `opacity: 0` dikirim dalam HTML, jadi tanpa JS (atau sebelum hydration) konten tidak terlihat, termasuk **H1 dan subjudul hero di semua halaman dalam**. Ini merugikan LCP dan membuat halaman kosong bila JS gagal. Rekomendasi: jangan bungkus konten above-the-fold; untuk sisanya pakai CSS (`@starting-style`, atau kelas `.reveal` yang hanya aktif saat `html.js` ada) dengan `animation-timeline: view()` sebagai progressive enhancement.
- **Easing "spring" dengan overshoot di mana-mana**: `cubic-bezier(0.34, 1.56, 0.64, 1)` dipakai untuk reveal, `.btn`, `.card`, WhatsApp float. Pada `opacity` overshoot tidak berarti; pada `transform` menghasilkan pantulan di setiap elemen. Simpan pantulan untuk satu momen saja, sisanya pakai ease-out (`cubic-bezier(0.22, 1, 0.36, 1)`).
- **Delay stagger menumpuk** [Kode]: `delay={i * 60/80}` diberikan ke item yang masing-masing diamati sendiri. Saat menggulir ke item ke-8 timeline, item itu menunggu 420 ms walau tampil sendirian; item galeri ke-13 menunggu 600 ms. Stagger hanya masuk akal untuk item yang masuk viewport bersamaan (amati satu kontainer, stagger anak-anaknya via CSS `--i`).
- **Re-animasi saat ganti tab** [Kode]: `ScrollReveal key={activeTab}` (`ProgramTabs.tsx:110`) me-mount ulang panel setiap klik tab: panel menghilang lalu memantul naik 40 px. Untuk respons atas aksi pengguna, transisi silang 150–200 ms tanpa geser vertikal sudah cukup.
- `willChange: 'opacity, transform'` permanen di setiap wrapper (`ScrollReveal.tsx:60`) dan `.card` reels; ini menahan layer GPU untuk puluhan elemen. Pasang hanya selama transisi atau hapus.
- `transition: all` di `.btn`, `.card`, `.link`, kartu fitur, timeline, tab. Batasi ke properti yang berubah (`transform, box-shadow, background-color`).

### 5.2 Per komponen
- **Hero**: 6 animasi `float` tak berujung + 7 `slideUp` + `fadeIn` gambar. Pilih satu momen terorkestrasi (lihat §6) dan hentikan gerak permanen.
- **WhatsApp float**: dua cincin pulse permanen menarik mata terus-menerus dari konten; `width` dianimasikan saat hover (memicu layout). Gunakan satu pulse saja setelah pengguna menggulir 50%, atau tidak sama sekali; ekspansi label dengan `transform`/`clip-path`.
- **TrustTicker**: marquee 30 detik tak berujung tanpa kontrol (pause hanya saat hover, tidak ada di sentuh/keyboard). Untuk 8 poin statis, deretan yang bisa di-scroll horizontal lebih terbaca.
- **FAQ**: `height: 0 → auto` tidak bisa ditransisikan, jadi accordion "melompat". Gunakan `grid-template-rows: 0fr → 1fr` atau `interpolate-size: allow-keywords`.
- **Lenis + `scroll-behavior: smooth`** dipakai bersamaan (`globals.css:105`), dua lapis smoothing yang berpotensi bentrok pada scroll programatik/anchor. Stylesheet yang diwajibkan README Lenis (`import 'lenis/dist/lenis.css'`) juga belum di-import. Lenis juga tidak dihentikan saat modal/menu terbuka (`body overflow: hidden` tidak berpengaruh ke Lenis). Pertimbangkan menghapus Lenis: halaman konten seperti ini tidak butuh scroll-jacking, dan scroll native lebih ramah perangkat kelas menengah ke bawah.
- **Hover lift pada elemen yang tidak bisa diklik**: kartu fitur, kartu timeline, foto `GalleryPreview` (ada `cursor: pointer` tapi tidak ada aksi), kartu misi. Gerak hover memberi sinyal "bisa diklik"; hapus pada elemen non-interaktif atau jadikan link sungguhan (mis. foto preview → `/galeri`).
- `.card:hover { translateY(-8px) scale(1.02) }` dan `.btn:hover { translateY(-4px) scale(1.03) }` terlalu besar untuk UI; 1–2 px cukup.

### 5.3 Video
- Total 7 file `.webm` 3–19 MB tanpa `poster` [Diukur]. Di beranda kartu reels tampil sebagai frame hitam/frame pertama sampai metadata termuat; di perangkat sentuh hover-play tidak pernah terjadi.
- `/layanan` dan `/tentang-kami` memakai `autoPlay` [Diukur] → `/layanan` mentransfer 9 MB. Ganti dengan poster + play saat terlihat (IntersectionObserver) atau saat diklik; sediakan versi 480p/720p (target <2 MB per reel) dan pertimbangkan MP4/H.264 sebagai fallback Safari lama.
- Tombol mute di kartu reels tidak efektif: `handleMouseEnter` selalu memaksa `muted = true` (`VideoReels.tsx`), jadi status "suara aktif" dibatalkan oleh hover berikutnya.
- Tidak ada `<track kind="captions">`. Untuk video berisi ucapan (Meet the Team), tambahkan teks.

---

## 6. P1 — UI & arah visual (lensa `frontend-design`)

### 6.1 Apa yang terjadi sekarang
Brand guideline (`public/brandGuideline`) menetapkan: palet 5 warna (`#86DDF4`, `#39C2E7`, `#30F2B2`, `#E371FF`, `#F27455`), Inter sebagai typeface utama, Quicksand Medium/Bold untuk headline pada pola supergrafis, larangan drop shadow pada brandmark, dan pola supergrafis "loop" sebagai elemen identitas. Situs saat ini:

- **Palet melenceng**: `rgba(0, 180, 216, …)` (yaitu `#00B4D8`, biru lama, bukan `#39C2E7`) muncul di 28 tempat; timeline/tab/harga memakai `#FFD166`, `#06D6A0`, `#EF8C8C`, `#B47CBA`, `#A78BFA`; halaman Tentang memakai `#10B981`, `#F59E0B`, `#8B5CF6`. Kuning bukan warna brand dan justru penyebab kontras terburuk.
- **Bobot font tidak tersedia**: CSS meminta Quicksand 800/900 (`.heading-display`, hero, judul panel), padahal Quicksand maksimum 700. Browser memakai 700; nilai di CSS menyesatkan.
- **Supergrafis loop tidak dipakai sama sekali** (`supergraphic-loop-white.png`, `Supergrafis - 2.png` tidak direferensikan). Elemen yang paling membedakan Amana dari daycare lain justru absen.
- **Ciri template generik**: emoji di hampir setiap label dan tombol (🎉, ✨, 📝, 💬, 🌟), pil eyebrow UPPERCASE di atas setiap section, satu kata/frasa diberi warna biru di setiap H2 ("ada di sini.", "Amana Care", "setiap usia", "Reels"), penomoran 01–04 pada misi dan 01–02 pada fasilitas yang bukan urutan, kartu putih membulat identik dengan bayangan abu yang sama, tanda "→" di tombol. Kombinasinya membuat situs terasa seperti template, bukan daycare spesifik di Bintaro.

### 6.2 Temuan UI per area
- **Hero desktop (1440×900)**: H1 enam baris mendorong tombol "Daftar Sekarang" ke bawah lipatan [Diukur, screenshot]. Ampersand berdiri sendiri satu baris. Di mobile, bentuk bunga merah muda menimpa teks "Support" [Diukur, screenshot].
- **ProgramTabs**: kartu kanan mengulang emoji, judul, dan "12 Jam/Hari" dari bagian lain; statistik "6 Program" sebenarnya jumlah bullet, bukan jumlah program. Ganti kartu itu dengan foto nyata kelompok usia tersebut (aset tersedia).
- **Kartu harga `/layanan`**: 5 paket di grid 4 kolom → satu kartu yatim di baris kedua; harga adalah elemen dengan kontras terendah; label campur Inggris-Indonesia ("Monthly Fee", "Annual Fee", "Fee per Hari"); seluruh kartu memakai inline style dan dua variabel yang tidak didefinisikan (`--color-text-primary`, `--color-text-secondary`). CTA "Tanyakan Biaya Daycare" muncul di halaman yang sudah menampilkan biaya. Tampilkan sebagai tabel perbandingan yang bisa dipindai (desktop) dan daftar bertumpuk (mobile), dengan harga charcoal tebal.
- **Gambar tidak sesuai isi**: section "Parents Working Space" memakai foto grup guru (`app/layanan/page.tsx:607`) dengan alt "Parents co-working space". *Koreksi setelah audit:* `public/images/working-space.jpg` yang saya kira cocok ternyata foto ruang bermain anak yang gelap (bukan ruang kerja orang tua), jadi tidak dipakai. Dibutuhkan foto asli ruang kerja orang tua; alt foto guru sudah dibuat sesuai isinya. Di `GalleryPreview`, alt foto anak memegang kerucut kertas berbunyi "melukis media kapas", dan foto finger painting berbunyi "eksplorasi bermain dan komunikasi".
- **Aset mentah dipakai padahal versi WebP ada**: `GalleryPreview` dan `/layanan` memakai JPG dari `public/images/assets/`, sementara `preschool-girl-paper-cone.webp`, `toddler-finger-painting.webp` dll. tidak dipakai. Total ±60 file di `public/` tidak direferensikan (termasuk boilerplate `next.svg`, `vercel.svg`, `globe.svg`).
- **Testimoni**: avatar emoji membuat testimoni nyata terasa palsu; teks dimiringkan dengan Quicksand yang tidak punya italic (faux italic). Pakai inisial atau foto (dengan izin), teks tegak.
- **"Pesan Ruang Kerja"** mengarah ke form yang tidak punya opsi ruang kerja. Tambahkan pilihan kebutuhan (daycare / sensory school / working space) di form.
- **Copy**: konsistenkan satu istilah per aksi. Tombol "Daftar Sekarang", "Konsultasi & Daftar Sekarang", "Chat Sekarang", "Hubungi Tim Layanan Kami", "Chat WhatsApp Sekarang" semuanya membuka hal yang mirip. Pilih dua kata kerja: "Daftar via WhatsApp" dan "Jadwalkan kunjungan".

### 6.3 Arah yang direkomendasikan
Subjek: daycare + ruang kerja orang tua di satu ruko Bintaro. Audiens: ibu/ayah bekerja 25–40 tahun yang membandingkan 3–5 daycare di ponsel, sering dari link WhatsApp/Instagram. Tugas utama halaman: membuat mereka percaya cukup untuk menjadwalkan kunjungan.

- **Warna**: cream `#FFF9F2` sebagai kertas, charcoal `#1A1A2E` sebagai tinta, `#39C2E7` sebagai isi tombol/aksen besar, satu warna sekunder brand per halaman (mis. `#30F2B2` untuk Layanan, `#E371FF` untuk Galeri) hanya sebagai latar blok, dan varian ink `#0B6A85` untuk link/teks berwarna. Hapus kuning dan warna Tailwind.
- **Tipografi**: ikuti guideline. Quicksand 700 untuk headline (jangan minta 800/900), Inter 400/500/600 untuk teks. Muat sebagai variable font (hapus array `weight` di `lib/fonts.ts`) dan hapus override `--font-display`/`--font-body` di `:root` (`globals.css`) yang menimpa fallback metrik `Quicksand Fallback`/`Inter Fallback` buatan `next/font` [Diukur: fallback tidak dipakai].
- **Satu elemen yang diingat**: supergrafis loop brand sebagai garis yang "menjahit" halaman, misalnya mengikat foto-foto nyata di hero dan menjadi garis timeline "Sehari di Amana Care". Ini sekaligus satu-satunya momen motion terorkestrasi: garis loop tergambar sekali saat hero dimuat (SVG `stroke-dashoffset`, ±900 ms), lalu diam. Semua gerak lain hanya respons atas aksi pengguna.
- **Kurangi dekorasi**: hapus emoji dari tombol dan judul, ganti eyebrow UPPERCASE dengan judul yang langsung informatif, hapus penomoran yang bukan urutan (pertahankan untuk timeline harian, yang memang berurutan).
- **Foto nyata sebagai bukti**: situs punya puluhan foto aktivitas asli. Jadikan itu bintangnya (grid foto dengan keterangan aktivitas + usia), bukan ikon dan kartu teks.

---

## 7. P2 — Performa, arsitektur, kebersihan

- `priority` pada `next/image` sudah **deprecated di Next.js 16** (lihat `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`); gunakan `preload` atau `fetchPriority="high"`. Saat ini 4–6 gambar per halaman di-preload [Diukur] (termasuk gambar di bawah lipatan, 3 foto grid galeri, dan logo loader), sehingga bersaing dengan gambar LCP. Cukup satu per halaman.
- **Monitoring error di browser tidak berjalan** [Diukur]. Build memakai Turbopack, dan `@sentry/nextjs` sendiri memperingatkan bahwa `sentry.client.config.ts` "will no longer work" dengan Turbopack. Hasilnya: 0 chunk JS klien berisi inisialisasi Sentry, jadi konfigurasi Replay dan error klien di `sentry.client.config.ts` tidak pernah aktif. Pindahkan isinya ke `instrumentation-client.ts`.
- Sentry server: DSN jatuh ke `examplePublicKey@o0.ingest.sentry.io` bila env kosong, dengan `tracesSampleRate: 1.0` [Diukur: 20 koneksi keluar ke host itu dari server lokal selama audit]. Lewati `Sentry.init` bila DSN tidak ada, dan turunkan traces ke ~0.1 di produksi. Saat memindahkan konfigurasi klien, muat Replay secara lazy (hanya saat error) agar tidak menambah JS di setiap kunjungan.
- Embed Google Maps (beranda + kontak) dan YouTube (galeri) memuat ratusan KB JS pihak ketiga. Pakai facade: gambar peta statis/thumbnail video + klik untuk memuat iframe.
- Dependensi tidak terpakai: `framer-motion` (tidak di-import di mana pun), `@hookform/resolvers`/`react-hook-form` (belum dipakai UI). Pakai atau hapus.
- `'use client'` di seluruh `Footer`, `HeroSection`, `GalleryPreview` hanya untuk `onClick` analytics. Jadikan server component dan buat satu `<TrackedLink>` kecil sebagai client island (pola yang sudah ada di `LayananClientButtons.tsx`), atau gunakan satu listener terdelegasi berbasis `data-track-*`.
- Analytics: `<GoogleAnalytics>` sudah mengirim `page_view` saat navigasi (enhanced measurement), lalu `AnalyticsTracker` mengirim `page_view` lagi, dan `trackEvent` mendorong event ke `gtag` sekaligus `dataLayer`. Jika GTM juga memuat tag GA4, event bisa tercatat dua-tiga kali. Pilih satu jalur (GTM saja, atau gtag saja).
- Data ganda: nomor WhatsApp ditulis ulang di 18 tempat; harga, jam operasional, dan alamat tersebar. Pusatkan di `lib/site-config.ts` dan pakai untuk UI + JSON-LD sekaligus.
- `ContactSection.tsx` (447 baris) dan `KontakClient.tsx` (549 baris) hampir identik. Satukan.
- Inline style dalam jumlah besar di `app/layanan/page.tsx` dan heading berwarna via `style={{ color: … }}` di banyak H2. Pindahkan ke CSS Module.
- `next/font`: 4 bobot × 2 keluarga dideklarasikan; dengan variable font cukup satu file per keluarga.

---

## 8. Rencana kerja yang disarankan

| Urutan | Pekerjaan | Dampak | Usaha |
|---|---|---|---|
| 1 | Merge perbaikan Sentry import (branch ini), lalu pindahkan `sentry.client.config.ts` ke `instrumentation-client.ts` | Build & CI hijau lagi; error di browser mulai tercatat | Selesai + 30 menit |
| 2 | Hapus `app/loading.tsx` dan `LoadingScreen` | CLS 1.0 → 0, Perf 67 → ~94, konten tidak "berkedip" | 15 menit |
| 3 | Helper metadata + `og:image` di semua halaman | Preview WhatsApp/IG bergambar | 1 jam |
| 4 | Token kontras (teks charcoal di tombol biru, varian ink, hapus kuning sebagai teks) | Lolos WCAG AA di CTA & harga | 2–3 jam |
| 5 | Form tunggal dengan validasi zod + simpan lead via `/api/contact` | Lead tidak kosong, data tersimpan, −450 baris duplikat | 0.5 hari |
| 6 | `prefers-reduced-motion`, hapus animasi permanen, reveal berbasis CSS (konten tidak tersembunyi tanpa JS) | Aksesibilitas, LCP halaman dalam | 0.5 hari |
| 7 | Perbaikan keyboard/ARIA: menu `inert`, `<button>` untuk kartu, `<dialog>`, `<details>` FAQ, carousel tanpa autoplay | Situs bisa dipakai penuh dengan keyboard & pembaca layar | 0.5–1 hari |
| 8 | SEO on-page: H1 berkata kunci, rapikan JSON-LD duplikat, harga di `Offer`, konsistensi jam/usia, sitemap `lastModified` nyata, hapus `/sentry-example-page` | Pemahaman konten & local SEO | 0.5 hari |
| 9 | Video: poster, tanpa autoplay, encode ulang ≤2 MB, facade Maps/YouTube | −8 MB di `/layanan`, LCP mobile | 0.5–1 hari |
| 10 | Arah visual baru berbasis brand guideline (palet, Quicksand 700, supergrafis loop, foto nyata, kurangi emoji/eyebrow) | Identitas yang khas dan lebih dipercaya | 2–4 hari |

---

## Lampiran A — Cara mereproduksi pengukuran

```bash
npm ci
npm run build
PORT=3100 npm start
```

- Lighthouse: `CHROME_PATH=/opt/pw-browsers/chromium npx lighthouse http://localhost:3100/ --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --no-sandbox"`
- Urutan HTML Suspense: `curl -s http://localhost:3100/layanan | grep -bo '<footer\|<h1\|<div hidden id="S:0"\|<main>'`
- Bukti CSS Modules: cari `.O8Na-a_actions .O8Na-a_btn{display:none}` di `.next/static/chunks/*.css`.
- Axe-core dijalankan via Playwright di viewport 390×844 setelah menggulir seluruh halaman.

## Lampiran B — Ringkasan pelanggaran axe-core per halaman

| Halaman | Pelanggaran |
|---|---|
| `/` | color-contrast ×10, aria-hidden-focus ×1, aria-prohibited-attr ×3, region ×1 |
| `/tentang-kami` | color-contrast ×9, aria-hidden-focus ×1, region ×1 |
| `/layanan` | color-contrast ×7, aria-hidden-focus ×1, heading-order ×1, region ×1 |
| `/fasilitas` | color-contrast ×7, aria-hidden-focus ×1, heading-order ×1, region ×1 |
| `/galeri` | color-contrast ×9, aria-hidden-focus ×1, region ×1 |
| `/kontak` | color-contrast ×12, aria-hidden-focus ×1, heading-order ×1, region ×1 |
| 404 | color-contrast ×6, aria-hidden-focus ×1, heading-order ×1, region ×1 |

axe tidak mendeteksi masalah keyboard pada `<div onClick>`, carousel autoplay, atau lightbox; temuan itu berasal dari pembacaan kode (§4).
