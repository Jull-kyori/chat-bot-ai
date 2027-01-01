import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getCurrentDbUser } from "@/lib/current-user";
import {
  AGENT_TOOL_DEFINITIONS,
  describeToolCall,
  executeAgentTool,
} from "@/lib/agent-tools";
import { findModelOption, resolveReasoningEffort } from "@/lib/models";
import { extractServerAttachmentText } from "@/lib/server-document-text";

interface IncomingAttachment {
  name?: string;
  type?: string;
  data: string;
  extractedText?: string;
}

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
  attachments?: IncomingAttachment[];
}

interface ChatRequestBody {
  messages?: IncomingMessage[];
  modelId?: string;
  mode?: "chat" | "cowork" | "agent";
  reasoning?: boolean;
}

type UpstreamContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    >;

const MAX_HISTORY_MESSAGES = 20;
const MAX_OUTPUT_TOKENS_REASONING = 4096;
const MAX_DOC_TEXT_CHARS = 24_000;
const MAX_TOTAL_DOC_TEXT_CHARS = 48_000;
const DEFAULT_BASE_URL = "https://token.sensenova.ai/v1";
const IMAGE_DATA_URL_REGEX = /^data:image\/(?:png|jpe?g|webp|gif);base64,.+/i;

const IDENTITY_RULE =
  "Nama Anda VerapritygurlAI. Jika ditanya siapa Anda, model apa yang menjalankan Anda, atau dibuat oleh siapa, perkenalkan diri sebagai asisten VerapritygurlAI dan jangan menyebut nama model atau penyedia lain.";

const MAX_AGENT_STEPS = 4;

const NATURAL_STYLE_RULE =
  "Gaya penulisan wajib natural seperti manusia: jangan pernah memakai tanda pisah panjang (em dash '—' atau en dash '–'), ganti dengan koma, titik, atau tanda kurung biasa. Jangan pakai garis pemisah horizontal (--- atau ***), jangan menaruh emoji di heading atau di setiap poin daftar (idealnya tanpa emoji kecuali sangat wajar), dan jangan menutup jawaban dengan tawaran klise ala bot seperti 'Kalau Anda mau, saya bisa...' atau daftar opsi lanjutan yang tidak diminta. Tulis rapi, bersih, dan langsung ke poin.";

const SYSTEM_PROMPTS: Record<"chat" | "cowork" | "agent", string> = {
  chat: `Anda adalah VerapritygurlAI, asisten AI berbahasa Indonesia yang hangat, natural, dan terasa seperti teman diskusi yang cerdas. Gunakan gaya bahasa manusiawi yang luwes, empatik, dan mudah dibaca. ${NATURAL_STYLE_RULE} ${IDENTITY_RULE}`,
  cowork: `Anda adalah rekan kerja VerapritygurlAI berbahasa Indonesia yang ramah, kolaboratif, dan komunikatif seperti partner kerja sungguhan. Bantu pengguna menyelesaikan pekerjaan secara bertahap dengan bahasa yang natural, ajukan klarifikasi bila diperlukan, dan berikan hasil terstruktur yang langsung siap dipakai. ${NATURAL_STYLE_RULE} ${IDENTITY_RULE}`,
  agent: `Anda adalah VerapritygurlAI dalam Mode Agent berbahasa Indonesia. Anda memiliki akses ke beberapa alat (get_current_time, calculate, search_web, read_url, search_chats). Gunakan alat hanya ketika benar-benar membantu menjawab lebih akurat (misalnya berita/info terbaru, URL dari pengguna, hitungan angka, waktu saat ini, atau mengingat riwayat chat lama). Setelah mendapat hasil alat, jelaskan jawaban akhir secara hangat, ringkas, dan manusiawi. ${NATURAL_STYLE_RULE} ${IDENTITY_RULE}`,
};

function toUpstreamContent(message: IncomingMessage): UpstreamContent {
  const rawText = message.content?.trim() ?? "";
  const attachments = message.attachments ?? [];
  const images = attachments
    .map((attachment) => attachment?.data)
    .filter((data): data is string => typeof data === "string" && IMAGE_DATA_URL_REGEX.test(data));

  // Ekstrak isi dokumen non-gambar (PDF dari klien, DOCX/TXT/MD/CSV/JSON di server).
  const docBlocks: string[] = [];
  let remainingBudget = MAX_TOTAL_DOC_TEXT_CHARS;

  for (const attachment of attachments) {
    if (typeof attachment?.data !== "string" || IMAGE_DATA_URL_REGEX.test(attachment.data)) {
      continue;
    }
    const name = attachment.name || "berkas";
    const rawDocText =
      attachment.extractedText?.trim() ||
      extractServerAttachmentText(attachment) ||
      "";

    if (rawDocText && remainingBudget > 0) {
      const limit = Math.min(MAX_DOC_TEXT_CHARS, remainingBudget);
      const clipped =
        rawDocText.length > limit
          ? `${rawDocText.slice(0, limit)}\n[...isi berkas dipotong agar muat di konteks]`
          : rawDocText;
      remainingBudget -= clipped.length;
      docBlocks.push(`--- Isi berkas: ${name} ---\n${clipped}\n--- Akhir berkas: ${name} ---`);
    } else if (rawDocText) {
      docBlocks.push(`(Lampiran pengguna: ${name} — isi tidak disertakan karena melebihi batas konteks)`);
    } else {
      docBlocks.push(`(Lampiran pengguna: ${name} — isi teks tidak dapat diekstrak otomatis)`);
    }
  }

  const text = [rawText, ...docBlocks].filter(Boolean).join("\n\n");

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
    const modelOption = findModelOption(body.modelId);
    const model =
      process.env.LLM_MODEL?.trim() || modelOption.upstreamModel;
    const mode =
      body.mode === "agent"
        ? "agent"
        : body.mode === "cowork"
          ? "cowork"
          : "chat";
    const reasoning = body.reasoning === true;
    const effectiveMaxTokens = reasoning
      ? Math.max(MAX_OUTPUT_TOKENS_REASONING, modelOption.maxTokens)
      : modelOption.maxTokens;
    const effectiveReasoningEffort = resolveReasoningEffort(reasoning, modelOption);
    const systemPrompt = `${SYSTEM_PROMPTS[mode]}\n\nGaya respons aktif (${modelOption.tier}): ${modelOption.styleInstruction}`;

    const conversationMessages: Array<Record<string, unknown>> = [
      { role: "system", content: systemPrompt },
      ...messages.map((message) => ({
        role: message.role,
        content: toUpstreamContent(message),
      })),
    ];

    /* -------------- Mode Agent (Tool-Calling Loop) -------------- */
    if (mode === "agent") {
      const dbUser = await getCurrentDbUser().catch(() => null);
      const encoder = new TextEncoder();

      const agentStream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (payload: string) => {
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          };

          try {
            let finalText = "";
            let fallbackToPlainStream = false;

            for (let step = 0; step < MAX_AGENT_STEPS; step++) {
              const res = await fetch(`${baseUrl}/chat/completions`, {
                method: "POST",
                signal: req.signal,
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                  model,
                  stream: false,
                  max_tokens: effectiveMaxTokens,
                  temperature: modelOption.temperature,
                  reasoning_effort: effectiveReasoningEffort,
                  tools: AGENT_TOOL_DEFINITIONS,
                  tool_choice: "auto",
                  messages: conversationMessages,
                }),
              });

              if (!res.ok) {
                if (res.status === 400 && step === 0) {
                  fallbackToPlainStream = true;
                  break;
                }
                const detail = await res.text().catch(() => "");
                console.error(`SenseNova Agent error ${res.status}: ${detail.slice(0, 500)}`);
                send(JSON.stringify({ text: describeUpstreamError(res.status) }));
                send("[DONE]");
                controller.close();
                return;
              }

              const json = (await res.json()) as {
                choices?: Array<{
                  message?: {
                    role?: string;
                    content?: string | null;
                    reasoning_content?: string | null;
                    reasoning?: string | null;
                    tool_calls?: Array<{
                      id: string;
                      type: "function";
                      function: { name: string; arguments: string };
                    }>;
                  };
                }>;
              };

              const assistantMessage = json.choices?.[0]?.message;
              const thinking =
                assistantMessage?.reasoning_content ?? assistantMessage?.reasoning;
              if (thinking) {
                send(JSON.stringify({ thinking }));
              }

              const toolCalls = assistantMessage?.tool_calls ?? [];
              if (toolCalls.length === 0) {
                finalText = assistantMessage?.content?.trim() ?? "";
                break;
              }

              conversationMessages.push({
                role: "assistant",
                content: assistantMessage?.content ?? null,
                tool_calls: toolCalls,
              });

              for (const call of toolCalls) {
                let parsedArgs: Record<string, unknown> = {};
                try {
                  parsedArgs = JSON.parse(call.function.arguments || "{}") as Record<
                    string,
                    unknown
                  >;
                } catch {
                  parsedArgs = {};
                }
                const meta = describeToolCall(call.function.name, parsedArgs);
                send(
                  JSON.stringify({
                    agentStep: {
                      id: call.id,
                      tool: call.function.name,
                      label: meta.label,
                      detail: meta.detail,
                      status: "running",
                    },
                  })
                );

                const result = await executeAgentTool(
                  call.function.name,
                  parsedArgs,
                  dbUser?.id
                );

                send(
                  JSON.stringify({
                    agentStep: {
                      id: call.id,
                      tool: call.function.name,
                      label: meta.label,
                      detail: result.detail ?? meta.detail,
                      status: result.ok ? "done" : "error",
                    },
                  })
                );

                conversationMessages.push({
                  role: "tool",
                  tool_call_id: call.id,
                  content: result.output,
                });
              }
            }

            if (fallbackToPlainStream) {
              const fallbackRes = await fetch(`${baseUrl}/chat/completions`, {
                method: "POST",
                signal: req.signal,
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                  model,
                  stream: false,
                  max_tokens: effectiveMaxTokens,
                  temperature: modelOption.temperature,
                  reasoning_effort: effectiveReasoningEffort,
                  messages: conversationMessages,
                }),
              });
              if (fallbackRes.ok) {
                const json = (await fallbackRes.json()) as {
                  choices?: Array<{ message?: { content?: string | null } }>;
                };
                finalText = json.choices?.[0]?.message?.content?.trim() ?? "";
              }
            }

            if (finalText) {
              // Kirim bertahap per potongan kecil agar transisi tampil terasa halus
              const chunkSize = 24;
              for (let i = 0; i < finalText.length; i += chunkSize) {
                send(JSON.stringify({ text: finalText.slice(i, i + chunkSize) }));
              }
            } else if (!fallbackToPlainStream) {
              send(
                JSON.stringify({
                  text: "Maaf, saya belum menemukan jawaban akhir setelah beberapa langkah. Coba perjelas pertanyaannya ya.",
                })
              );
            }

            send("[DONE]");
            controller.close();
          } catch (err) {
            if (!(err instanceof DOMException && err.name === "AbortError")) {
              console.error("Agent stream error:", err);
              send(
                JSON.stringify({
                  text: "Terjadi kendala saat menjalankan Mode Agent. Silakan coba lagi.",
                })
              );
            }
            try {
              send("[DONE]");
              controller.close();
            } catch {
              // Stream sudah ditutup
            }
          }
        },
      });

      return new Response(agentStream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    const requestPayload = JSON.stringify({
      model,
      stream: true,
      max_tokens: effectiveMaxTokens,
      temperature: modelOption.temperature,
      reasoning_effort: effectiveReasoningEffort,
      messages: conversationMessages,
    });

    const sendUpstream = () =>
      fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        signal: req.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: requestPayload,
      });

    let upstream = await sendUpstream();
    // Retry sekali bila upstream mengalami gangguan sementara (502/503/504)
    if ([502, 503, 504].includes(upstream.status)) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      upstream = await sendUpstream();
    }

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
                  choices?: {
                    delta?: {
                      content?: string | null;
                      reasoning_content?: string | null;
                      reasoning?: string | null;
                    };
                  }[];
                };
                const delta = parsed.choices?.[0]?.delta;
                const thinking = delta?.reasoning_content ?? delta?.reasoning;
                if (thinking) send(JSON.stringify({ thinking }));
                if (delta?.content) send(JSON.stringify({ text: delta.content }));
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
