"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookTemplate, Plus, Trash2, X } from "lucide-react";

interface PromptTemplate {
  id: string;
  label: string;
  text: string;
  builtin?: boolean;
}

const STORAGE_KEY = "namabot-prompt-templates";

const BUILTIN_TEMPLATES: PromptTemplate[] = [
  {
    id: "builtin-review",
    label: "Review kode",
    text: "Tolong review kode berikut dari sisi bug, performa, dan keterbacaan:\n\n",
    builtin: true,
  },
  {
    id: "builtin-summary",
    label: "Ringkas jurnal / dokumen",
    text: "Ringkas poin utama, metodologi, dan kesimpulan dari dokumen yang saya lampirkan.",
    builtin: true,
  },
  {
    id: "builtin-rewrite",
    label: "Rapikan tulisan",
    text: "Perbaiki tata bahasa dan alur kalimat berikut agar lebih jelas dan natural:\n\n",
    builtin: true,
  },
  {
    id: "builtin-compare",
    label: "Bandingkan dua opsi",
    text: "Bandingkan kelebihan, kekurangan, dan risiko dari dua pilihan berikut:\n- Opsi A: \n- Opsi B: ",
    builtin: true,
  },
  {
    id: "builtin-study",
    label: "Rencana belajar",
    text: "Buatkan jadwal belajar 7 hari yang realistis untuk memahami topik: ",
    builtin: true,
  },
];

function readCustomTemplates(): PromptTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PromptTemplate[]) : [];
  } catch {
    return [];
  }
}

export function PromptLibraryButton({
  onSelect,
}: {
  onSelect: (prompt: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState<PromptTemplate[]>(readCustomTemplates);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [text, setText] = useState("");

  const persist = (next: PromptTemplate[]) => {
    setCustom(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // abaikan
    }
  };

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim() || !text.trim()) return;
    persist([
      { id: crypto.randomUUID(), label: label.trim(), text: text.trim() },
      ...custom,
    ]);
    setLabel("");
    setText("");
    setAdding(false);
  };

  const allTemplates = [...custom, ...BUILTIN_TEMPLATES];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-surface/75 px-3.5 py-1.5 text-xs font-medium text-text-secondary transition-colors duration-200 hover:border-border-strong hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
      >
        <BookTemplate className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
        <span>Template</span>
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/65 backdrop-blur-xs"
              aria-hidden="true"
            />
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-label="Template prompt"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex max-h-[80dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
                <h2 className="text-sm font-semibold text-text-primary">
                  Template Prompt
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAdding((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-elevated/60 px-2.5 py-1 text-xs font-medium text-text-primary transition-colors hover:bg-bg-elevated cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Baru</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Tutup template"
                    className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {adding && (
                  <form
                    onSubmit={handleAdd}
                    className="mb-3 space-y-2 rounded-xl border border-border-subtle bg-bg-main/60 p-3"
                  >
                    <input
                      autoFocus
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="Judul template (mis. Buat email formal)"
                      className="w-full rounded-lg border border-border-subtle bg-bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-strong focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Isi prompt..."
                      className="w-full resize-none rounded-lg border border-border-subtle bg-bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-strong focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAdding(false)}
                        className="rounded-lg px-2.5 py-1 text-xs text-text-secondary hover:bg-bg-elevated cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="rounded-lg bg-bg-btn-primary px-3 py-1 text-xs font-medium text-text-btn-primary hover:bg-bg-btn-primary-hover cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  </form>
                )}

                {allTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="group flex items-start justify-between gap-2 rounded-xl border border-border-subtle bg-bg-main/40 p-3 transition-colors hover:border-border-strong"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(tpl.text);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs font-medium text-text-primary">
                        {tpl.label}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-text-muted">
                        {tpl.text}
                      </p>
                    </button>
                    {!tpl.builtin && (
                      <button
                        type="button"
                        onClick={() =>
                          persist(custom.filter((item) => item.id !== tpl.id))
                        }
                        aria-label={`Hapus ${tpl.label}`}
                        className="rounded-lg p-1.5 text-text-muted opacity-0 transition hover:bg-bg-elevated hover:text-red-400 group-hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
