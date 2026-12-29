"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { MotionToggle } from "@/components/year-2026/motion-toggle";
import { useMotionPreference } from "@/lib/motion-preference-context";
import type { City, Pick } from "@/lib/year-2026/city/city";
import { answersRightAt, appInView, contributionsAt, machineInView, tablesStanding } from "@/lib/year-2026/city/live";
import { rememberYearVisited } from "@/lib/year-2026/invite";
import { RESTS, STOPS, VISITS, progressAt, type StopId } from "@/lib/year-2026/city/track";
import { createQualityWatch } from "@/lib/year-2026/quality";
import { clamp01 } from "@/lib/year-2026/random";
import styles from "@/styles/portfolio/year-2026.module.scss";

/** How long the lights take to come on after the city has loaded. */
const LIGHTS_ON_SECONDS = 3.2;
/** Screens per second while the tour plays by itself. */
const TOUR_SPEED = 0.36;
/** Slower than this for a while and the picture gets simpler. */
const SLOW_FRAME_MS = 24;
/** Below this width the site shows its bottom bar and the city draws less. */
const SMALL_SCREEN = 900;

const STOP_NAMES: Record<StopId, string> = {
  arrival: "Start",
  apps: "Apps",
  inbox: "Inbox",
  agents: "AI agents",
  machines: "Machines",
  tables: "Database",
  street: "Shops",
  github: "GitHub",
  dawn: "Next year",
};

type Status = "loading" | "ready" | "failed";

/** A flight started by a button. It moves the page, and the camera follows. */
interface Flight {
  stop: number;
  from: number;
  to: number;
  elapsed: number;
  seconds: number;
  /** The slow part of the visit, once the camera has arrived. */
  then?: Flight;
}

/** How quickly the camera catches up with the scroll position. */
const GLIDE = 5.5;
/** Screens per second while a stop plays its own part. */
const VISIT_SPEED = 0.27;

const glide = (t: number) => t * t * (3 - 2 * t);
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Where the middle of a section is not its best picture. */
const STILLS: Partial<Record<StopId, number>> = {
  arrival: 0,
  // Straight in front of the flowers and chocolate.
  machines: 0.48,
  // The shops beside the words, and the gate at the end of the road.
  street: RESTS.street,
  github: VISITS.github,
};

/** The view each section rests on when the visitor turned motion off. */
const stillProgress = (progress: number) => {
  const stop = Math.min(STOPS.length - 1, Math.floor(progress));
  return stop + (STILLS[STOPS[stop]] ?? 0.5);
};

export function CityStage({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { preference } = useMotionPreference();
  const still = preference === "reduced";

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLOListElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<(() => void) | null>(null);
  const stillRef = useRef(still);
  const touringRef = useRef(false);
  const flightRef = useRef<Flight | null>(null);
  const startsRef = useRef<number[]>([]);
  // Stops are longer for a finger, so whatever moves by itself has to scroll faster there.
  const paceRef = useRef(1);
  const routerRef = useRef(router);

  const [status, setStatus] = useState<Status>("loading");
  const [touring, setTouring] = useState(false);
  const [stop, setStop] = useState(0);
  const [flying, setFlying] = useState(true);
  // A new number builds the city again: for a turned phone or a lost graphics card.
  const [build, setBuild] = useState(0);
  const cityRef = useRef<City | null>(null);

  useEffect(() => {
    stillRef.current = still;
    routerRef.current = router;
  }, [still, router]);

  // On a phone the site's bottom bar would take a tenth of the city (see the stylesheet).
  useEffect(() => {
    const page = document.documentElement;
    page.toggleAttribute("data-flying", flying && status !== "failed");
    return () => page.removeAttribute("data-flying");
  }, [flying, status]);

  const setTour = useCallback((on: boolean) => {
    if (touringRef.current === on) return;
    touringRef.current = on;
    setTouring(on);
  }, []);

  const flyTo = useCallback(
    (index: number) => {
      const target = Math.min(STOPS.length - 1, Math.max(0, index));
      const start = startsRef.current[target];
      if (start === undefined) return;
      const section = rootRef.current!.querySelectorAll<HTMLElement>("[data-stop]")[target];
      const place = (through: number) => start + (section.offsetHeight - window.innerHeight * 0.5) * through;
      const to = place(RESTS[STOPS[target]]);
      const end = place(VISITS[STOPS[target]]);
      setTour(false);
      if (stillRef.current) {
        window.scrollTo({ top: place(0.5), behavior: "instant" });
        return;
      }
      const screens = Math.abs(to - window.scrollY) / window.innerHeight / paceRef.current;
      flightRef.current = {
        stop: target,
        from: window.scrollY,
        to,
        elapsed: 0,
        seconds: Math.min(4.5, 1.1 + screens * 0.3),
        then:
          end > to
            ? { stop: target, from: to, to: end, elapsed: -0.5, seconds: (end - to) / window.innerHeight / paceRef.current / VISIT_SPEED }
            : undefined,
      };
    },
    [setTour],
  );

  /** Counts from where a running flight is going, so three quick taps move three stops. */
  const flyBy = useCallback(
    (step: number, here: number) => flyTo((flightRef.current?.stop ?? here) + step),
    [flyTo],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    const tip = tipRef.current;
    if (!canvas || !root || !tip) return;

    const liveTables = root.querySelector<HTMLElement>("[data-live='tables']");
    const liveAnswers = root.querySelector<HTMLElement>("[data-live='answers']");
    const liveContributions = root.querySelector<HTMLElement>("[data-live='contributions']");
    const linksOf = (group: string) => [...root.querySelectorAll<HTMLElement>(`[data-near-group="${group}"]`)];
    const appLinks = linksOf("app");
    const machineLinks = linksOf("machine");

    let city: City | null = null;
    let cancelled = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let shown = -1;
    let settled = 0;
    let end = 1;
    let builtUpright: boolean | null = null;
    let hovered: Pick | null = null;
    let watchQuality: ReturnType<typeof createQualityWatch> | null = null;
    let pointerMoved = false;
    let tipTimer = 0;
    const pointer = { x: 0, y: 0 };
    const pointerTarget = { x: 0, y: 0 };
    const mouse = { x: 0, y: 0, inside: false };

    /** What the words, the menu and the controls leave free for the city. */
    const measureRooms = (sections: readonly HTMLElement[]) => {
      const tall = canvas.clientHeight;
      const line = lineRef.current?.getBoundingClientRect().top ?? 0;
      const foot = dockRef.current?.getBoundingClientRect().bottom ?? 0;
      const menu = document.querySelector("[data-control-deck]")?.getBoundingClientRect().bottom ?? 0;
      return {
        menu: menu / tall,
        words: sections.map((section) => {
          const first = section.querySelector<HTMLElement>("h1, h2");
          return (first?.offsetTop ?? tall) / tall;
        }),
        controls: (window.innerHeight - (foot - line)) / tall,
      };
    };

    const measure = () => {
      // The city is laid out for an upright or a wide screen, so a turned phone needs the other one.
      if (builtUpright !== null && canvas.clientHeight > canvas.clientWidth !== builtUpright) {
        builtUpright = null;
        setStatus("loading");
        setBuild((count) => count + 1);
        return;
      }
      const sections = [...root.querySelectorAll<HTMLElement>("[data-stop]")];
      paceRef.current = Number(getComputedStyle(root).getPropertyValue("--pace")) || 1;
      startsRef.current = sections.map(
        (section) => section.getBoundingClientRect().top + window.scrollY,
      );
      const lastSection = sections[sections.length - 1];
      end = startsRef.current[sections.length - 1] + lastSection.offsetHeight - window.innerHeight;
      const ratio = window.innerWidth < SMALL_SCREEN ? 2 : 1.5;
      city?.resize(
        canvas.clientWidth,
        canvas.clientHeight,
        Math.min(window.devicePixelRatio || 1, ratio),
        measureRooms(sections),
      );
      if (stillRef.current) shown = -1;
    };

    measureRef.current = measure;

    const pickAt = (x: number, y: number) =>
      city?.pick((x / canvas.clientWidth) * 2 - 1, (y / canvas.clientHeight) * 2 - 1) ?? null;

    const writeTip = ({ label }: Pick, x: number, y: number) => {
      tip.textContent = label;
      tip.dataset.shown = "true";
      const left = Math.max(8, Math.min(x + 18, window.innerWidth - tip.offsetWidth - 8));
      tip.style.transform = `translate(${left}px, ${Math.max(8, y - 54)}px)`;
    };

    const showTip = () => {
      hovered = mouse.inside ? pickAt(mouse.x, mouse.y) : null;
      canvas.style.cursor = hovered?.slug || hovered?.act ? "pointer" : "";
      if (hovered) writeTip(hovered, mouse.x, mouse.y);
      else tip.dataset.shown = "false";
    };

    const writeLive = (progress: number) => {
      const along = Math.min(1, progress / (STOPS.length - 1));
      lineRef.current?.style.setProperty("--along", along.toFixed(4));
      const write = (element: HTMLElement | null, value: number) => {
        const text = value.toLocaleString("en");
        if (element && element.textContent !== text) element.textContent = text;
      };
      write(liveTables, tablesStanding(progress));
      write(liveAnswers, answersRightAt(progress));
      write(liveContributions, contributionsAt(progress));
      const app = appInView(progress, canvas.clientHeight > canvas.clientWidth);
      const markNear = (links: readonly HTMLElement[], near: number) =>
        links.forEach((link, index) => {
          link.dataset.near = String(index === near);
        });
      markNear(appLinks, app);
      markNear(machineLinks, machineInView(progress - STOPS.indexOf("machines")));
    };

    // Without the city nothing counts any more, so the text shows how the year ended.
    const fail = () => {
      writeLive(STOPS.length - 1);
      [...appLinks, ...machineLinks].forEach((link) => delete link.dataset.near);
      setStatus("failed");
    };

    const moveByItself = (seconds: number) => {
      const flight = flightRef.current;
      if (flight) {
        flight.elapsed += seconds;
        const t = clamp01(flight.elapsed / flight.seconds);
        const way = flight.then ? ease(t) : glide(t);
        window.scrollTo({ top: flight.from + (flight.to - flight.from) * way, behavior: "instant" });
        if (t === 1) flightRef.current = flight.then ?? null;
      } else if (touringRef.current) {
        window.scrollBy({ top: window.innerHeight * TOUR_SPEED * paceRef.current * seconds, behavior: "instant" });
        if (window.scrollY >= end - 1) setTour(false);
      }
    };

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (!city) return;
      const elapsed = Math.min(100, now - last);
      last = now;
      const seconds = elapsed / 1000;
      time += seconds;

      moveByItself(seconds);
      const goal = progressAt(window.scrollY, startsRef.current, end);
      setFlying(window.scrollY < end + window.innerHeight * 0.3);
      setStop(Math.min(STOPS.length - 1, Math.floor(goal + 0.12)));

      if (stillRef.current) {
        const view = stillProgress(goal);
        if (view === shown) return;
        shown = view;
        city.draw({ progress: view, time: 8, power: 1, pointer: { x: 0, y: 0 } });
        writeLive(Math.floor(view) + 0.99);
        return;
      }
      // Below the city nothing of it is visible, so nothing needs drawing.
      if (window.scrollY > end + window.innerHeight * 1.1) return;

      // The camera glides after the scroll position, so neither a wheel nor a swipe jerks it.
      shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp((-seconds * GLIDE) / paceRef.current));
      const follow = 1 - Math.exp(-seconds * 2.5);
      pointer.x += (pointerTarget.x - pointer.x) * follow;
      pointer.y += (pointerTarget.y - pointer.y) * follow;
      city.draw({ progress: shown, time, power: clamp01((time - 0.2) / LIGHTS_ON_SECONDS), pointer });
      writeLive(shown);

      settled += 1;
      if (pointerMoved || (mouse.inside && settled % 12 === 0)) {
        pointerMoved = false;
        showTip();
      }
      const level = watchQuality?.(elapsed) ?? null;
      if (level !== null) city.setQuality(level);
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      mouse.inside = event.target === canvas;
      pointerMoved = true;
      pointerTarget.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointerTarget.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onClick = (event: globalThis.MouseEvent) => {
      const picked = pickAt(event.clientX, event.clientY);
      // A finger never hovers, so for a finger the name shows for a moment.
      if ((event as PointerEvent).pointerType !== "mouse" && picked && !picked.slug) {
        writeTip(picked, event.clientX, event.clientY);
        window.clearTimeout(tipTimer);
        tipTimer = window.setTimeout(() => (tip.dataset.shown = "false"), 2200);
      }
      if (picked?.slug) {
        routerRef.current.push(`/projects/${picked.slug}`);
        return;
      }
      if (picked?.act) {
        // Whoever opens a door wants to see it open.
        takeOver();
        picked.act();
      } else if (!picked) {
        city?.celebrate((event.clientX / canvas.clientWidth) * 2 - 1, (event.clientY / canvas.clientHeight) * 2 - 1);
      }
      if (stillRef.current) shown = -1;
    };
    // The visitor always wins over a flight or a running tour.
    const takeOver = () => {
      flightRef.current = null;
      setTour(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step && city && window.scrollY < end + window.innerHeight) {
        event.preventDefault();
        flyBy(step, Math.floor(progressAt(window.scrollY, startsRef.current, end) + 0.12));
        return;
      }
      const onControl = event.target instanceof Element && event.target.closest("button, a");
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) takeOver();
      else if (event.key === "Escape" || (event.key === " " && !onControl)) takeOver();
    };
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (document.hidden || !city) return;
      last = performance.now();
      frame = requestAnimationFrame(render);
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      city = null;
      cityRef.current = null;
      fail();
    };

    const onRestored = () => setBuild((count) => count + 1);

    const start = async () => {
      try {
        const { createCity, QUALITY_LEVELS } = await import("@/lib/year-2026/city/city");
        if (cancelled) return;
        const upright = canvas.clientHeight > canvas.clientWidth;
        const built = await createCity({
          canvas,
          width: canvas.clientWidth,
          height: canvas.clientHeight,
          light: window.innerWidth < SMALL_SCREEN,
          fontFamily: getComputedStyle(document.body).fontFamily,
          onProgress: (share) => dockRef.current?.style.setProperty("--built", share.toFixed(3)),
        });
        if (cancelled) {
          built.dispose();
          return;
        }
        city = built;
        cityRef.current = built;
        builtUpright = upright;
        watchQuality = createQualityWatch(QUALITY_LEVELS, SLOW_FRAME_MS);
        measure();
        last = performance.now();
        setStatus("ready");
        frame = requestAnimationFrame(render);
      } catch (error) {
        console.warn("The 3D city could not start, so the page shows the text only.", error);
        if (!cancelled) fail();
      }
    };

    const resizer = new ResizeObserver(measure);
    // The bars of a phone's browser move the words without changing the size of the city.
    window.addEventListener("resize", measure);
    resizer.observe(root);
    resizer.observe(canvas);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("wheel", takeOver, { passive: true });
    window.addEventListener("touchmove", takeOver, { passive: true });
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    void start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(tipTimer);
      resizer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchmove", takeOver);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      cityRef.current = null;
      city?.dispose();
    };
  }, [flyBy, setTour, build]);

  useEffect(rememberYearVisited, []);

  // Nothing competes with the city for the line any more, so the ending can load.
  useEffect(() => {
    if (status === "loading") return;
    document.querySelectorAll<HTMLImageElement>("img[data-after-city]").forEach((image) => {
      image.loading = "eager";
    });
  }, [status]);

  // One button only shows once the city is there, and moves the words above it.
  useEffect(() => {
    if (status === "ready") measureRef.current?.();
  }, [status]);

  // The buttons in the text are drawn on the server, so the stage listens for them here.
  const onTry = (event: MouseEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest("[data-try]")) return;
    flightRef.current = null;
    setTour(false);
    cityRef.current?.tryMachine();
  };

  const atEnd = stop === STOPS.length - 1;
  const onTour = () => {
    flightRef.current = null;
    if (atEnd) flyTo(0);
    else setTour(!touringRef.current);
  };
  const onStop = (event: MouseEvent, index: number) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    flyTo(index);
  };
  const tourLabel = atEnd ? "Fly again" : touring ? "Pause" : "Play";
  const TourIcon = atEnd ? RotateCcw : touring ? Pause : Play;

  return (
    <div ref={rootRef} className={styles.tour} data-status={status} data-still={still} onClick={onTry}>
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <div className={styles.shade} aria-hidden="true" />
      {children}
      <div ref={tipRef} className={styles.tip} aria-hidden="true" />
      <div ref={dockRef} className={styles.dock}>
        <p className={styles.status} role="status" data-loading={status === "loading"}>
          {status === "loading" && "Building the city"}
          {status === "failed" && "This browser could not draw the city, so here is the year in words."}
        </p>
        {status === "ready" && (
          <nav className={styles.route} aria-label="Stops in the city">
            {!still && (
              <button type="button" className={styles.play} data-quiet={atEnd} onClick={onTour}>
                <TourIcon size={16} strokeWidth={2} aria-hidden="true" />
                {tourLabel}
                {tourLabel === "Play" && <span className={styles.wideOnly}>the tour</span>}
              </button>
            )}
            <ol ref={lineRef}>
              {STOPS.map((id, index) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={index === stop ? "step" : undefined}
                    data-passed={index < stop}
                    onClick={(event) => onStop(event, index)}
                  >
                    <span>{STOP_NAMES[id]}</span>
                  </a>
                </li>
              ))}
            </ol>
            <div className={styles.steps}>
              <button
                type="button"
                disabled={stop === 0}
                aria-label="Previous stop"
                onClick={() => flyBy(-1, stop)}
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <span aria-hidden="true">{STOP_NAMES[STOPS[stop]]}</span>
              <button
                type="button"
                disabled={atEnd}
                aria-label="Next stop"
                onClick={() => flyBy(1, stop)}
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
            <MotionToggle className={styles.motion} short />
          </nav>
        )}
      </div>
    </div>
  );
}
