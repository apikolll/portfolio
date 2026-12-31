import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Film } from "@/components/film";
import { SiteHeader } from "@/components/site-header";
import { Surface } from "@/components/surface/surface";
import { projects } from "@/content/site";
import styles from "./page.module.css";

// Any other address is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  return project ? { title: project.title, description: project.decision } : {};
}

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const index = projects.findIndex((item) => item.slug === slug);
  if (index === -1) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <main id="main">
      <div className={styles.top}>
        <Surface {...project.surface} />
        <SiteHeader />
        <h1 className={`display ${styles.title}`}>{project.title}</h1>
      </div>
      {project.film && <Film {...project.film} />}
      <div className={styles.body}>
        <dl className={styles.facts}>
          <div>
            <dt>Company</dt>
            <dd>{project.company}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>{project.period}</dd>
          </div>
          <div>
            <dt>My role</dt>
            <dd>{project.role}</dd>
          </div>
          {project.stack.length > 0 && (
            <div>
              <dt>Built with</dt>
              <dd>{project.stack.join(", ")}</dd>
            </div>
          )}
        </dl>
        <div className={styles.story}>
          <section>
            <h2>Problem</h2>
            <p>{project.problem}</p>
          </section>
          <section>
            <h2>Decision</h2>
            <p>{project.decision}</p>
          </section>
          <section>
            <h2>Result</h2>
            <p>{project.result}</p>
          </section>
          {project.details.length > 0 && (
            <section>
              <h2>More about it</h2>
              <ul className={styles.details}>
                {project.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <nav className={styles.next} aria-label="Projects">
        <Link href={`/work/${next.slug}`}>
          <span>Next project</span>
          <span className="heading">{next.title}</span>
        </Link>
        <Link className="link" href="/#work">
          All projects
        </Link>
      </nav>
    </main>
  );
}
