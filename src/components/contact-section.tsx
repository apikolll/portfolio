import { site } from "@/content/site";
import { CopyAddress } from "./copy-address";
import { Shoreline } from "./shoreline";
import { Surface } from "./surface/surface";
import styles from "./contact-section.module.css";

const links = [
  { label: "GitHub", href: site.links.github },
  { label: "LinkedIn", href: site.links.linkedin },
  { label: "Résumé (PDF)", href: site.links.resume },
];

export function ContactSection() {
  return (
    <section id="contact" className={styles.contact} aria-label="Contact">
      <div className={styles.sky}>
        <Surface shader="sky" text="#email" />
        <Shoreline motion="rise">
          <a
            id="email"
            className={`display ${styles.email}`}
            href={`mailto:${site.email}`}
            // Capitals in this font average about 0.424em wide, so this fills one line.
            style={{ "--letters": site.email.length } as React.CSSProperties}
          >
            {site.email}
          </a>
        </Shoreline>
      </div>
      <div className={styles.row}>
        <p>Have a role to fill, a project to build, or a system that is hard to change? Write to me.</p>
        <ul className={styles.links}>
          {links.map(
            ({ label, href }) =>
              href && (
                <li key={label}>
                  <a className="link" href={href}>
                    {label}
                  </a>
                </li>
              ),
          )}
        </ul>
        <CopyAddress email={site.email} />
      </div>
    </section>
  );
}
