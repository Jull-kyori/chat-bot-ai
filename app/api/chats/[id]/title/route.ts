import { NextResponse } from "next/server";
import { getCurrentDbUser } from "@/lib/current-user";
import { prisma } from "@/lib/prisma";

const DEFAULT_BASE_URL = "https://token.sensenova.ai/v1";

/**
 * Menghasilkan judul singkat (2-5 kata) untuk percakapan baru secara otomatis
 * setelah balasan AI pertama selesai.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const chat = await prisma.chat.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    const body = (await req.json()) as {
      userMessage?: string;
      assistantMessage?: string;
    };
    const userMessage = (body.userMessage ?? "").trim().slice(0, 400);
    const assistantMessage = (body.assistantMessage ?? "").trim().slice(0, 400);
    if (!userMessage) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    const apiKey = process.env.LLM_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: "LLM not configured" }, { status: 503 });
    }

    const baseUrl = (process.env.LLM_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
      /\/+$/,
      ""
    );
    const model = process.env.LLM_MODEL?.trim() || "sensenova-6.9-flash";

    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: false,
        max_tokens: 24,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "Buat satu judul singkat Bahasa Indonesia (2 sampai 5 kata) yang merangkum topik percakapan. Balas HANYA judulnya saja, tanpa tanda kutip, tanpa titik di akhir, tanpa emoji.",
          },
          {
            role: "user",
            content: `Pengguna: ${userMessage}\nAsisten: ${assistantMessage}`,
          },
        ],
      }),
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "Upstream error" }, { status: 502 });
    }

    const json = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const rawTitle = json.choices?.[0]?.message?.content ?? "";
    const cleaned = rawTitle
      .replace(/["'`“”‘’]/g, "")
      .replace(/[.!?]+$/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);

    if (!cleaned || cleaned.length < 2) {
      return NextResponse.json({ error: "Empty title" }, { status: 422 });
    }

    await prisma.chat.update({
      where: { id: chat.id },
      data: { title: cleaned },
    });

    return NextResponse.json({ title: cleaned });
  } catch {
    return NextResponse.json({ error: "Failed to generate title" }, { status: 500 });
  }
}
