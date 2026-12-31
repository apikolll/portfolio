"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Project } from "@/content/site";
import { isPlaying, isPlayingOnServer, subscribe } from "./surface/motion-store";
import styles from "./film.module.css";

/**
 * A short silent loop. It loads and plays only while on screen, and follows the
 * site's motion setting until its own button is used.
 */
export function Film({ src, poster, label, caption }: NonNullable<Project["film"]>) {
  const ref = useRef<HTMLVideoElement>(null);
  const motion = useSyncExternalStore(subscribe, isPlaying, isPlayingOnServer);
  // The visitor's choice lasts until the site's setting changes.
  const [choice, setChoice] = useState<{ motion: boolean; play: boolean } | null>(null);
  const playing = choice?.motion === motion ? choice.play : motion;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true; // browsers refuse to start a video that could make sound
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!playing || !entry.isIntersecting) return video.pause();
        video.play().catch((error: DOMException) => {
          // Refused, for example by low power mode. Show the play button instead.
          if (error.name === "NotAllowedError") setChoice({ motion, play: false });
        });
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [playing, motion]);

  const action = playing ? "Pause the video" : "Play the video";
  return (
    <figure className={styles.film}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        width={1280}
        height={720}
        preload="none"
        aria-label={label}
        muted
        loop
        playsInline
      />
      <figcaption>
        <span>{caption}</span>
        <button
          type="button"
          onClick={() => setChoice({ motion, play: !playing })}
          aria-label={action}
          title={action}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            {playing ? <path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" /> : <path d="M6 3.5 16 10 6 16.5z" />}
          </svg>
        </button>
      </figcaption>
    </figure>
  );
}
