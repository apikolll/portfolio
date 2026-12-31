"use client";

import { useEffect, useRef, useState } from "react";

type State = "idle" | "copied" | "selected";

const labels: Record<State, string> = {
  idle: "Copy address",
  copied: "Address copied",
  selected: "Address selected",
};

export function CopyAddress({ email }: { email: string }) {
  const [state, setState] = useState<State>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let next: State = "copied";
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Clipboard access needs HTTPS and permission. Select the address instead.
      const address = document.getElementById("email");
      if (address) window.getSelection()?.selectAllChildren(address);
      next = "selected";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 4000);
  }

  return (
    <>
      <button type="button" className="button" style={{ minWidth: "12.5rem" }} onClick={copy}>
        {labels[state]}
      </button>
      <span role="status" className="visually-hidden">
        {state === "idle" ? "" : labels[state]}
      </span>
    </>
  );
}
