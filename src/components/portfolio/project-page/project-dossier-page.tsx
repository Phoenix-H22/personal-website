import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { OrbitNav } from "@/components/portfolio/projects-orbit/orbit-nav";
import { JsonLd } from "@/components/seo/json-ld";
import { getProjectJsonLd } from "@/lib/metadata/projects";
import { getSiteUrl } from "@/lib/metadata/site";
import { getProjectBySlug } from "@/lib/portfolio/projects";
import type { CanonicalProjectSlug } from "@/lib/portfolio/projects/canonical-projects";
import {
  architecturePicture,
  resolveDossier,
} from "@/lib/portfolio/projects/orbit-dossiers";
import {
  getAdjacentSystems,
  getOrbitSystemBySlug,
  isFounderBuilt,
} from "@/lib/portfolio/projects/orbit-systems";
import { projectPath } from "@/lib/portfolio/projects/project-routes";
import styles from "@/styles/portfolio/project-page.module.scss";

export async function ProjectDossierPage({ slug }: { slug: CanonicalProjectSlug }) {
  const project = await getProjectBySlug(slug);
  const system = getOrbitSystemBySlug(slug);
  if (!project || !system) notFound();

  const { facts, problem, built, mechanisms } = resolveDossier(system);
  const { previous, next } = getAdjacentSystems(slug);
  const architecture = architecturePicture(slug);
  const [mainLink] = system.links;
  const siteUrl = getSiteUrl();

  return (
    <div className={styles.page}>
      <OrbitNav />

      <main id="main-content" className={styles.shell} tabIndex={-1}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/" prefetch={false}>
                Home
              </Link>
            </li>
            <li>
              <Link href="/projects" prefetch={false}>
                Projects
              </Link>
            </li>
            <li aria-current="page">{project.title}</li>
          </ol>
        </nav>

        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>
              <span>{system.systemType}</span>
              <span
                className={styles.statusDot}
                data-tone={system.status === "Live" ? "live" : "settled"}
                data-founder={isFounderBuilt(system)}
                aria-hidden="true"
              />
              <span>{system.status}</span>
            </p>
            <h1>
              {project.title}
              <span className={styles.titleDot} aria-hidden="true">
                .
              </span>
            </h1>
            <p className={styles.tagline}>{system.summary}</p>
            <dl className={styles.meta}>
              <div>
                <dt>Role</dt>
                <dd>{facts.role}</dd>
              </div>
              {facts.period ? (
                <div>
                  <dt>Period</dt>
                  <dd>{facts.period}</dd>
                </div>
              ) : null}
              <div>
                <dt>Stack</dt>
                <dd>{facts.stack.join(", ")}</dd>
              </div>
            </dl>
          </div>

          <figure className={styles.heroMedia}>
            <Image
              src={project.cover.src}
              alt={project.cover.alt}
              width={project.cover.width}
              height={project.cover.height}
              sizes="(max-width: 64rem) calc(100vw - 2rem), 36rem"
              priority
            />
            {system.cover.caption ? <figcaption>{system.cover.caption}</figcaption> : null}
          </figure>
        </header>

        <section className={styles.prose} aria-labelledby="problem-title">
          <h2 id="problem-title">The problem</h2>
          <p>{problem}</p>
        </section>

        <section className={styles.split} aria-labelledby="built-title">
          <div className={styles.prose}>
            <h2 id="built-title">What I built</h2>
            <p>{built}</p>
          </div>
          {system.results.length > 0 ? (
            <aside className={styles.numbers} aria-label="Results">
              <p className={styles.sectionLabel}>Results</p>
              <ul>
                {system.results.map(({ value, label }) => (
                  <li key={label}>
                    <span>{value}</span>
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </section>

        <section className={styles.mechanics} aria-labelledby="mechanics-title">
          <h2 id="mechanics-title">How it works</h2>
          <ol>
            {mechanisms.map(({ code, title, front, how }) => (
              <li key={code}>
                <h3>{title}</h3>
                <p>{front}</p>
                <p>{how}</p>
              </li>
            ))}
          </ol>
        </section>

        {architecture ? (
          <section className={styles.architecture} aria-labelledby="architecture-title">
            <h2 id="architecture-title">Architecture</h2>
            <figure>
              <Image
                src={architecture}
                alt={`${system.name} architecture diagram`}
                width={1600}
                height={900}
                sizes="(max-width: 64rem) calc(100vw - 2rem), 70rem"
                loading="lazy"
              />
            </figure>
          </section>
        ) : null}

        <section className={styles.stack} aria-labelledby="stack-title">
          <h2 id="stack-title">Stack</h2>
          <ul>
            {project.technologies.map((technology) => (
              <li key={technology}>{technology}</li>
            ))}
          </ul>
        </section>

        <div className={styles.actions}>
          {mainLink ? (
            <a
              className={styles.live}
              href={mainLink.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {mainLink.label} ↗
            </a>
          ) : null}
          <Link className={styles.mapLink} href="/projects" prefetch={false}>
            See all projects
          </Link>
        </div>

        <nav className={styles.sequence} aria-label="Project sequence">
          <Link href={projectPath(previous.slug)} prefetch={false}>
            <span>Previous</span>
            <strong>{previous.name}</strong>
          </Link>
          <Link href="/projects" prefetch={false}>
            All projects
          </Link>
          <Link href={projectPath(next.slug)} prefetch={false}>
            <span>Next</span>
            <strong>{next.name}</strong>
          </Link>
        </nav>
      </main>

      <JsonLd data={getProjectJsonLd(project, siteUrl)} />
    </div>
  );
}
