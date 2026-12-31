This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Prisma Postgres online

This project uses Prisma ORM 6 with Prisma Postgres. Copy `.env.example` to `.env`, then replace `DATABASE_URL` with a fresh direct connection string from Prisma Console (pooling disabled). Keep the password private.

The current Prisma schema is ready for PostgreSQL. To create its tables in a new, empty online database, run:

```bash
npx prisma db push
npx prisma generate
```

This creates the schema but does not copy data from the old local SQLite database (`prisma/dev.db`).

## Getting Started

### Konfigurasi AI (SenseNova)

Chatbot memakai API SenseNova yang kompatibel dengan protokol OpenAI Chat Completions.

- `LLM_API_KEY` — API key SenseNova (wajib).
- `LLM_BASE_URL` — `https://token.sensenova.ai/v1` untuk akun international, `https://token.sensenova.cn/v1` untuk akun mainland China. Key, base URL, dan model harus dari region yang sama (region salah = 401).
- `LLM_MODEL` — default `sensenova-6.9-flash`.
- `LLM_REASONING_EFFORT` — `none` (default, mode cepat tanpa thinking) atau `low` / `medium` / `high` / `max`. Toggle **Mode Berpikir** di kotak chat memakai `medium`.

Jika `LLM_API_KEY` kosong, `/api/chat` membalas error (tidak ada lagi balasan simulasi). Endpoint `/api/chat` wajib login.

### Login

- **Masuk cepat sebagai tamu** (aktif sekarang, untuk penilaian tugas): tombol "Masuk cepat tanpa daftar" di `/login` memakai NextAuth provider `demo` dan membuat akun tamu acak (`tamu-xxxx@tamu.verapritygurlai.local`). Set `DEMO_LOGIN_ENABLED="false"` di `.env` untuk mematikannya.
- **Email + password** (aktif sekarang): daftar lewat `POST /api/auth/register`, lalu masuk lewat NextAuth provider `email-password`. Password di-hash dengan bcrypt (`User.passwordHash`).
- **Google**: butuh `GOOGLE_CLIENT_ID` asli (`*.apps.googleusercontent.com`) dan `GOOGLE_CLIENT_SECRET`; redirect URI `http://localhost:3000/api/auth/callback/google`. Selama belum diisi, tombol tampil nonaktif berlabel "Segera hadir".
- **Apple**: butuh `APPLE_ID` + `APPLE_SECRET` (client secret JWT dari Apple Developer Program); redirect URI `http://localhost:3000/api/auth/callback/apple`.
- **Email OTP** (cadangan): hanya jalan jika SMTP (`EMAIL_SERVER` / `EMAIL_SERVER_*`) dikonfigurasi.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
