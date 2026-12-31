import Image from "next/image";
import { Fragment } from "react";
import { ContactSection } from "@/components/contact-section";
import { ProjectPanels } from "@/components/project-panels";
import { SectionLink } from "@/components/section-link";
import { Shoreline } from "@/components/shoreline";
import { SiteHeader } from "@/components/site-header";
import { Surface } from "@/components/surface/surface";
import { about, experience, projects, site, skills } from "@/content/site";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main id="main">
      <section className={styles.hero} aria-label="Introduction">
        <div className={styles.sky}>
          <Surface shader="sky" text="#headline" mirror />
          <SiteHeader />
          <Shoreline motion="set">
            <h1 id="headline" className={`display ${styles.headline}`}>
              <Surface shader="letters" text="#headline" />
              {site.role.split(" ").map((word, index) => (
                <Fragment key={word}>
                  {index > 0 && " "}
                  <span data-word>{word}</span>
                </Fragment>
              ))}
            </h1>
          </Shoreline>
        </div>
        <div className={styles.intro}>
          <p>{site.intro}</p>
          <div className={styles.actions}>
            <SectionLink className="link" section="work">
              See selected work
            </SectionLink>
            <a className="button" href={`mailto:${site.email}`}>
              Email me
            </a>
          </div>
        </div>
      </section>

      <section id="work" className={styles.work} aria-labelledby="work-title">
        <div className={styles.workHead}>
          <h2 id="work-title" className="heading">
            Selected work
          </h2>
          <p>
            Four systems, each cut from its own material. Open one to read the problem, the decision
            and what changed.
          </p>
        </div>
        <ProjectPanels projects={projects} />
      </section>

      <section id="skills" className={styles.skills} aria-labelledby="skills-title">
        <div className={styles.glass}>
          <Surface shader="sky" />
        </div>
        <div className={styles.skillsText}>
          <h2 id="skills-title" className="heading">
            Top to bottom
          </h2>
          <p className={styles.skillsLead}>
            I’m comfortable at every height of a system, from the screen down to the servers.
          </p>
          <ul>
            {skills.map((skill) => (
              <li key={skill.name} className={styles.skill}>
                <h3>{skill.name}</h3>
                <p>{skill.about}</p>
                <p>{skill.tools}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="about"
        className={about.portrait ? styles.about : `${styles.about} ${styles.noPortrait}`}
        aria-labelledby="about-title">
        <div className={styles.aboutText}>
          <h2 id="about-title" className="heading">
            About
          </h2>
          <p className={styles.lead}>{about.lead}</p>
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph} className={styles.small}>
              {paragraph}
            </p>
          ))}
        </div>
        {about.portrait && (
          <div className={styles.portrait}>
            <Image
              src={about.portrait}
              alt={`Portrait of ${site.fullName}`}
              fill
              sizes="(max-width: 999px) 100vw, 480px"
            />
          </div>
        )}
      </section>

      <section className={styles.experience} aria-label="Experience">
        {experience.map((job) => (
          <div key={job.period}>
            <p className={`display ${styles.period}`}>{job.period}</p>
            <h2>{job.title}</h2>
            <p>{job.company}</p>
            <p>{job.about}</p>
          </div>
        ))}
      </section>

      <ContactSection />
    </main>
  );
}
