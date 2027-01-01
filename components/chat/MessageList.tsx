"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowDown, RotateCcw } from "lucide-react";
import { ChatMessage, MessageBubble } from "@/components/chat/MessageBubble";
import { cn } from "@/lib/utils";
import type { ChatAttachment } from "@/components/chat/ChatInput";

interface MessageListProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  isLoadingChat?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  onRegenerate?: () => void;
  onFeedback?: (id: string, value: "up" | "down") => void;
  onPreviewAttachment?: (attachment: ChatAttachment) => void;
  onEditMessage?: (id: string, nextContent: string) => void;
  onOpenInPreview?: (message: ChatMessage) => void;
  onQuickFollowUp?: (prompt: string) => void;
}

/**
 * Daftar pesan scrollable untuk percakapan aktif dengan auto-scroll ke bawah
 * dan banner error ramah lengkap dengan tombol Coba lagi.
 */
interface MessageTurn {
  user: ChatMessage;
  assistant?: ChatMessage;
  index: number;
}

export function MessageList({
  messages,
  isStreaming,
  isLoadingChat = false,
  errorMessage,
  onRetry,
  onRegenerate,
  onFeedback,
  onPreviewAttachment,
  onEditMessage,
  onOpenInPreview,
  onQuickFollowUp,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const prevCountRef = useRef(messages.length);
  const [activeTurn, setActiveTurn] = useState(0);
  const [hoveredTurn, setHoveredTurn] = useState<number | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const turns = useMemo<MessageTurn[]>(() => {
    const grouped: MessageTurn[] = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (msg.role === "user") {
        const nextMsg = messages[i + 1];
        grouped.push({
          user: msg,
          assistant: nextMsg?.role === "assistant" ? nextMsg : undefined,
          index: grouped.length,
        });
      }
    }
    return grouped;
  }, [messages]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 120;
    setShowScrollButton(distanceFromBottom > 180);

    // Deteksi turn yang sedang terlihat untuk menyorot dot aktif
    const markers = el.querySelectorAll<HTMLElement>("[data-turn-index]");
    const containerTop = el.getBoundingClientRect().top + 140;
    let current = 0;
    markers.forEach((node) => {
      if (node.getBoundingClientRect().top <= containerTop) {
        current = Number(node.dataset.turnIndex ?? 0);
      }
    });
    setActiveTurn(current);
  };

  const scrollToTurn = (index: number) => {
    const el = containerRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`[data-turn-index="${index}"]`);
    if (!target) return;
    stickToBottomRef.current = false;
    const containerRect = el.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const nextTop = el.scrollTop + (targetRect.top - containerRect.top) - 16;
    el.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
    setActiveTurn(index);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isNewMessage = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;

    if (isNewMessage) {
      stickToBottomRef.current = true;
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      return;
    }

    if (!stickToBottomRef.current) return;

    if (isStreaming) {
      // Selama streaming, gunakan scrollTop langsung per frame agar tidak patah-patah
      // akibat animasi scroll yang ter-reset tiap chunk SSE.
      const frame = window.requestAnimationFrame(() => {
        const target = el.scrollHeight - el.clientHeight;
        const delta = target - el.scrollTop;
        if (delta > 1) {
          el.scrollTop = delta > 240 ? target : el.scrollTop + delta * 0.35;
        }
      });
      return () => window.cancelAnimationFrame(frame);
    }

    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isStreaming, errorMessage]);

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (!el) return;
    stickToBottomRef.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setShowScrollButton(false);
  };

  if (isLoadingChat) {
    return (
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-6" aria-busy="true" aria-label="Memuat percakapan">
        <div className="mx-auto flex w-full max-w-[920px] flex-col gap-6">
          <div className="flex justify-end">
            <div className="h-10 w-52 animate-pulse rounded-3xl bg-bg-elevated/70" />
          </div>
          <div className="flex items-start gap-3.5">
            <div className="mt-1 h-6 w-6 shrink-0 animate-pulse rounded-full bg-bg-elevated/70" />
            <div className="flex-1 space-y-2.5">
              <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-bg-elevated/60" />
              <div className="h-3.5 w-full animate-pulse rounded-full bg-bg-elevated/50" />
              <div className="h-3.5 w-2/3 animate-pulse rounded-full bg-bg-elevated/40" />
            </div>
          </div>
          <div className="flex justify-end">
            <div className="h-10 w-40 animate-pulse rounded-3xl bg-bg-elevated/60" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1">
      {/* Vertical dot navigator di sisi kiri dalam panel chat */}
      {turns.length > 0 && (
        <nav
          aria-label="Navigasi pesan"
          className="print:hidden relative z-20 hidden w-8 shrink-0 flex-col items-center justify-center gap-1.5 pl-2 xl:flex"
        >
          {turns.slice(-28).map((turn) => {
            const isCurrent = turn.index === activeTurn;
            const isHovered = hoveredTurn === turn.index;
            const promptText = turn.user.content?.trim() || "(Lampiran berkas)";
            const replyText = turn.assistant?.content
              ?.replace(/[#*`>_~]/g, "")
              .trim();

            return (
              <div
                key={turn.user.id}
                className="relative flex items-center justify-center"
                onMouseEnter={() => setHoveredTurn(turn.index)}
                onMouseLeave={() => setHoveredTurn(null)}
              >
                <button
                  type="button"
                  onClick={() => scrollToTurn(turn.index)}
                  aria-label={`Lompat ke pesan ${turn.index + 1}`}
                  className="flex h-3 w-4 items-center justify-center cursor-pointer"
                >
                  <span
                    className={cn(
                      "block rounded-full transition-all duration-200",
                      isCurrent || isHovered
                        ? "h-1.5 w-1.5 bg-accent-coral"
                        : "h-1 w-1 bg-text-muted/40 hover:bg-text-secondary"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {isHovered && (
                    <motion.div
                      initial={{ opacity: 0, x: -6, scale: 0.97 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -4, scale: 0.97 }}
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute left-6 top-1/2 z-30 w-72 -translate-y-1/2 rounded-2xl border border-border-subtle bg-bg-card-dark/95 p-3.5 text-left shadow-2xl backdrop-blur-md"
                    >
                      <p className="line-clamp-2 text-xs font-semibold leading-snug text-text-primary">
                        {promptText}
                      </p>
                      {replyText && (
                        <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-text-secondary">
                          {replyText}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between text-[10px] text-text-muted">
                        <span className="tabular-nums">
                          {turn.index + 1} dari {turns.length}
                        </span>
                        <span>Klik untuk lompat</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>
      )}

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-5 sm:px-8"
      >
        <div className="mx-auto flex w-full max-w-[920px] flex-col gap-5 pb-4">
          {messages.map((msg, index) => {
            const isLastAssistant = msg.id === lastAssistantId;
            const previousUser =
              msg.role === "assistant"
                ? [...messages.slice(0, index)]
                    .reverse()
                    .find((m) => m.role === "user")
                : undefined;
            const turnIdx =
              msg.role === "user"
                ? turns.findIndex((t) => t.user.id === msg.id)
                : -1;
            return (
              <div
                key={msg.id}
                data-turn-index={turnIdx >= 0 ? turnIdx : undefined}
                className="scroll-mt-4"
              >
                <MessageBubble
                  message={msg}
                  promptContext={previousUser}
                  isStreaming={isStreaming && isLastAssistant}
                  isLastAssistant={isLastAssistant}
                  onRegenerate={isLastAssistant ? onRegenerate : undefined}
                  onFeedback={onFeedback}
                  onPreviewAttachment={onPreviewAttachment}
                  onEditMessage={onEditMessage}
                  onOpenInPreview={onOpenInPreview}
                  onQuickFollowUp={onQuickFollowUp}
                />
              </div>
            );
          })}

          {errorMessage && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-300">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{errorMessage}</span>
              </div>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-red-400/30 bg-red-500/20 px-3 py-1.5 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/30 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Coba lagi</span>
                </button>
              )}
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Tombol mengambang "Ke bawah" saat pengguna scroll ke atas */}
      <AnimatePresence>
        {showScrollButton && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={scrollToBottom}
            aria-label="Kembali ke pesan terbaru"
            title="Ke bawah"
            className="print:hidden absolute bottom-3 left-1/2 z-20 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-border-subtle bg-bg-surface/95 text-text-primary shadow-lg backdrop-blur-sm transition-colors hover:border-border-strong hover:bg-bg-elevated cursor-pointer"
          >
            <ArrowDown className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
