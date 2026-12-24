"use client";

import { useEffect, useRef } from "react";

import { PortfolioNavigation } from "@/components/portfolio/navigation/portfolio-navigation";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import styles from "@/styles/portfolio/system-page.module.scss";

/** Never shows the error itself. React already logs it to the console. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The page the visitor was on is gone, and keyboard focus with it.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <div className={styles.page}>
      <PortfolioNavigation page="system" />
      <main id="main-content" className={styles.content} tabIndex={-1}>
        <p className={styles.eyebrow}>ERROR / PAGE NOT LOADED</p>
        <h1 ref={titleRef} className={styles.title} tabIndex={-1}>
          This page did not load.
        </h1>
        <p className={styles.text}>
          Try again. If it keeps failing, email me and I will send you what you need.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => retry()}>
            Try again
          </button>
          <a href={`mailto:${RECRUITER_PROFILE.email}`}>Email me</a>
        </div>
      </main>
    </div>
  );
}
