"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { PreviewKind } from "@/lib/preview-kind";
import { useResizableWidth } from "@/lib/use-resizable-width";

export interface PreviewFile {
  id: string;
  name: string;
  kind: PreviewKind;
  /** Data URL / blob URL / URL lain yang bisa di-fetch. */
  url?: string;
  /** Isi teks langsung (dipakai untuk artefak tanpa URL). */
  text?: string;
  mime?: string;
}

export type OpenPreviewInput = Omit<PreviewFile, "id"> & { id?: string };

interface PreviewContextValue {
  files: PreviewFile[];
  activeId: string | null;
  active: PreviewFile | null;
  openPreview: (file: OpenPreviewInput) => void;
  closePreview: (id: string) => void;
  closeAll: () => void;
  setActive: (id: string) => void;
  /** Lebar panel pratinjau (px), bisa diubah pengguna lewat drag handle. */
  panelWidth: number;
  panelDragging: boolean;
  panelHandleProps: ReturnType<typeof useResizableWidth>["handleProps"];
}

const PreviewContext = createContext<PreviewContextValue | null>(null);

function makeId(file: OpenPreviewInput): string {
  if (file.id) return file.id;
  const source = file.url ?? file.text ?? "";
  return `${file.name}::${source.length}`;
}

export function PreviewProvider({ children }: { children: ReactNode }) {
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const { width, dragging, handleProps } = useResizableWidth({
    key: "namabot-preview-panel-width",
    side: "left",
    defaultWidth: 640,
    min: 380,
    max: 1100,
  });

  const openPreview = useCallback((input: OpenPreviewInput) => {
    const id = makeId(input);
    setFiles((current) =>
      current.some((file) => file.id === id)
        ? current
        : [...current, { ...input, id }]
    );
    setActiveId(id);
  }, []);

  const closePreview = useCallback((id: string) => {
    setFiles((current) => {
      const next = current.filter((file) => file.id !== id);
      setActiveId((active) => {
        if (active !== id) return active;
        const index = current.findIndex((file) => file.id === id);
        const fallback = next[Math.min(index, next.length - 1)];
        return fallback ? fallback.id : null;
      });
      return next;
    });
  }, []);

  const closeAll = useCallback(() => {
    setFiles([]);
    setActiveId(null);
  }, []);

  const value = useMemo<PreviewContextValue>(() => {
    const active =
      files.find((file) => file.id === activeId) ?? files[files.length - 1] ?? null;
    return {
      files,
      activeId: active ? active.id : null,
      active,
      openPreview,
      closePreview,
      closeAll,
      setActive: setActiveId,
      panelWidth: width,
      panelDragging: dragging,
      panelHandleProps: handleProps,
    };
  }, [
    files,
    activeId,
    openPreview,
    closePreview,
    closeAll,
    width,
    dragging,
    handleProps,
  ]);

  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}

export function usePreview(): PreviewContextValue {
  const context = useContext(PreviewContext);
  if (!context) {
    throw new Error("usePreview harus dipakai di dalam PreviewProvider");
  }
  return context;
}
