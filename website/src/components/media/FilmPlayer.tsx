"use client";

import { Play } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";

type Track = { src: string; srcLang: string; label: string; default?: boolean };
type Source = { src: string; type: string };

const subscribeNothing = () => () => undefined;

type Props = {
  /** In order of preference; the browser plays the first one it supports. */
  sources: Source[];
  poster: string;
  width: number;
  height: number;
  tracks: Track[];
  /** Accessible name of the video. */
  label: string;
  playLabel: string;
  /** Shown on the play button, e.g. "1 min 32 s". */
  duration: string;
  /**
   * Subtitle language to show when playback first starts. Browsers treat <track default> differently
   * (Safari follows the system caption setting), so it is applied once here; later choices in the CC
   * menu are left alone.
   */
  defaultTrack?: string;
};

/**
 * The narrated introduction film. Nothing downloads until the visitor presses play (preload="none";
 * only the poster loads). Before JavaScript runs the native controls are shown, so the film plays
 * without it too; once hydrated, a large play button replaces them until playback starts.
 * Subtitles are <track> elements: the browser's CC menu switches between them.
 */
export function FilmPlayer({ sources, poster, width, height, tracks, label, playLabel, duration, defaultTrack }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const tracksApplied = useRef(false);
  // false on the server and during hydration, true once the client has taken over.
  const enhanced = useSyncExternalStore(subscribeNothing, () => true, () => false);
  const [started, setStarted] = useState(false);

  const start = () => {
    const video = ref.current;
    if (!video) return;
    setStarted(true);
    video.play().catch(() => undefined);
    video.focus({ preventScroll: true });
  };

  const showOverlay = enhanced && !started;

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-frame)] border border-line-strong bg-ink shadow-[0_24px_80px_-32px_rgba(0,0,0,0.8)]">
      <video
        ref={ref}
        className="block h-auto w-full bg-ink outline-none"
        width={width}
        height={height}
        style={{ aspectRatio: `${width} / ${height}` }}
        poster={poster}
        preload="none"
        playsInline
        controls={!showOverlay}
        aria-label={label}
        onPlay={() => {
          setStarted(true);
          const video = ref.current;
          if (!video || tracksApplied.current || !defaultTrack) return;
          tracksApplied.current = true;
          for (const track of Array.from(video.textTracks)) {
            if (track.language === defaultTrack) track.mode = "showing";
            else if (track.mode === "showing") track.mode = "disabled";
          }
        }}
      >
        {sources.map((source) => (
          <source key={source.src} src={source.src} type={source.type} />
        ))}
        {tracks.map((track) => (
          <track
            key={track.srcLang}
            kind="subtitles"
            src={track.src}
            srcLang={track.srcLang}
            label={track.label}
            default={track.default}
          />
        ))}
      </video>
      {showOverlay ? (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 flex items-center justify-center bg-ink/25 transition-colors duration-300 hover:bg-ink/10"
        >
          <span className="btn-cut mono-label flex min-h-14 items-center gap-3 px-7 text-ink shadow-lg [--btn-fill:var(--color-amber)] transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-y-px group-hover:[--btn-fill:var(--color-amber-strong)] group-active:translate-y-px">
            <Play aria-hidden="true" size={18} className="fill-current" />
            {/* The visible duration is part of the button's name (WCAG 2.5.3). */}
            <span className="sr-only">{playLabel}, </span>
            <span>{duration}</span>
          </span>
        </button>
      ) : null}
    </div>
  );
}
