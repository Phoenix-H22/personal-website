"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";

import { resolveDossier } from "@/lib/portfolio/projects/orbit-dossiers";
import {
  isFounderBuilt,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import { PROJECTS_INDEX_PATH, projectPath } from "@/lib/portfolio/projects/project-routes";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import { OrbitArchitecture } from "@/components/portfolio/projects-orbit/orbit-architecture";
import { OrbitMechanicCard } from "@/components/portfolio/projects-orbit/orbit-mechanic-card";
import {
  onPlainClick,
  statusTone,
  tileId,
} from "@/components/portfolio/projects-orbit/orbit-utils";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

interface OrbitDossierProps {
  system: OrbitSystem;
  nextSystem: OrbitSystem;
  onClose: () => void;
  onNext: (slug: string) => void;
}

const FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
const SHARE_LABEL = "Share link";
const SHARE_RESET_MS = 2000;

/** Keeps Tab inside the dossier, also when focus has fallen back to the page. */
function trapTab(event: KeyboardEvent, dialog: HTMLElement) {
  // Controls of the closed architecture viewer are not on screen.
  const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const { activeElement } = document;
  const outside = !dialog.contains(activeElement);
  if (event.shiftKey && (outside || activeElement === first)) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && (outside || activeElement === last)) {
    event.preventDefault();
    first?.focus();
  }
}

function ShareButton({ system }: { system: OrbitSystem }) {
  const [label, setLabel] = useState(SHARE_LABEL);

  const share = async () => {
    const url = new URL(projectPath(system.slug), window.location.origin).toString();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: system.name, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setLabel("Link copied");
    } catch {
      setLabel("Copy the address above");
    }
    window.setTimeout(() => setLabel(SHARE_LABEL), SHARE_RESET_MS);
  };

  return (
    <button
      type="button"
      className={styles.actionButton}
      aria-live="polite"
      onClick={() => void share()}
    >
      {label}
    </button>
  );
}

export function OrbitDossier({ system, nextSystem, onClose, onNext }: OrbitDossierProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  const { slug, links, results, cover } = system;
  const { facts, problem, built, mechanisms, architecture } = resolveDossier(system);

  // Lock body scroll while open. Focus goes back to the tile of the project that
  // was opened first, also when it was opened from the map.
  const openedSlug = useRef(slug);
  useEffect(() => {
    const id = tileId(openedSlug.current);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.getElementById(id)?.focus({ preventScroll: true });
    };
  }, []);

  // Next keeps this overlay mounted, so every project starts at the top with
  // focus on its name. That also lets the arrow keys scroll the dossier.
  useEffect(() => {
    overlayRef.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, [slug]);

  // On the document: a click on plain text moves focus out of the dossier.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const dialog = dialogRef.current;
    // The architecture viewer is a modal of its own and handles its keys.
    if (!dialog || dialog.querySelector("dialog[open]")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab") {
      trapTab(event, dialog);
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  const meta: Array<{ label: string; value?: string }> = [
    { label: "My role", value: facts.role },
    { label: "Project", value: system.ownership },
    { label: "Status", value: system.statusNote },
    { label: "Made for", value: facts.madeFor },
    { label: "Team", value: facts.team },
    { label: "Period", value: facts.period },
    { label: "Stack", value: facts.stack.join(", ") },
  ];

  return (
    <div className={styles.dossier} ref={overlayRef}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close case study"
        tabIndex={-1}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={styles.dialog}
      >
        {/* Stays at the top of the screen while the case study scrolls. */}
        <div className={styles.dossierHeaderTop}>
          <p className={styles.dossierMeta}>
            <span>{system.systemType}</span>
            <span className={styles.statusMark}>
              <span
                className={styles.statusDot}
                data-tone={statusTone(system)}
                data-founder={isFounderBuilt(system)}
                aria-hidden="true"
              />
              <span>{system.status}</span>
            </span>
          </p>
          {/* A link, so it also works before the scripts have loaded. */}
          <a
            href={PROJECTS_INDEX_PATH}
            className={styles.dialogClose}
            onClick={onPlainClick(onClose)}
          >
            Close <span aria-hidden="true">✕</span>
          </a>
        </div>

        <div className={styles.dialogBody}>
          {/* Header: name, one sentence, and the role / project / stack ledger. */}
          <header className={styles.dossierHeader}>
            <h1 id={titleId} ref={titleRef} tabIndex={-1} className={styles.dossierTitle}>
              {system.name}
              <span className={styles.titleDot} aria-hidden="true">
                .
              </span>
            </h1>
            <p className={styles.dossierTagline}>{system.summary}</p>
            <dl className={styles.dossierMetaRow}>
              {meta.map(({ label, value }) =>
                value ? (
                  <div key={label} data-wide={label === "Stack"}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
          </header>

          {/* Preview: the product behind a browser chrome. */}
          <figure className={styles.preview}>
            <div className={styles.previewChrome}>
              <span className={styles.previewDots} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {links.map(({ href, label }, index) => (
                <a
                  key={href}
                  className={styles.previewUrl}
                  data-secondary={index > 0}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {index === 0 && system.status === "Live" ? (
                    <span className={styles.livePip} aria-hidden="true" />
                  ) : null}
                  <span>{label}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
              {links.length === 0 ? (
                <span className={styles.previewUrl} data-private="true">
                  No public address
                </span>
              ) : null}
            </div>
            <div className={styles.previewShot}>
              <LazyMedia
                key={slug}
                src={cover.src}
                alt={cover.alt}
                fill
                sizes="(max-width: 64rem) 100vw, 64rem"
                style={{ objectFit: cover.fit, objectPosition: cover.focal }}
                preload
              />
            </div>
            {cover.caption ? (
              <figcaption className={styles.previewCaption}>{cover.caption}</figcaption>
            ) : null}
          </figure>

          <section className={styles.act}>
            <h2 className={styles.actLabel}>The problem</h2>
            <p className={styles.actBody}>{problem}</p>
          </section>

          {/* What I built, alongside the numbers panel. */}
          <div className={styles.actGrid} data-solo={results.length === 0}>
            <section className={styles.act}>
              <h2 className={styles.actLabel}>
                {facts.team ? "What I worked on" : "What I built"}
              </h2>
              <p className={styles.actBody}>{built}</p>
            </section>
            {results.length > 0 ? (
              <section className={styles.numbersPanel}>
                <h2 className={styles.blockLabel}>Results</h2>
                <ul className={styles.numbersList}>
                  {results.map(({ value, label }) => (
                    <li key={label} className={styles.numberItem}>
                      <span className={styles.numberValue}>{value}</span>{" "}
                      <span className={styles.numberLabel}>{label}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          {/* Flip cards that explain how the system works. */}
          <section className={styles.cast}>
            <h2 className={styles.actLabel}>What actually makes it work</h2>
            <p className={styles.castHint}>
              Watch the mechanism run, then flip the card for the full explanation.
            </p>
            <ul className={styles.castGrid}>
              {mechanisms.map((mechanism) => (
                <OrbitMechanicCard
                  key={`${slug}-${mechanism.code}`}
                  slug={slug}
                  mechanism={mechanism}
                />
              ))}
            </ul>
          </section>

          <OrbitArchitecture key={slug} system={system} steps={architecture} />

          <footer className={styles.dossierEnd}>
            <p className={styles.dossierByline}>
              Case study by{" "}
              <Link href="/">
                {RECRUITER_PROFILE.name}, {RECRUITER_PROFILE.targetRoles[0]}
              </Link>
            </p>
            <div className={styles.dossierActions}>
              <Link className={styles.openLive} href="/#contact">
                Contact me
              </Link>
              <a className={styles.actionButton} href={RECRUITER_PROFILE.resume}>
                Resume
              </a>
              <a
                className={styles.actionButton}
                href={PROJECTS_INDEX_PATH}
                onClick={onPlainClick(onClose)}
              >
                All projects
              </a>
              <ShareButton key={slug} system={system} />
              <a
                className={styles.nextButton}
                href={projectPath(nextSystem.slug)}
                onClick={onPlainClick(() => onNext(nextSystem.slug))}
              >
                Next: {nextSystem.name} <span aria-hidden="true">→</span>
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
