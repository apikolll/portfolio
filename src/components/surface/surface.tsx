"use client";

import { useEffect, useRef } from "react";
import type { ShaderName } from "./shaders";
import styles from "./surface.module.css";

type Props = { shader: ShaderName; kind?: number; text?: string; mirror?: boolean };

/** Fills its positioned parent with an animated picture. Decorative only. */
export function Surface({ shader, kind, text, mirror }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let remove = () => {};
    let cancelled = false;
    void import("./engine").then(({ addSurface }) => {
      if (!cancelled && ref.current) remove = addSurface(ref.current, { shader, kind, text, mirror });
    });
    return () => {
      cancelled = true;
      remove();
    };
  }, [shader, kind, text, mirror]);

  return (
    <span className={styles.frame} data-shader={shader} aria-hidden="true">
      <canvas ref={ref} className={styles.canvas} />
    </span>
  );
}
