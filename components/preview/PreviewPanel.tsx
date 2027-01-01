"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Download,
  File as FileIcon,
  FileImage,
  FileText,
  FileType,
  PanelRightClose,
  X,
} from "lucide-react";
import { usePreview } from "@/components/preview/preview-context";
import type { PreviewFile } from "@/components/preview/preview-context";
import {
  DocxViewer,
  ImageViewer,
  PdfViewer,
  PreviewError,
  PreviewFallback,
  TextViewer,
} from "@/components/preview/PreviewViewers";
import type { ViewerProps } from "@/components/preview/PreviewViewers";
import { useVisiblePage } from "@/components/preview/use-visible-page";
import { previewKindLabel } from "@/lib/preview-kind";
import { cn } from "@/lib/utils";

const ZOOM_OPTIONS = [50, 75, 100, 125, 150, 200];
const PAGE_SELECTOR = "[data-preview-page]";

function kindIcon(file: PreviewFile) {
  const className = "h-3.5 w-3.5 shrink-0";
  switch (file.kind) {
    case "image":
      return <FileImage className={cn(className, "text-sky-300")} />;
    case "pdf":
      return <FileText className={cn(className, "text-red-300")} />;
    case "docx":
      return <FileType className={cn(className, "text-blue-300")} />;
    case "text":
      return <FileText className={cn(className, "text-emerald-300")} />;
    default:
      return <FileIcon className={cn(className, "text-text-muted")} />;
  }
}

function downloadFile(file: PreviewFile) {
  let href = file.url;
  if (!href && file.text !== undefined) {
    const blob = new Blob([file.text], { type: "text/plain;charset=utf-8" });
    href = URL.createObjectURL(blob);
  }
  if (!href) return;
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  if (!file.url) URL.revokeObjectURL(href);
}

function ZoomMenu({
  zoom,
  onChange,
}: {
  zoom: number;
  onChange: (zoom: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Zoom ${zoom}%`}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
      >
        <span className="tabular-nums">{zoom}%</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.ul
              role="listbox"
              aria-label="Pilih zoom"
              initial={{ opacity: 0, y: -4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-9 z-40 w-28 origin-top-right rounded-xl border border-border-subtle bg-bg-card-dark p-1 shadow-2xl"
            >
              {ZOOM_OPTIONS.map((option) => (
                <li key={option}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={option === zoom}
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                      option === zoom
                        ? "bg-bg-elevated text-text-primary"
                        : "text-text-secondary hover:bg-bg-elevated/60 hover:text-text-primary"
                    )}
                  >
                    <span className="tabular-nums">{option}%</span>
                  </button>
                </li>
              ))}
            </motion.ul>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function ViewerSwitch({ file, zoom }: { file: PreviewFile; zoom: number }) {
  const [pages, setPages] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handlePages = useCallback((count: number) => setPages(count), []);
  const handleError = useCallback((message: string | null) => setError(message), []);

  // Reset state ketika berkas aktif berganti.
  const [trackedId, setTrackedId] = useState(file.id);
  if (trackedId !== file.id) {
    setTrackedId(file.id);
    setPages(0);
    setError(null);
  }

  const scrollRef = useRef<HTMLDivElement>(null);
  const visiblePage = useVisiblePage(scrollRef, PAGE_SELECTOR, file.id);
  const currentPage = pages > 0 ? Math.min(visiblePage + 1, pages) : 0;

  const viewerProps: ViewerProps = {
    file,
    zoom,
    onPages: handlePages,
    onError: handleError,
  };

  let content: React.ReactNode;
  if (error) {
    content = <PreviewError message={error} />;
  } else if (file.kind === "image") {
    content = <ImageViewer {...viewerProps} />;
  } else if (file.kind === "pdf") {
    content = <PdfViewer {...viewerProps} />;
  } else if (file.kind === "docx") {
    content = <DocxViewer {...viewerProps} />;
  } else if (file.kind === "text") {
    content = <TextViewer {...viewerProps} />;
  } else {
    content = (
      <PreviewFallback message="Pratinjau tidak tersedia untuk tipe berkas ini. Unduh untuk membukanya di perangkat Anda." />
    );
  }

  return (
    <>
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-auto bg-bg-chat lg:rounded-b-2xl"
      >
        <div key={file.id} className="min-h-full">
          {content}
        </div>
      </div>

      {pages > 0 && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-10 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur">
          Halaman {currentPage || 1} / {pages}
        </div>
      )}
    </>
  );
}

/**
 * Panel pratinjau geser di sisi kanan workspace.
 * Menampilkan beberapa tab berkas (gambar, PDF, DOCX, teks), kontrol zoom,
 * unduh, dan lebar panel yang bisa diatur pengguna lewat drag handle.
 */
export function PreviewPanel() {
  const { files, active, activeId, setActive, closePreview, closeAll, panelWidth, panelDragging, panelHandleProps } =
    usePreview();

  const [zoom, setZoom] = useState(100);
  const activeFile = active;

  // Reset zoom saat berkas aktif berubah.
  const [trackedId, setTrackedId] = useState<string | null>(activeFile?.id ?? null);
  if (trackedId !== (activeFile?.id ?? null)) {
    setTrackedId(activeFile?.id ?? null);
    setZoom(100);
  }

  const isOpen = files.length > 0 && activeFile !== null;

  // Escape untuk menutup panel.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeAll();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeAll]);

  const tabs = useMemo(() => files, [files]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && activeFile && (
        <motion.aside
          key="preview-panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: panelWidth, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={panelDragging ? { duration: 0 } : { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          className="preview-panel relative z-20 flex h-full shrink-0 border-l border-border-subtle bg-bg-main max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:w-full! max-lg:max-w-[100vw] max-lg:overflow-hidden lg:relative lg:max-w-[min(52vw,calc(100vw-400px))] lg:border-l-0 lg:bg-transparent lg:py-2 lg:pr-2"
          aria-label="Panel pratinjau berkas"
        >
          <div className="flex h-full w-full min-w-0 flex-1 flex-col overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle/80 lg:bg-bg-chat">
            {/* Baris Tab */}
            <div className="flex items-center gap-1 border-b border-border-subtle bg-bg-surface/40 px-2 pt-2 lg:bg-transparent">
              <div
                role="tablist"
                aria-label="Berkas yang dibuka"
                className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
              >
                {tabs.map((file) => {
                  const isActive = file.id === activeId;
                  return (
                    <div
                      key={file.id}
                      className={cn(
                        "group flex max-w-[220px] shrink-0 items-center gap-1.5 rounded-t-xl border border-b-0 px-2.5 py-2 text-xs transition-colors",
                        isActive
                          ? "border-border-subtle bg-bg-chat text-text-primary"
                          : "border-transparent text-text-secondary hover:bg-bg-elevated/50 hover:text-text-primary"
                      )}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        title={file.name}
                        onClick={() => setActive(file.id)}
                        className="flex min-w-0 items-center gap-1.5 cursor-pointer"
                      >
                        {kindIcon(file)}
                        <span className="truncate font-medium">{file.name}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Tutup ${file.name}`}
                        onClick={() => closePreview(file.id)}
                        className="rounded p-0.5 text-text-muted opacity-0 transition-opacity hover:bg-bg-elevated hover:text-text-primary group-hover:opacity-100 group-focus-within:opacity-100 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={closeAll}
                aria-label="Tutup semua pratinjau"
                title="Tutup panel pratinjau"
                className="mb-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
              >
                <PanelRightClose className="h-4 w-4" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-2">
              <span className="truncate text-xs font-medium text-text-secondary">
                {previewKindLabel(activeFile.kind)}
              </span>
              <div className="flex items-center gap-1">
                <ZoomMenu zoom={zoom} onChange={setZoom} />
                <button
                  type="button"
                  onClick={() => downloadFile(activeFile)}
                  disabled={!activeFile.url && activeFile.text === undefined}
                  aria-label={`Unduh ${activeFile.name}`}
                  title="Unduh"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Konten */}
            <div className="relative flex min-h-0 flex-1 flex-col">
              <ViewerSwitch key={activeFile.id} file={activeFile} zoom={zoom} />
            </div>
          </div>

          {/* Drag handle (kiri panel) */}
          <div
            {...panelHandleProps}
            aria-label="Atur lebar panel pratinjau"
            title="Tarik untuk mengubah lebar panel · klik dua kali untuk reset"
            className={cn(
              "group/resize absolute inset-y-0 -left-1.5 z-30 flex w-3 items-center justify-center cursor-col-resize touch-none max-lg:hidden",
              "before:absolute before:inset-y-0 before:left-1/2 before:w-0.5 before:-translate-x-1/2 before:bg-transparent before:transition-colors",
              "hover:before:bg-accent-coral/80 focus-visible:before:bg-accent-coral",
              panelDragging && "before:bg-accent-coral"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-10 w-1 rounded-full bg-border-strong/70 opacity-60 transition-all",
                "group-hover/resize:bg-accent-coral group-hover/resize:opacity-100",
                panelDragging && "bg-accent-coral opacity-100"
              )}
            />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
