import type { Metadata } from "next";
import Link from "next/link";

import { PortfolioNavigation } from "@/components/portfolio/navigation/portfolio-navigation";
import { ORBIT_COUNTS } from "@/lib/portfolio/projects/orbit-systems";
import styles from "@/styles/portfolio/system-page.module.scss";

export const metadata: Metadata = {
  title: "This page does not exist",
};

export default function NotFound() {
  return (
    <div className={styles.page}>
      <PortfolioNavigation page="system" />
      <main id="main-content" className={styles.content} tabIndex={-1}>
        <p className={styles.eyebrow}>404 / PAGE NOT FOUND</p>
        <h1 className={styles.title}>This page does not exist.</h1>
        <p className={styles.text}>
          The link may be old or mistyped. All {ORBIT_COUNTS.total} projects are still here.
        </p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/projects">
            See all projects
          </Link>
          <Link href="/">Home</Link>
          <Link href="/#contact">Contact me</Link>
        </div>
      </main>
    </div>
  );
}
