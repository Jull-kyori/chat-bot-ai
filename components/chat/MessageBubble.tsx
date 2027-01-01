"use client";

import { Children, isValidElement, ReactNode, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  File as FileIcon,
  FileText,
  FileType,
  Loader2,
  MoreHorizontal,
  PanelRightOpen,
  Pencil,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import type { AgentStepPayload } from "@/lib/agent-tools";
import { cn } from "@/lib/utils";
import { detectPreviewKind } from "@/lib/preview-kind";
import type { ChatAttachment } from "@/components/chat/ChatInput";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  thinkingSeconds?: number;
  agentSteps?: AgentStepPayload[];
  attachments?: ChatAttachment[];
  feedback?: "up" | "down" | null;
}

function AgentStepsList({ steps }: { steps?: AgentStepPayload[] }) {
  if (!steps?.length) return null;
  return (
    <div className="mb-3 flex flex-col gap-1.5">
      {steps.map((step) => (
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex w-fit max-w-full items-center gap-2 rounded-xl border border-border-subtle/80 bg-bg-surface/75 px-3 py-1.5 text-xs text-text-secondary"
        >
          {step.status === "running" ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-accent-coral" aria-hidden="true" />
          ) : step.status === "done" ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
          )}
          <span className="shrink-0 font-medium text-text-primary/90">{step.label}</span>
          {step.detail && (
            <span className="truncate text-[11px] text-text-muted">{step.detail}</span>
          )}
        </motion.div>
      ))}
    </div>
  );
}

const PHRASE_POOLS = {
  image: [
    "Melihat detail gambar yang kamu kirim…",
    "Memperhatikan bagian penting di foto ini…",
    "Menganalisis visual dan konteks gambarnya…",
    "Menyiapkan tanggapan dari gambar itu…",
  ],
  document: [
    "Membaca isi dokumenmu dulu…",
    "Menangkap poin penting dari berkas itu…",
    "Menelaah bagian yang paling relevan…",
    "Merangkum maksud dari dokumen yang dilampirkan…",
  ],
  code: [
    "Menelusuri alur kodenya…",
    "Mengecek kemungkinan bug & solusinya…",
    "Menyusun logika yang bersih dan rapi…",
    "Memastikan potongan kodenya jalan mulus…",
  ],
  writing: [
    "Meracik kalimat yang enak dibaca…",
    "Menyesuaikan gaya bahasanya biar natural…",
    "Menangkap inti bahasannya dulu…",
    "Merapikan struktur tulisannya…",
  ],
  greeting: [
    "Sebentar ya…",
    "Hai, tunggu sebentar…",
    "Siap, lagi nyapa balik…",
  ],
  idea: [
    "Menimbang beberapa pilihan…",
    "Mencari sudut pandang yang paling pas…",
    "Merangkai ide terbaik buatmu…",
    "Menyusun pertimbangan singkatnya…",
  ],
  general: [
    "Sebentar, lagi dipikirin…",
    "Lagi nyusun jawaban yang pas…",
    "Mencoba memahami maksudmu…",
    "Menarik nih, tunggu sebentar…",
    "Tunggu sebentar ya…",
  ],
} as const;

function shufflePhrases(items: readonly string[]): string[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

function buildThinkingPhrases(promptContext?: ChatMessage): string[] {
  const text = (promptContext?.content ?? "").trim().toLowerCase();
  const kinds = (promptContext?.attachments ?? []).map((a) =>
    detectPreviewKind(a.name, a.type)
  );

  if (kinds.includes("pdf") || kinds.includes("docx") || kinds.includes("text")) {
    return shufflePhrases(PHRASE_POOLS.document);
  }
  if (kinds.includes("image")) {
    return shufflePhrases(PHRASE_POOLS.image);
  }
  if (
    text.length > 0 &&
    text.length <= 24 &&
    /^(halo+|hai+|hi+|hey+|p+|tes+|test+|pagi|siang|sore|malam|assalamualaikum|woi|bro|kak)\b/.test(
      text
    )
  ) {
    return shufflePhrases(PHRASE_POOLS.greeting);
  }
  if (
    /\b(kode|code|bug|error|debug|typescript|javascript|python|sql|api|vercel|css|html|react|next|git|prisma|fungsi|script|deploy)\b/.test(
      text
    )
  ) {
    return shufflePhrases(PHRASE_POOLS.code);
  }
  if (
    /\b(ringkas|rangkum|tulis|buatkan|artikel|email|caption|proposal|essay|esay|surat|paragraf|kalimat|copywriting)\b/.test(
      text
    )
  ) {
    return shufflePhrases(PHRASE_POOLS.writing);
  }
  if (
    /\b(ide|saran|menurutmu|bagusnya|banding|pilih|rekomendasi|strategi|rencana|opini|gimana)\b/.test(
      text
    )
  ) {
    return shufflePhrases(PHRASE_POOLS.idea);
  }
  return shufflePhrases(PHRASE_POOLS.general);
}

function ThinkingIndicator({
  thinking,
  thinkingSeconds,
  isThinking,
  hasContent,
  promptContext,
}: {
  thinking?: string;
  thinkingSeconds?: number;
  isThinking: boolean;
  hasContent: boolean;
  promptContext?: ChatMessage;
}) {
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const [phrases] = useState<string[]>(() =>
    buildThinkingPhrases(promptContext)
  );
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isThinking) return;
    const phraseTimer = window.setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
    }, 2200);
    const tickTimer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearInterval(phraseTimer);
      window.clearInterval(tickTimer);
    };
  }, [isThinking, phrases.length]);

  const hasReasoningText = Boolean(thinking?.trim());
  const isExpanded = manualOpen !== null ? manualOpen : isThinking && hasReasoningText;
  const shownSeconds = thinkingSeconds ?? elapsed;

  const label = isThinking
    ? phrases[phraseIndex]
    : shownSeconds > 0
      ? `Berpikir selama ${shownSeconds} detik`
      : "Proses berpikir";

  if (!isThinking && !hasReasoningText) return null;

  return (
    <div className={cn(hasContent ? "mb-3" : "mb-1")}>
      <div className="inline-flex max-w-full items-center gap-1.5">
        {hasReasoningText ? (
          <button
            type="button"
            onClick={() => setManualOpen(!isExpanded)}
            className="group/think inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-normal text-text-muted transition-colors hover:bg-bg-elevated/60 hover:text-text-secondary cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent-coral/70" aria-hidden="true" />
            <span className={cn(isThinking && "thinking-shimmer")}>{label}</span>
            {isThinking && shownSeconds > 0 && (
              <span className="tabular-nums text-[11px] text-text-muted/75">
                {shownSeconds}d
              </span>
            )}
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-text-muted/75" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-text-muted/75" aria-hidden="true" />
            )}
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 py-1 text-[13px]">
            <span className="thinking-shimmer font-normal">{label}</span>
            {shownSeconds >= 2 && (
              <span className="tabular-nums text-xs text-text-muted/70">
                {shownSeconds}d
              </span>
            )}
          </div>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && hasReasoningText && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="mt-1.5 ml-2 max-h-60 overflow-y-auto border-l-2 border-border-subtle/70 pl-3.5 pr-2 py-1 text-xs sm:text-[13px] leading-relaxed text-text-muted/90 whitespace-pre-wrap break-words">
              {thinking}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface MessageBubbleProps {
  message: ChatMessage;
  promptContext?: ChatMessage;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
  onFeedback?: (id: string, value: "up" | "down") => void;
  onPreviewAttachment?: (attachment: ChatAttachment) => void;
  onEditMessage?: (id: string, nextContent: string) => void;
  onOpenInPreview?: (message: ChatMessage) => void;
  onQuickFollowUp?: (prompt: string) => void;
}

function buildFollowUps(
  content: string,
  promptContext?: ChatMessage
): { items: string[]; looksTruncated: boolean } {
  const trimmed = content.trim();
  const fenceCount = (trimmed.match(/```/g) ?? []).length;
  const unclosedFence = fenceCount % 2 === 1;
  const endsAbruptly =
    trimmed.length > 900 && !/[.!?)"'`\]}]$/.test(trimmed);
  const looksTruncated = unclosedFence || endsAbruptly;

  const hasCode = fenceCount >= 2;
  const hasDoc = (promptContext?.attachments ?? []).some((a) => {
    const kind = detectPreviewKind(a.name, a.type);
    return kind === "pdf" || kind === "docx" || kind === "text";
  });

  if (hasCode) {
    return {
      items: ["Jelaskan alur kodenya", "Tambahkan penanganan error"],
      looksTruncated,
    };
  }
  if (hasDoc) {
    return {
      items: ["Buat versi lebih ringkas", "Ubah jadi poin-poin utama"],
      looksTruncated,
    };
  }
  if (trimmed.length > 120) {
    return {
      items: ["Jelaskan lebih singkat", "Berikan contoh praktis"],
      looksTruncated,
    };
  }
  return { items: [], looksTruncated };
}

function AttachmentPreview({
  attachment,
  onOpen,
}: {
  attachment: ChatAttachment;
  onOpen?: (attachment: ChatAttachment) => void;
}) {
  const kind = detectPreviewKind(attachment.name, attachment.type);

  if (kind === "image") {
    return (
      <button
        type="button"
        onClick={() => onOpen?.(attachment)}
        title={`Buka pratinjau ${attachment.name}`}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-border-subtle shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/60"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.data}
          alt={attachment.name}
          className="max-h-48 max-w-56 object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 to-transparent px-2.5 pb-1.5 pt-6 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
          <span className="truncate">{attachment.name}</span>
        </span>
      </button>
    );
  }

  const Icon = kind === "text" ? FileText : kind === "docx" ? FileType : FileIcon;

  return (
    <button
      type="button"
      onClick={() => onOpen?.(attachment)}
      title={`Buka pratinjau ${attachment.name}`}
      className="inline-flex max-w-64 items-center gap-2 rounded-xl border border-border-subtle bg-bg-surface/70 px-3 py-2 text-left text-xs text-text-primary transition-colors hover:border-border-strong hover:bg-bg-elevated cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-coral/60"
    >
      <Icon className="h-4 w-4 shrink-0 text-accent-coral" />
      <span className="min-w-0">
        <span className="block truncate font-medium">{attachment.name}</span>
        <span className="block text-[10px] uppercase tracking-wide text-text-muted">
          {kind === "docx" ? "Word" : kind === "pdf" ? "PDF" : kind === "text" ? "Teks" : "Berkas"}
        </span>
      </span>
    </button>
  );
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const langMatch = /language-(\w+)/.exec(className || "");
  const language = langMatch ? langMatch[1] : "kode";
  const rawCode = extractText(children).replace(/\n$/, "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Abaikan jika clipboard diblokir
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-border-subtle bg-bg-card-dark">
      <div className="flex items-center justify-between border-b border-border-subtle bg-bg-surface/70 px-4 py-2 text-xs text-text-secondary">
        <span className="font-mono lowercase">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">Disalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin kode</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

/**
 * Komponen gelembung pesan:
 * - Pesan user: bubble rata kanan berwarna abu gelap.
 * - Pesan AI: lebar penuh tanpa bubble dengan Markdown, syntax highlighting, kursor streaming, dan tombol aksi.
 */
export function MessageBubble({
  message,
  promptContext,
  isStreaming = false,
  isLastAssistant = false,
  onRegenerate,
  onFeedback,
  onPreviewAttachment,
  onEditMessage,
  onOpenInPreview,
  onQuickFollowUp,
}: MessageBubbleProps) {
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [savedArtifact, setSavedArtifact] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (isSpeaking && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking]);

  const toggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = message.content
      .replace(/```[\s\S]*?```/g, " Blok kode. ")
      .replace(/[#*`>_~]/g, "")
      .trim();
    if (!cleanText) return;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = "id-ID";
    utterance.rate = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const commitEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setIsEditing(false);
    if (trimmed !== message.content) {
      onEditMessage?.(message.id, trimmed);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      // Abaikan
    }
  };

  const handleSaveToArtifact = () => {
    try {
      const raw = window.localStorage.getItem("namabot-artifacts");
      const current = raw
        ? (JSON.parse(raw) as Array<{
            id: string;
            name: string;
            kind: "Dokumen" | "Slide" | "Desain";
            content: string;
            updatedAt: string;
          }>)
        : [];
      const firstLine = message.content
        .split("\n")
        .map((line) => line.replace(/^#+\s*/, "").trim())
        .find(Boolean);
      const title = firstLine ? firstLine.slice(0, 48) : "Jawaban AI";
      const next = [
        {
          id: crypto.randomUUID(),
          name: title,
          kind: "Dokumen" as const,
          content: message.content,
          updatedAt: new Date().toISOString(),
        },
        ...current,
      ];
      window.localStorage.setItem("namabot-artifacts", JSON.stringify(next));
      setSavedArtifact(true);
      setTimeout(() => setSavedArtifact(false), 2000);
    } catch {
      // Abaikan
    }
  };

  const handleExportMarkdown = () => {
    const blob = new Blob([message.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `verapritygurlai-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="group flex w-full flex-col items-end gap-2"
      >
        {message.attachments?.length ? (
          <div className="flex max-w-[85%] flex-wrap justify-end gap-2 sm:max-w-[75%]">
            {message.attachments.map((attachment, index) => (
              <AttachmentPreview
                key={`${attachment.name}-${index}`}
                attachment={attachment}
                onOpen={onPreviewAttachment}
              />
            ))}
          </div>
        ) : null}

        {isEditing ? (
          <div className="w-full max-w-[85%] sm:max-w-[75%] rounded-2xl border border-border-strong bg-bg-surface p-3 shadow-lg">
            <textarea
              autoFocus
              rows={3}
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  commitEdit();
                } else if (e.key === "Escape") {
                  setIsEditing(false);
                  setEditDraft(message.content);
                }
              }}
              aria-label="Edit pesan"
              className="w-full resize-none bg-transparent text-sm leading-relaxed text-text-primary focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditDraft(message.content);
                }}
                className="rounded-lg px-2.5 py-1 text-xs text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={commitEdit}
                disabled={!editDraft.trim()}
                className="rounded-lg bg-accent-coral px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-accent-coral-hover disabled:opacity-40 cursor-pointer"
              >
                Simpan &amp; kirim
              </button>
            </div>
          </div>
        ) : (
          message.content && (
            <div className="flex max-w-[85%] sm:max-w-[75%] items-center gap-1.5">
              {onEditMessage && !isStreaming && (
                <button
                  type="button"
                  onClick={() => {
                    setEditDraft(message.content);
                    setIsEditing(true);
                  }}
                  aria-label="Edit pesan"
                  title="Edit & kirim ulang"
                  className="rounded-lg p-1.5 text-text-muted opacity-0 transition-opacity hover:bg-bg-elevated hover:text-text-primary group-hover:opacity-100 group-focus-within:opacity-100 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
              <div className="user-bubble rounded-2xl bg-bg-elevated px-3.5 py-2 text-[13px] leading-relaxed text-text-primary">
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              </div>
            </div>
          )
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="group flex w-full items-start gap-3.5"
    >
      <div className="mt-1 shrink-0">
        <BrandLogo showText={false} iconSize={18} animated={isStreaming} />
      </div>

      <div className="min-w-0 flex-1">
        <AgentStepsList steps={message.agentSteps} />
        <ThinkingIndicator
          thinking={message.thinking}
          thinkingSeconds={message.thinkingSeconds}
          isThinking={isStreaming && !message.content}
          hasContent={Boolean(message.content)}
          promptContext={promptContext}
        />

        {(message.content || !isStreaming) && (
        <div className="namabot-prose text-[13px] leading-[1.62] text-text-primary">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{
              pre({ children }) {
                const firstChild = Children.toArray(children)[0];
                if (
                  isValidElement<{
                    className?: string;
                    children?: ReactNode;
                  }>(firstChild)
                ) {
                  return (
                    <CodeBlock className={firstChild.props.className}>
                      {firstChild.props.children}
                    </CodeBlock>
                  );
                }
                return <pre>{children}</pre>;
              },
              code({ className, children, ...props }) {
                return (
                  <code
                    className={cn(
                      "rounded-md bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary",
                      className
                    )}
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
              a({ href, children }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-blue underline underline-offset-2 hover:text-accent-blue-hover"
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {message.content || (isStreaming ? "" : "...")}
          </ReactMarkdown>

          {isStreaming && message.content && <span aria-hidden="true" className="stream-caret" />}
        </div>
        )}

        {/* Tombol aksi ringkas di bawah pesan AI */}
        {!isStreaming && message.content && (
          <div
            className={cn(
              "msg-actions relative mt-2.5 flex items-center gap-0.5 text-text-secondary",
              actionsMenuOpen && "opacity-100!"
            )}
          >
            <button
              type="button"
              onClick={handleCopyMessage}
              title={copiedMsg ? "Disalin" : "Salin jawaban"}
              aria-label="Salin jawaban"
              className="rounded-lg p-1.5 transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
            >
              {copiedMsg ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onFeedback?.(message.id, "up")}
              title="Jawaban bagus"
              aria-label="Jawaban bagus"
              className={cn(
                "rounded-lg p-1.5 transition-colors hover:bg-bg-elevated cursor-pointer",
                message.feedback === "up"
                  ? "text-accent-coral"
                  : "hover:text-text-primary"
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onFeedback?.(message.id, "down")}
              title="Jawaban kurang tepat"
              aria-label="Jawaban kurang tepat"
              className={cn(
                "rounded-lg p-1.5 transition-colors hover:bg-bg-elevated cursor-pointer",
                message.feedback === "down"
                  ? "text-red-400"
                  : "hover:text-text-primary"
              )}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setActionsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={actionsMenuOpen}
                aria-label="Aksi lainnya"
                title="Aksi lainnya"
                className="rounded-lg p-1.5 transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>

              <AnimatePresence>
                {actionsMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setActionsMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <motion.div
                      role="menu"
                      aria-label="Aksi pesan lainnya"
                      initial={{ opacity: 0, y: 4, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute bottom-8 left-0 z-30 w-48 origin-bottom-left rounded-xl border border-border-subtle bg-bg-card-dark p-1 shadow-2xl"
                    >
                      {onOpenInPreview && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActionsMenuOpen(false);
                            onOpenInPreview(message);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                        >
                          <PanelRightOpen className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                          <span>Lihat di pratinjau</span>
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          toggleSpeak();
                          setActionsMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                      >
                        {isSpeaking ? (
                          <VolumeX className="h-3.5 w-3.5 shrink-0 text-accent-coral" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                        )}
                        <span>{isSpeaking ? "Hentikan suara" : "Dengarkan"}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleSaveToArtifact();
                          setActionsMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                      >
                        {savedArtifact ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                        )}
                        <span>{savedArtifact ? "Tersimpan ke Artefak" : "Simpan ke Artefak"}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleExportMarkdown();
                          setActionsMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                        <span>Unduh Markdown (.md)</span>
                      </button>

                      {onRegenerate && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActionsMenuOpen(false);
                            onRegenerate();
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0 text-text-secondary" />
                          <span>Buat ulang jawaban</span>
                        </button>
                      )}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Tombol Lanjutkan & saran lanjutan tipis khusus pesan AI terakhir */}
        {isLastAssistant && !isStreaming && onQuickFollowUp && message.content && (() => {
          const { items, looksTruncated } = buildFollowUps(
            message.content,
            promptContext
          );
          if (!looksTruncated && items.length === 0) return null;
          return (
            <div className="print:hidden mt-2 flex flex-wrap items-center gap-1.5">
              {looksTruncated && (
                <button
                  type="button"
                  onClick={() =>
                    onQuickFollowUp(
                      "Lanjutkan jawabanmu tepat dari kalimat terakhir tanpa mengulang."
                    )
                  }
                  className="rounded-full border border-accent-coral/35 bg-accent-coral/10 px-2.5 py-1 text-[11px] font-medium text-accent-coral transition-colors hover:bg-accent-coral/20 cursor-pointer"
                >
                  Lanjutkan jawaban
                </button>
              )}
              {items.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onQuickFollowUp(suggestion)}
                  className="rounded-full border border-border-subtle/80 bg-transparent px-2.5 py-1 text-[11px] text-text-muted transition-colors hover:border-border-strong hover:bg-bg-elevated/40 hover:text-text-secondary cursor-pointer"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          );
        })()}
      </div>
    </motion.div>
  );
}
