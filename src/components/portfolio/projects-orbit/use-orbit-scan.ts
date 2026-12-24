"use client";

import { useEffect, useRef, useState } from "react";

import type { ScanTarget } from "@/lib/portfolio/projects/orbit-geometry";
import { ORBIT_SYSTEMS } from "@/lib/portfolio/projects/orbit-systems";

const SWEEP_SECONDS = 18;
const DWELL_MS = 1900;
const START_DELAY_MS = 120;
/** Time the beam takes to turn to the next node. The turn is a CSS transition. */
export const SEEK_MS = Math.max(
  320,
  Math.round((SWEEP_SECONDS * 1000) / ORBIT_SYSTEMS.length),
);

export interface OrbitScanState {
  /** Cumulative sweep rotation in degrees (monotonically increasing). */
  angle: number;
  /** Slug the beam has locked onto, or null while it is turning. */
  acquired: string | null;
}

/** Clockwise turn to a target. The one it already points at is a full turn away. */
function forwardTurn(angle: number, { conic }: ScanTarget): number {
  const turn = (((conic - angle) % 360) + 360) % 360;
  return turn < 0.01 ? 360 : turn;
}

/**
 * Autonomous sweep. The beam turns clockwise to the next node, locks on (ping),
 * dwells, then moves on. No timer runs while `paused`.
 */
export function useOrbitScan(
  /** Visible nodes. Keep the reference stable between renders. */
  targets: readonly ScanTarget[],
  paused: boolean,
): OrbitScanState {
  const [scan, setScan] = useState<OrbitScanState>({ angle: 0, acquired: null });
  const angleRef = useRef(0);

  useEffect(() => {
    if (paused || targets.length === 0) return;
    let timer: ReturnType<typeof setTimeout>;

    const step = () => {
      const angle = angleRef.current;
      const next = targets.reduce((nearest, target) =>
        forwardTurn(angle, target) < forwardTurn(angle, nearest) ? target : nearest,
      );
      angleRef.current += forwardTurn(angle, next);
      setScan({ angle: angleRef.current, acquired: null });

      timer = setTimeout(() => {
        setScan({ angle: angleRef.current, acquired: next.slug });
        timer = setTimeout(step, DWELL_MS);
      }, SEEK_MS);
    };

    timer = setTimeout(step, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [targets, paused]);

  return scan;
}
