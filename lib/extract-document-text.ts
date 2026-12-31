import { detectPreviewKind } from "@/lib/preview-kind";

const MAX_EXTRACTED_CHARS = 24_000;
const MAX_PDF_PAGES = 40;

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

function truncateText(text: string, maxChars = MAX_EXTRACTED_CHARS): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars)}\n\n[...isi berkas dipotong karena terlalu panjang]`;
}

/**
 * Ekstrak teks dari PDF di sisi klien memakai pdfjs-dist (worker Turbopack).
 * Aman untuk deploy Vercel karena tidak menjalankan pdfjs di Node serverless.
 */
async function extractPdfText(dataUrl: string): Promise<string> {
  const response = await fetch(dataUrl);
  if (!response.ok) return "";
  const data = new Uint8Array(await response.arrayBuffer());

  const pdfjs = await loadPdfjs();
  const loadingTask = pdfjs.getDocument({ data });
  const doc = await loadingTask.promise;

  try {
    const pageLimit = Math.min(doc.numPages, MAX_PDF_PAGES);
    const parts: string[] = [];
    let totalLength = 0;

    for (let pageNum = 1; pageNum <= pageLimit; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/[ \t]+/g, " ")
        .trim();

      if (pageText) {
        const block = `[Halaman ${pageNum}]\n${pageText}`;
        parts.push(block);
        totalLength += block.length;
        if (totalLength >= MAX_EXTRACTED_CHARS) break;
      }
    }

    if (doc.numPages > MAX_PDF_PAGES) {
      parts.push(
        `[...hanya ${MAX_PDF_PAGES} dari ${doc.numPages} halaman yang dibaca]`
      );
    }

    return truncateText(parts.join("\n\n"));
  } finally {
    await loadingTask.destroy();
  }
}

async function extractPlainText(dataUrl: string): Promise<string> {
  const response = await fetch(dataUrl);
  if (!response.ok) return "";
  const text = await response.text();
  return truncateText(text);
}

/**
 * Ekstrak teks untuk lampiran PDF / teks di sisi klien sebelum dikirim ke /api/chat.
 * DOCX dan teks juga memiliki fallback ekstraksi server di lib/server-document-text.ts.
 */
export async function extractClientDocumentText(attachment: {
  name: string;
  type: string;
  data: string;
  extractedText?: string;
}): Promise<string | undefined> {
  if (attachment.extractedText?.trim()) {
    return truncateText(attachment.extractedText);
  }
  const kind = detectPreviewKind(attachment.name, attachment.type);
  try {
    if (kind === "pdf") {
      const text = await extractPdfText(attachment.data);
      return text || undefined;
    }
    if (kind === "text") {
      const text = await extractPlainText(attachment.data);
      return text || undefined;
    }
  } catch {
    return undefined;
  }
  return undefined;
}
