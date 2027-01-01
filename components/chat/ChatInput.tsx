"use client";

import { ChangeEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Brain,
  ChevronDown,
  File as FileIcon,
  FileImage,
  FileText,
  FileType,
  Globe,
  ImagePlus,
  Mic,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { AI_MODELS, DEFAULT_MODEL_ID } from "@/lib/models";
import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_BYTES,
  SUPPORTED_ATTACHMENT_MESSAGE,
  detectPreviewKind,
} from "@/lib/preview-kind";
import { cn } from "@/lib/utils";

type InteractionMode = "chat" | "cowork" | "agent";

export interface ChatAttachment {
  name: string;
  type: string;
  data: string;
  extractedText?: string;
}

interface ChatInputProps {
  onSend?: (
    message: string,
    modelId: string,
    mode: InteractionMode,
    attachments?: ChatAttachment[],
    reasoning?: boolean
  ) => void;
  isStreaming?: boolean;
  onStop?: () => void;
  onPreviewAttachment?: (attachment: ChatAttachment) => void;
  incomingAttachments?: ChatAttachment[];
  onConsumeIncomingAttachments?: () => void;
  incomingPrompt?: string | null;
  onConsumeIncomingPrompt?: () => void;
  placeholder?: string;
}

/**
 * Kotak input chat membulat dengan auto-resize textarea, toggle Chat/Cowork/Agent,
 * pemilih model dari lib/models.ts, tombol lampiran, mikrofon, dan kirim.
 */
export function ChatInput({
  onSend,
  isStreaming = false,
  onStop,
  onPreviewAttachment,
  incomingAttachments,
  onConsumeIncomingAttachments,
  incomingPrompt,
  onConsumeIncomingPrompt,
  placeholder = "Bagaimana saya bisa membantu Anda hari ini?",
}: ChatInputProps) {
  const [value, setValue] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const pending = window.sessionStorage.getItem("namabot-pending-prompt");
      if (pending) {
        window.sessionStorage.removeItem("namabot-pending-prompt");
        return pending;
      }
    } catch {
      // abaikan
    }
    return "";
  });
  const [mode, setMode] = useState<InteractionMode>("chat");
  const [reasoning, setReasoning] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<string>(() => {
    if (typeof window === "undefined") return DEFAULT_MODEL_ID;
    try {
      const saved = window.localStorage.getItem("namabot-default-model");
      if (saved && AI_MODELS.some((m) => m.id === saved)) return saved;
    } catch {
      // abaikan
    }
    return DEFAULT_MODEL_ID;
  });
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [contextMenuOpen, setContextMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const selectedModel =
    AI_MODELS.find((m) => m.id === selectedModelId) ?? AI_MODELS[0];

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  };

  useEffect(() => {
    if (value && textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
      textareaRef.current.focus();
    }
    // Hanya jalankan sekali saat mount untuk prompt bawaan dari Proyek/Artefak/Code/Plugin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      textareaRef.current?.focus();
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (!incomingAttachments?.length) return;
    const frame = window.requestAnimationFrame(() => {
      setAttachments((current) => [...current, ...incomingAttachments]);
      onConsumeIncomingAttachments?.();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [incomingAttachments, onConsumeIncomingAttachments]);

  useEffect(() => {
    if (!incomingPrompt) return;
    const frame = window.requestAnimationFrame(() => {
      setValue(incomingPrompt);
      onConsumeIncomingPrompt?.();
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
        textareaRef.current.focus();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [incomingPrompt, onConsumeIncomingPrompt]);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if ((!trimmed && attachments.length === 0) || isStreaming) return;
    onSend?.(trimmed, selectedModelId, mode, attachments, reasoning);
    setValue("");
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    for (const file of files) {
      const kind = detectPreviewKind(file.name, file.type);
      if (kind === "other") {
        setVoiceError(SUPPORTED_ATTACHMENT_MESSAGE);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setVoiceError(`${file.name} melebihi batas 5 MB.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setAttachments((current) => [...current, { name: file.name, type: file.type, data: reader.result as string }]);
          setVoiceError(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setIsListening(false);
      return;
    }
    type SpeechResult = { 0: { transcript: string }; isFinal: boolean };
    type SpeechRecognitionLike = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: ((event: { results: ArrayLike<SpeechResult> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Dikte suara tidak didukung browser ini. Coba Chrome atau Edge.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "id-ID";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0].transcript).join(" ");
      setValue((current) => `${current}${current ? " " : ""}${transcript}`);
      requestAnimationFrame(adjustHeight);
    };
    recognition.onerror = () => setVoiceError("Mikrofon tidak dapat digunakan. Periksa izin browser.");
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
      setVoiceError(null);
    } catch {
      setVoiceError("Gagal memulai dikte suara.");
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const insertTemplate = (template: string, switchToAgent = false) => {
    setContextMenuOpen(false);
    if (switchToAgent) setMode("agent");
    setValue((prev) => (prev.trim() ? `${prev.trim()} ${template}` : template));
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
      adjustHeight();
    });
  };

  const dynamicPlaceholder =
    attachments.length > 0
      ? `Tanya apa saja tentang ${attachments.length} lampiran...`
      : mode === "agent"
        ? "Tanyakan apa saja, Agent bisa cari berita, baca link & menghitung..."
        : mode === "cowork"
          ? "Ceritakan pekerjaan atau tugas yang ingin disusun bersama..."
          : placeholder;

  return (
    <div className="chat-composer relative w-full max-w-[920px] rounded-2xl border border-border-subtle bg-bg-surface p-2.5 sm:p-3 transition-colors focus-within:border-border-strong">
      <input
        ref={fileInputRef}
        type="file"
        accept={ATTACHMENT_ACCEPT}
        multiple
        className="hidden"
        onChange={handleFiles}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
      <AnimatePresence initial={false}>
        {attachments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 flex flex-wrap gap-2 overflow-hidden"
          >
            <AnimatePresence initial={false}>
              {attachments.map((file, index) => {
                const kind = detectPreviewKind(file.name, file.type);
                const Icon =
                  kind === "image"
                    ? FileImage
                    : kind === "text"
                      ? FileText
                      : kind === "docx"
                        ? FileType
                        : FileIcon;
                return (
                  <motion.div
                    key={`${file.name}-${index}`}
                    layout
                    initial={{ opacity: 0, scale: 0.92, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-elevated/70 px-2 py-1.5 text-xs text-text-secondary"
                  >
                    <button
                      type="button"
                      onClick={() => onPreviewAttachment?.(file)}
                      title={`Pratinjau ${file.name}`}
                      className="flex min-w-0 items-center gap-2 text-left transition-colors hover:text-text-primary cursor-pointer"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-accent-coral" />
                      <span className="max-w-36 truncate">{file.name}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${file.name}`}
                      onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      className="rounded p-0.5 transition-colors hover:bg-bg-elevated-hover hover:text-text-primary cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          adjustHeight();
        }}
        onKeyDown={handleKeyDown}
        placeholder={dynamicPlaceholder}
                aria-label="Ketik pesan untuk VerapritygurlAI"
        className="max-h-[200px] min-h-[34px] w-full resize-none bg-transparent px-1.5 py-0.5 text-[13px] leading-relaxed text-text-primary placeholder:text-text-muted focus:outline-none"
      />

      {/* Baris Bawah Kontrol */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
        {/* Kiri: Menu Tambah Konteks (+) + Segmented Chat | Cowork | Agent */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="relative">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setModelDropdownOpen(false);
                setContextMenuOpen((prev) => !prev);
              }}
              aria-haspopup="menu"
              aria-expanded={contextMenuOpen}
              aria-label="Tambah konteks"
              title="Tambah berkas, gambar, atau aksi cepat"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl border transition-colors cursor-pointer",
                contextMenuOpen
                  ? "border-accent-coral/50 bg-accent-coral/15 text-accent-coral"
                  : "border-border-subtle bg-bg-elevated/60 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              )}
            >
              <Plus
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  contextMenuOpen && "rotate-45"
                )}
              />
            </motion.button>

            <AnimatePresence>
              {contextMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setContextMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <motion.div
                    role="menu"
                    aria-label="Tambah konteks"
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute bottom-10 left-0 z-30 w-56 origin-bottom-left rounded-2xl border border-border-subtle bg-bg-card-dark p-1.5 shadow-2xl"
                  >
                    <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-medium text-text-muted">
                      Tambah Konteks
                    </p>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setContextMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <Paperclip className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span className="flex-1">Berkas</span>
                      <span className="text-[10px] font-normal text-text-muted">
                        PDF, DOCX, TXT
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setContextMenuOpen(false);
                        imageInputRef.current?.click();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <ImagePlus className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span>Gambar</span>
                    </button>

                    <div className="my-1 h-px bg-border-subtle/70" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => insertTemplate("Baca dan ringkas halaman ini: https://", true)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <Globe className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span className="flex-1">Baca Tautan</span>
                      <span className="text-[10px] font-normal text-accent-coral">
                        Agent
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => insertTemplate("Cari info terbaru tentang ", true)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <Search className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span className="flex-1">Cari di Web</span>
                      <span className="text-[10px] font-normal text-accent-coral">
                        Agent
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => insertTemplate("Ringkas poin penting dari ")}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span>Ringkas Cepat</span>
                    </button>

                    <div className="my-1 h-px bg-border-subtle/70" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setReasoning((prev) => !prev);
                        setContextMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                    >
                      <Brain className="h-4 w-4 shrink-0 text-text-secondary" />
                      <span className="flex-1">Mode Berpikir</span>
                      <span
                        className={cn(
                          "text-[10px] font-medium",
                          reasoning ? "text-accent-coral" : "text-text-muted"
                        )}
                      >
                        {reasoning ? "Aktif" : "Mati"}
                      </span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <div className="relative inline-flex items-center rounded-xl border border-border-subtle bg-bg-main/60 p-0.5 text-xs">
            {(["chat", "cowork", "agent"] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMode(tab)}
                  title={
                    tab === "agent"
                      ? "Mode Agent: bisa mencari web, membaca link, menghitung, cek waktu, & mencari riwayat chat"
                      : undefined
                  }
                  className={cn(
                    "relative rounded-lg px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer",
                    active
                      ? "text-text-primary"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="chat-mode-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-bg-elevated shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">
                    {tab === "chat" ? "Chat" : tab === "cowork" ? "Cowork" : "Agent"}
                  </span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setReasoning((prev) => !prev)}
            aria-pressed={reasoning}
            title={
              reasoning
                ? "Mode Berpikir aktif: model menalar dulu sebelum menjawab (lebih akurat, tapi lebih lambat)"
                : "Aktifkan Mode Berpikir agar model menalar dulu sebelum menjawab"
            }
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer",
              reasoning
                ? "border-accent-coral/40 bg-accent-coral/10 text-accent-coral"
                : "border-border-subtle bg-bg-elevated/60 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
            )}
          >
            <Brain className="h-3.5 w-3.5" />
            <span>Mode Berpikir</span>
          </motion.button>
        </div>

        {/* Kanan: Pemilih Model + Mikrofon + Tombol Kirim */}
        <div className="flex items-center gap-1.5">
          {/* Dropdown Model */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setModelDropdownOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
            >
              <span>
                {selectedModel.name} · {selectedModel.tier}
              </span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  modelDropdownOpen && "rotate-180"
                )}
              />
            </button>

            <AnimatePresence>
              {modelDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 bottom-10 z-30 w-72 origin-bottom-right rounded-2xl border border-border-subtle bg-bg-card-dark p-1.5 shadow-2xl"
                >
                  {AI_MODELS.map((model) => {
                    const active = model.id === selectedModelId;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => {
                          setSelectedModelId(model.id);
                          setModelDropdownOpen(false);
                        }}
                        className={cn(
                          "flex w-full flex-col rounded-xl px-3 py-2 text-left transition-colors cursor-pointer",
                          active
                            ? "bg-bg-elevated text-text-primary"
                            : "text-text-secondary hover:bg-bg-elevated/60 hover:text-text-primary"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-text-primary">
                            {model.tier}
                          </span>
                          {active && (
                            <span className="rounded-full bg-accent-coral/15 px-2 py-0.5 text-[10px] font-medium text-accent-coral">
                              Aktif
                            </span>
                          )}
                        </div>
                        <span className="mt-0.5 text-[11px] leading-snug text-text-muted">
                          {model.description}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Indikator jumlah karakter halus saat mengetik pesan panjang */}
          {value.length > 180 && (
            <span className="hidden tabular-nums text-[10px] text-text-muted sm:inline">
              {value.length.toLocaleString("id-ID")} kar
            </span>
          )}

          {/* Tombol Mikrofon + Chevron kecil */}
          <div className="inline-flex items-center rounded-xl border border-border-subtle/80 bg-bg-elevated/40">
            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label="Dikte suara"
              title="Dikte suara"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-l-xl transition-colors cursor-pointer",
                isListening
                  ? "text-accent-coral"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              <Mic className={cn("h-4 w-4", isListening && "animate-pulse")} />
            </button>
          </div>

          {/* Tombol Kirim / Stop */}
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Hentikan respons"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-bg-elevated text-text-primary transition-colors hover:bg-bg-elevated-hover cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!value.trim() && attachments.length === 0}
              aria-label="Kirim pesan"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-coral text-white transition-all hover:bg-accent-coral-hover disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      {voiceError && <p role="status" className="mt-2 px-1 text-xs text-amber-300">{voiceError}</p>}
    </div>
  );
}
