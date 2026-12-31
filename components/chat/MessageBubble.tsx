"use client";

import { Children, isValidElement, ReactNode, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  File as FileIcon,
  FileText,
  FileType,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";
import { detectPreviewKind } from "@/lib/preview-kind";
import type { ChatAttachment } from "@/components/chat/ChatInput";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  thinkingSeconds?: number;
  attachments?: ChatAttachment[];
  feedback?: "up" | "down" | null;
}

const THINKING_PHRASES_DEFAULT = [
  "Sedang memahami pertanyaanmu…",
  "Menyusun ide dan konteks…",
  "Merangkai jawaban yang pas…",
  "Hampir siap…",
];

const THINKING_PHRASES_DEEP = [
  "Sedang berpikir…",
  "Menimbang beberapa sudut pandang…",
  "Menyusun langkah terbaik…",
  "Merapikan jawaban…",
];

function ThinkingIndicator({
  thinking,
  thinkingSeconds,
  isThinking,
  hasContent,
}: {
  thinking?: string;
  thinkingSeconds?: number;
  isThinking: boolean;
  hasContent: boolean;
}) {
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const phrases = thinking ? THINKING_PHRASES_DEEP : THINKING_PHRASES_DEFAULT;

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
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onFeedback?: (id: string, value: "up" | "down") => void;
  onPreviewAttachment?: (attachment: ChatAttachment) => void;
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
  isStreaming = false,
  onRegenerate,
  onFeedback,
  onPreviewAttachment,
}: MessageBubbleProps) {
  const [copiedMsg, setCopiedMsg] = useState(false);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      // Abaikan
    }
  };

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="flex w-full flex-col items-end gap-2"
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

        {message.content && (
          <div className="user-bubble max-w-[85%] sm:max-w-[75%] rounded-3xl bg-bg-elevated px-4 py-2.5 text-sm sm:text-[15px] leading-relaxed text-text-primary shadow-sm">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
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
        <BrandLogo showText={false} iconSize={22} animated={isStreaming} />
      </div>

      <div className="min-w-0 flex-1">
        <ThinkingIndicator
          thinking={message.thinking}
          thinkingSeconds={message.thinkingSeconds}
          isThinking={isStreaming && !message.content}
          hasContent={Boolean(message.content)}
        />

        {(message.content || !isStreaming) && (
        <div className="namabot-prose text-sm sm:text-[15px] leading-relaxed text-text-primary">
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

        {/* Tombol aksi di bawah pesan AI */}
        {!isStreaming && message.content && (
          <div className="msg-actions mt-3 flex items-center gap-1 text-text-secondary">
            <button
              type="button"
              onClick={handleCopyMessage}
              title="Salin jawaban"
              aria-label="Salin jawaban"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
            >
              {copiedMsg ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedMsg ? "Disalin" : "Salin"}</span>
            </button>

            {onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                title="Buat ulang jawaban"
                aria-label="Buat ulang jawaban"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Buat ulang</span>
              </button>
            )}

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
          </div>
        )}
      </div>
    </motion.div>
  );
}
