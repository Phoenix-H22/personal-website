import Link from "next/link";
import type { ReactNode } from "react";

import { OrbitNav } from "@/components/portfolio/projects-orbit/orbit-nav";
import { Button } from "@/components/ui/button";
import { CityStage } from "@/components/year-2026/city-stage";
import { LastPlot } from "@/components/year-2026/last-plot";
import { MotionToggle } from "@/components/year-2026/motion-toggle";
import {
  APPS,
  CHANNELS,
  CLIENT_PLATFORMS,
  CONTRIBUTIONS,
  EVALS,
  MACHINE_LINKS,
  PAYMENT_GATEWAYS,
  REPOSITORIES,
  SAAS_LINKS,
  STACK,
  STORE_APPS,
  TABLES,
  TABLES_DROPPED,
  type YearItem,
} from "@/content/year-2026";
import { MotionPreferenceProvider } from "@/lib/motion-preference-context";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import type { StopId } from "@/lib/year-2026/city/track";
import styles from "@/styles/portfolio/year-2026.module.scss";

function Stop({ id, title, children }: { id: StopId; title: string; children: ReactNode }) {
  return (
    <section id={id} className={styles.stop} data-stop={id} aria-labelledby={`year-${id}`}>
      <div className={styles.words}>
        <h2 id={`year-${id}`}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

/** What only the city shows, for screen readers and for a browser without 3D. */
function Drawn({ children }: { children: ReactNode }) {
  return <p className={styles.drawn}>{children}</p>;
}

/** `group` names the links that light up one by one while the camera passes. */
function ProjectLinks({ items, group }: { items: readonly YearItem[]; group?: string }) {
  return items.map(({ name, slug }) =>
    slug ? (
      <li key={name}>
        <Link data-near-group={group} href={`/projects/${slug}`}>
          {name}
        </Link>
      </li>
    ) : null,
  );
}

export function Year2026Page() {
  const { whyBefore, whyAfter } = EVALS;
  return (
    <MotionPreferenceProvider>
      <a className={styles.skipLink} href="#contact">
        Skip the tour
      </a>
      <OrbitNav activeId={null} />
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <CityStage>
          <section id="arrival" className={styles.stop} data-stop="arrival" aria-labelledby="year-arrival">
            <div className={styles.words}>
              <h1 id="year-arrival">The city I built in 2026</h1>
              <p>
                I&apos;m Abdalrhman Alkady, a software engineer. Scroll to fly through what I shipped this year.
              </p>
            </div>
          </section>
          <Stop id="apps" title="Four mobile apps">
            <ul className={styles.links}>
              <ProjectLinks items={APPS} group="app" />
            </ul>
          </Stop>
          <Stop id="inbox" title={`${CHANNELS.length} channels, one inbox`}>
            <p>Every message and comment lands in the sales system (CRM) I work on.</p>
            <Drawn>{CHANNELS.join(", ")}.</Drawn>
          </Stop>
          <Stop id="agents" title="Two AI agents at work">
            <p>
              One sells on WhatsApp. One answers questions inside a company&apos;s ERP system.
            </p>
            <p className={styles.live}>
              <span data-live="answers">{whyAfter.passed}</span> of {whyAfter.total} hard questions right, up from{" "}
              {whyBefore.passed}
            </p>
          </Stop>
          <Stop id="machines" title="Code that opens doors">
            <p>I wrote backend code for three kinds of machines.</p>
            <button type="button" className={styles.try} data-try>
              Open a door
            </button>
            <ul className={styles.links}>
              <ProjectLinks items={MACHINE_LINKS} group="machine" />
            </ul>
          </Stop>
          <Stop id="tables" title={`From ${TABLES.before} tables to ${TABLES.after}`}>
            <p>
              I rebuilt the CRM database and dropped {TABLES_DROPPED} tables on the way.
            </p>
            <p className={styles.live} aria-hidden="true">
              <span data-live="tables">{TABLES.after}</span> still standing
            </p>
          </Stop>
          <Stop id="street" title="Seven more products">
            <p>Three store apps, two SaaS products and two client platforms.</p>
            <ul className={styles.links}>
              <ProjectLinks items={SAAS_LINKS} />
            </ul>
            <Drawn>
              Store apps: {STORE_APPS.join(", ")}. Client platforms: {CLIENT_PLATFORMS.join(", ")}. Built with:{" "}
              {STACK.join(", ")}. Payments: {PAYMENT_GATEWAYS.join(", ")}.
            </Drawn>
          </Stop>
          <Stop id="github" title="My year on GitHub">
            <p>Each floor is a week and each window is a day. Pick a window to see its day.</p>
            <p className={styles.live}>
              <span data-live="contributions">{CONTRIBUTIONS.toLocaleString("en")}</span> contributions{" "}
              <span className={styles.wraps}>in {REPOSITORIES} repositories</span>
            </p>
          </Stop>
          <Stop id="dawn" title="Next: 2027">
            <p>There is room for one more building. Want yours here?</p>
            <div className={styles.actions}>
              <Button variant="primary" href={`mailto:${RECRUITER_PROFILE.email}`}>
                Email me
              </Button>
              <Button href="/projects">Projects</Button>
              <Button href={RECRUITER_PROFILE.resume}>CV</Button>
            </div>
          </Stop>
        </CityStage>

        <section className={styles.ending} id="contact" tabIndex={-1} aria-labelledby="year-ending">
          <div className={styles.offer}>
            <h2 id="year-ending">Hiring, or building something like this?</h2>
            <div className={styles.actions}>
              <Button variant="primary" href={`mailto:${RECRUITER_PROFILE.email}`}>
                Email me
              </Button>
              <Button href="/projects">See the projects</Button>
            </div>
            <ul className={styles.links}>
              <li>
                <a href={RECRUITER_PROFILE.resume}>CV</a>
              </li>
              <li>
                <a href={RECRUITER_PROFILE.linkedin}>LinkedIn</a>
              </li>
              <li>
                <a href={RECRUITER_PROFILE.github}>GitHub</a>
              </li>
            </ul>
          </div>
          <LastPlot />
          <div className={styles.foot}>
            <a href="#arrival">Back to the start</a>
            <MotionToggle />
          </div>
        </section>
      </main>
    </MotionPreferenceProvider>
  );
}
