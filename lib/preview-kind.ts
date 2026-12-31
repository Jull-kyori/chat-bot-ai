export type PreviewKind = "image" | "pdf" | "docx" | "text" | "other";

const IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "bmp",
  "avif",
  "ico",
]);

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "markdown",
  "csv",
  "json",
  "js",
  "jsx",
  "ts",
  "tsx",
  "py",
  "html",
  "htm",
  "css",
  "xml",
  "yml",
  "yaml",
  "log",
  "sql",
  "java",
  "c",
  "cpp",
  "go",
  "rs",
  "php",
  "sh",
]);

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function fileExtension(name: string): string {
  const index = name.lastIndexOf(".");
  return index === -1 ? "" : name.slice(index + 1).toLowerCase();
}

export function detectPreviewKind(name: string, mime = ""): PreviewKind {
  const extension = fileExtension(name);
  const type = mime.toLowerCase();

  if (type.startsWith("image/") || IMAGE_EXTENSIONS.has(extension)) {
    return "image";
  }
  if (type === "application/pdf" || extension === "pdf") {
    return "pdf";
  }
  if (type === DOCX_MIME || extension === "docx") {
    return "docx";
  }
  if (type.startsWith("text/") || TEXT_EXTENSIONS.has(extension)) {
    return "text";
  }
  return "other";
}

export function previewKindLabel(kind: PreviewKind): string {
  switch (kind) {
    case "image":
      return "Gambar";
    case "pdf":
      return "PDF";
    case "docx":
      return "Word";
    case "text":
      return "Teks";
    default:
      return "Berkas";
  }
}

export function isMarkdownFile(name: string, mime = ""): boolean {
  const extension = fileExtension(name);
  return (
    extension === "md" ||
    extension === "markdown" ||
    mime.toLowerCase().includes("markdown")
  );
}

export const ATTACHMENT_ACCEPT =
  "image/*,application/pdf,.pdf,.docx,.txt,.md,.csv,.json";

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export const SUPPORTED_ATTACHMENT_MESSAGE =
  "Lampiran yang didukung: gambar, PDF, DOCX, TXT, MD, CSV, JSON (maks. 5 MB).";
