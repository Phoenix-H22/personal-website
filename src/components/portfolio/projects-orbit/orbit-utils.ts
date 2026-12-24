import type { CSSProperties, MouseEvent, PointerEvent } from "react";

import { ORBIT_SYSTEMS, type OrbitSystem } from "@/lib/portfolio/projects/orbit-systems";

const NUMBER_BY_SLUG = new Map<string, string>(
  ORBIT_SYSTEMS.map(({ slug }, index) => [slug, String(index + 1).padStart(2, "0")]),
);

/** Two-digit number shown on both the map and the wall, e.g. "01". */
export function projectNumber(slug: string): string {
  return NUMBER_BY_SLUG.get(slug) ?? "";
}

/** DOM id of a project's tile: focus returns there when its dossier closes. */
export function tileId(slug: string): string {
  return `project-${slug}`;
}

/** Colour of a status dot. The status is always written next to it. */
export function statusTone({ status }: OrbitSystem): "live" | "settled" {
  return status === "Live" ? "live" : "settled";
}

/**
 * Lets a style object carry CSS custom properties (e.g. `--nx`) that the
 * SCSS module consumes, without fighting the CSSProperties type.
 */
export function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as CSSProperties;
}

/** Runs `action` for a plain left click. Any other click stays a normal link. */
export function onPlainClick(action: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    action();
  };
}

/** Pointing with a mouse. A tap also sends "enter", but never "leave". */
export function hoverHandlers(slug: string, onHover: (slug: string | null) => void) {
  return {
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") onHover(slug);
    },
    onPointerLeave: () => onHover(null),
  };
}
