"use client";

import { useMemo, useRef } from "react";

import {
  ORBIT_COUNTS,
  ORBIT_DOMAINS,
  ORBIT_SYSTEMS,
  ORBIT_TIER_RADII,
  getOrbitSystemBySlug,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import {
  ORBIT_NODE_GEOMETRY,
  ORBIT_RIM_ANCHORS,
  ORBIT_SECTOR_LINES,
  scanOrder,
  spokeInnerPoint,
} from "@/lib/portfolio/projects/orbit-geometry";
import { useOnScreen } from "@/lib/use-on-screen";
import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import { OrbitNode } from "@/components/portfolio/projects-orbit/orbit-node";
import { cssVars } from "@/components/portfolio/projects-orbit/orbit-utils";
import {
  SEEK_MS,
  useOrbitScan,
} from "@/components/portfolio/projects-orbit/use-orbit-scan";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

const ACCENT = "#31e6d0";
const SPOKE_BASE = "#8babcc";
const RING_OPACITIES = [0.14, 0.11, 0.09];

const DOMAIN_LABELS = new Map(ORBIT_DOMAINS.map(({ key, short }) => [key, short]));

interface OrbitMapProps {
  /** Projects that pass the filters. */
  systems: readonly OrbitSystem[];
  /** The project the visitor points at, on the map or in the wall. */
  hoverSlug: string | null;
  /** A dossier covers the map. */
  covered: boolean;
  onOpen: (slug: string) => void;
  onHover: (slug: string | null) => void;
}

/**
 * The same projects as the wall, placed by field and status, so it is hidden
 * from assistive technology. Pointing at a project shows it in the centre while
 * the sweep keeps turning. The sweep state stays in here: it never reaches the
 * wall. It stops only when nobody can see it.
 */
export function OrbitMap({ systems, hoverSlug, covered, onOpen, onHover }: OrbitMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const paused = !useOnScreen(mapRef) || covered;

  const targets = useMemo(() => scanOrder(systems.map(({ slug }) => slug)), [systems]);
  const { angle, acquired } = useOrbitScan(targets, paused);

  const visibleSlugs = new Set<string>(systems.map(({ slug }) => slug));
  const focusSlug =
    hoverSlug ?? (acquired && visibleSlugs.has(acquired) ? acquired : null);
  const focus = focusSlug ? getOrbitSystemBySlug(focusSlug) : undefined;

  return (
    <div className={styles.mapWrap} aria-hidden="true">
      <div ref={mapRef} className={styles.map} data-paused={paused}>
        <div
          className={styles.sweep}
          style={cssVars({ "--angle": angle, "--seek": SEEK_MS / 1000 })}
        />
        <div className={styles.sonar} />
        <div className={`${styles.sonar} ${styles.sonarB}`} />

        <svg className={styles.rings} viewBox="0 0 100 100">
          {ORBIT_TIER_RADII.map((radius, tier) => (
            <circle
              key={radius}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={`rgba(139,171,204,${RING_OPACITIES[tier]})`}
              strokeWidth="0.2"
            />
          ))}
          <circle
            cx="50"
            cy="50"
            r="47.5"
            fill="none"
            stroke="rgba(139,171,204,0.07)"
            strokeWidth="0.2"
            strokeDasharray="0.6 1.4"
          />
          {ORBIT_SECTOR_LINES.map((point, index) => (
            <line
              key={index}
              x1="50"
              y1="50"
              x2={point.x}
              y2={point.y}
              stroke="rgba(139,171,204,0.07)"
              strokeWidth="0.16"
            />
          ))}
          {ORBIT_SYSTEMS.map((system) => {
            const outer = ORBIT_NODE_GEOMETRY[system.slug];
            const inner = spokeInnerPoint(system.slug);
            const online = visibleSlugs.has(system.slug);
            const active = focusSlug === system.slug;
            const opacity = !online ? 0.04 : active ? 0.75 : focusSlug ? 0.1 : 0.22;
            return (
              <g key={system.slug}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={active ? ACCENT : SPOKE_BASE}
                  strokeWidth={active ? 0.32 : 0.18}
                  strokeOpacity={opacity}
                />
                {active ? (
                  <line
                    className={styles.activeBeam}
                    x1={outer.x}
                    y1={outer.y}
                    x2={inner.x}
                    y2={inner.y}
                    stroke={ACCENT}
                    strokeWidth="0.5"
                    strokeDasharray="3 60"
                  />
                ) : null}
              </g>
            );
          })}
        </svg>

        {ORBIT_RIM_ANCHORS.map((anchor) => (
          <span
            key={anchor.key}
            className={styles.rim}
            style={cssVars({ "--rx": anchor.x, "--ry": anchor.y })}
            data-align={anchor.align}
            data-active={focus?.domains[0] === anchor.key}
          >
            {anchor.short}
          </span>
        ))}

        <div className={styles.core} data-focused={focus !== undefined}>
          <div className={styles.coreImg}>
            {focus ? (
              <LazyMedia src={focus.thumb.src} alt="" fill sizes="14rem" loading="lazy" />
            ) : null}
          </div>
          <div className={styles.coreText}>
            <p className={styles.coreEyebrow}>{focus ? focus.status : "Built"}</p>
            <p className={styles.coreValue}>
              {focus ? focus.name : `${ORBIT_COUNTS.total} systems`}
            </p>
            <p className={styles.coreCaption}>
              {focus
                ? DOMAIN_LABELS.get(focus.domains[0])
                : `${ORBIT_COUNTS.live} live today`}
            </p>
          </div>
        </div>

        {ORBIT_SYSTEMS.map((system) => (
          <OrbitNode
            key={system.slug}
            system={system}
            geometry={ORBIT_NODE_GEOMETRY[system.slug]}
            online={visibleSlugs.has(system.slug)}
            active={focusSlug === system.slug}
            acquired={acquired === system.slug}
            onOpen={onOpen}
            onHover={onHover}
          />
        ))}
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.glyphDiamond} />
          Inner ring: my own products
        </span>
        <span className={styles.legendItem}>
          <span className={styles.glyphLive} />
          Middle ring: other live projects
        </span>
        <span className={styles.legendItem}>
          <span className={styles.glyphDone} />
          Outer ring: completed
        </span>
      </div>
    </div>
  );
}
