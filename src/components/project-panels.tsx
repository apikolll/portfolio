"use client";

import Link from "next/link";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { Project } from "@/content/site";
import { Surface } from "./surface/surface";
import styles from "./project-panels.module.css";

const OPEN = "3.154fr";
const CLOSED = "1fr";
const NOTES_IN_VIEW = 170; // pixels: a label and three or four lines
const ease = [0.22, 1, 0.36, 1] as const;

/** A row for each company, with up to four projects. */
export function ProjectPanels({ projects }: { projects: Project[] }) {
  return [...new Set(projects.map(({ company }) => company))].map((company) => (
    <ProjectRow key={company} projects={projects.filter((item) => item.company === company)} />
  ));
}

/** One project per row is always open. Its notes sit under the row, or under its panel on small screens. */
function ProjectRow({ projects }: { projects: Project[] }) {
  const [openSlug, setOpenSlug] = useState(projects[0].slug);
  const [changed, setChanged] = useState(false);
  const pressed = useRef<{ button: HTMLButtonElement; top: number } | null>(null);

  // When panels are stacked, closing one above moves the rest up. Keep the
  // panel that was pressed where it is on screen.
  useLayoutEffect(() => {
    if (!pressed.current) return;
    const { button, top } = pressed.current;
    pressed.current = null;
    const shift = button.getBoundingClientRect().top - top;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
    // The panel only shows a title, so make sure the start of its notes is in view.
    const notes = document.getElementById(`${openSlug}-notes`);
    const below = notes ? notes.getBoundingClientRect().top - (window.innerHeight - NOTES_IN_VIEW) : 0;
    if (below > 0) window.scrollBy({ top: below });
  }, [openSlug]);

  // Fade only when a panel is opened, so the first one is readable straight away.
  const fadeFrom = changed ? { opacity: 0 } : false;

  const columns = Object.fromEntries(
    projects.map((project, index) => [`--c${index}`, project.slug === openSlug ? OPEN : CLOSED]),
  );

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <m.div
          className={styles.panels}
          style={
            {
              "--count": projects.length,
              "--columns": projects.map((_, index) => `minmax(0, var(--c${index}))`).join(" "),
            } as React.CSSProperties
          }
          initial={false}
          animate={columns}
          transition={{ duration: 0.8, ease }}
        >
          {projects.map((project) => {
            const open = project.slug === openSlug;
            const notes = `${project.slug}-notes`;
            const button = `${project.slug}-button`;
            return (
              <Fragment key={project.slug}>
                <h3 className={styles.panel} data-open={open}>
                  <button
                    id={button}
                    type="button"
                    aria-expanded={open}
                    aria-controls={open ? notes : undefined}
                    aria-disabled={open}
                    onClick={(event) => {
                      if (open) return;
                      const target = event.currentTarget;
                      pressed.current = { button: target, top: target.getBoundingClientRect().top };
                      setChanged(true);
                      setOpenSlug(project.slug);
                    }}
                  >
                    <Surface {...project.surface} />
                    <m.span
                      key={String(open)}
                      className={styles.label}
                      initial={fadeFrom}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4, delay: 0.25 }}
                    >
                      <span className={`display ${styles.title}`}>{project.title}</span>
                      <span className={styles.meta}>
                        {project.company}, {project.period}
                      </span>
                    </m.span>
                  </button>
                </h3>
                {open && (
                  <m.div
                    id={notes}
                    role="region"
                    aria-labelledby={button}
                    className={styles.notes}
                    initial={fadeFrom}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.25 }}
                  >
                    <dl>
                      <div>
                        <dt>Problem</dt>
                        <dd>{project.problem}</dd>
                      </div>
                      <div>
                        <dt>Decision</dt>
                        <dd>{project.decision}</dd>
                      </div>
                      <div>
                        <dt>Result</dt>
                        <dd>{project.result}</dd>
                      </div>
                      <div>
                        <dt>My role</dt>
                        <dd>
                          {project.role}
                          {project.stack.length > 0 && ` ${project.stack.join(", ")}.`}
                        </dd>
                      </div>
                    </dl>
                    <Link className="link" href={`/work/${project.slug}`}>
                      See the full project
                      <span className="visually-hidden">: {project.title}</span>
                    </Link>
                  </m.div>
                )}
              </Fragment>
            );
          })}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  );
}
