"use client";

import { KeyboardEvent, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpCircle,
  ChevronDown,
  Code2,
  FolderKanban,
  HelpCircle,
  Layers3,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Pin,
  Plug,
  Plus,
  Search,
  Settings,
  Sun,
  Moon,
  Trash2,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SettingsModal } from "@/components/chat/SettingsModal";
import { useResizableWidth } from "@/lib/use-resizable-width";
import { cn } from "@/lib/utils";

const THEME_STORAGE_KEY = "namabot-theme";
const themeListeners = new Set<() => void>();

function subscribeTheme(onChange: () => void) {
  themeListeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // localStorage tidak tersedia
  }
  return "dark";
}

function getThemeServerSnapshot(): "dark" | "light" {
  return "dark";
}

export interface SidebarChatItem {
  id: string;
  title: string;
  pinned?: boolean;
  updatedAt: string;
}

interface SidebarProps {
  isOpen: boolean;
  isMobileOpen: boolean;
  activeChatId?: string;
  streamingChatId?: string;
  chats: SidebarChatItem[];
  userName?: string;
  userPlan?: string;
  onToggleDesktop: () => void;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectChat?: (id: string) => void;
  onOpenSearch?: () => void;
  onRenameChat?: (id: string, newTitle: string) => void;
  onTogglePinChat?: (id: string, nextPinned: boolean) => void;
  onDeleteChat?: (id: string) => void;
}

const WORKSPACE_ITEMS = [
  { href: "/projects", label: "Proyek", icon: FolderKanban },
  { href: "/artifacts", label: "Artefak", icon: Layers3 },
  { href: "/code", label: "Code", icon: Code2 },
  { href: "/plugins", label: "Plugin", icon: Plug },
];

/**
 * Sidebar kiri halaman chat: header, menu navigasi, daftar riwayat chat persisten,
 * aksi rename/pin/hapus, dan profil pengguna.
 */
export function Sidebar({
  isOpen,
  isMobileOpen,
  activeChatId,
  streamingChatId,
  chats,
  userName = "Faza",
  userPlan = "Free",
  onToggleDesktop,
  onCloseMobile,
  onNewChat,
  onSelectChat,
  onOpenSearch,
  onRenameChat,
  onTogglePinChat,
  onDeleteChat,
}: SidebarProps) {
  const { data: session } = useSession();
  const [filterMode, setFilterMode] = useState<"all" | "pinned">("all");
  const [openMenuChatId, setOpenMenuChatId] = useState<string | null>(null);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  // Shortcut global Ctrl+Shift+, untuk membuka Pengaturan
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === ",") {
        event.preventDefault();
        setProfileMenuOpen(false);
        setSettingsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const applyTheme = (nextTheme: "dark" | "light") => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // abaikan
    }
    document.documentElement.dataset.theme = nextTheme;
    themeListeners.forEach((listener) => listener());
  };
  const {
    width: sidebarWidth,
    dragging: sidebarDragging,
    handleProps: sidebarHandleProps,
  } = useResizableWidth({
    key: "namabot-sidebar-width",
    side: "right",
    defaultWidth: 280,
    min: 240,
    max: 440,
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => {
    applyTheme(theme === "dark" ? "light" : "dark");
  };

  const visibleChats =
    filterMode === "pinned" ? chats.filter((c) => c.pinned) : chats;

  const commitRename = (id: string) => {
    const trimmed = editTitle.trim();
    if (trimmed) {
      onRenameChat?.(id, trimmed);
    }
    setEditingChatId(null);
  };

  const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename(id);
    } else if (e.key === "Escape") {
      setEditingChatId(null);
    }
  };

  const sidebarBody = (
    <div className="chat-sidebar flex h-full w-full flex-col bg-bg-surface border-r border-border-subtle lg:border-r-0 text-text-primary select-none">
      {/* Header Sidebar */}
      <div className="flex h-[56px] items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleDesktop}
            aria-label="Tutup sidebar"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <Link href="/chat" className="focus:outline-none">
            <BrandLogo iconSize={20} textClassName="text-lg" />
          </Link>
        </div>
      </div>

      {/* Menu Utama */}
      <div className="px-3 pt-1 pb-3 space-y-1">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl bg-bg-elevated/90 px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-bg-elevated-hover cursor-pointer"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-coral text-white">
            <Plus className="h-3.5 w-3.5" />
          </span>
          <span>Buat baru</span>
        </button>

        <nav className="pt-1 space-y-0.5" aria-label="Navigasi utama">
          <button
            type="button"
            onClick={() => { onOpenSearch?.(); onCloseMobile(); }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-elevated/60 hover:text-text-primary cursor-pointer"
          >
            <span className="flex items-center gap-2.5"><Search className="h-4 w-4 shrink-0" /><span>Cari</span></span>
            <kbd className="hidden sm:inline-block rounded-md border border-border-subtle bg-bg-main/60 px-1.5 py-0.5 text-[10px] font-mono text-text-muted">Ctrl+K</kbd>
          </button>
          {WORKSPACE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-elevated/60 hover:text-text-primary"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => { setFilterMode((current) => current === "pinned" ? "all" : "pinned"); onCloseMobile(); }}
            className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-bg-elevated/60 hover:text-text-primary cursor-pointer", filterMode === "pinned" ? "bg-bg-elevated/60 text-text-primary" : "text-text-secondary")}
          >
            <Pin className="h-4 w-4 shrink-0" /><span>Chat disematkan</span>
          </button>
        </nav>
      </div>

      <div className="mx-3 h-px bg-border-subtle" />

      {/* Bagian Chat dan Tugas */}
      <div className="flex flex-1 flex-col overflow-hidden px-3 pt-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-xs font-medium text-text-secondary">
            Chat dan tugas
          </span>
          <button
            type="button"
            onClick={() =>
              setFilterMode((prev) => (prev === "all" ? "pinned" : "all"))
            }
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
          >
            <span>{filterMode === "all" ? "Semua" : "Disematkan"}</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-0.5">
          {visibleChats.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-text-muted">
              {filterMode === "pinned"
                ? "Belum ada percakapan disematkan."
                : "Belum ada percakapan."}
            </p>
          ) : (
            visibleChats.map((chat) => {
              const isActive = activeChatId === chat.id;
              const menuOpen = openMenuChatId === chat.id;
              const isEditing = editingChatId === chat.id;

              return (
                <div
                  key={chat.id}
                  className={cn(
                    "group relative flex items-center rounded-xl transition-colors",
                    isActive
                      ? "bg-bg-elevated/60 text-text-primary"
                      : "text-text-secondary hover:bg-bg-elevated/35 hover:text-text-primary"
                  )}
                >
                  {isEditing ? (
                    <input
                      type="text"
                      autoFocus
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => commitRename(chat.id)}
                      onKeyDown={(e) => handleEditKeyDown(e, chat.id)}
                      className="mx-2 my-1 w-full rounded-lg border border-accent-coral/50 bg-bg-input px-2.5 py-1 text-sm text-text-primary focus:outline-none"
                    />
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChat?.(chat.id);
                          onCloseMobile();
                        }}
                        className="flex flex-1 items-center gap-2 overflow-hidden px-3 py-2 text-left text-sm cursor-pointer"
                      >
                        {chat.pinned && (
                          <Pin className="h-3 w-3 shrink-0 text-accent-coral" />
                        )}
                        <span className="truncate">{chat.title}</span>
                      </button>

                      {streamingChatId === chat.id && !menuOpen && (
                        <span
                          className="thinking-grid mr-2.5 group-hover:hidden"
                          title="AI sedang memproses"
                          aria-label="AI sedang memproses"
                        >
                          <span />
                          <span />
                          <span />
                          <span />
                        </span>
                      )}

                      <button
                        type="button"
                        aria-label={`Opsi untuk ${chat.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuChatId(menuOpen ? null : chat.id);
                        }}
                        className={cn(
                          "mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-opacity hover:bg-bg-elevated-hover hover:text-text-primary cursor-pointer",
                          menuOpen
                            ? "opacity-100"
                            : streamingChatId === chat.id
                              ? "hidden group-hover:flex"
                              : "opacity-0 group-hover:opacity-100"
                        )}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {menuOpen && !isEditing && (
                    <div className="absolute top-9 right-2 z-20 w-36 rounded-xl border border-border-subtle bg-bg-card-dark p-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          onTogglePinChat?.(chat.id, !chat.pinned);
                          setOpenMenuChatId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-text-primary hover:bg-bg-elevated cursor-pointer"
                      >
                        <Pin className="h-3.5 w-3.5" />
                        <span>{chat.pinned ? "Lepas pin" : "Sematkan"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditTitle(chat.title);
                          setEditingChatId(chat.id);
                          setOpenMenuChatId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-text-primary hover:bg-bg-elevated cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Ubah nama</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteChat?.(chat.id);
                          setOpenMenuChatId(null);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-red-400 hover:bg-bg-elevated cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Sidebar: Profil Pengguna & Menu Pengaturan */}
      <div className="relative border-t border-border-subtle p-3">
        <AnimatePresence>
          {profileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setProfileMenuOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                role="menu"
                aria-label="Menu akun"
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-[calc(100%+6px)] left-3 right-3 z-40 origin-bottom rounded-2xl border border-border-subtle bg-bg-card-dark p-1.5 shadow-2xl"
              >
                {session?.user?.email && (
                  <p className="truncate px-2.5 pt-1.5 pb-1 text-[11px] text-text-muted">
                    {session.user.email}
                  </p>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                >
                  <Settings className="h-4 w-4 shrink-0 text-text-secondary" />
                  <span className="flex-1">Pengaturan</span>
                  <span className="text-[10px] text-text-muted">Ctrl+Shift+,</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    toggleTheme();
                    setProfileMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 shrink-0 text-text-secondary" />
                  ) : (
                    <Moon className="h-4 w-4 shrink-0 text-text-secondary" />
                  )}
                  <span>Tema {theme === "dark" ? "terang" : "gelap"}</span>
                </button>

                <Link
                  href="/privacy"
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated"
                >
                  <HelpCircle className="h-4 w-4 shrink-0 text-text-secondary" />
                  <span>Bantuan &amp; Privasi</span>
                </Link>

                <div className="my-1 h-px bg-border-subtle/70" />

                <Link
                  href="/login#pricing"
                  role="menuitem"
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated"
                >
                  <ArrowUpCircle className="h-4 w-4 shrink-0 text-text-secondary" />
                  <span>Tingkatkan paket</span>
                </Link>

                <div className="my-1 h-px bg-border-subtle/70" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated hover:text-red-400 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0 text-text-secondary" />
                  <span>Keluar</span>
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setProfileMenuOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={profileMenuOpen}
          className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-bg-elevated/70 cursor-pointer"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent-coral/35 bg-accent-coral/20 text-xs font-semibold text-accent-coral">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-text-primary">
              {userName}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-text-secondary">
              <span>Paket {userPlan}</span>
              <ChevronDown
                className={cn(
                  "h-3 w-3 transition-transform duration-200",
                  profileMenuOpen && "rotate-180"
                )}
              />
            </p>
          </div>
          <Settings className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "relative hidden lg:block shrink-0 overflow-hidden",
          !sidebarDragging && "transition-[width] duration-300 ease-out"
        )}
        style={{ width: isOpen ? sidebarWidth : 0 }}
      >
        <div className="h-full" style={{ width: sidebarWidth }}>
          {sidebarBody}
        </div>

        {isOpen && (
          <div
            {...sidebarHandleProps}
            aria-label="Atur lebar sidebar"
            title="Tarik untuk mengubah lebar sidebar · klik dua kali untuk reset"
            className={cn(
              "absolute inset-y-0 right-0 z-30 w-1.5 cursor-col-resize touch-none",
              "before:absolute before:inset-y-0 before:right-0 before:w-0.5 before:bg-transparent before:transition-colors",
              "hover:before:bg-accent-coral/70 focus-visible:before:bg-accent-coral",
              sidebarDragging && "before:bg-accent-coral"
            )}
          />
        )}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[300px]">{sidebarBody}</div>
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        userName={userName}
        userEmail={session?.user?.email ?? undefined}
        userPlan={userPlan}
        theme={theme}
        onChangeTheme={applyTheme}
      />
    </>
  );
}
