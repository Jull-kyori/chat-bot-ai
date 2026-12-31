"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { LoginCard } from "@/components/auth/LoginCard";
import { cn } from "@/lib/utils";

interface HeroSlide {
  url: string;
  alt: string;
  label: string;
  prompt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    url: "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1080&q=80",
    alt: "Buku catatan terbuka dengan pena untuk menulis ide",
    label: "VerapritygurlAI Workspace",
    prompt: "Rangkum catatan riset ini menjadi peta jalan produk Q3...",
  },
  {
    url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1080&q=80",
    alt: "Laptop menampilkan kode pemrograman di meja kerja",
    label: "Coding Assistant",
    prompt: "Bantu rapikan fungsi TypeScript ini agar lebih cepat dan bersih...",
  },
  {
    url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1080&q=80",
    alt: "Seseorang menulis draf dengan pena di meja kerja minimalis",
    label: "Writing Studio",
    prompt: "Tulis draf ringkasan eksekutif untuk presentasi besok pagi...",
  },
  {
    url: "https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?auto=format&fit=crop&w=1080&q=80",
    alt: "Meja kerja modern dengan laptop dan secangkir kopi",
    label: "Deep Thinking",
    prompt: "Bandingkan dua strategi peluncuran ini dari sisi risiko & biaya...",
  },
];

const SLIDE_INTERVAL_MS = 5000;

/**
 * Bagian Hero halaman /login dengan layout dua kolom, kartu masuk ringkas,
 * dan slideshow gambar otomatis di kolom kanan.
 */
export function Hero() {
  const [isAnimating, setIsAnimating] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);

  useEffect(() => {
    if (!isAnimating) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isAnimating]);

  const currentSlide = HERO_SLIDES[activeIndex];
  const imgError = failedUrls.includes(currentSlide.url);

  return (
    <section className="login-hero relative overflow-hidden">
      {/* Cahaya ambient halus agar tampilan lebih berdimensi */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent-coral/10 blur-[130px]"
      />

      <div className="relative mx-auto w-full max-w-[1280px] px-6 py-8 sm:py-10 lg:px-12 lg:py-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
          {/* Kolom Kiri: Badge, Headline, Subheadline, Kartu Login, Tombol Desktop */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="flex flex-col items-center text-center"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-surface/80 px-3.5 py-1 text-xs font-medium text-text-secondary backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-coral" />
              <span>Asisten AI Generasi Baru</span>
            </div>

            <h1 className="text-balance font-serif text-4xl font-normal leading-[1.08] tracking-[-0.025em] text-text-primary sm:text-5xl lg:text-[54px]">
              Jelajahi apa yang
              <br />
              akan datang
            </h1>
            <p className="mt-3 mb-6 max-w-[36ch] font-sans text-base font-normal leading-relaxed tracking-[-0.01em] text-text-secondary sm:text-[17px]">
              Mitra berpikir untuk ambisi besar Anda
            </p>

            <LoginCard />

            <button
              type="button"
              className="mt-3.5 inline-flex items-center justify-center gap-2.5 rounded-xl border border-border-subtle bg-bg-elevated/85 px-4 py-2 text-xs font-medium text-text-primary transition-all hover:border-border-strong hover:bg-bg-elevated-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/50"
            >
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801" />
              </svg>
              <span>Unduh aplikasi desktop</span>
            </button>
          </motion.div>

          {/* Kolom Kanan: Slideshow Gambar Vertikal 4:5 dengan kontrol & indikator */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: "easeOut", delay: 0.08 }}
            className="relative mx-auto w-full max-w-[490px]"
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-border-subtle bg-bg-surface shadow-2xl shadow-black/45">
              <AnimatePresence mode="wait">
                {!imgError ? (
                  <motion.img
                    key={currentSlide.url}
                    src={currentSlide.url}
                    alt={currentSlide.alt}
                    onError={() =>
                      setFailedUrls((prev) =>
                        prev.includes(currentSlide.url)
                          ? prev
                          : [...prev, currentSlide.url]
                      )
                    }
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: isAnimating ? 1.06 : 1 }}
                    exit={{ opacity: 0, scale: 1.01 }}
                    transition={{
                      opacity: { duration: 0.55, ease: "easeInOut" },
                      scale: { duration: 5.5, ease: "easeOut" },
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <motion.div
                    key={`fallback-${activeIndex}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-bg-surface via-bg-main to-accent-coral/15 p-8 text-center"
                  >
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-subtle bg-bg-elevated/60">
                      <Sparkles className="h-6 w-6 text-accent-coral" />
                    </div>
                    <p className="font-serif text-xl text-text-primary">
                      Ruang Ide &amp; Catatan
                    </p>
                    <p className="mt-2 max-w-xs text-sm text-text-secondary">
                      Susun gagasan, riset, dan draf tulisan Anda bersama VerapritygurlAI.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Overlay gradasi halus di bagian bawah */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

              {/* Indikator slide di atas kartu prompt */}
              <div
                className="absolute bottom-[82px] left-4 flex items-center gap-1.5"
                role="tablist"
                aria-label="Pilih gambar preview"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={slide.url}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Tampilkan gambar ${idx + 1}`}
                      onClick={() => setActiveIndex(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                        active
                          ? "w-6 bg-white"
                          : "w-1.5 bg-white/45 hover:bg-white/75"
                      )}
                    />
                  );
                })}
              </div>

              {/* Kartu pratinjau prompt mengambang di pojok kiri bawah */}
              <div className="absolute right-16 bottom-4 left-4 overflow-hidden rounded-2xl border border-white/10 bg-black/55 px-4 py-3 backdrop-blur-md">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSlide.label}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="flex items-center gap-2 text-[11px] font-medium text-accent-coral">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{currentSlide.label}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-white/90">
                      &ldquo;{currentSlide.prompt}&rdquo;
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Tombol Pause / Play di pojok kanan bawah */}
              <button
                type="button"
                onClick={() => setIsAnimating((prev) => !prev)}
                aria-label={isAnimating ? "Jeda slideshow visual" : "Putar slideshow visual"}
                title={isAnimating ? "Jeda" : "Putar"}
                className="absolute right-4 bottom-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition-colors hover:bg-black/80 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/60"
              >
                {isAnimating ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5 translate-x-[1px]" />
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
