// Whether the animated surfaces are playing. Starts paused for visitors who
// ask their system for reduced motion; the button in the header can change it.
let playing: boolean | null = null;
const listeners = new Set<() => void>();

export function isPlaying(): boolean {
  if (playing === null) {
    playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return playing;
}

export function isPlayingOnServer(): boolean {
  return true;
}

export function togglePlaying(): void {
  playing = !isPlaying();
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
