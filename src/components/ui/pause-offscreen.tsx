"use client";

import { useRef, type ReactNode } from "react";

import { useOnScreen } from "@/lib/use-on-screen";

interface PauseOffscreenProps {
  children: ReactNode;
  className?: string;
}

/**
 * Puts `data-offscreen="true"` on a wrapper while it is out of view, so CSS can
 * set `animation-play-state: paused`. Children stay server rendered.
 */
export function PauseOffscreen({ children, className }: PauseOffscreenProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  return (
    <div ref={ref} className={className} data-offscreen={!onScreen}>
      {children}
    </div>
  );
}
