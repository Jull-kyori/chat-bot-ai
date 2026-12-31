import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import AppleProvider from "next-auth/providers/apple";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { verifyOtp } from "@/lib/otp-store";

export const AUTH_SECRET =
  process.env.NEXTAUTH_SECRET || "verapritygurlai-dev-secret-change-in-production";

/**
 * Client ID Google yang valid selalu berakhiran `.apps.googleusercontent.com`.
 * Dipakai untuk menolak placeholder (mis. alamat email) di `.env` supaya tombol
 * login Google tidak tampil sebagai "tersedia" padahal belum dikonfigurasi.
 */
function hasRealGoogleCredentials(): boolean {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return clientId.endsWith(".apps.googleusercontent.com") && clientSecret.length > 0;
}

function hasRealAppleCredentials(): boolean {
  return Boolean(process.env.APPLE_ID?.trim() && process.env.APPLE_SECRET?.trim());
}

export const enabledOAuthProviders = {
  google: hasRealGoogleCredentials(),
  apple: hasRealAppleCredentials(),
};

/**
 * Login cepat tanpa email/password (akun tamu) untuk memudahkan penilaian tugas.
 * Set `DEMO_LOGIN_ENABLED="false"` di .env untuk mematikannya di production.
 */
export const demoLoginEnabled = process.env.DEMO_LOGIN_ENABLED?.trim() !== "false";

const providers: NextAuthOptions["providers"] = [];

if (demoLoginEnabled) {
  providers.push(
    CredentialsProvider({
      id: "demo",
      name: "Masuk cepat (tamu)",
      credentials: {},
      async authorize() {
        const suffix = crypto.randomUUID().slice(0, 8);
        const user = await prisma.user.create({
          data: {
            email: `tamu-${suffix}@tamu.verapritygurlai.local`,
            name: "Tamu",
          },
          select: { id: true, email: true, name: true, image: true },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    })
  );
}

if (enabledOAuthProviders.google) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
    })
  );
}

if (enabledOAuthProviders.apple) {
  providers.push(
    AppleProvider({
      clientId: process.env.APPLE_ID!.trim(),
      clientSecret: process.env.APPLE_SECRET!.trim(),
    })
  );
}

providers.push(
  CredentialsProvider({
    id: "email-password",
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const password = credentials?.password ?? "";

      if (!email || !password) {
        throw new Error("Email dan password wajib diisi.");
      }

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user?.passwordHash) {
        throw new Error("Email atau password salah.");
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        throw new Error("Email atau password salah.");
      }

      return {
        id: user.id,
        email: user.email ?? email,
        name: user.name,
        image: user.image,
      };
    },
  })
);

// Login OTP email tetap tersedia sebagai cadangan jika SMTP sudah dikonfigurasi.
providers.push(
  CredentialsProvider({
    id: "email-otp",
    name: "Email OTP",
    credentials: {
      email: { label: "Email", type: "email" },
      otp: { label: "Kode OTP", type: "text" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const otp = credentials?.otp?.trim();

      if (!email || !otp) {
        throw new Error("Email dan kode OTP wajib diisi.");
      }

      const valid = verifyOtp(email, otp);
      if (!valid) {
        throw new Error("Kode OTP tidak valid atau sudah kedaluwarsa.");
      }

      const displayName = email.split("@")[0] || "Pengguna";
      return {
        id: email,
        email,
        name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
      };
    },
  })
);

export const authOptions: NextAuthOptions = {
  secret: AUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) || session.user.id;
        session.user.name = (token.name as string) || session.user.name;
        session.user.email = (token.email as string) || session.user.email;
      }
      return session;
    },
  },
};
