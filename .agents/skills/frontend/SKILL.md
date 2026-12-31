---
name: frontend
description: >-
  Use this skill when building, modifying, styling, or reviewing frontend UI,
  pages, layouts, components, animations, or themes in the VerapritygurlAI
  (chat-bot-ai) Next.js 16 + React 19 + Tailwind CSS v4 project.
---

# Frontend Skill — VerapritygurlAI (`chat-bot-ai`)

Gunakan panduan ini setiap kali membuat, mengubah, atau meninjau UI/frontend pada repository ini agar konsisten dengan arsitektur dan design system yang sudah ada.

## 1. Stack & Aturan Next.js 16

- **Framework:** Next.js `16.4.6` (App Router) dengan `cacheComponents: true` dan `partialPrefetching: true` di `next.config.ts`.
- **UI & Styling:** React `19.3.0`, Tailwind CSS `4.3.3` via `@tailwindcss/turbopack` (konfigurasi tema ada di `app/globals.css`, tanpa `tailwind.config.js`).
- **Motion & Icons:** `framer-motion` dan `lucide-react`.
- **Markdown & Preview:** `react-markdown`, `remark-gfm`, `rehype-highlight`, `highlight.js`, `pdfjs-dist`, `docx-preview`.
- **Wajib sebelum mengubah API Next.js:** Cek dokumentasi lokal di `node_modules/next/dist/docs/` sesuai aturan pada `AGENTS.md` (jangan mengandalkan pola Next.js lama).

## 2. Design System & Token Tema

Semua warna dan font didefinisikan sebagai CSS variables di `app/globals.css` dan dipetakan melalui `@theme inline`:

- **Theme switching:** Gunakan `[data-theme="dark"]` (default pada `<html>`) dan `[data-theme="light"]`. Jangan hardcode warna gelap/terang langsung bila sudah tersedia token.
- **Token utama (pakai via class Tailwind):**
  - Background: `bg-bg-main`, `bg-bg-chat`, `bg-bg-surface`, `bg-bg-card-dark`, `bg-bg-footer`, `bg-bg-elevated`, `bg-bg-elevated-hover`, `bg-bg-input`
  - Primary Button: `bg-bg-btn-primary`, `hover:bg-bg-btn-primary-hover`, `text-text-btn-primary`
  - Border: `border-border-subtle`, `border-border-strong`
  - Text: `text-text-primary`, `text-text-secondary`, `text-text-muted`
  - Accent: `accent-coral` (`--accent-coral`, hover `--accent-coral-hover`), `accent-blue` (`--accent-blue`, hover `--accent-blue-hover`)
  - Focus ring: `--ring-focus`
- **Tipografi:**
  - `font-sans` → `Inter` (`--font-inter`) untuk UI, navigasi, dan isi pesan.
  - `font-serif` → `Newsreader` (`--font-newsreader`) untuk judul hero, branding, dan heading markdown (`.namabot-prose`).
- **Class permukaan & utilitas yang sudah tersedia di `app/globals.css`:**
  - Layout chat: `.chat-shell`, `.chat-sidebar`, `.chat-composer`, `.stream-caret`, `.msg-actions`, `.user-bubble`
  - Login & interaksi: `.login-hero`, `.spotlight-card` (pakai `--mx` / `--my`), `.sheen`, `.seg-control` + `.seg-thumb`
  - Markdown & pratinjau dokumen: `.namabot-prose`, `.namabot-docx-host`

Gunakan ulang class tersebut sebelum membuat utilitas CSS baru yang tumpang tindih.

## 3. Struktur Folder & Konvensi Komponen

Letakkan komponen baru sesuai domainnya:

- `app/<route>/page.tsx` — Halaman App Router (`/chat`, `/chat/[id]`, `/login`, `/artifacts`, `/code`, `/plugins`, `/projects`, `/privacy`).
- `components/BrandLogo.tsx` — Emblem & wordmark **VerapritygurlAI** (mendukung prop `animated` saat streaming).
- `components/auth/` — `AuthProvider`, `LoginCard`, `OAuthButton`.
- `components/chat/` — `ChatWorkspace`, `Sidebar`, `MessageList`, `MessageBubble`, `ChatInput`, `SearchModal`.
- `components/landing/` — `Header`, `Hero`, `PricingSection`, `PlanCard`, `FaqSection`, `Footer`.
- `components/preview/` — `PreviewProvider` (`preview-context.tsx`), `PreviewPanel`, `PreviewViewers`, `use-visible-page`.
- `components/workspace/` — `WorkspaceHub`.
- `lib/utils.ts` — Helper `cn(...)` (`clsx` + `tailwind-merge`).
- `lib/preview-kind.ts` — Deteksi tipe lampiran (`image`, `pdf`, `docx`, `text`, `other`), label Indonesia, `ATTACHMENT_ACCEPT`, dan batas `MAX_ATTACHMENT_BYTES` (5 MB).
- `lib/use-resizable-width.ts` — Hook `useResizableWidth` & `useStoredWidth` (berbasis `useSyncExternalStore` + `localStorage`) dengan drag handle, double-click reset, dan navigasi keyboard (panah 16px, `Shift` + panah 48px).

### Pola Panel Pratinjau, Resize & Lampiran

- **Panel pratinjau kanan (`PreviewPanel`):**
  - Gunakan `usePreview()` dari `components/preview/preview-context.tsx` (`openPreview`, `closePreview`, `closeAll`, `setActive`).
  - Mendukung multi-tab, zoom 50–200%, tombol unduh, dan badge `"Halaman 1 / N"` berbasis `use-visible-page` untuk PDF (`pdfjs-dist` ke canvas) & DOCX (`docx-preview` dengan wrapper `.namabot-docx-host`).
  - Pada layar `< lg`, tampil sebagai overlay layar penuh.
  - Catatan: DOCX yang sangat kompleks (banyak gambar/tabel tidak standar) dapat sedikit berbeda dari Word asli (batasan `docx-preview`).
- **Resize panel & sidebar:**
  - Panel pratinjau kanan: `side: "left"`, default `640px` (`380–1100px`), key `localStorage` `namabot-preview-panel-width`.
  - Sidebar kiri: `side: "right"`, rentang `260–460px`, menggunakan `useResizableWidth`.
- **Lampiran chat:**
  - Jenis yang didukung via `ATTACHMENT_ACCEPT`: gambar, PDF, DOCX, TXT, MD, CSV, JSON (maks. 5 MB).
  - Chip lampiran di composer maupun item di `MessageBubble` (thumbnail gambar / kartu dokumen) harus dapat diklik untuk membuka pratinjau kanan.
  - Di `/api/chat`, isi dokumen non-gambar ikut dikirim ke model: PDF/teks diekstrak di klien via `lib/extract-document-text.ts` (`pdfjs-dist`), sedangkan DOCX/teks juga didukung di server via `lib/server-document-text.ts` (`node:zlib`, tanpa dependency tambahan).

Aturan penulisan komponen:

1. Gunakan alias import `@/...` (contoh: `import { cn } from "@/lib/utils";`).
2. Tambahkan `"use client"` hanya pada komponen yang butuh state, event handler, hooks, atau `framer-motion`.
3. Gabungkan class kondisional dengan `cn()`.
4. Pertahankan bahasa UI dalam **Bahasa Indonesia** yang natural dan konsisten dengan copy eksisting.
5. Gunakan `lucide-react` untuk ikon UI; tambahkan `aria-hidden="true"` pada ikon/dekorasi non-informatif.
6. Untuk aksi yang disembunyikan sampai hover (seperti `.msg-actions`), pastikan tetap muncul saat `:focus-within`.
7. Untuk animasi `framer-motion` maupun CSS, pastikan tetap nyaman dengan `prefers-reduced-motion` (sudah di-handle global di `app/globals.css`).
8. Pastikan tata letak responsif (mobile drawer untuk sidebar chat, grid `grid-cols-1 lg:grid-cols-2` untuk hero/section dua kolom).
9. Untuk gambar eksternal di `next/image`, cek `images.remotePatterns` di `next.config.ts`.

## 4. Alur Kerja Saat Mengubah UI

1. Periksa komponen eksisting dan `app/globals.css` di area yang diubah agar pola dan token tetap konsisten.
2. Buat atau perbarui komponen seminimal mungkin tanpa merombak struktur lain yang tidak diminta.
3. Jika mengubah permukaan di `app/chat`, periksa kedua mode tema (`dark` dan `light`), status streaming, dan tampilan mobile vs desktop.

## 5. Verifikasi

Setelah selesai mengubah kode frontend, jalankan pemeriksaan berikut dari root project:

```powershell
npx tsc --noEmit; npm run lint
```

Jika perubahan menyentuh konfigurasi Next.js, routing, atau Server/Client Component boundaries, jalankan juga:

```powershell
npm run build
```

### Catatan Diketahui

- Jika muncul panic Turbopack saat menjalankan dev server, bersihkan cache `.next/dev` lalu jalankan ulang `npm run dev`.
