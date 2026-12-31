"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

interface WidthStore {
  listeners: Set<() => void>;
}

const stores = new Map<string, WidthStore>();

function storeFor(key: string): WidthStore {
  let store = stores.get(key);
  if (!store) {
    store = { listeners: new Set() };
    stores.set(key, store);
  }
  return store;
}

function emit(key: string) {
  storeFor(key).listeners.forEach((listener) => listener());
}

function readWidth(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw === null ? Number.NaN : Number(raw);
    if (Number.isFinite(parsed)) {
      return Math.min(max, Math.max(min, parsed));
    }
  } catch {
    // localStorage tidak tersedia (mode privat / SSR)
  }
  return fallback;
}

export function writeStoredWidth(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.round(value)));
  } catch {
    // abaikan
  }
  emit(key);
}

export function useStoredWidth(
  key: string,
  fallback: number,
  min: number,
  max: number
): number {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const store = storeFor(key);
      store.listeners.add(onChange);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) onChange();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        store.listeners.delete(onChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key]
  );

  const getSnapshot = useCallback(
    () => readWidth(key, fallback, min, max),
    [key, fallback, min, max]
  );

  const getServerSnapshot = useCallback(() => fallback, [fallback]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export interface ResizableWidthOptions {
  key: string;
  /** "left" = handle di sisi kiri panel (drag ke kiri memperlebar), "right" = handle di kanan. */
  side: "left" | "right";
  defaultWidth: number;
  min: number;
  max: number;
}

/**
 * Mengatur lebar panel yang bisa ditarik (drag) lewat handle, lengkap dengan
 * dukungan keyboard (tombol panah), double-click untuk reset, dan persistensi
 * ke localStorage.
 */
export function useResizableWidth({
  key,
  side,
  defaultWidth,
  min,
  max,
}: ResizableWidthOptions) {
  const width = useStoredWidth(key, defaultWidth, min, max);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const clamp = useCallback(
    (value: number) => {
      const viewportMax =
        typeof window === "undefined" ? max : Math.max(min, window.innerWidth - 360);
      return Math.round(Math.min(Math.min(max, viewportMax), Math.max(min, value)));
    },
    [max, min]
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startWidth: width };
    setDragging(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const delta = event.clientX - drag.startX;
    // Handle di kiri panel: geser ke kiri (delta negatif) memperlebar panel.
    const next = side === "left" ? drag.startWidth - delta : drag.startWidth + delta;
    writeStoredWidth(key, clamp(next));
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.shiftKey ? 48 : 16;
    const grow = side === "left" ? event.key === "ArrowLeft" : event.key === "ArrowRight";
    writeStoredWidth(key, clamp(width + (grow ? step : -step)));
  };

  const reset = () => writeStoredWidth(key, clamp(defaultWidth));

  const handleProps = {
    role: "separator" as const,
    "aria-orientation": "vertical" as const,
    "aria-valuemin": min,
    "aria-valuemax": max,
    "aria-valuenow": Math.round(width),
    tabIndex: 0,
    onPointerDown,
    onPointerMove,
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag,
    onDoubleClick: reset,
    onKeyDown,
  };

  return { width, dragging, reset, handleProps };
}
