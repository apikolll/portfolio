"use client";

import { useScroll } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import styles from "./shoreline.module.css";

const ranges = {
  // Gone by the time the shore reaches the top of the screen.
  set: ["start start", "0.6 start"],
  // Standing once the whole scene is on screen.
  rise: ["0.7 end", "end end"],
} as const;

/**
 * Holds one piece of text that stands on the shore of the scene around it, and
 * sinks behind it ("set") or comes up from it ("rise") with the scroll. How far
 * it travels is --travel, in CSS. Without JavaScript the text just stands there.
 */
export function Shoreline({ motion, children }: { motion: "set" | "rise"; children: ReactNode }) {
  const shore = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: scene, offset: [...ranges[motion]] });

  useEffect(() => {
    const update = (progress: number) => {
      const sink = motion === "set" ? progress : 1 - progress;
      shore.current?.style.setProperty("--sink", sink.toFixed(4));
    };
    update(scrollYProgress.get());
    return scrollYProgress.on("change", update);
  }, [motion, scrollYProgress]);

  return (
    <div
      ref={(node) => {
        shore.current = node;
        scene.current = node?.parentElement ?? null;
      }}
      className={styles.shoreline}
    >
      {children}
    </div>
  );
}
