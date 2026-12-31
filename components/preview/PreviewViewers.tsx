"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, FileQuestion } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { isMarkdownFile } from "@/lib/preview-kind";
import type { PreviewFile } from "@/components/preview/preview-context";

export interface ViewerProps {
  file: PreviewFile;
  /** Persentase zoom (100 = ukuran asli). */
  zoom: number;
  onPages: (count: number) => void;
  onError: (message: string | null) => void;
}

async function readSource(file: PreviewFile): Promise<Uint8Array> {
  if (file.text !== undefined) {
    return new TextEncoder().encode(file.text);
  }
  if (!file.url) throw new Error("Berkas tidak memiliki sumber.");
  const response = await fetch(file.url);
  if (!response.ok) throw new Error("Gagal membaca berkas.");
  return new Uint8Array(await response.arrayBuffer());
}

/* ------------------------------- Gambar ------------------------------- */

export function ImageViewer({ file, zoom, onPages, onError }: ViewerProps) {
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    onPages(1);
  }, [file.id, onPages]);

  if (!file.url) {
    return <PreviewFallback message="Gambar tidak memiliki sumber." />;
  }

  return (
    <div className="flex min-h-full items-start justify-center p-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={file.url}
        alt={file.name}
        onLoad={(event) => {
          const img = event.currentTarget;
          setNatural({ width: img.naturalWidth, height: img.naturalHeight });
        }}
        onError={() => onError("Gambar gagal dimuat.")}
        style={
          natural
            ? {
                width: `${(natural.width * zoom) / 100}px`,
                height: "auto",
                maxWidth: "none",
              }
            : undefined
        }
        className="rounded-lg bg-white shadow-2xl shadow-black/40"
      />
    </div>
  );
}

/* -------------------------------- PDF --------------------------------- */

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

async function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).toString();
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

function PdfPageCanvas({
  page,
  zoom,
}: {
  page: import("pdfjs-dist").PDFPageProxy;
  zoom: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const viewport = page.getViewport({ scale: zoom / 100 });
    setSize({ width: viewport.width, height: viewport.height });

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
    canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    const renderTask = page.render({
      canvas,
      viewport,
      transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
    });

    renderTask.promise.catch(() => {
      // Render dibatalkan (zoom berubah / unmount) — abaikan.
    });

    return () => {
      renderTask.cancel();
    };
  }, [page, zoom]);

  return (
    <canvas
      ref={canvasRef}
      data-preview-page
      style={size ? { width: size.width, height: size.height } : undefined}
      className="rounded-sm bg-white shadow-2xl shadow-black/40"
    />
  );
}

export function PdfViewer({ file, zoom, onPages, onError }: ViewerProps) {
  const [pages, setPages] = useState<import("pdfjs-dist").PDFPageProxy[]>([]);

  useEffect(() => {
    let cancelled = false;
    let doc: import("pdfjs-dist").PDFDocumentProxy | null = null;

    async function load() {
      try {
        const pdfjs = await loadPdfjs();
        const data = await readSource(file);
        doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;
        const list: import("pdfjs-dist").PDFPageProxy[] = [];
        for (let number = 1; number <= doc.numPages; number += 1) {
          list.push(await doc.getPage(number));
        }
        if (cancelled) return;
        setPages(list);
        onPages(list.length);
      } catch {
        if (!cancelled) onError("PDF gagal dibuka. Berkas mungkin rusak atau tidak didukung.");
      }
    }

    void load();
    return () => {
      cancelled = true;
      void doc?.loadingTask.destroy();
    };
  }, [file, onPages, onError]);

  return (
    <div className="flex min-h-full flex-col items-center gap-5 p-6">
      {pages.map((page, index) => (
        <PdfPageCanvas key={index} page={page} zoom={zoom} />
      ))}
    </div>
  );
}

/* -------------------------------- DOCX -------------------------------- */

let docxPromise: Promise<typeof import("docx-preview")> | null = null;

async function loadDocx() {
  if (!docxPromise) {
    docxPromise = import("docx-preview");
  }
  return docxPromise;
}

export function DocxViewer({ file, zoom, onPages, onError }: ViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const styleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    async function render() {
      try {
        const { renderAsync } = await loadDocx();
        const data = await readSource(file);
        if (cancelled || !host) return;
        host.innerHTML = "";
        await renderAsync(data, host, styleRef.current ?? undefined, {
          className: "namabot-docx",
          inWrapper: true,
          breakPages: true,
          ignoreWidth: false,
          ignoreHeight: false,
          ignoreFonts: false,
          useBase64URL: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true,
        });
        if (cancelled) return;
        const sections = host.querySelectorAll("section.namabot-docx");
        sections.forEach((section) => section.setAttribute("data-preview-page", ""));
        onPages(Math.max(1, sections.length));
      } catch {
        if (!cancelled) {
          onError("Dokumen Word gagal ditampilkan. Pastikan formatnya .docx.");
        }
      }
    }

    void render();
    return () => {
      cancelled = true;
    };
  }, [file, onPages, onError]);

  return (
    <div className="min-h-full p-6">
      <div ref={styleRef} />
      <div
        ref={hostRef}
        className="namabot-docx-host mx-auto"
        style={{ zoom: zoom / 100 }}
      />
    </div>
  );
}

/* -------------------------------- Teks -------------------------------- */

export function TextViewer({ file, zoom, onPages, onError }: ViewerProps) {
  const [text, setText] = useState<string | null>(file.text ?? null);

  useEffect(() => {
    if (file.text !== undefined) return;
    let cancelled = false;
    async function load() {
      try {
        const bytes = await readSource(file);
        if (cancelled) return;
        setText(new TextDecoder("utf-8").decode(bytes));
      } catch {
        if (!cancelled) onError("Teks gagal dimuat.");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [file, onError]);

  useEffect(() => {
    onPages(1);
  }, [file.id, onPages]);

  const markdown = isMarkdownFile(file.name, file.mime);

  if (text === null) {
    return <div className="p-6 text-sm text-text-muted">Memuat teks…</div>;
  }

  return (
    <div
      className="min-h-full p-6"
      style={{ zoom: zoom / 100 }}
    >
      <article className="mx-auto max-w-[820px] rounded-2xl border border-border-subtle bg-bg-surface p-6 sm:p-8 shadow-xl shadow-black/20">
        {markdown ? (
          <div className="namabot-prose text-sm leading-relaxed text-text-primary">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        ) : (
          <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-text-primary">
            {text}
          </pre>
        )}
      </article>
    </div>
  );
}

/* ----------------------------- Fallback ------------------------------- */

export function PreviewFallback({ message }: { message: string }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border-subtle bg-bg-surface text-text-secondary">
        <FileQuestion className="h-6 w-6" />
      </span>
      <p className="max-w-xs text-sm text-text-secondary">{message}</p>
    </div>
  );
}

export function PreviewError({ message }: { message: string }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-400/10 text-amber-300">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="max-w-sm text-sm text-amber-200">{message}</p>
    </div>
  );
}
