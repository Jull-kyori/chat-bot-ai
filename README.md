# VerapritygurlAI — Chat Bot AI (Sistem Cerdas)

> **Live Demo (Preview Online):** **[https://www.mygwe.my.id/](https://www.mygwe.my.id/)**  
> **Repository GitHub:** [https://github.com/Jull-kyori/chat-bot-ai](https://github.com/Jull-kyori/chat-bot-ai)  
> **Panduan Demo Lengkap:** Lihat [`DEMO_GUIDE.md`](./DEMO_GUIDE.md)

| Identitas | Keterangan |
| --- | --- |
| **Nama Pembuat** | Faza Ilmal Mughni |
| **NIM** | `23533803` |
| **Mata Kuliah / Tugas** | Tugas Chat Bot AI — Sistem Cerdas |
| **Akses Cepat Demo** | Klik tombol **`Masuk cepat tanpa daftar`** di [https://www.mygwe.my.id/](https://www.mygwe.my.id/) |

---

## Ringkasan Proyek

**VerapritygurlAI** adalah aplikasi chatbot AI berbasis web yang dibangun menggunakan **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **Prisma ORM + PostgreSQL**, **NextAuth v4**, dan API **SenseNova** (OpenAI-compatible Chat Completions dengan streaming SSE).

Aplikasi ini dirancang tidak hanya sebagai antarmuka tanya jawab sederhana, tetapi sebagai ruang kerja AI terpadu yang mendukung:
- **3 Mode Interaksi:** `Chat`, `Cowork`, dan **`Agent`** (tool calling aman maks. 4 langkah).
- **5 Preset Gaya Respons:** `Flash Lite`, `Seimbang` *(default)*, `Ringkas`, `Teknis & Kode`, dan `Kreatif`.
- **Baca Dokumen & Panel Pratinjau Kanan:** unggah atau *drag & drop* gambar, **PDF**, **DOCX**, **TXT**, **MD**, **CSV**, dan **JSON** (maks. 5 MB). Isi dokumen diekstrak agar AI dapat langsung menganalisisnya, dan setiap lampiran dapat dipratinjau di panel kanan (multi-tab, zoom 50–200%, badge `Halaman 1 / N`, *resizable*).
- **Pengalaman Percakapan Modern:** indikator *thinking* lembut dengan frasa acak sesuai konteks, *accordion* penalaran saat **Mode Berpikir** aktif, edit pesan user & kirim ulang, tombol aksi ringkas (`...`), *vertical dot navigator* dengan preview hover, **Template Prompt**, dan **Menu Tambah Konteks (`+`)**.
- **Halaman Workspace Terintegrasi:** **Proyek** (`/projects`), **Artefak** (`/artifacts`), **Code** (`/code`), dan **Plugin** (`/plugins`) yang langsung terhubung ke chat AI.
- **Pengaturan & Tema:** menu profil di kiri bawah sidebar dan modal **Pengaturan** (`Ctrl + Shift + ,`) dengan dukungan tema **Gelap (Pure Charcoal Mix + steel-navy blue)** dan **Terang**, reset lebar panel, serta dialog **About**.

---

## Catatan Keamanan untuk Pengumpulan File (`.env`)

File **`.env` asli sengaja tidak disertakan** di dalam repository GitHub maupun arsip `.zip` Google Drive demi menjaga keamanan kredensial (`DATABASE_URL`, `NEXTAUTH_SECRET`, dan `LLM_API_KEY`).

- Dosen / penguji **tidak perlu mengatur `.env`** untuk mencoba aplikasi: cukup buka **[https://www.mygwe.my.id/](https://www.mygwe.my.id/)** dan klik **`Masuk cepat tanpa daftar`**.
- Untuk menjalankan secara lokal, gunakan **`.env.example`** sebagai acuan variabel lingkungan yang diperlukan.

---

## Fitur Mode Agent (Tool Calling)

Saat pengguna memilih tab **`Agent`** di kolom chat, backend (`/api/chat`) menjalankan loop pemilihan alat yang aman dan menampilkan langkah kerja secara real-time:
1. **`get_current_time`** — mengambil tanggal & jam saat ini (WIB / `Asia/Jakarta`).
2. **`calculate`** — kalkulator matematika aman (parser ekspresi sendiri, tanpa `eval`).
3. **`search_web`** — pencarian berita & informasi terbaru melalui **Google News RSS Indonesia** dengan fallback **Wikipedia Indonesia API**.
4. **`read_url`** — membaca teks halaman web publik HTTP/HTTPS (dengan perlindungan blokir `localhost`/IP privat anti-SSRF).
5. **`search_chats`** — mencari riwayat obrolan lama milik akun pengguna yang sedang login di PostgreSQL.

---

## Struktur Proyek

```text
chat-bot-ai/
├── app/
│   ├── api/
│   │   ├── auth/            # NextAuth, register email/password, OTP
│   │   ├── chat/            # Endpoint streaming SSE, baca dokumen & Mode Agent
│   │   └── chats/           # CRUD riwayat chat & pesan (Prisma PostgreSQL)
│   ├── chat/                # Halaman workspace chat & /chat/[id]
│   ├── login/               # Halaman landing & autentikasi
│   ├── projects/            # Halaman Proyek
│   ├── artifacts/           # Halaman Artefak
│   ├── code/                # Halaman Code / snippet
│   ├── plugins/             # Halaman Plugin
│   └── privacy/             # Halaman Kebijakan Privasi
├── components/
│   ├── auth/                # LoginCard, OAuthButton, AuthProvider
│   ├── chat/                # ChatWorkspace, ChatInput, Sidebar, MessageList,
│   │                        # MessageBubble, SettingsModal, SearchModal, PromptLibrary
│   ├── landing/             # Header (+ modal About), Hero slideshow, Pricing, FAQ, Footer
│   ├── preview/             # PreviewPanel, PreviewViewers (PDF/DOCX/Gambar/Teks)
│   └── workspace/           # WorkspaceHub (Proyek, Artefak, Code, Plugin)
├── lib/
│   ├── agent-tools.ts       # Definisi & eksekutor 5 alat Mode Agent
│   ├── auth.ts              # Konfigurasi NextAuth
│   ├── extract-document-text.ts # Ekstraksi teks PDF & teks di browser (pdfjs-dist)
│   ├── server-document-text.ts  # Ekstraksi teks DOCX & teks di server (node:zlib)
│   ├── models.ts            # 5 preset gaya respons & konfigurasi model
│   ├── preview-kind.ts      # Deteksi tipe berkas & batas ukuran lampiran
│   ├── prisma.ts            # Instance Prisma Client
│   └── use-resizable-width.ts # Hook drag-resize panel + persistensi localStorage
├── prisma/
│   └── schema.prisma        # Skema PostgreSQL (User, Account, Session, Chat, Message, Attachment)
├── public/hero/             # Gambar editorial slideshow halaman landing
├── .env.example             # Template environment variables (tanpa kredensial asli)
└── DEMO_GUIDE.md            # Panduan demo terperinci untuk pengujian/penilaian
```

---

## Menjalankan di Lokal

### 1. Prasyarat
- Node.js `20+`
- Database PostgreSQL (mis. Prisma Postgres)
- API key SenseNova yang aktif

### 2. Instalasi & Konfigurasi
```bash
npm install
```
Salin `.env.example` menjadi `.env`, lalu isi variabel berikut:
- `DATABASE_URL` — connection string PostgreSQL (`?sslmode=require`).
- `NEXTAUTH_URL` — `http://localhost:3000` (di produksi Vercel: `https://www.mygwe.my.id`).
- `NEXTAUTH_SECRET` — string acak panjang (dapat dibuat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`).
- `DEMO_LOGIN_ENABLED` — `"true"` untuk mengaktifkan tombol *Masuk cepat tanpa daftar*.
- `LLM_API_KEY` — API key SenseNova.
- `LLM_BASE_URL` — `https://token.sensenova.ai/v1` (internasional) atau `https://token.sensenova.cn/v1` (mainland China).
- `LLM_MODEL` — default `sensenova-6.9-flash`.
- `LLM_REASONING_EFFORT` — default `none` (toggle **Mode Berpikir** otomatis memakai `medium`).
- *(Opsional)* `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` (OAuth Google), `APPLE_ID` & `APPLE_SECRET` (OAuth Apple), `EMAIL_SERVER*` (OTP email).

### 3. Sinkronisasi Database & Jalankan
```bash
npx prisma db push
npx prisma generate
npm run dev
```
Buka [http://localhost:3000](http://localhost:3000) di browser.

### 4. Verifikasi Build
```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## Batasan yang Diketahui
- **PDF hasil scan gambar murni** (tanpa layer teks yang dapat diseleksi) belum dapat diekstrak otomatis karena belum menggunakan OCR.
- **DOCX yang sangat kompleks** (banyak gambar/tabel bertingkat) mungkin memiliki sedikit perbedaan tata letak pada pratinjau `docx-preview`.
- **Proyek, Artefak, Code, Template Prompt, dan status Plugin** saat ini tersimpan di `localStorage` browser perangkat masing-masing (tidak hilang saat refresh, namun belum tersinkron lintas perangkat).
- **Mode Agent** berjalan di lingkungan serverless Vercel (bukan VPS persisten), sehingga dibatasi pada 5 alat aman bawaan dan maksimal 4 langkah per pesan.

---

## Deployment
Proyek ini di-deploy di **Vercel** pada domain **`https://www.mygwe.my.id/`** dengan database **Prisma Postgres**. Semua perubahan environment variables di Vercel Dashboard memerlukan **Redeploy** agar aktif.
