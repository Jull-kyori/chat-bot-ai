export interface AiModelOption {
  id: string;
  name: string;
  tier: string;
  description: string;
  provider: "sensenova";
}

export const AI_MODELS: AiModelOption[] = [
  {
    id: "sensenova-6.9-flash",
    name: "VerapritygurlAI",
    tier: "Cepat",
    description:
      "Model multimodal VerapritygurlAI untuk tanya jawab, menulis, dan analisis harian",
    provider: "sensenova",
  },
];

export const DEFAULT_MODEL_ID = AI_MODELS[0].id;

/**
 * Nilai `reasoning_effort` untuk SenseNova.
 * - "none"   : Mode Berpikir nonaktif (default, paling cepat & hemat token)
 * - "medium" : Mode Berpikir aktif (model melakukan penalaran sebelum menjawab)
 */
export const REASONING_EFFORT_OFF = "none";
export const REASONING_EFFORT_ON = "medium";

export function resolveReasoningEffort(reasoning?: boolean): string {
  const fallback = process.env.LLM_REASONING_EFFORT?.trim() || REASONING_EFFORT_OFF;
  return reasoning ? REASONING_EFFORT_ON : fallback;
}
