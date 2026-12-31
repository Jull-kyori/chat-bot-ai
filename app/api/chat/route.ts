import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AI_MODELS, resolveReasoningEffort } from "@/lib/models";

interface IncomingAttachment {
  name?: string;
  type?: string;
  data: string;
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
  attachments?: IncomingAttachment[];
}

interface ChatRequestBody {
  messages?: IncomingMessage[];
  modelId?: string;
  mode?: "chat" | "cowork";
  reasoning?: boolean;
}

type UpstreamContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    >;

const MAX_HISTORY_MESSAGES = 20;
const MAX_OUTPUT_TOKENS = 2048;
const MAX_OUTPUT_TOKENS_REASONING = 4096;
const DEFAULT_BASE_URL = "https://token.sensenova.ai/v1";
const IMAGE_DATA_URL_REGEX = /^data:image\/(?:png|jpe?g|webp|gif);base64,.+/i;

const IDENTITY_RULE =
  "Nama Anda VerapritygurlAI. Jika ditanya siapa Anda, model apa yang menjalankan Anda, atau dibuat oleh siapa, perkenalkan diri sebagai asisten VerapritygurlAI dan jangan menyebut nama model atau penyedia lain.";

const SYSTEM_PROMPTS: Record<"chat" | "cowork", string> = {
  chat: `Anda adalah VerapritygurlAI, asisten AI berbahasa Indonesia yang ramah, ringkas, dan akurat. Jawab langsung ke inti pertanyaan pengguna. ${IDENTITY_RULE}`,
  cowork: `Anda adalah rekan kerja VerapritygurlAI berbahasa Indonesia. Bantu pengguna menyelesaikan pekerjaan secara kolaboratif, ajukan klarifikasi bila perlu, dan berikan hasil terstruktur yang siap dipakai. ${IDENTITY_RULE}`,
};

function toUpstreamContent(message: IncomingMessage): UpstreamContent {
  const rawText = message.content?.trim() ?? "";
  const attachments = message.attachments ?? [];
  const images = attachments
    .map((attachment) => attachment?.data)
    .filter((data): data is string => typeof data === "string" && IMAGE_DATA_URL_REGEX.test(data));

  // Berkas non-gambar (PDF/DOCX/TXT dll) belum dikirim ke model; beri tahu nama berkasnya saja.
  const documentNames = attachments
    .filter((attachment) => typeof attachment?.data === "string" && !IMAGE_DATA_URL_REGEX.test(attachment.data))
    .map((attachment) => attachment.name || "berkas");
  const text = [rawText, documentNames.length ? `(Lampiran pengguna: ${documentNames.join(", ")})` : ""]
    .filter(Boolean)
    .join("\n");

  if (images.length === 0) {
    return text;
  }

  return [
    ...(text ? [{ type: "text" as const, text }] : []),
    ...images.map((url) => ({ type: "image_url" as const, image_url: { url } })),
  ];
}

function describeUpstreamError(status: number): string {
  if (status === 401 || status === 403) {
    return "API key layanan AI ditolak (401/403). Periksa konfigurasi server: LLM_API_KEY dan LLM_BASE_URL.";
  }
  if (status === 404) {
    return "Model AI VerapritygurlAI tidak ditemukan (404). Periksa konfigurasi LLM_MODEL di server.";
  }
  if (status === 429) {
    return "Kuota atau batas permintaan VerapritygurlAI tercapai (429). Coba lagi beberapa saat lagi.";
  }
  if (status === 400) {
    return "Permintaan ke VerapritygurlAI tidak valid (400). Coba kurangi riwayat atau ukuran lampiran.";
  }
  return `VerapritygurlAI gagal terhubung ke layanan AI (status ${status}).`;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Silakan masuk terlebih dahulu untuk memakai chatbot." },
        { status: 401 }
      );
    }

    const body = (await req.json()) as ChatRequestBody;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages = rawMessages
      .filter(
        (message): message is IncomingMessage =>
          Boolean(message) && (message.role === "user" || message.role === "assistant")
      )
      .slice(-MAX_HISTORY_MESSAGES);

    if (messages.length === 0) {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const apiKey = process.env.LLM_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "Layanan AI VerapritygurlAI belum dikonfigurasi di server." },
        { status: 503 }
      );
    }

    const baseUrl = (process.env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
    const model =
      process.env.LLM_MODEL?.trim() ||
      AI_MODELS.find((option) => option.id === body.modelId)?.id ||
      AI_MODELS[0].id;
    const mode = body.mode === "cowork" ? "cowork" : "chat";
    const reasoning = body.reasoning === true;

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: req.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: true,
        max_tokens: reasoning ? MAX_OUTPUT_TOKENS_REASONING : MAX_OUTPUT_TOKENS,
        reasoning_effort: resolveReasoningEffort(reasoning),
        messages: [
          { role: "system", content: SYSTEM_PROMPTS[mode] },
          ...messages.map((message) => ({
            role: message.role,
            content: toUpstreamContent(message),
          })),
        ],
      }),
    });

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => "");
      console.error(`SenseNova error ${upstream.status}: ${detail.slice(0, 500)}`);
      return NextResponse.json(
        { error: describeUpstreamError(upstream.status) },
        { status: upstream.status === 429 ? 429 : 502 }
      );
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let buffer = "";
        let closed = false;

        const send = (payload: string) => {
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        };
        const close = () => {
          if (closed) return;
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream sudah ditutup oleh klien
          }
        };

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const raw = trimmed.slice(5).trim();
              if (!raw) continue;
              if (raw === "[DONE]") {
                send("[DONE]");
                close();
                await reader.cancel().catch(() => {});
                return;
              }
              try {
                const parsed = JSON.parse(raw) as {
                  choices?: { delta?: { content?: string | null } }[];
                };
                const text = parsed.choices?.[0]?.delta?.content;
                if (text) send(JSON.stringify({ text }));
              } catch {
                // Abaikan baris SSE parsial
              }
            }
          }
          send("[DONE]");
          close();
        } catch (err) {
          if (!(err instanceof DOMException && err.name === "AbortError")) {
            console.error("SenseNova stream error:", err);
          }
          close();
        }
      },
      cancel() {
        void reader.cancel().catch(() => {});
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses pesan Anda." },
      { status: 500 }
    );
  }
}
