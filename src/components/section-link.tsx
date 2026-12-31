"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

const plainClick = (event: MouseEvent) =>
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/**
 * Links to a section of the home page. A plain <a href="#work"> adds a history
 * entry the router ignores, so Back gets stuck; and the router does nothing when
 * the address already has the hash, so a second click would not scroll.
 */
export function SectionLink({ section, ...props }: { section: string } & Omit<ComponentProps<typeof Link>, "href">) {
  return (
    <Link
      {...props}
      href={`/#${section}`}
      onClick={(event) => {
        const target = document.getElementById(section);
        if (!target || !plainClick(event) || location.hash !== `#${section}`) return;
        event.preventDefault();
        target.scrollIntoView();
      }}
    />
  );
}

/** Moves past the menu without touching the address, for the same reason. */
export function SkipLink() {
  return (
    <a
      className="skip"
      href="#main"
      onClick={(event) => {
        const main = document.getElementById("main");
        if (!main || !plainClick(event)) return;
        event.preventDefault();
        main.tabIndex = -1;
        main.focus();
      }}
    >
      Skip to content
    </a>
  );
}
