export interface AiModelOption {
  id: string;
  name: string;
  tier: string;
  description: string;
  provider: "sensenova";
  /** ID model upstream SenseNova yang dipakai (fallback ke env LLM_MODEL). */
  upstreamModel: string;
  /** Default reasoning_effort saat Mode Berpikir dimatikan. */
  defaultReasoningEffort: "none" | "low" | "medium";
  /** Batas token jawaban untuk gaya ini. */
  maxTokens: number;
  /** Temperatur respons (rendah = presisi, tinggi = kreatif). */
  temperature: number;
  /** Arahan gaya tambahan yang disisipkan ke system prompt. */
  styleInstruction: string;
}

const DEFAULT_UPSTREAM_MODEL = "sensenova-6.9-flash";

export const AI_MODELS: AiModelOption[] = [
  {
    id: "flash-lite",
    name: "VerapritygurlAI",
    tier: "Flash Lite",
    description:
      "Paling cepat, ringan, dan hemat token untuk tanya jawab singkat harian",
    provider: "sensenova",
    upstreamModel: DEFAULT_UPSTREAM_MODEL,
    defaultReasoningEffort: "none",
    maxTokens: 1024,
    temperature: 0.5,
    styleInstruction:
      "Berikan jawaban cepat, ringan, langsung menjawab pertanyaan dalam bahasa santai yang mudah dipahami.",
  },
  {
    id: "seimbang",
    name: "VerapritygurlAI",
    tier: "Seimbang",
    description:
      "Kombinasi pas antara kecepatan, kehangatan bahasa, dan ketelitian jawaban",
    provider: "sensenova",
    upstreamModel: DEFAULT_UPSTREAM_MODEL,
    defaultReasoningEffort: "none",
    maxTokens: 2048,
    temperature: 0.7,
    styleInstruction:
      "Seimbangkan kejelasan, detail yang relevan, dan gaya bahasa yang hangat serta natural.",
  },
  {
    id: "ringkas",
    name: "VerapritygurlAI",
    tier: "Ringkas",
    description:
      "Padat dan langsung ke inti tanpa bertele-tele atau pengantar panjang",
    provider: "sensenova",
    upstreamModel: DEFAULT_UPSTREAM_MODEL,
    defaultReasoningEffort: "none",
    maxTokens: 900,
    temperature: 0.4,
    styleInstruction:
      "Jawab sangat ringkas, padat, dan langsung ke inti. Hindari basa-basi, pengulangan, atau penjelasan berlebihan kecuali diminta.",
  },
  {
    id: "teknis",
    name: "VerapritygurlAI",
    tier: "Teknis & Kode",
    description:
      "Presisi tinggi untuk coding, debugging, arsitektur sistem, dan analisis logis",
    provider: "sensenova",
    upstreamModel: DEFAULT_UPSTREAM_MODEL,
    defaultReasoningEffort: "low",
    maxTokens: 4096,
    temperature: 0.2,
    styleInstruction:
      "Fokus pada akurasi teknis, logika yang rapi, praktik terbaik, edge cases, serta contoh kode yang bersih dan siap pakai.",
  },
  {
    id: "kreatif",
    name: "VerapritygurlAI",
    tier: "Kreatif",
    description:
      "Ide segar, storytelling, copywriting, dan sudut pandang yang lebih ekspresif",
    provider: "sensenova",
    upstreamModel: DEFAULT_UPSTREAM_MODEL,
    defaultReasoningEffort: "none",
    maxTokens: 2560,
    temperature: 0.95,
    styleInstruction:
      "Gunakan gaya yang imajinatif, ekspresif, dan kaya variasi ide. Tawarkan sudut pandang segar yang tetap relevan dengan permintaan pengguna.",
  },
];

export const DEFAULT_MODEL_ID = "seimbang";

export function findModelOption(modelId?: string): AiModelOption {
  return AI_MODELS.find((option) => option.id === modelId) ?? AI_MODELS[1];
}

/**
 * Nilai `reasoning_effort` untuk SenseNova.
 * - Saat Mode Berpikir aktif  : "medium"
 * - Saat Mode Berpikir nonaktif: env LLM_REASONING_EFFORT atau default preset
 */
export const REASONING_EFFORT_OFF = "none";
export const REASONING_EFFORT_ON = "medium";

export function resolveReasoningEffort(
  reasoning?: boolean,
  modelOption?: AiModelOption
): string {
  if (reasoning) return REASONING_EFFORT_ON;
  const envValue = process.env.LLM_REASONING_EFFORT?.trim();
  if (envValue && envValue !== "none") return envValue;
  return modelOption?.defaultReasoningEffort ?? envValue ?? REASONING_EFFORT_OFF;
}
