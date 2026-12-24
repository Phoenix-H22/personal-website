"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import styles from "@/styles/portfolio/hero-promo-video.module.scss";

/** iPhone Safari can only put the video itself in full screen. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const HIDE_DELAY_MS = 2600;
const SEEK_STEP_S = 5;
/** Controls that use Space, Enter or the arrow keys themselves. */
const OWN_KEYS = 'a,button,input,textarea,select,[role="slider"]';

/** A mouse click on a control leaves focus where it was, so shortcuts keep working. */
function keepFocus(event: ReactMouseEvent) {
  event.preventDefault();
}

function setTrackMode(track: TextTrack, mode: TextTrackMode) {
  track.mode = mode;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return "0:00";
  const total = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="currentColor">
      <rect x="6.5" y="5" width="4" height="14" rx="1" />
      <rect x="13.5" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function VolumeIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="M17 9l4 6M21 9l-4 6" />
      ) : (
        <>
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 6a8.5 8.5 0 0 1 0 12" />
        </>
      )}
    </svg>
  );
}

function FullscreenIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {active ? (
        <path d="M9 4v3a2 2 0 0 1-2 2H4M15 4v3a2 2 0 0 0 2 2h3M9 20v-3a2 2 0 0 0-2-2H4M15 20v-3a2 2 0 0 1 2-2h3" />
      ) : (
        <path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3" />
      )}
    </svg>
  );
}

function CaptionsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M10.5 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3" />
    </svg>
  );
}

/**
 * Custom, on-brand video player for the promo modal: seekable progress bar,
 * volume, captions, fullscreen, auto-hiding controls, and keyboard shortcuts. Replaces
 * the browser's native controls so the modal looks consistent everywhere.
 */
export function PromoPlayer() {
  // Only rendered after a click, so the window is there.
  const [src] = useState(() =>
    window.matchMedia("(min-width: 1024px)").matches
      ? "/promo/promo-1080.mp4"
      : "/promo/promo-720.mp4",
  );
  const [canFullscreen] = useState(
    () => document.fullscreenEnabled || "webkitEnterFullscreen" in HTMLVideoElement.prototype,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragging = useRef(false);
  const tapOnlyReveals = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsShown, setControlsShown] = useState(true);
  const [captionsOn, setCaptionsOn] = useState(
    () => window.matchMedia("(max-width: 767.98px)").matches,
  );
  const [caption, setCaption] = useState("");
  const [failed, setFailed] = useState(false);
  const effectiveVolume = muted ? 0 : volume;

  const playedRatio = duration > 0 ? current / duration : 0;
  const bufferedRatio = duration > 0 ? buffered / duration : 0;
  const controlsVisible = controlsShown || !playing;

  const hideControls = useCallback(() => {
    // Keep controls up while paused, dragged, or holding keyboard focus.
    const inUse =
      videoRef.current?.paused ||
      dragging.current ||
      controlsRef.current?.contains(document.activeElement);
    if (!inUse) setControlsShown(false);
  }, []);

  const revealControls = useCallback(() => {
    setControlsShown(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(hideControls, HIDE_DELAY_MS);
  }, [hideControls]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.volume === 0) {
      video.volume = 1;
      video.muted = false;
    } else {
      video.muted = !video.muted;
    }
  }, []);

  const changeVolume = useCallback((next: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.min(1, Math.max(0, next));
    video.volume = clamped;
    video.muted = clamped === 0;
  }, []);

  const volumeFromClientX = useCallback(
    (clientX: number) => {
      const el = volumeRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      changeVolume((clientX - rect.left) / rect.width);
    },
    [changeVolume],
  );

  const onVolumePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragging.current = true;
    volumeRef.current?.setPointerCapture(event.pointerId);
    volumeFromClientX(event.clientX);
  };

  const onVolumePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) volumeFromClientX(event.clientX);
  };

  // Pointer capture ends by itself on pointerup and pointercancel.
  const endDrag = () => {
    dragging.current = false;
    revealControls();
  };

  const onVolumeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      changeVolume(effectiveVolume + 0.05);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      changeVolume(effectiveVolume - 0.05);
    }
  };

  const seekTo = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(video.duration, Math.max(0, seconds));
    setCurrent(video.currentTime);
  }, []);

  const onProgressKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = {
      ArrowRight: current + SEEK_STEP_S,
      ArrowUp: current + SEEK_STEP_S,
      ArrowLeft: current - SEEK_STEP_S,
      ArrowDown: current - SEEK_STEP_S,
      Home: 0,
      End: duration,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    seekTo(target);
  };

  const seekToClientX = useCallback((clientX: number) => {
    const track = progressRef.current;
    const video = videoRef.current;
    if (!track || !video) return;
    const rect = track.getBoundingClientRect();
    seekTo(((clientX - rect.left) / rect.width) * video.duration);
  }, [seekTo]);

  const onProgressPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragging.current = true;
    progressRef.current?.setPointerCapture(event.pointerId);
    seekToClientX(event.clientX);
  };

  const onProgressPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragging.current) seekToClientX(event.clientX);
  };

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      void containerRef.current?.requestFullscreen().catch(() => {});
    } else {
      try {
        (videoRef.current as AppleVideo | null)?.webkitEnterFullscreen?.();
      } catch {
        // Safari refuses until the video's size is known. The next tap works.
      }
    }
  }, []);

  const retry = () => {
    const video = videoRef.current;
    if (!video) return;
    setFailed(false);
    video.load();
    video.currentTime = current;
    // The pressed button is about to go. Keep focus inside the dialog.
    stageRef.current?.focus({ preventScroll: true });
    void video.play().catch(() => {});
  };

  // Focus starts on the picture, so the shortcuts work at once.
  useEffect(() => {
    stageRef.current?.focus({ preventScroll: true });
  }, []);

  // The page draws the captions below the picture, clear of the words in it.
  // The iPhone's own full screen cannot show page text: there the browser does.
  useEffect(() => {
    const video = videoRef.current;
    const track = video?.textTracks[0];
    if (!video || !track) return;
    const sync = () => {
      const cue = track.activeCues?.[0] as VTTCue | undefined;
      setCaption(cue?.text ?? "");
    };
    const enterNative = () => {
      setTrackMode(track, captionsOn ? "showing" : "hidden");
    };
    const leaveNative = () => {
      setTrackMode(track, "hidden");
    };
    // Hidden, not disabled: the cues still load and fire.
    leaveNative();
    track.addEventListener("cuechange", sync);
    video.addEventListener("webkitbeginfullscreen", enterNative);
    video.addEventListener("webkitendfullscreen", leaveNative);
    return () => {
      track.removeEventListener("cuechange", sync);
      video.removeEventListener("webkitbeginfullscreen", enterNative);
      video.removeEventListener("webkitendfullscreen", leaveNative);
    };
  }, [captionsOn]);

  // Sync fullscreen state with the browser.
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Keyboard shortcuts while the player is on screen.
  useEffect(() => {
    if (failed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest(OWN_KEYS)) return;
      const at = videoRef.current?.currentTime ?? 0;
      const key = event.key.toLowerCase();
      if (key === "arrowright") seekTo(at + SEEK_STEP_S);
      else if (key === "arrowleft") seekTo(at - SEEK_STEP_S);
      else if (![" ", "k", "m", "f", "c"].includes(key)) return;
      else if (!event.repeat) {
        if (key === "m") toggleMute();
        else if (key === "f") toggleFullscreen();
        else if (key === "c") setCaptionsOn((on) => !on);
        else togglePlay();
      }
      event.preventDefault();
      revealControls();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [failed, seekTo, togglePlay, toggleMute, toggleFullscreen, revealControls]);

  useEffect(() => {
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const progressStyle = {
    "--played": playedRatio,
    "--buffered": bufferedRatio,
  } as CSSProperties;

  return (
    <div
      ref={containerRef}
      className={styles.player}
      data-fullscreen={fullscreen}
      data-controls={controlsVisible}
      data-captions={captionsOn}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse") revealControls();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") hideControls();
      }}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        role="group"
        aria-label="Video"
        tabIndex={-1}
      >
        <video
          ref={videoRef}
          className={styles.playerVideo}
          src={src}
          autoPlay
          playsInline
          onPointerDown={(event) => {
            // A finger cannot hover, so its first tap only brings the controls back.
            tapOnlyReveals.current = event.pointerType !== "mouse" && !controlsVisible;
          }}
          onClick={() => {
            if (!tapOnlyReveals.current) togglePlay();
            revealControls();
          }}
          onPlay={() => {
            setPlaying(true);
            revealControls();
          }}
          onPause={() => {
            setPlaying(false);
            setControlsShown(true);
          }}
          onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => {
            setDuration(event.currentTarget.duration);
            setVolume(event.currentTarget.volume);
            setMuted(event.currentTarget.muted);
          }}
          onProgress={(event) => {
            const video = event.currentTarget;
            if (video.buffered.length) setBuffered(video.buffered.end(video.buffered.length - 1));
          }}
          onVolumeChange={(event) => {
            setMuted(event.currentTarget.muted);
            setVolume(event.currentTarget.volume);
          }}
          onEnded={() => setPlaying(false)}
          onError={() => {
            setPlaying(false);
            setFailed(true);
            // The controls go away. Keep focus inside the dialog.
            stageRef.current?.focus({ preventScroll: true });
          }}
        >
          <track kind="captions" src="/promo/promo-en.vtt" srcLang="en" label="English" />
        </video>

        {failed ? (
          <div className={styles.failure} role="alert">
            <p>The video did not load.</p>
            <button type="button" className={styles.retry} onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className={styles.bigPlay}
              data-visible={!playing}
              onMouseDown={keepFocus}
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              tabIndex={-1}
            >
              <span className={styles.bigPlayIcon}>{playing ? <PauseIcon /> : <PlayIcon />}</span>
            </button>

            <div
              ref={controlsRef}
              className={styles.controls}
              data-visible={controlsVisible}
              onFocus={revealControls}
              onBlur={revealControls}
              onPointerDown={revealControls}
              onMouseDown={keepFocus}
            >
              <div
                ref={progressRef}
                className={styles.progress}
                style={progressStyle}
                role="slider"
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(current)}
                aria-valuetext={`${formatTime(current)} of ${formatTime(duration)}`}
                tabIndex={0}
                onPointerDown={onProgressPointerDown}
                onPointerMove={onProgressPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onKeyDown={onProgressKeyDown}
              >
                <span className={styles.progressBuffered} aria-hidden="true" />
                <span className={styles.progressPlayed} aria-hidden="true" />
                <span className={styles.progressThumb} aria-hidden="true" />
              </div>

              <div className={styles.controlsRow}>
                <button
                  type="button"
                  className={styles.ctrlBtn}
                  onClick={togglePlay}
                  aria-label={playing ? "Pause" : "Play"}
                >
                  {playing ? <PauseIcon /> : <PlayIcon />}
                </button>

                <div className={styles.volumeGroup}>
                  <button
                    type="button"
                    className={styles.ctrlBtn}
                    onClick={toggleMute}
                    aria-label={muted ? "Unmute" : "Mute"}
                  >
                    <VolumeIcon muted={muted || volume === 0} />
                  </button>
                  <div
                    ref={volumeRef}
                    className={styles.volumeBar}
                    role="slider"
                    aria-label="Volume"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(effectiveVolume * 100)}
                    tabIndex={0}
                    style={{ "--vol": effectiveVolume } as CSSProperties}
                    onPointerDown={onVolumePointerDown}
                    onPointerMove={onVolumePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onKeyDown={onVolumeKeyDown}
                  >
                    <span className={styles.volumeFill} aria-hidden="true" />
                    <span className={styles.volumeThumb} aria-hidden="true" />
                  </div>
                </div>

                <span className={styles.time}>
                  {formatTime(current)} <span className={styles.timeSep}>/</span> {formatTime(duration)}
                </span>

                <span className={styles.controlsSpacer} />

                <button
                  type="button"
                  className={styles.ctrlBtn}
                  onClick={() => setCaptionsOn((on) => !on)}
                  aria-label="Captions"
                  aria-pressed={captionsOn}
                >
                  <CaptionsIcon />
                </button>
                {canFullscreen ? (
                  <button
                    type="button"
                    className={styles.ctrlBtn}
                    onClick={toggleFullscreen}
                    aria-label={fullscreen ? "Exit full screen" : "Full screen"}
                  >
                    <FullscreenIcon active={fullscreen} />
                  </button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>

      {captionsOn && !failed ? <p className={styles.captions}>{caption}</p> : null}
    </div>
  );
}
