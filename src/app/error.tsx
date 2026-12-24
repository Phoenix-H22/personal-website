"use client";

import { useEffect, useRef } from "react";

import { PortfolioNavigation } from "@/components/portfolio/navigation/portfolio-navigation";
import { Button } from "@/components/ui/button";
import { RECRUITER_PROFILE } from "@/lib/portfolio/recruiter-profile";
import styles from "@/styles/portfolio/system-page.module.scss";

/** Never shows the error itself. React already logs it to the console. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The page the visitor was on is gone, and keyboard focus with it.
  useEffect(() => titleRef.current?.focus(), []);

  return (
    <>
      <PortfolioNavigation page="other" />
      <main id="main-content" tabIndex={-1}>
        <div className={styles.page}>
          <h1 ref={titleRef} className={styles.title} tabIndex={-1}>
            This page did not load
          </h1>
          <p className={styles.text}>
            Try again. If it keeps failing, email me and I will send you what you need.
          </p>
          <div className={styles.actions}>
            <Button variant="primary" onClick={retry}>
              Try again
            </Button>
            <Button href={`mailto:${RECRUITER_PROFILE.email}`}>Email me</Button>
          </div>
        </div>
      </main>
    </>
  );
}
