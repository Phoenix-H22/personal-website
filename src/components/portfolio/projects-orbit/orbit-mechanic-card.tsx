"use client";

import { useEffect, useRef, useState } from "react";

import { OrbitMechanicDiagram } from "@/components/portfolio/projects-orbit/orbit-mechanic-diagram";
import { useOnScreen } from "@/lib/use-on-screen";
import type { ProjectMechanism } from "@/types/portfolio-ui";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

interface OrbitMechanicCardProps {
  slug: string;
  mechanism: ProjectMechanism;
}

/**
 * One "How it works" card. The front shows the idea and its animated diagram;
 * pressing it anywhere flips it in 3D to the full explanation. Both faces share
 * one grid cell, so the card is always as tall as its longer face.
 */
export function OrbitMechanicCard({ slug, mechanism }: OrbitMechanicCardProps) {
  const { code, title, front, how } = mechanism;
  const [flipped, setFlipped] = useState(false);
  const diagramRef = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(diagramRef);

  useEffect(() => {
    const svg = diagramRef.current?.querySelector("svg");
    if (onScreen) svg?.unpauseAnimations();
    else svg?.pauseAnimations();
  }, [onScreen]);

  return (
    <li className={styles.mechCard} data-flipped={flipped}>
      <div className={styles.mechInner}>
        <div className={styles.mechFace} data-face="front" aria-hidden={flipped}>
          <p className={styles.mechCode} aria-hidden="true">
            {code}
          </p>
          <h3 className={styles.mechTitle}>{title}</h3>
          <p className={styles.mechText}>{front}</p>
          {/* The text on both faces says the same in words. */}
          <div ref={diagramRef} className={styles.mechDiagram} aria-hidden="true">
            <OrbitMechanicDiagram slug={slug} code={code} />
          </div>
          <p className={styles.mechHint} aria-hidden="true">
            How it works ↻
          </p>
        </div>
        <div className={styles.mechFace} data-face="back" aria-hidden={!flipped}>
          <p className={styles.mechCode} aria-hidden="true">
            {code}
          </p>
          <h3 className={styles.mechTitle}>{title}</h3>
          <p className={styles.mechText}>{how}</p>
          <p className={styles.mechHint} aria-hidden="true">
            ↩ Back
          </p>
        </div>
      </div>
      <button
        type="button"
        className={styles.mechToggle}
        aria-label={flipped ? `Back: ${title}` : `How it works: ${title}`}
        onClick={() => setFlipped((value) => !value)}
      />
    </li>
  );
}
