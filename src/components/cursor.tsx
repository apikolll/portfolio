"use client";

import { useEffect, useRef } from "react";
import styles from "./cursor.module.css";

/** A small circle that inverts what is under it. Replaces the arrow for mouse users only. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = ref.current;
    if (!cursor) return;
    const root = document.documentElement;
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    const supported = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (forced-colors: none)",
    );

    // The real cursor is only hidden while the circle is on screen.
    const hide = () => delete root.dataset.cursor;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !supported.matches) return hide();
      cursor.style.translate = `${event.clientX}px ${event.clientY}px`;
      root.dataset.cursor = "on";
    };
    const over = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a, button") : null;
      cursor.dataset.large = String(!!target && target.getAttribute("aria-disabled") !== "true");
    };

    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerover", over, options);
    root.addEventListener("pointerleave", hide, options);
    window.addEventListener("blur", hide, options);
    return () => {
      events.abort();
      hide();
    };
  }, []);

  return <div ref={ref} className={styles.cursor} aria-hidden="true" />;
}
