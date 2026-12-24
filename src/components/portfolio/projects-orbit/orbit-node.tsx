"use client";

import {
  isFounderBuilt,
  type OrbitSystem,
} from "@/lib/portfolio/projects/orbit-systems";
import type { NodeGeometry } from "@/lib/portfolio/projects/orbit-geometry";
import { projectPath } from "@/lib/portfolio/projects/project-routes";
import { LazyMedia } from "@/components/portfolio/media/lazy-media";
import {
  cssVars,
  hoverHandlers,
  onPlainClick,
  projectNumber,
  statusTone,
} from "@/components/portfolio/projects-orbit/orbit-utils";
import styles from "@/styles/portfolio/projects-orbit.module.scss";

interface OrbitNodeProps {
  system: OrbitSystem;
  geometry: NodeGeometry;
  online: boolean;
  active: boolean;
  /** True when the sweep has just locked onto this node. */
  acquired: boolean;
  onOpen: (slug: string) => void;
  onHover: (slug: string | null) => void;
}

/**
 * A single system plotted on the sonar: its mark (diamond for his own products,
 * tone-filled square otherwise), its thumbnail on a signal beam, and a ping ring
 * when the sweep acquires it. A pointer shortcut to the tile in the wall, which
 * is the keyboard and screen reader path.
 */
export function OrbitNode({
  system,
  geometry,
  online,
  active,
  acquired,
  onOpen,
  onHover,
}: OrbitNodeProps) {
  return (
    <a
      href={projectPath(system.slug)}
      tabIndex={-1}
      className={styles.node}
      style={cssVars({ "--nx": geometry.x, "--ny": geometry.y })}
      data-online={online}
      data-active={active}
      data-thumb={geometry.thumb}
      // The map is hidden from assistive technology, so it must not take focus.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPlainClick(() => onOpen(system.slug))}
      {...hoverHandlers(system.slug, onHover)}
    >
      {online ? (
        <>
          <span className={styles.nodeBeam} />
          <span className={styles.nodeCard}>
            <span className={styles.nodeCardImg}>
              <LazyMedia
                src={system.thumb.src}
                alt=""
                fill
                sizes="4.5rem"
                loading="lazy"
                draggable={false}
              />
            </span>
          </span>
        </>
      ) : null}
      {acquired ? <span className={styles.nodePing} /> : null}
      <span
        className={styles.nodeMark}
        data-tone={statusTone(system)}
        data-founder={isFounderBuilt(system)}
      />
      <span className={styles.nodeLabel}>{projectNumber(system.slug)}</span>
    </a>
  );
}
