# VerapritygurlAI — Dokumentasi & Panduan Penggunaan Demo

> **Tugas Chat Bot AI — Sistem Cerdas**
> - **Nama Pembuat:** Faza Ilmal Mughni
> - **NIM:** `23533803`
> - **URL Produksi:** `https://www.mygwe.my.id`
> - **Repository:** `https://github.com/Jull-kyori/chat-bot-ai`

---

## 1. Tentang Aplikasi

**VerapritygurlAI** adalah aplikasi chatbot AI modern berbasis web yang dirancang sebagai mitra berpikir, menulis, menganalisis dokumen, pemrograman, dan pencarian informasi real-time. Antarmuka menggunakan tema **Pure Charcoal Mix** (`#0f0e0f`, `#161516`, `#30353b`, `#4d4c4d`) dengan aksen **steel-navy blue** (`#5b84c4`) agar tenang, nyaman dibaca, dan responsif di desktop maupun perangkat mobile.

---

## 2. Fitur Utama

### A. Tiga Mode Interaksi (`Chat | Cowork | Agent`)
- **Chat:** percakapan santai, hangat, dan natural seperti teman diskusi.
- **Cowork:** mode kolaboratif terstruktur untuk membantu menyelesaikan tugas kerja atau kuliah.
- **Agent:** mode asisten aktif yang bisa memanggil alat (*tool calling*, maks. 4 langkah) dan menampilkan timeline proses secara real-time:
  - `get_current_time` — mengecek tanggal & jam saat ini (WIB).
  - `calculate` — kalkulator ekspresi matematika aman (tanpa `eval`).
  - `search_web` — pencarian berita & informasi terbaru melalui **Google News RSS Indonesia** dengan fallback **Wikipedia Indonesia API**.
  - `read_url` — membaca isi teks dari halaman web publik HTTP/HTTPS (dengan perlindungan anti-SSRF).
  - `search_chats` — mencari riwayat obrolan lama milik pengguna di database PostgreSQL.

### B. 5 Preset Gaya Respons
Pengguna dapat memilih preset dari dropdown model di kolom chat atau menetapkan default di **Pengaturan**:
| Preset | Karakter |
| --- | --- |
| **Flash Lite** | Paling cepat, ringan, dan hemat token untuk tanya singkat |
| **Seimbang** *(default)* | Kombinasi pas antara kecepatan, kehangatan bahasa, dan akurasi |
| **Ringkas** | Padat, langsung ke inti, tanpa basa-basi |
| **Teknis & Kode** | Presisi tinggi (`temperature: 0.2`) untuk coding, debugging, dan arsitektur |
| **Kreatif** | Ekspresif (`temperature: 0.95`) untuk ide segar, storytelling, dan copywriting |

### C. Indikator *Thinking* & Gaya Bahasa Natural
- Saat menunggu jawaban, tampil indikator *thinking* lembut dengan animasi *shimmer* dan **kalimat acak sesuai konteks pesan** (dokumen, gambar, kode, menulis, sapaan, ide, atau umum).
- Saat **Mode Berpikir** aktif, penalaran model mengalir ke dalam *accordion* yang bisa dibuka atau ditutup.
- Prompt sistem menjaga gaya jawaban tetap manusiawi (menghindari garis pemisah `---`, spam emoji, *em dash* `—`, dan penutup klise ala bot).

### D. Baca Dokumen & Panel Pratinjau Kanan
- Mendukung lampiran **gambar, PDF, DOCX, TXT, MD, CSV, dan JSON** (maks. 5 MB).
- AI **membaca langsung isi dokumen**:
  - **PDF & teks** diekstrak per halaman di browser via `pdfjs-dist` (aman di serverless Vercel).
  - **DOCX & teks** diekstrak di server via `node:zlib` (tanpa dependency tambahan).
- Klik chip/kartu lampiran atau thumbnail gambar untuk membuka **Panel Pratinjau Kanan** dengan:
  - Multi-tab berkas, dropdown zoom **50–200%**, tombol unduh, dan badge **`Halaman 1 / N`**.
  - **Resizable** (drag handle + keyboard panah + double-click reset), lebar tersimpan di `localStorage`.
  - Di layar kecil (`< lg`), tampil sebagai overlay layar penuh.

### E. Menu Tambah Konteks (`+`), Pengaturan & Workspace
- **Menu `+` (Tambah Konteks):** pilih **Berkas**, **Gambar**, **Baca Tautan**, **Cari di Web**, **Ringkas Cepat**, atau toggle **Mode Berpikir**.
- **Drag & Drop berkas:** seret gambar/PDF/DOCX/TXT/MD/CSV/JSON langsung ke area chat.
- **Menu Profil & Pengaturan (`Ctrl + Shift + ,`):** kelola akun, ganti tema **Gelap / Terang**, reset ukuran panel, pilih preset default, bersihkan preferensi lokal, dan lihat informasi pembuat (**Tentang**).
- **Aksi ringkas pada pesan:**
  - Pesan AI: **Salin**, **Suka / Kurang tepat**, dan menu titik tiga (**`...`**) berisi **Lihat di pratinjau**, **Simpan ke Artefak**, **Unduh Markdown (.md)**, serta **Buat ulang jawaban**.
  - Pesan pengguna: tombol pensil (muncul saat hover) untuk **edit pesan & kirim ulang**.
- **Navigasi & Template:** *vertical dot navigator* di sisi kiri area chat dengan kartu preview saat di-hover (klik untuk lompat ke pesan), serta tombol **`Template`** untuk prompt cepat yang dapat ditambah sendiri.
- **Halaman Workspace terintegrasi ke chat:**
  - **Proyek (`/projects`):** buat proyek dengan instruksi khusus dan langsung mulai chat sesuai konteks.
  - **Artefak (`/artifacts`):** simpan dokumen/slide/desain, pratinjau Markdown langsung, unduh `.md`, dan minta AI menyempurnakan.
  - **Code (`/code`):** kelola snippet kode, unduh sesuai ekstensi bahasa, dan kirim ke AI lewat tombol **Review AI**.
  - **Plugin (`/plugins`):** aktif/nonaktifkan alat bantu dan langsung uji lewat tombol **Coba di chat**.

---

## 3. Arsitektur & Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js `16.4.6` (App Router, Turbopack, `cacheComponents`, `partialPrefetching`) |
| UI & Animasi | React `19.3.0`, Tailwind CSS `4.3.3`, Framer Motion, Lucide React |
| Autentikasi | NextAuth v4 (Login Tamu Demo, Email + Password dengan `bcryptjs`, OAuth siap pakai) |
| Database | Prisma ORM + PostgreSQL (`db.prisma.io`) |
| LLM Provider | SenseNova OpenAI-compatible Chat Completions API (streaming SSE) |
| Dokumen | `pdfjs-dist` (PDF), `docx-preview` (pratinjau DOCX), `node:zlib` (ekstraksi teks DOCX) |

---

## 4. Panduan Demo (Langkah demi Langkah)

### Langkah 1 — Masuk ke Aplikasi
1. Buka `https://www.mygwe.my.id` (atau `http://localhost:3000` saat dijalankan lokal).
2. Di navbar atas, Anda dapat menekan **`About`** untuk melihat identitas pembuat & keterangan tugas.
3. Di kartu login, gunakan salah satu cara:
   - **Paling cepat (untuk demo/penilaian):** klik tombol **`Masuk cepat tanpa daftar`** untuk langsung masuk sebagai Tamu tanpa email & password.
   - **Akun permanen:** klik tab **`Daftar`** (kolom input akan meluncur terbuka), isi email & password minimal 8 karakter, lalu klik **`Daftar & Masuk`**.

### Langkah 2 — Uji Chat Natural & Preset Model
1. Kirim pertanyaan santai (misalnya: *"Halo, apa saja yang bisa kamu bantu?"*).
2. Perhatikan animasi *thinking* lembut yang muncul sesuai konteks pesan dan scroll jawaban yang halus.
3. Klik dropdown **`VerapritygurlAI · Seimbang`** di kanan bawah kolom chat, lalu coba bandingkan:
   - **`Ringkas`** → *"Jelaskan apa itu machine learning."*
   - **`Teknis & Kode`** → *"Buatkan fungsi debounce di TypeScript."*
   - **`Kreatif`** → *"Berikan 3 ide nama startup kopi modern."*
4. Aktifkan **`Mode Berpikir`** untuk pertanyaan analisis yang lebih mendalam dan lihat panel *reasoning* yang bisa dibuka/tutup.

### Langkah 3 — Uji Baca Dokumen & Panel Pratinjau
1. Klik tombol **`+`** → pilih **`Berkas`**, lalu unggah file **PDF / DOCX / TXT** (maks. 5 MB).
2. Kirim pertanyaan seperti *"Ringkas poin penting dari dokumen ini."*
3. Klik kartu berkas di pesan untuk membuka **Panel Pratinjau Kanan**.
4. Coba **zoom (50–200%)**, scroll untuk melihat badge **`Halaman 1 / N`**, dan tarik garis batas di tepi kiri panel untuk mengubah lebarnya (klik dua kali untuk reset).

### Langkah 4 — Uji Mode Agent
1. Ubah toggle di kolom chat dari **`Chat`** menjadi **`Agent`**.
2. Coba beberapa contoh prompt berikut:
   - **Cek waktu:** *"Sekarang hari apa dan jam berapa di Jakarta?"*
   - **Kalkulator:** *"Hitung (250000 * 0.11) + 75000"*
   - **Cari berita web:** *"Berita teknologi terbaru hari ini"*
   - **Baca tautan:** *"Baca dan ringkas halaman ini: https://example.com"*
   - **Cari riwayat chat:** *"Cari obrolan lama saya tentang machine learning"*
3. Perhatikan pill langkah alat yang berjalan (*spinner* → centang hijau) sebelum jawaban akhir ditampilkan.

### Langkah 5 — Uji Proyek, Artefak, Code, Plugin & Pengaturan
1. Di bawah jawaban AI, klik **`Artefak`** untuk menyimpan jawaban, atau **`.md`** untuk mengunduhnya.
2. Buka menu **`Artefak`** di sidebar → klik dokumen tadi → coba toggle **Edit / Pratinjau** dan tombol **`Minta AI sempurnakan`**.
3. Buka menu **`Code`** → buat snippet baru → klik **`Review AI`**.
4. Buka menu **`Proyek`** → buat proyek dengan instruksi khusus → klik **`Mulai chat di proyek`**.
5. Klik profil di kiri bawah sidebar (atau tekan **`Ctrl + Shift + ,`**) untuk membuka **Pengaturan** (tema Gelap/Terang, preset default, reset ukuran panel, Privasi, dan Tentang).

---

## 5. Menjalankan di Lokal (Opsional)

1. Instal dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env` lalu isi variabel wajib:
   - `DATABASE_URL` (PostgreSQL / Prisma Postgres)
   - `NEXTAUTH_URL` (`http://localhost:3000`)
   - `NEXTAUTH_SECRET` (random string panjang)
   - `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_REASONING_EFFORT` (`none`)
   - `DEMO_LOGIN_ENABLED` (`true`)
3. Sinkronkan skema database:
   ```bash
   npx prisma db push
   ```
4. Jalankan development server:
   ```bash
   npm run dev
   ```
5. Buka `http://localhost:3000`.

### Environment Variables Produksi (Vercel)
Pastikan variabel berikut dipasang di **Vercel → Settings → Environment Variables** lalu lakukan **Redeploy**:
- `DATABASE_URL`
- `NEXTAUTH_URL` (`https://www.mygwe.my.id`)
- `NEXTAUTH_SECRET`
- `DEMO_LOGIN_ENABLED` (`true` untuk demo, `false` bila ingin menonaktifkan login tamu)
- `LLM_API_KEY`
- `LLM_BASE_URL` (`https://token.sensenova.ai/v1`)
- `LLM_MODEL` (`sensenova-6.9-flash`)
- `LLM_REASONING_EFFORT` (`none`)

---

## 6. Batasan yang Perlu Diketahui
- **PDF hasil scan gambar murni** (teks tidak bisa diseleksi) belum dapat diekstrak otomatis karena belum memakai OCR.
- **DOCX sangat kompleks** (banyak objek/tabel bertingkat) mungkin memiliki sedikit perbedaan tampilan di pratinjau `docx-preview`.
- **Proyek, Artefak, Code, dan status Plugin** saat ini tersimpan di `localStorage` browser perangkat masing-masing (tidak hilang saat refresh, namun belum tersinkron lintas perangkat).
- **Mode Agent** berjalan di lingkungan serverless Vercel (bukan server persisten seperti Hermes Agent penuh), sehingga terbatas pada 5 alat aman bawaan dengan maksimal 4 langkah per pesan.
