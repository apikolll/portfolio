"use client";

import { useSyncExternalStore } from "react";
import { isPlaying, isPlayingOnServer, subscribe, togglePlaying } from "./motion-store";
import styles from "./motion-toggle.module.css";

export function MotionToggle() {
  const playing = useSyncExternalStore(subscribe, isPlaying, isPlayingOnServer);
  const label = playing ? "Pause the background" : "Play the background";
  return (
    <button type="button" className={styles.toggle} onClick={togglePlaying} aria-label={label} title={label}>
      <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        {playing ? <path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" /> : <path d="M6 3.5 16 10 6 16.5z" />}
      </svg>
    </button>
  );
}
