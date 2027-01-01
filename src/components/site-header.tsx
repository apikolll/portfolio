import Link from "next/link";
import { site } from "@/content/site";
import { Logo } from "./logo";
import { SectionLink } from "./section-link";
import { MotionToggle } from "./surface/motion-toggle";
import styles from "./site-header.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label={`${site.name}, home`}>
        <Logo />
      </Link>
      <nav aria-label="Main">
        <ul className={styles.links}>
          <li>
            <SectionLink section="work">Work</SectionLink>
          </li>
          <li className={styles.wide}>
            <SectionLink section="skills">Skills</SectionLink>
          </li>
          <li>
            <SectionLink section="about">About</SectionLink>
          </li>
          <li>
            <SectionLink section="contact">Contact</SectionLink>
          </li>
        </ul>
      </nav>
      <MotionToggle />
    </header>
  );
}
