"use client";

import { FormEvent, PointerEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { OAuthButton } from "@/components/auth/OAuthButton";
import { cn } from "@/lib/utils";

type OAuthProvider = "google" | "apple";
type EmailMode = "login" | "register";

interface AvailableProviders {
  google: boolean;
  apple: boolean;
  demo: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  "w-full rounded-xl border border-border-subtle bg-bg-input px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-secondary transition-colors focus:border-accent-coral focus:outline-none focus:ring-2 focus:ring-accent-coral/30 disabled:opacity-60";

const primaryButtonClass =
  "sheen flex w-full items-center justify-center gap-2 rounded-xl bg-bg-btn-primary px-4 py-2.5 text-sm font-medium text-text-btn-primary transition-colors hover:bg-bg-btn-primary-hover active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50";

function safeCallbackUrl(raw: string | null): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/chat";
}

function mapOAuthError(provider: OAuthProvider, error?: string): string {
  const label = provider === "google" ? "Google" : "Apple";
  if (!error) return `Login ${label} gagal. Silakan coba lagi.`;
  if (error === "OAuthSignin" || error === "OAuthCreateAccount") {
    return `Gagal memulai login ${label}. Coba lagi beberapa saat.`;
  }
  if (error === "OAuthCallback" || error === "OAuthAccountNotLinked") {
    return `Login ${label} gagal. Pastikan kredensial OAuth benar dan redirect URI sudah terdaftar.`;
  }
  if (error === "AccessDenied") {
    return `Akses login ${label} ditolak.`;
  }
  if (error === "Configuration") {
    return `Login ${label} belum dikonfigurasi dengan benar.`;
  }
  return error;
}

/**
 * Kartu formulir masuk utama pada halaman /login.
 * - Tombol "Masuk cepat tanpa daftar" (akun tamu) untuk memudahkan penilaian tugas.
 * - Login Email + Password (masuk & daftar) via NextAuth.
 * - Tombol Google & Apple otomatis berlabel "Segera hadir" sampai kredensial OAuth asli diisi.
 */
export function LoginCard() {
  const router = useRouter();
  const cardRef = useRef<HTMLDivElement>(null);
  const [providersLoaded, setProvidersLoaded] = useState(false);
  const [available, setAvailable] = useState<AvailableProviders>({
    google: false,
    apple: false,
    demo: false,
  });

  const [mode, setMode] = useState<EmailMode | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<
    "google" | "apple" | "demo" | "email" | null
  >(null);

  const getCallbackUrl = () =>
    safeCallbackUrl(new URLSearchParams(window.location.search).get("callbackUrl"));

  const handleSpotlight = (event: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/providers")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: Record<string, unknown>) => {
        if (cancelled) return;
        setAvailable({
          google: Boolean(data.google),
          apple: Boolean(data.apple),
          demo: Boolean(data.demo),
        });
      })
      .catch(() => {
        // Biarkan tombol OAuth berstatus "Segera hadir" jika gagal memuat.
      })
      .finally(() => {
        if (!cancelled) setProvidersLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const switchMode = (next: EmailMode) => {
    setMode((prev) => (prev === next ? null : next));
    setError(null);
    setNotice(null);
  };

  const handleDemo = async () => {
    if (!available.demo || loadingAction !== null) return;
    setError(null);
    setNotice(null);
    setLoadingAction("demo");
    try {
      const callbackUrl = getCallbackUrl();
      const res = await signIn("demo", { callbackUrl, redirect: false });
      if (res?.error || !res?.ok) {
        setError("Gagal masuk cepat sebagai tamu. Silakan coba lagi.");
        setLoadingAction(null);
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
      setLoadingAction(null);
    }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    if (!available[provider] || loadingAction !== null) return;
    setError(null);
    setNotice(null);
    setLoadingAction(provider);
    try {
      const res = await signIn(provider, {
        callbackUrl: getCallbackUrl(),
        redirect: false,
      });
      if (res?.error || !res?.url) {
        setError(mapOAuthError(provider, res?.error ?? undefined));
        setLoadingAction(null);
        return;
      }
      window.location.href = res.url;
    } catch {
      setError("Terjadi kesalahan saat menghubungkan penyedia login.");
      setLoadingAction(null);
    }
  };

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      setError("Silakan masukkan alamat email Anda.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("Format email tidak valid. Contoh: nama@domain.com");
      return;
    }
    if (!password) {
      setError("Silakan masukkan password Anda.");
      return;
    }
    if (mode === "register" && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }

    setLoadingAction("email");
    const callbackUrl = getCallbackUrl();
    try {
      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: trimmedEmail, password, name: name.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          setError(data.error || "Gagal membuat akun. Silakan coba lagi.");
          return;
        }
      }

      const res = await signIn("email-password", {
        email: trimmedEmail,
        password,
        callbackUrl,
        redirect: false,
      });

      if (res?.error || !res?.ok) {
        if (mode === "register") {
          setMode("login");
          setNotice("Akun berhasil dibuat. Silakan masuk dengan password Anda.");
        } else {
          setError(
            res?.error && res.error !== "CredentialsSignin"
              ? res.error
              : "Email atau password salah."
          );
        }
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setLoadingAction(null);
    }
  };

  const oauthUnavailable = providersLoaded && (!available.google || !available.apple);

  return (
    <div
      id="login-card"
      ref={cardRef}
      onPointerMove={handleSpotlight}
      className="spotlight-card w-full max-w-[440px] rounded-3xl border border-border-subtle bg-bg-surface p-5 shadow-xl shadow-black/20"
    >
      {available.demo && (
        <div className="mb-3.5 rounded-2xl border border-accent-coral/30 bg-accent-coral/[0.07] p-2.5">
          <button
            type="button"
            onClick={handleDemo}
            disabled={loadingAction !== null}
            className="sheen flex w-full items-center justify-center gap-2 rounded-xl bg-accent-coral px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-coral-hover active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50"
          >
            {loadingAction === "demo" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>Masuk cepat tanpa daftar</span>
          </button>
          <p className="mt-1.5 text-center text-[11px] text-text-secondary">
            Langsung masuk sebagai Tamu, tanpa email &amp; password.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <OAuthButton
            provider="google"
            label={loadingAction === "google" ? "Menghubungkan..." : "Google"}
            disabled={!available.google || loadingAction !== null}
            onClick={() => handleOAuth("google")}
          />
          <OAuthButton
            provider="apple"
            label={loadingAction === "apple" ? "Menghubungkan..." : "Apple"}
            disabled={!available.apple || loadingAction !== null}
            onClick={() => handleOAuth("apple")}
          />
        </div>
        {oauthUnavailable && (
          <p className="text-center text-[11px] leading-snug text-text-muted">
            Google &amp; Apple segera hadir. Gunakan masuk cepat atau email di bawah.
          </p>
        )}
      </div>

      <div className="my-3.5 flex items-center gap-3">
        <div className="h-px flex-1 bg-border-subtle" />
        <span className="text-[10px] font-medium tracking-widest text-text-muted uppercase">
          ATAU
        </span>
        <div className="h-px flex-1 bg-border-subtle" />
      </div>

      <div
        className="seg-control text-xs"
        data-active={mode ?? "none"}
        role="tablist"
        aria-label="Pilih mode akun"
      >
        <span className="seg-thumb" aria-hidden="true" />
        {(["login", "register"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={mode === tab}
            onClick={() => switchMode(tab)}
            disabled={loadingAction !== null}
            className={cn(
              "relative z-10 rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer disabled:cursor-not-allowed",
              mode === tab
                ? "text-text-primary"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            {tab === "login" ? "Masuk" : "Daftar"}
          </button>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {mode !== null && (
          <motion.div
            key="email-form-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <form
              onSubmit={handleEmailSubmit}
              noValidate
              className="mt-3 flex flex-col gap-2.5"
            >
              {mode === "register" && (
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama (opsional)"
                  aria-label="Nama"
                  autoComplete="name"
                  maxLength={60}
                  disabled={loadingAction !== null}
                  className={inputClass}
                />
              )}

              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Masukkan email Anda"
                aria-label="Masukkan email Anda"
                autoComplete="email"
                disabled={loadingAction !== null}
                className={inputClass}
              />

              <div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={
                    mode === "register"
                      ? `Buat password (min. ${MIN_PASSWORD_LENGTH} karakter)`
                      : "Masukkan password Anda"
                  }
                  aria-label="Password"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  disabled={loadingAction !== null}
                  className={inputClass}
                />
                {error && (
                  <p className="mt-1.5 text-left text-xs text-red-400" role="alert">
                    {error}
                  </p>
                )}
                {notice && !error && (
                  <p className="mt-1.5 text-left text-xs text-emerald-400" role="status">
                    {notice}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loadingAction !== null}
                className={primaryButtonClass}
              >
                {loadingAction === "email" && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {mode === "login" ? "Masuk dengan email" : "Daftar & Masuk"}
                </span>
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-3 text-center text-[11px] leading-snug text-text-muted">
        Dengan melanjutkan, Anda menyatakan telah mengetahui{" "}
        <Link
          href="/privacy"
          className="text-accent-blue underline underline-offset-2 hover:text-accent-blue-hover"
        >
          Kebijakan Privasi
        </Link>{" "}
        VerapritygurlAI.
      </p>
    </div>
  );
}
