import Link from "next/link";
import { Fragment } from "react";

import { HeroPromoVideo } from "@/components/portfolio/hero/hero-promo-video";
import { LivingToolchain } from "@/components/portfolio/hero/living-toolchain";
import { RecruiterBriefSection } from "@/components/portfolio/recruiter/recruiter-brief-section";
import { YEAR_2026_PATH } from "@/lib/metadata/year-2026";
import { ADAPTIVE_HERO_CONTENT } from "@/lib/portfolio/adaptive-hero";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import styles from "@/styles/portfolio/adaptive-engineer-hero.module.scss";

export function AdaptiveEngineerHero() {
  return (
    <section
      id="proof-stage"
      className={styles.hero}
      aria-labelledby="adaptive-hero-name"
      data-adaptive-engineer-hero
    >
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.heroShell}>
        <div className={styles.composition}>
          <div className={styles.narrative} data-hero-narrative>
            <p className={styles.eyebrow}>
              <strong>{ADAPTIVE_HERO_CONTENT.identity}</strong>
              <Link className={styles.yearLink} href={YEAR_2026_PATH}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="M1 15V8h4v7M6 15V2h4v13M11 15V6h4v9" />
                </svg>
                My 2026 in 3D
              </Link>
            </p>
            <h1 id="adaptive-hero-name" className={styles.name}>
              {ADAPTIVE_HERO_CONTENT.name}
            </h1>
            <p className={styles.locationLine}>{ADAPTIVE_HERO_CONTENT.location}</p>
            {/* Desktop/tablet: belief stack + support linked by a left rail.
                Mobile: one compact manifesto paragraph (CSS swaps visibility). */}
            <div className={styles.beliefRail}>
              <div className={styles.beliefRailTrack} aria-hidden="true">
                <span className={styles.beliefRailNode} data-node="start" />
                <span className={styles.beliefRailStem} />
                <span className={styles.beliefRailNode} data-node="join" />
                <span className={styles.beliefRailStem} data-fade="true" />
                <span className={styles.beliefRailNode} data-node="end" />
              </div>
              <div className={styles.beliefRailCopy}>
                <p className={styles.statement}>
                  <span>{ADAPTIVE_HERO_CONTENT.statement[0]}</span>
                  <span>{ADAPTIVE_HERO_CONTENT.statement[1]}</span>
                  <span>
                    and ship what <strong>survives production.</strong>
                  </span>
                </p>
                <p className={styles.support}>{ADAPTIVE_HERO_CONTENT.support}</p>
              </div>
            </div>
            <p className={styles.manifesto}>{ADAPTIVE_HERO_CONTENT.manifesto}</p>
            <LivingToolchain />
            <p className={styles.stackLine}>{ADAPTIVE_HERO_CONTENT.stack}</p>

            <p className={styles.proofRibbon} data-proof-ribbon>
              {ADAPTIVE_HERO_CONTENT.proof.map((fact, index) => (
                <Fragment key={fact}>
                  {index > 0 ? " " : null}
                  <strong>{fact}</strong>
                </Fragment>
              ))}
            </p>

            <nav className={styles.actions} aria-label="Portfolio actions">
              <a className={styles.primaryAction} href="#work">
                See my projects
              </a>
              <RecruiterBriefSection />
              <a className={styles.resumeAction} href={RECRUITER_PROFILE.resume} download>
                Resume (PDF)
              </a>
            </nav>
          </div>

          <HeroPromoVideo />
        </div>
      </div>
    </section>
  );
}
