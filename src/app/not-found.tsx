import type { Metadata } from "next";

import { PortfolioNavigation } from "@/components/portfolio/navigation/portfolio-navigation";
import { Button } from "@/components/ui/button";
import { ORBIT_COUNTS } from "@/lib/portfolio/projects/orbit-systems";
import styles from "@/styles/portfolio/system-page.module.scss";

export const metadata: Metadata = {
  title: "This page does not exist",
};

export default function NotFound() {
  return (
    <>
      <PortfolioNavigation page="other" />
      <main id="main-content" tabIndex={-1}>
        <div className={styles.page}>
          <h1 className={styles.title}>This page does not exist</h1>
          <p className={styles.text}>
            The link may be old or mistyped. All {ORBIT_COUNTS.total} projects are still here.
          </p>
          <div className={styles.actions}>
            <Button variant="primary" href="/projects">
              See all projects
            </Button>
            <Button href="/">Home</Button>
            <Button variant="text" href="/#contact">
              Contact me
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}
