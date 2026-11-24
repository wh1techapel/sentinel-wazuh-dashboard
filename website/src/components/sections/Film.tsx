import { FilmPlayer } from "@/components/media/FilmPlayer";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { film, sectionIds, type Dictionary, type Locale } from "@/content";
import { reveal } from "@/lib/motion";

type Props = { film: Dictionary["film"]; languageNames: Dictionary["language"]["names"]; lang: Locale };

/**
 * The 90-second introduction film, right under the hero. The narration is Indonesian: on the English
 * page the English subtitles are on by default; on the Indonesian page both subtitle tracks are
 * available but off.
 */
export function Film({ film: copy, languageNames, lang }: Props) {
  const tracks = (["en", "id"] as const).map((l) => ({
    src: film.captions[l],
    srcLang: l,
    label: languageNames[l],
    default: lang === "en" && l === "en",
  }));
  return (
    <section id={sectionIds.film} aria-labelledby="film-title" className="border-t border-line bg-ink-raised py-20 md:py-28">
      <div className="container-page">
        <SectionHeader id="film-title" eyebrow={copy.eyebrow} title={copy.title} lead={copy.body} />

        <figure className="mt-10 md:mt-14" {...reveal("up")}>
          <FilmPlayer
            sources={[
              // H.264 first: every mainstream browser plays it; VP9 covers builds without H.264.
              { src: film.mp4, type: 'video/mp4; codecs="avc1.64002A, mp4a.40.2"' },
              { src: film.webm, type: 'video/webm; codecs="vp9, opus"' },
            ]}
            poster={film.poster}
            width={film.width}
            height={film.height}
            tracks={tracks}
            label={copy.videoLabel}
            playLabel={copy.playLabel}
            duration={copy.duration}
            defaultTrack={lang === "en" ? "en" : undefined}
          />
          <figcaption className="mt-4 flex flex-col gap-2 text-xs leading-relaxed text-fg-subtle md:flex-row md:items-start md:justify-between md:gap-10">
            <span className="shrink-0">{copy.captionsNote}</span>
            <span className="max-w-xl md:text-right">{copy.sourcesNote}</span>
          </figcaption>
        </figure>

        <details className="group mt-10 max-w-3xl border-t border-line pt-5">
          <summary className="mono-label inline-flex min-h-11 cursor-pointer list-none items-center gap-2.5 text-fg-muted transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden="true"
              className="sq text-amber transition-transform duration-200 group-open:rotate-45"
            />
            {copy.transcript.summary}
          </summary>
          <div className="prose-flow mt-5">
            {copy.transcript.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </details>
      </div>
    </section>
  );
}
