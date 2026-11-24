import { DashboardVideo, type VideoSources } from "@/components/media/DashboardVideo";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { sectionIds, type Dictionary } from "@/content";
import { reveal, revealGroup, revealItem } from "@/lib/motion";

type Props = { how: Dictionary["how"] };

// Recorded from the real dashboard with demonstration data; see
// sentinel-migration/video-capture (record.py, encode.sh).
const video: VideoSources = {
  desktop: { webm: "/media/sentinel-demo-v1-1440.webm", mp4: "/media/sentinel-demo-v1-1440.mp4" },
  mobile: { webm: "/media/sentinel-demo-v1-960.webm", mp4: "/media/sentinel-demo-v1-960.mp4" },
  poster: "/media/sentinel-demo-v1-poster.webp",
  width: 1440,
  height: 900,
};

/** Three plain steps (who does what), then the Overview page itself in motion. */
export function HowItWorks({ how }: Props) {
  return (
    <section id={sectionIds.how} aria-labelledby="how-title" className="border-t border-line py-20 md:py-28">
      <div className="container-page">
        <SectionHeader id="how-title" eyebrow={how.eyebrow} title={how.title} lead={how.lead} />

        <ol className="mt-12 grid gap-px border border-line bg-line md:mt-16 md:grid-cols-3" {...revealGroup(110)}>
          {how.steps.map((step, i) => (
            <li key={step.title} className="bg-ink p-6 md:p-8" {...revealItem("up", i)}>
              <span aria-hidden="true" className="flex size-8 items-center justify-center border border-amber/50 font-mono text-sm text-amber">
                {i + 1}
              </span>
              <h3 className="mt-5 text-xl leading-snug font-semibold tracking-[-0.02em] text-fg">{step.title}</h3>
              <p className="mt-3 leading-[1.7] text-fg-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        <figure className="mt-14 md:mt-20" {...reveal("up")}>
          <DashboardVideo
            sources={video}
            title={how.video.title}
            meta={how.video.meta}
            label={how.video.label}
            playLabel={how.video.play}
            pauseLabel={how.video.pause}
            caption={how.video.caption}
            credits={how.video.credits}
          />
        </figure>
      </div>
    </section>
  );
}
