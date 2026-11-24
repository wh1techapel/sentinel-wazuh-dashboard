"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export type VideoSources = {
  desktop: { webm: string; mp4: string };
  mobile: { webm: string; mp4: string };
  /** First frame of the loop, shown until playback starts (and instead of it with reduced motion). */
  poster: string;
  width: number;
  height: number;
};

type Props = {
  sources: VideoSources;
  /** Left side of the panel's header bar. */
  title: string;
  /** Right side of the panel's header bar. */
  meta: string;
  /** Description of what the footage shows (the video's accessible name). */
  label: string;
  playLabel: string;
  pauseLabel: string;
  /** Short line under the frame, next to the play/pause control. */
  caption: string;
  /** Data-source credits, lower right under the frame. */
  credits: string;
};

const MOBILE = "(max-width: 47.99rem)";

/**
 * Muted, looping product footage. It plays only while on screen and when the
 * visitor has not asked for reduced motion; otherwise the poster (the first
 * frame) stays and a play button starts it on request. Width and height are
 * fixed by the aspect ratio, so loading never shifts the layout.
 */
export function DashboardVideo({ sources, title, meta, label, playLabel, pauseLabel, caption, credits }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    const sync = () => {
      if (visible && !userPaused.current && !reduce.matches) {
        video.play().catch(() => setPlaying(false));
      } else if (!video.paused) {
        video.pause();
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    // "playing" (not "play"): it fires only once frames really advance, so the
    // control never claims playback when the footage failed to load.
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    video.addEventListener("playing", onPlay);
    video.addEventListener("pause", onPause);
    reduce.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      video.removeEventListener("playing", onPlay);
      video.removeEventListener("pause", onPause);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      userPaused.current = false;
      video.play().catch(() => undefined);
    } else {
      userPaused.current = true;
      video.pause();
    }
  };

  return (
    <>
      <div className="hud hud-corners">
        <div className="hud-bar hud-bar--top mono-label-sm">
          <span className="flex min-w-0 items-center gap-2.5 text-fg">
            <span aria-hidden="true" className={`sq text-ok ${playing ? "signal-breathe" : ""}`} />
            <span className="truncate">{title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-3">
            <span className="hidden sm:inline">{meta}</span>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? pauseLabel : playLabel}
              className="-my-1.5 -mr-1.5 inline-flex size-8 items-center justify-center rounded-[2px] border border-line-strong text-fg-muted transition-colors hover:border-fg-subtle hover:text-fg"
            >
              {playing ? <Pause aria-hidden="true" size={12} /> : <Play aria-hidden="true" size={12} className="translate-x-px" />}
            </button>
          </span>
        </div>
        <video
          ref={ref}
          className="block h-auto w-full rounded-b-[var(--radius-frame)] bg-ink-raised"
          width={sources.width}
          height={sources.height}
          style={{ aspectRatio: `${sources.width} / ${sources.height}` }}
          poster={sources.poster}
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          disableRemotePlayback
          aria-label={label}
        >
          <source media={MOBILE} src={sources.mobile.webm} type='video/webm; codecs="vp9"' />
          <source media={MOBILE} src={sources.mobile.mp4} type='video/mp4; codecs="avc1.640028"' />
          <source src={sources.desktop.webm} type='video/webm; codecs="vp9"' />
          <source src={sources.desktop.mp4} type='video/mp4; codecs="avc1.640029"' />
        </video>
      </div>
      <figcaption className="mt-4 flex flex-col gap-2 text-xs leading-relaxed text-fg-subtle md:flex-row md:items-start md:justify-between md:gap-10">
        <span className="shrink-0">{caption}</span>
        <span className="max-w-2xl md:text-right">{credits}</span>
      </figcaption>
    </>
  );
}
