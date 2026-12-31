"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, GraduationCap, Hash, User, X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

/**
 * Header halaman landing /login dengan logo di kiri, tombol About (info pembuat),
 * dan tombol aksi di kanan.
 */
export function Header() {
  const [aboutOpen, setAboutOpen] = useState(false);

  const scrollToLogin = () => {
    const el = document.getElementById("login-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  useEffect(() => {
    if (!aboutOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAboutOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aboutOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-bg-main/85 backdrop-blur-md border-b border-border-subtle/50">
        <div className="mx-auto flex h-[60px] max-w-[1440px] items-center justify-between px-6 md:px-[45px]">
          <Link
            href="/login"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50 rounded-lg"
          >
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50"
            >
              About
            </button>
            <a
              href="#pricing"
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-bg-elevated px-3.5 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50"
            >
              Hubungi bagian penjualan
            </a>
            <button
              type="button"
              onClick={scrollToLogin}
              className="inline-flex items-center justify-center rounded-lg bg-bg-btn-primary px-3.5 py-1.5 text-xs font-medium text-text-btn-primary transition-colors hover:bg-bg-btn-primary-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50"
            >
              Coba VerapritygurlAI
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {aboutOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setAboutOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
              aria-hidden="true"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="about-dialog-title"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="relative z-10 w-full max-w-[440px] rounded-3xl border border-border-subtle bg-bg-surface p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-coral/35 bg-accent-coral/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-coral">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    Tentang Pembuat
                  </span>
                  <h2
                    id="about-dialog-title"
                    className="mt-3 font-serif text-2xl font-normal tracking-[-0.015em] text-text-primary"
                  >
                    VerapritygurlAI
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAboutOpen(false)}
                  aria-label="Tutup dialog About"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3 rounded-2xl border border-border-subtle bg-bg-main/70 p-4">
                <div className="flex items-start gap-3">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                      Nama Pembuat
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-text-primary">
                      Faza Ilmal Mughni
                    </p>
                  </div>
                </div>

                <div className="h-px bg-border-subtle/70" />

                <div className="flex items-start gap-3">
                  <Hash className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                      NIM
                    </p>
                    <p className="mt-0.5 tabular-nums text-sm font-medium text-text-primary">
                      23533803
                    </p>
                  </div>
                </div>

                <div className="h-px bg-border-subtle/70" />

                <div className="flex items-start gap-3">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                      Keterangan Tugas
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-text-primary">
                      Tugas Chat Bot AI — Sistem Cerdas
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                className="mt-5 w-full rounded-xl bg-bg-elevated px-4 py-2.5 text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated-hover cursor-pointer"
              >
                Tutup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
