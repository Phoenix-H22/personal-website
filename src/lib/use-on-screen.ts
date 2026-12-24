"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/**
 * True while the element is near the viewport and the tab is visible.
 * Starts as `true`, so nothing is paused before the observer has reported.
 */
export function useOnScreen(
  ref: RefObject<Element | null>,
  rootMargin = "120px",
): boolean {
  const [nearViewport, setNearViewport] = useState(true);
  const tabVisible = useSyncExternalStore(
    subscribeToVisibility,
    () => !document.hidden,
    () => true,
  );

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => setNearViewport(entries[entries.length - 1].isIntersecting),
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return nearViewport && tabVisible;
}
