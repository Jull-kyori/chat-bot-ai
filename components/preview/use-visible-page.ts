"use client";

import { useEffect, useState } from "react";
import type { RefObject } from "react";

/**
 * Menghitung indeks halaman yang paling dekat dengan titik tengah area scroll.
 * Dipakai oleh pratinjau PDF & DOCX untuk badge "Halaman x / y".
 */
export function useVisiblePage(
  scrollRef: RefObject<HTMLElement | null>,
  pageSelector: string,
  version: unknown
): number {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const pages = Array.from(
        scroller.querySelectorAll<HTMLElement>(pageSelector)
      );
      if (pages.length === 0) return;

      const scrollerRect = scroller.getBoundingClientRect();
      const center = scrollerRect.top + scrollerRect.height / 2;
      let best = 0;
      let bestDistance = Number.POSITIVE_INFINITY;

      pages.forEach((page, pageIndex) => {
        const rect = page.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = pageIndex;
        }
      });

      setIndex((previous) => (previous === best ? previous : best));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    schedule();
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
    };
  }, [scrollRef, pageSelector, version]);

  return index;
}
