"use client";

import { cancelFrame, frame } from "motion/react";
import { useEffect } from "react";

type Lenis = InstanceType<typeof import("lenis").default>;

/**
 * Eases mouse wheel and trackpad scrolling. Touch screens and visitors who ask
 * for reduced motion keep the browser's own scrolling.
 */
export function SmoothScroll() {
  useEffect(() => {
    const wanted = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let lenis: Lenis | null = null;
    let closed = false;

    // Runs in Motion's loop, so the page and everything that follows it move together.
    const step = ({ timestamp }: { timestamp: number }) => lenis?.raf(timestamp);
    // A press, or going back, stops the glide so it cannot fight the next move.
    const settle = () => lenis?.reset();

    const update = async () => {
      if (!wanted.matches) {
        lenis?.destroy();
        lenis = null;
        return;
      }
      const { default: Lenis } = await import("lenis");
      if (closed || lenis || !wanted.matches) return;
      lenis = new Lenis({ lerp: 0.1, stopInertiaOnNavigate: true });
    };

    void update();
    frame.update(step, true);
    wanted.addEventListener("change", update);
    window.addEventListener("pointerdown", settle);
    window.addEventListener("popstate", settle);
    return () => {
      closed = true;
      cancelFrame(step);
      wanted.removeEventListener("change", update);
      window.removeEventListener("pointerdown", settle);
      window.removeEventListener("popstate", settle);
      lenis?.destroy();
    };
  }, []);

  return null;
}
