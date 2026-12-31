import { prisma } from "@/lib/prisma";

export interface AgentStepPayload {
  id: string;
  tool: string;
  label: string;
  status: "running" | "done" | "error";
  detail?: string;
}

export interface OpenAiToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export const AGENT_TOOL_DEFINITIONS: OpenAiToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "get_current_time",
      description:
        "Mengambil tanggal, hari, dan jam saat ini dalam zona waktu WIB (Asia/Jakarta).",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate",
      description:
        "Menghitung ekspresi matematika secara akurat (mendukung +, -, *, /, %, ^, tanda kurung, dan angka desimal).",
      parameters: {
        type: "object",
        properties: {
          expression: {
            type: "string",
            description: "Ekspresi matematika, misalnya (125000 * 0.11) + 50000",
          },
        },
        required: ["expression"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_web",
      description:
        "Mencari informasi terbaru di web untuk menjawab pertanyaan faktual atau berita terkini.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Kata kunci pencarian singkat dan jelas.",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_url",
      description:
        "Membaca teks utama dari sebuah halaman web publik (HTTP/HTTPS) yang diberikan pengguna.",
      parameters: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description: "URL lengkap diawali https:// atau http://",
          },
        },
        required: ["url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_chats",
      description:
        "Mencari riwayat percakapan lama milik pengguna ini di database untuk mengingat konteks sebelumnya.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Kata kunci topik yang ingin dicari di obrolan lama.",
          },
        },
        required: ["query"],
      },
    },
  },
];

/* ------------------ Kalkulator aman (tanpa eval) ------------------ */

function safeCalculate(expression: string): number {
  const cleaned = expression.replace(/\s+/g, "").replace(/,/g, ".");
  if (!/^[0-9+\-*/%^().]+$/.test(cleaned)) {
    throw new Error("Karakter ekspresi tidak didukung.");
  }

  let index = 0;

  const peek = () => cleaned[index];
  const consume = () => cleaned[index++];

  const parseExpression = (): number => {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = consume();
      const right = parseTerm();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  };

  const parseTerm = (): number => {
    let value = parsePower();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = consume();
      const right = parsePower();
      if ((op === "/" || op === "%") && right === 0) {
        throw new Error("Tidak dapat membagi dengan nol.");
      }
      value = op === "*" ? value * right : op === "/" ? value / right : value % right;
    }
    return value;
  };

  const parsePower = (): number => {
    const base = parseUnary();
    if (peek() === "^") {
      consume();
      return Math.pow(base, parsePower());
    }
    return base;
  };

  const parseUnary = (): number => {
    if (peek() === "-") {
      consume();
      return -parseUnary();
    }
    if (peek() === "+") {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  };

  const parsePrimary = (): number => {
    if (peek() === "(") {
      consume();
      const value = parseExpression();
      if (consume() !== ")") {
        throw new Error("Tanda kurung tidak seimbang.");
      }
      return value;
    }
    const start = index;
    while (/[0-9.]/.test(peek() ?? "")) {
      consume();
    }
    const raw = cleaned.slice(start, index);
    const num = Number(raw);
    if (!raw || !Number.isFinite(num)) {
      throw new Error("Angka tidak valid.");
    }
    return num;
  };

  const result = parseExpression();
  if (index !== cleaned.length || !Number.isFinite(result)) {
    throw new Error("Ekspresi matematika tidak valid.");
  }
  return result;
}

/* ------------------ Helper keamanan URL (anti-SSRF) ------------------ */

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<\/(?:p|div|li|h[1-6]|br|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function describeToolCall(
  name: string,
  args: Record<string, unknown>
): { label: string; detail?: string } {
  switch (name) {
    case "get_current_time":
      return { label: "Mengecek waktu saat ini" };
    case "calculate":
      return {
        label: "Menghitung",
        detail: typeof args.expression === "string" ? args.expression : undefined,
      };
    case "search_web":
      return {
        label: "Mencari di web",
        detail: typeof args.query === "string" ? args.query : undefined,
      };
    case "read_url":
      return {
        label: "Membaca halaman web",
        detail: typeof args.url === "string" ? args.url : undefined,
      };
    case "search_chats":
      return {
        label: "Mencari riwayat chat",
        detail: typeof args.query === "string" ? args.query : undefined,
      };
    default:
      return { label: `Menjalankan alat: ${name}` };
  }
}

function decodeXmlTag(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchGoogleNewsRss(query: string): Promise<string[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=id&gl=ID&ceid=ID:id`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6000),
    headers: {
      "User-Agent": "VerapritygurlAI-Agent/1.0",
      Accept: "application/rss+xml, application/xml, text/xml",
    },
  });
  if (!res.ok) return [];
  const xml = await res.text();
  const items = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)).slice(0, 6);

  return items
    .map((match) => {
      const block = match[1];
      const titleMatch = /<title>([\s\S]*?)<\/title>/i.exec(block);
      const linkMatch = /<link>([\s\S]*?)<\/link>/i.exec(block);
      const dateMatch = /<pubDate>([\s\S]*?)<\/pubDate>/i.exec(block);
      const sourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(block);

      const title = titleMatch ? decodeXmlTag(titleMatch[1]) : "";
      const link = linkMatch ? decodeXmlTag(linkMatch[1]) : "";
      const date = dateMatch ? decodeXmlTag(dateMatch[1]) : "";
      const source = sourceMatch ? decodeXmlTag(sourceMatch[1]) : "";

      if (!title) return "";
      const meta = [source, date].filter(Boolean).join(" | ");
      return `${title}${meta ? ` (${meta})` : ""}${link ? `\n   ${link}` : ""}`;
    })
    .filter(Boolean);
}

async function searchWikipediaId(query: string): Promise<string[]> {
  const url = `https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6000),
    headers: {
      "User-Agent": "VerapritygurlAI-Agent/1.0 (https://mygwe.my.id)",
      Accept: "application/json",
    },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: { search?: Array<{ title?: string; snippet?: string }> };
  };
  const hits = data.query?.search ?? [];
  return hits
    .filter((hit) => hit.title)
    .map((hit) => {
      const title = hit.title ?? "";
      const snippet = stripHtmlToText(hit.snippet ?? "");
      const pageUrl = `https://id.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
      return `${title}\n   ${snippet}\n   ${pageUrl}`;
    });
}

async function searchWebWithFallbacks(
  query: string
): Promise<{ ok: boolean; output: string; detail?: string }> {
  const newsResults = await searchGoogleNewsRss(query).catch(() => []);
  if (newsResults.length > 0) {
    return {
      ok: true,
      output: `Berita & hasil terbaru untuk "${query}":\n\n${newsResults
        .map((line, i) => `${i + 1}. ${line}`)
        .join("\n\n")}`,
      detail: `${newsResults.length} berita ditemukan`,
    };
  }

  const wikiResults = await searchWikipediaId(query).catch(() => []);
  if (wikiResults.length > 0) {
    return {
      ok: true,
      output: `Referensi Wikipedia Indonesia untuk "${query}":\n\n${wikiResults
        .map((line, i) => `${i + 1}. ${line}`)
        .join("\n\n")}`,
      detail: `${wikiResults.length} referensi`,
    };
  }

  return {
    ok: false,
    output:
      "Tidak ada hasil pencarian yang bisa diambil saat ini dari sumber berita maupun Wikipedia.",
  };
}

export async function executeAgentTool(
  name: string,
  args: Record<string, unknown>,
  userId?: string | null
): Promise<{ output: string; ok: boolean; detail?: string }> {
  try {
    switch (name) {
      case "get_current_time": {
        const formatted = new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          dateStyle: "full",
          timeStyle: "medium",
        }).format(new Date());
        return { ok: true, output: `Waktu saat ini (WIB): ${formatted}` };
      }

      case "calculate": {
        const expression = String(args.expression ?? "").trim();
        if (!expression) return { ok: false, output: "Ekspresi kosong." };
        const value = safeCalculate(expression);
        return {
          ok: true,
          output: `${expression} = ${value}`,
          detail: `${expression} = ${value}`,
        };
      }

      case "read_url": {
        const rawUrl = String(args.url ?? "").trim();
        let parsed: URL;
        try {
          parsed = new URL(rawUrl);
        } catch {
          return { ok: false, output: "URL tidak valid." };
        }
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return { ok: false, output: "Hanya URL HTTP/HTTPS yang didukung." };
        }
        if (isPrivateOrBlockedHost(parsed.hostname)) {
          return { ok: false, output: "Akses ke alamat internal diblokir demi keamanan." };
        }

        const res = await fetch(parsed.toString(), {
          signal: AbortSignal.timeout(6000),
          headers: {
            "User-Agent": "VerapritygurlAI-Agent/1.0",
            Accept: "text/html,text/plain;q=0.9",
          },
        });
        if (!res.ok) {
          return { ok: false, output: `Gagal membuka halaman (status ${res.status}).` };
        }
        const html = await res.text();
        const text = stripHtmlToText(html).slice(0, 6000);
        if (!text) {
          return { ok: false, output: "Halaman tidak memiliki teks yang dapat dibaca." };
        }
        return { ok: true, output: `Isi dari ${parsed.hostname}:\n${text}`, detail: parsed.hostname };
      }

      case "search_web": {
        const query = String(args.query ?? "").trim();
        if (!query) return { ok: false, output: "Kata kunci pencarian kosong." };
        return await searchWebWithFallbacks(query);
      }

      case "search_chats": {
        const query = String(args.query ?? "").trim();
        if (!userId) {
          return { ok: false, output: "Riwayat chat tidak tersedia untuk sesi ini." };
        }
        if (!query) {
          return { ok: false, output: "Kata kunci pencarian chat kosong." };
        }
        const chats = await prisma.chat.findMany({
          where: {
            userId,
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              {
                messages: {
                  some: {
                    content: { contains: query, mode: "insensitive" },
                  },
                },
              },
            ],
          },
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            title: true,
            updatedAt: true,
            messages: {
              where: { content: { contains: query, mode: "insensitive" } },
              take: 2,
              select: { role: true, content: true },
            },
          },
        });

        if (chats.length === 0) {
          return {
            ok: true,
            output: `Tidak ada riwayat chat yang cocok dengan "${query}".`,
            detail: "0 chat cocok",
          };
        }

        const formatted = chats.map((chat, idx) => {
          const date = chat.updatedAt.toISOString().slice(0, 10);
          const snippets = chat.messages
            .map((m) => `   - ${m.role}: ${m.content.slice(0, 180).replace(/\n/g, " ")}`)
            .join("\n");
          return `${idx + 1}. ${chat.title} (${date})\n${snippets}`;
        });
        return {
          ok: true,
          output: `Riwayat chat terkait "${query}":\n\n${formatted.join("\n\n")}`,
          detail: `${chats.length} chat ditemukan`,
        };
      }

      default:
        return { ok: false, output: `Alat "${name}" tidak dikenal.` };
    }
  } catch (err) {
    return {
      ok: false,
      output: err instanceof Error ? err.message : "Gagal menjalankan alat.",
    };
  }
}
