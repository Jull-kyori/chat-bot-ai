import { inflateRawSync } from "node:zlib";
import { detectPreviewKind } from "@/lib/preview-kind";

const MAX_EXTRACTED_CHARS = 24_000;
const DATA_URL_BASE64_REGEX = /^data:[^;]*;base64,(.+)$/i;

function truncateText(text: string, maxChars = MAX_EXTRACTED_CHARS): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars)}\n\n[...isi berkas dipotong karena terlalu panjang]`;
}

function decodeDataUrl(dataUrl: string): Buffer | null {
  const match = DATA_URL_BASE64_REGEX.exec(dataUrl.trim());
  if (!match) return null;
  try {
    return Buffer.from(match[1], "base64");
  } catch {
    return null;
  }
}

/**
 * Baca satu entry dari arsip ZIP berdasarkan nama file (mis. "word/document.xml")
 * tanpa dependency tambahan agar ringan di serverless Vercel.
 */
function readZipEntry(zip: Buffer, targetName: string): Buffer | null {
  // Cari End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, zip.length - 65557);
  for (let i = zip.length - 22; i >= minOffset; i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return null;

  const centralDirSize = zip.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = zip.readUInt32LE(eocdOffset + 16);
  const end = centralDirOffset + centralDirSize;

  let offset = centralDirOffset;
  while (offset + 46 <= end && offset + 46 <= zip.length) {
    if (zip.readUInt32LE(offset) !== 0x02014b50) break;

    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const nameLen = zip.readUInt16LE(offset + 28);
    const extraLen = zip.readUInt16LE(offset + 30);
    const commentLen = zip.readUInt16LE(offset + 32);
    const localHeaderOffset = zip.readUInt32LE(offset + 42);

    const name = zip.toString("utf8", offset + 46, offset + 46 + nameLen);
    if (name === targetName) {
      if (localHeaderOffset + 30 > zip.length) return null;
      if (zip.readUInt32LE(localHeaderOffset) !== 0x04034b50) return null;

      const localNameLen = zip.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = zip.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > zip.length) return null;

      const slice = zip.subarray(dataStart, dataEnd);
      if (method === 0) return slice;
      if (method === 8) return inflateRawSync(slice);
      return null;
    }

    offset += 46 + nameLen + extraLen + commentLen;
  }

  return null;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10))
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function extractDocxText(buffer: Buffer): string {
  const xmlBuffer = readZipEntry(buffer, "word/document.xml");
  if (!xmlBuffer) return "";

  const xml = xmlBuffer.toString("utf8");
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/>/g, "\t")
    .replace(/<w:(?:br|cr)\b[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<\/w:tc>/g, " | ");

  const text = decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, ""))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n");

  return truncateText(text);
}

/**
 * Fallback ekstraksi isi dokumen di sisi server (DOCX dan teks/MD/CSV/JSON).
 */
export function extractServerAttachmentText(attachment: {
  name?: string;
  type?: string;
  data: string;
}): string | undefined {
  const kind = detectPreviewKind(attachment.name ?? "", attachment.type ?? "");
  if (kind !== "docx" && kind !== "text") return undefined;

  const buffer = decodeDataUrl(attachment.data);
  if (!buffer) return undefined;

  try {
    if (kind === "docx") {
      const text = extractDocxText(buffer);
      return text || undefined;
    }
    const text = truncateText(buffer.toString("utf8"));
    return text || undefined;
  } catch {
    return undefined;
  }
}
