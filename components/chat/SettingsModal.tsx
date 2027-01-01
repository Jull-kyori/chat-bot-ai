"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpCircle,
  BookOpen,
  GraduationCap,
  Hash,
  Keyboard,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import { AI_MODELS, DEFAULT_MODEL_ID } from "@/lib/models";
import { writeStoredWidth } from "@/lib/use-resizable-width";
import { cn } from "@/lib/utils";

type SettingsSection = "account" | "appearance" | "assistant" | "shortcuts" | "privacy" | "about";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail?: string;
  userPlan: string;
  theme: "dark" | "light";
  onChangeTheme: (next: "dark" | "light") => void;
}

const DEFAULT_MODEL_STORAGE_KEY = "namabot-default-model";

const SECTIONS: Array<{
  id: SettingsSection;
  label: string;
  icon: typeof User;
  keywords: string;
}> = [
  { id: "account", label: "Akun", icon: User, keywords: "profil email paket keluar" },
  { id: "appearance", label: "Tampilan", icon: Palette, keywords: "tema gelap terang lebar sidebar panel" },
  { id: "assistant", label: "Asisten AI", icon: Sparkles, keywords: "model flash lite seimbang ringkas teknis kreatif" },
  { id: "shortcuts", label: "Pintasan", icon: Keyboard, keywords: "shortcut keyboard ctrl shift enter escape" },
  { id: "privacy", label: "Privasi", icon: Shield, keywords: "data lokal cache kebijakan privasi" },
  { id: "about", label: "Tentang", icon: GraduationCap, keywords: "pembuat faza nim tugas sistem cerdas" },
];

/**
 * Modal Pengaturan 2 kolom bergaya modern (Pure Charcoal Mix + navy blue)
 * dengan pencarian kategori, tema, preset model default, privasi, dan info pembuat.
 */
export function SettingsModal({
  isOpen,
  onClose,
  userName,
  userEmail,
  userPlan,
  theme,
  onChangeTheme,
}: SettingsModalProps) {
  const [section, setSection] = useState<SettingsSection>("account");
  const [query, setQuery] = useState("");
  const [defaultModel, setDefaultModel] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_MODEL_ID;
    try {
      return window.localStorage.getItem(DEFAULT_MODEL_STORAGE_KEY) || DEFAULT_MODEL_ID;
    } catch {
      return DEFAULT_MODEL_ID;
    }
  });
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleSelectDefaultModel = (modelId: string) => {
    setDefaultModel(modelId);
    try {
      window.localStorage.setItem(DEFAULT_MODEL_STORAGE_KEY, modelId);
    } catch {
      // abaikan
    }
    showNotice("Preset default disimpan.");
  };

  const handleResetLayout = () => {
    writeStoredWidth("namabot-sidebar-width", 280);
    writeStoredWidth("namabot-preview-panel-width", 560);
    showNotice("Lebar sidebar & panel pratinjau dikembalikan ke default.");
  };

  const handleClearLocalPrefs = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("namabot-")) keysToRemove.push(key);
      }
      keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // abaikan
    }
    writeStoredWidth("namabot-sidebar-width", 280);
    writeStoredWidth("namabot-preview-panel-width", 560);
    onChangeTheme("dark");
    setDefaultModel(DEFAULT_MODEL_ID);
    showNotice("Preferensi lokal browser berhasil dibersihkan.");
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visibleSections = SECTIONS.filter((item) =>
    !normalizedQuery
      ? true
      : `${item.label} ${item.keywords}`.toLowerCase().includes(normalizedQuery)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Pengaturan"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-[min(620px,88dvh)] w-full max-w-[820px] flex-col overflow-hidden rounded-3xl border border-border-subtle bg-bg-surface shadow-2xl"
          >
            {/* Header Modal */}
            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-5 py-3.5">
              <h2 className="text-sm font-semibold text-text-primary">Pengaturan</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pengaturan"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body 2 Kolom */}
            <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
              {/* Navigasi Kiri */}
              <aside className="flex shrink-0 flex-col border-b border-border-subtle bg-bg-main/40 p-3 sm:w-56 sm:border-r sm:border-b-0">
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari..."
                    className="w-full rounded-xl border border-border-subtle bg-bg-input py-1.5 pl-8 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:border-border-strong focus:outline-none"
                  />
                </div>

                <nav
                  aria-label="Kategori pengaturan"
                  className="flex gap-1 overflow-x-auto sm:flex-col sm:overflow-visible"
                >
                  {visibleSections.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={cn(
                          "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
                          active
                            ? "bg-bg-elevated text-text-primary"
                            : "text-text-secondary hover:bg-bg-elevated/50 hover:text-text-primary"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Konten Kanan */}
              <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  {section === "account" && (
                    <motion.div
                      key="account"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-5"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">Akun</h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Informasi akun yang sedang aktif pada sesi ini.
                        </p>
                      </div>

                      <div className="flex items-center gap-3.5 rounded-2xl border border-border-subtle bg-bg-main/50 p-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-accent-coral/35 bg-accent-coral/15 text-sm font-semibold text-accent-coral">
                          {userName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-text-primary">
                            {userName}
                          </p>
                          <p className="truncate text-xs text-text-secondary">
                            {userEmail || "Akun aktif"}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-accent-coral/35 bg-accent-coral/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-coral">
                          {userPlan}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href="/login#pricing"
                          onClick={onClose}
                          className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated-hover"
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5" />
                          <span>Tingkatkan paket</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => signOut({ callbackUrl: "/login" })}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Keluar dari akun</span>
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {section === "appearance" && (
                    <motion.div
                      key="appearance"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-5"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">Tampilan</h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Sesuaikan tema warna dan tata letak workspace sesuai kenyamananmu.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {([
                          { id: "dark", label: "Gelap", desc: "Pure Charcoal & Navy", icon: Moon },
                          { id: "light", label: "Terang", desc: "Bersih & hangat", icon: Sun },
                        ] as const).map((item) => {
                          const Icon = item.icon;
                          const active = theme === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onChangeTheme(item.id);
                                showNotice(`Tema ${item.label.toLowerCase()} diaktifkan.`);
                              }}
                              className={cn(
                                "flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-colors cursor-pointer",
                                active
                                  ? "border-accent-coral/60 bg-accent-coral/10"
                                  : "border-border-subtle bg-bg-main/40 hover:border-border-strong"
                              )}
                            >
                              <Icon
                                className={cn(
                                  "h-4 w-4",
                                  active ? "text-accent-coral" : "text-text-secondary"
                                )}
                              />
                              <div>
                                <p className="text-xs font-medium text-text-primary">
                                  {item.label}
                                </p>
                                <p className="mt-0.5 text-[11px] text-text-muted">
                                  {item.desc}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="rounded-2xl border border-border-subtle bg-bg-main/40 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium text-text-primary">
                              Reset ukuran panel
                            </p>
                            <p className="mt-0.5 text-[11px] text-text-muted">
                              Kembalikan lebar sidebar kiri (280px) dan panel pratinjau kanan (560px).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleResetLayout}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated-hover cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {section === "assistant" && (
                    <motion.div
                      key="assistant"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">
                          Asisten AI
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Pilih preset gaya respons default untuk setiap chat baru.
                        </p>
                      </div>

                      <div className="space-y-2">
                        {AI_MODELS.map((model) => {
                          const active = defaultModel === model.id;
                          return (
                            <button
                              key={model.id}
                              type="button"
                              onClick={() => handleSelectDefaultModel(model.id)}
                              className={cn(
                                "flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer",
                                active
                                  ? "border-accent-coral/55 bg-accent-coral/10"
                                  : "border-border-subtle bg-bg-main/40 hover:border-border-strong"
                              )}
                            >
                              <div>
                                <p className="text-xs font-medium text-text-primary">
                                  {model.tier}
                                </p>
                                <p className="mt-0.5 text-[11px] text-text-muted">
                                  {model.description}
                                </p>
                              </div>
                              {active && (
                                <span className="shrink-0 rounded-full bg-accent-coral/15 px-2.5 py-0.5 text-[10px] font-medium text-accent-coral">
                                  Default
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}

                  {section === "shortcuts" && (
                    <motion.div
                      key="shortcuts"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">
                          Pintasan Keyboard
                        </h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Navigasi lebih cepat tanpa perlu sering menyentuh mouse.
                        </p>
                      </div>

                      <div className="divide-y divide-border-subtle/70 rounded-2xl border border-border-subtle bg-bg-main/40">
                        {[
                          { keys: "/", desc: "Fokus cepat ke kolom chat" },
                          { keys: "Ctrl + K", desc: "Cari riwayat percakapan" },
                          { keys: "Ctrl + Shift + ,", desc: "Buka menu Pengaturan" },
                          { keys: "Enter", desc: "Kirim pesan" },
                          { keys: "Shift + Enter", desc: "Baris baru di kolom chat" },
                          { keys: "Panah / Shift + Panah", desc: "Ubah lebar sidebar atau panel pratinjau (saat handle fokus)" },
                          { keys: "Double-click handle", desc: "Reset lebar panel ke ukuran default" },
                          { keys: "Ctrl + P", desc: "Cetak atau simpan percakapan sebagai PDF rapi" },
                          { keys: "Escape", desc: "Tutup modal atau panel pratinjau" },
                        ].map((row) => (
                          <div
                            key={row.keys}
                            className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                          >
                            <span className="text-text-secondary">{row.desc}</span>
                            <kbd className="shrink-0 rounded-lg border border-border-subtle bg-bg-surface px-2 py-0.5 font-mono text-[11px] text-text-primary">
                              {row.keys}
                            </kbd>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {section === "privacy" && (
                    <motion.div
                      key="privacy"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">Privasi</h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Kelola data preferensi lokal dan lihat kebijakan privasi aplikasi.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-bg-main/40 p-4">
                          <div>
                            <p className="text-xs font-medium text-text-primary">
                              Bersihkan preferensi lokal
                            </p>
                            <p className="mt-0.5 text-[11px] text-text-muted">
                              Menghapus pengaturan tema, lebar panel, dan cache feedback di browser ini.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleClearLocalPrefs}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Bersihkan</span>
                          </button>
                        </div>

                        <Link
                          href="/privacy"
                          onClick={onClose}
                          className="flex items-center justify-between rounded-2xl border border-border-subtle bg-bg-main/40 p-4 text-xs font-medium text-text-primary transition-colors hover:border-border-strong"
                        >
                          <span>Baca Kebijakan Privasi</span>
                          <Shield className="h-4 w-4 text-accent-coral" />
                        </Link>
                      </div>
                    </motion.div>
                  )}

                  {section === "about" && (
                    <motion.div
                      key="about"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-medium text-text-primary">Tentang</h3>
                        <p className="mt-1 text-xs text-text-secondary">
                          Informasi pembuat dan konteks pengembangan VerapritygurlAI.
                        </p>
                      </div>

                      <div className="space-y-3 rounded-2xl border border-border-subtle bg-bg-main/50 p-4">
                        <div className="flex items-start gap-3">
                          <User className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" />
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
                          <Hash className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" />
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
                          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-accent-coral" />
                          <div>
                            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">
                              Keterangan Tugas
                            </p>
                            <p className="mt-0.5 text-sm text-text-primary">
                              Tugas Chat Bot AI, Sistem Cerdas
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {notice && (
                    <motion.p
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-5 rounded-xl border border-accent-coral/35 bg-accent-coral/10 px-3 py-2 text-xs text-accent-coral"
                      role="status"
                    >
                      {notice}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
