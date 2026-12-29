"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { YEAR_2026_PATH } from "@/lib/metadata/year-2026";
import { isInviteHidden, rememberInviteClosed, rememberYearVisited } from "@/lib/year-2026/invite";
import styles from "@/styles/portfolio/year-invite.module.scss";

/** Long enough to read the name first. */
const WAIT_MS = 1500;

/**
 * A card in the corner that leads to /2026. It never blocks the page: it takes no
 * focus and leaves with the hero. Once followed it stays away for the visit, once closed for a week.
 */
export function YearInvite() {
  const [wanted, setWanted] = useState(false);
  const [pictureReady, setPictureReady] = useState(false);
  const [onHero, setOnHero] = useState(true);

  useEffect(() => {
    if (isInviteHidden()) return;
    const timer = window.setTimeout(() => setWanted(true), WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const hero = document.getElementById("proof-stage");
    if (!wanted || !hero) return;
    const watcher = new IntersectionObserver(([entry]) => setOnHero(entry.isIntersecting), {
      rootMargin: "0px 0px -60% 0px",
    });
    watcher.observe(hero);
    return () => watcher.disconnect();
  }, [wanted]);

  if (!wanted) return null;

  const close = () => {
    rememberInviteClosed();
    setWanted(false);
  };

  return (
    <aside className={styles.card} data-shown={pictureReady && onHero} aria-label="My year in 3D">
      <div className={styles.picture}>
        <picture>
          <source media="(max-width: 47.99rem)" srcSet="/2026/city-card-phone.webp" width={240} height={300} />
          { }
          <img
            src="/2026/city-card.webp"
            alt=""
            width={760}
            height={304}
            onLoad={() => setPictureReady(true)}
            onError={() => setPictureReady(true)}
          />
        </picture>
      </div>
      <div className={styles.text}>
        <p className={styles.title}>I turned my 2026 into a 3D city</p>
        <Link className={styles.go} href={YEAR_2026_PATH} onClick={rememberYearVisited}>
          Fly through it
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <button type="button" className={styles.close} onClick={close} aria-label="Close">
        <X size={18} aria-hidden="true" />
      </button>
    </aside>
  );
}
