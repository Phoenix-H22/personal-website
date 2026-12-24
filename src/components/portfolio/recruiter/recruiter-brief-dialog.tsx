"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { ContactIcon } from "@/components/portfolio/contact/contact-icons";
import type { BriefChapter } from "@/components/portfolio/recruiter/recruiter-brief-chapters";
import {
  RECRUITER_PROFILE,
  WHATSAPP_WA_ME_DIGITS,
} from "@/lib/portfolio/recruiter-profile";
import type { PublicVerifiedMetric } from "@/lib/portfolio/projects/types";
import styles from "@/styles/portfolio/recruiter-experience.module.scss";

type ProofPoint = PublicVerifiedMetric & { project: string };

function DownloadIcon() {
  return (
    <svg
      className={styles.briefCtaIcon}
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 20h16" />
    </svg>
  );
}

interface RecruiterBriefDialogProps {
  chapters: readonly BriefChapter[];
  proofPoints: readonly ProofPoint[];
}

const CHAPTER_MS = 10_000;
/** Longest step the clock takes in one frame, so a hidden tab does not skip a beat. */
const MAX_FRAME_MS = 100;
/** Share of the body on each side that steps back or forward when tapped. */
const TAP_ZONE = 0.22;

function formatRemaining(total: number, index: number, progress: number): string {
  const doneMs = index * CHAPTER_MS + progress * CHAPTER_MS;
  const remaining = Math.max(0, Math.round((total * CHAPTER_MS - doneMs) / 1000));
  return `0:${String(remaining).padStart(2, "0")}`;
}

export function RecruiterBriefDialog({ chapters, proofPoints }: RecruiterBriefDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const previousOverflow = useRef("");
  const elapsed = useRef(0);
  const lastTs = useRef(0);
  const raf = useRef(0);
  const indexRef = useRef(0);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [pointerInBody, setPointerInBody] = useState(false);
  const [focusInBody, setFocusInBody] = useState(false);

  const total = chapters.length;
  const chapter = chapters[index];
  const running = playing && !pointerInBody && !focusInBody;

  useEffect(() => {
    indexRef.current = index;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [index]);

  const startAt = (next: number, play: boolean) => {
    elapsed.current = 0;
    setProgress(0);
    setFinished(false);
    setIndex(next);
    setPlaying(play);
  };

  /** A manual step holds the brief on the new beat until Play is pressed. */
  const step = (delta: -1 | 1) => {
    const next = index + delta;
    if (next < 0 || next >= total) return;
    startAt(next, false);
  };

  const releaseHold = () => {
    setPointerInBody(false);
    setFocusInBody(false);
  };

  // The clock: advances the active beat while playing and nobody is reading.
  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    lastTs.current = 0;
    const tick = (ts: number) => {
      if (cancelled) return;
      if (!lastTs.current) lastTs.current = ts;
      elapsed.current += Math.min(MAX_FRAME_MS, ts - lastTs.current);
      lastTs.current = ts;
      const p = Math.min(1, elapsed.current / CHAPTER_MS);
      setProgress(p);
      if (p >= 1) {
        if (indexRef.current >= total - 1) {
          setFinished(true);
          setPlaying(false);
          return;
        }
        elapsed.current = 0;
        lastTs.current = 0;
        setProgress(0);
        setIndex(indexRef.current + 1);
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
    };
  }, [running, total]);

  const open = () => {
    startAt(0, true);
    releaseHold();
    dialogRef.current?.showModal();
    previousOverflow.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      if (dialogRef.current?.open) closeRef.current?.focus();
    });
  };

  const close = useCallback(() => {
    setPlaying(false);
    dialogRef.current?.close();
    document.body.style.overflow = previousOverflow.current;
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const togglePlay = () => {
    releaseHold();
    if (finished) {
      startAt(0, true);
      return;
    }
    setPlaying((value) => !value);
  };

  // Real mouse movement only: the dialog often opens under a pointer at rest.
  const handleBodyPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && (event.movementX || event.movementY)) {
      setPointerInBody(true);
    }
  };

  // Tap zones: left edge = previous, right edge = next. They are part of the
  // body, not buttons over it, so the body still scrolls and its text can be
  // selected. Assistive technology uses the buttons below.
  const handleBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("a")) return;
    if (window.getSelection()?.toString()) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - left) / width;
    if (position < TAP_ZONE) step(-1);
    else if (position > 1 - TAP_ZONE) step(1);
  };

  useEffect(
    () => () => {
      document.body.style.overflow = previousOverflow.current;
    },
    [],
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.briefTrigger}
        aria-haspopup="dialog"
        onClick={open}
      >
        <span className={styles.briefTriggerPlay} aria-hidden="true">
          ▶
        </span>
        <span>60-second brief</span>
      </button>

      <dialog
        ref={dialogRef}
        className={styles.briefDialog}
        aria-label="60-second brief"
        aria-describedby="recruiter-brief-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={styles.briefStage}>
          <div className={styles.briefSegs} aria-hidden="true">
            {chapters.map((item, i) => (
              <span key={item.kicker} className={styles.briefSeg}>
                <span
                  className={styles.briefSegFill}
                  style={{
                    transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})`,
                  }}
                />
              </span>
            ))}
          </div>

          <div className={styles.briefTop}>
            <p className={styles.briefEyebrow}>
              60-second brief
              <span aria-hidden="true">·</span>
              <span className={styles.briefClock}>{formatRemaining(total, index, progress)}</span>
            </p>
            <button
              ref={closeRef}
              type="button"
              className={styles.briefClose}
              onClick={close}
              aria-label="Close brief"
            >
              <span aria-hidden="true">Close ✕</span>
            </button>
          </div>

          <p className={styles.briefAnnounce} role="status">
            {index + 1} of {total}: {chapter.title}
          </p>

          <div
            ref={bodyRef}
            className={styles.briefBody}
            role="group"
            aria-labelledby="recruiter-brief-title"
            tabIndex={0}
            onClick={handleBodyClick}
            onPointerMove={handleBodyPointerMove}
            onPointerLeave={() => setPointerInBody(false)}
            onFocus={(event) => setFocusInBody(event.target.matches(":focus-visible"))}
            onBlur={() => setFocusInBody(false)}
          >
            <div className={styles.briefBeat} key={index}>
              <p className={styles.briefKicker}>
                {String(index + 1).padStart(2, "0")} · {chapter.kicker}
              </p>
              <h2 id="recruiter-brief-title" className={styles.briefTitle}>
                {chapter.title}
              </h2>

              {chapter.lines ? (
                <div className={styles.briefLines}>
                  {chapter.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              ) : null}

              {chapter.kind === "proof" ? (
                <dl className={styles.briefProof}>
                  {proofPoints.map((metric) => (
                    <div key={`${metric.project}-${metric.value}-${metric.label}`}>
                      <dt>{metric.value}</dt>
                      <dd>
                        {metric.label}
                        <span>{metric.project}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {chapter.kind === "cta" ? (
                <div className={styles.briefCta}>
                  <p className={styles.briefAvail}>
                    {RECRUITER_PROFILE.location} · {RECRUITER_PROFILE.mobility}
                  </p>
                  <div className={styles.briefCtaLinks}>
                    <a
                      className={styles.briefCtaPrimary}
                      href={`mailto:${RECRUITER_PROFILE.email}`}
                    >
                      <ContactIcon name="email" className={styles.briefCtaIcon} />
                      Email me
                    </a>
                    <a className={styles.briefResume} href={RECRUITER_PROFILE.resume} download>
                      <DownloadIcon />
                      Resume
                    </a>
                    <a
                      className={styles.briefIconBtn}
                      href={RECRUITER_PROFILE.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                    >
                      <ContactIcon name="linkedin" className={styles.briefCtaIcon} />
                    </a>
                    <a
                      className={styles.briefIconBtn}
                      href={RECRUITER_PROFILE.upwork}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Upwork"
                    >
                      <ContactIcon name="upwork" className={styles.briefCtaIcon} />
                    </a>
                    <a
                      className={styles.briefIconBtn}
                      href={RECRUITER_PROFILE.github}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                    >
                      <ContactIcon name="github" className={styles.briefCtaIcon} />
                    </a>
                    <a
                      className={styles.briefIconBtn}
                      href={`https://wa.me/${WHATSAPP_WA_ME_DIGITS}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                    >
                      <ContactIcon name="whatsapp" className={styles.briefCtaIcon} />
                    </a>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className={styles.briefControls}>
            <div className={styles.briefTransport}>
              <button
                type="button"
                className={styles.briefCtrl}
                onClick={() => step(-1)}
                aria-label="Previous"
                aria-disabled={index === 0}
              >
                <span aria-hidden="true">‹</span>
                <span className={styles.briefWord}>Prev</span>
              </button>
              <button
                type="button"
                className={`${styles.briefCtrl} ${styles.briefPlay}`}
                onClick={togglePlay}
                aria-label={finished ? "Replay" : playing ? "Pause" : "Play"}
              >
                <span aria-hidden="true">{finished ? "↻" : playing ? "❚❚" : "▶"}</span>
                <span className={styles.briefWord}>
                  {finished ? "Replay" : playing ? "Pause" : "Play"}
                </span>
              </button>
              <button
                type="button"
                className={styles.briefCtrl}
                onClick={() => step(1)}
                aria-label="Next"
                aria-disabled={index === total - 1}
              >
                <span className={styles.briefWord}>Next</span>
                <span aria-hidden="true">›</span>
              </button>
            </div>
            {/* The last beat shows its own Email and Resume, so these step aside. */}
            <div className={styles.briefQuick} data-hidden={chapter.kind === "cta"}>
              <a
                className={styles.briefCtrl}
                href={`mailto:${RECRUITER_PROFILE.email}`}
                aria-label="Email me"
              >
                <ContactIcon name="email" className={styles.briefCtaIcon} />
                <span className={styles.briefWord}>Email</span>
              </a>
              <a
                className={styles.briefCtrl}
                href={RECRUITER_PROFILE.resume}
                aria-label="Resume, PDF"
                download
              >
                <DownloadIcon />
                <span className={styles.briefWord}>Resume</span>
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
