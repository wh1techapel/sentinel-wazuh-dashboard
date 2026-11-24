// Film utuh 75 detik (2.250 frame), arah product-first. Semua adegan memakai frame GLOBAL agar kamera kontinu
// melintasi batas adegan. Tidak ada karakter atau manusia di lapisan mana pun (REVISION-AUDIT.md).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import "./lib/fonts";
import { S01News } from "./scenes/S01News";
import { ActivityStream } from "./scenes/ActivityStream";
import { S03Logo, S10Closing } from "./scenes/LogoScenes";
import { DemoLabel, UIStage } from "./scenes/UIStage";
import { S09Highlights } from "./scenes/Highlights";
import { Captions } from "./components/Captions";
import { AnimaticOverlay } from "./components/AnimaticOverlay";
import { TL, TOTAL } from "./timeline";

export type FilmProps = { animatic?: boolean; guideAudio?: boolean; captions?: boolean; tempScore?: boolean };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Picture: React.FC<{ frame: number }> = ({ frame }) => {
  const layers: React.ReactNode[] = [];
  // Bidang dalam: aliran aktivitas (menunggu di belakang kartu 3, lalu menjadi S02).
  if (frame >= 286 && frame < 574) layers.push(<ActivityStream key="s02" frame={frame} />);
  // S01: kartu berita (bidang depan) sampai kartu melewati kamera.
  if (frame < 372) layers.push(<S01News key="s01" frame={frame} />);
  // S03 (+ Transisi D, dengan UI di belakang sapuan cahaya).
  if (frame >= 565 && frame <= 764) layers.push(<S03Logo key="s03" frame={frame} uiBehind={frame >= 735 ? <UIStage frame={frame} /> : null} />);
  // S04–S08: UI nyata.
  if (frame > 764 && frame < 1962) layers.push(<UIStage key="ui" frame={frame} />);
  // S09 highlights + Transisi I.
  if (frame >= 1962 && frame < 2128) layers.push(<S09Highlights key="s09" frame={frame} />);
  // S10 (dimajukan 12 frame di CP-R06 agar tagline lisan selesai sebelum f2250).
  if (frame >= 2106) layers.push(<S10Closing key="s10" frame={frame} />);
  return <AbsoluteFill style={{ background: "#000" }}>{layers}</AbsoluteFill>;
};

export const Film: React.FC<FilmProps> = ({ animatic = false, guideAudio = false, captions = true, tempScore = false }) => {
  const frame = useCurrentFrame();
  const labelO = interpolate(frame, [772, 786, 2072, 2092], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Picture frame={frame} />
      <DemoLabel opacity={labelO} />
      {captions ? <Captions frame={frame} /> : null}
      {animatic ? <AnimaticOverlay frame={frame} /> : null}
      {tempScore ? <Audio src={staticFile("assets/generated/audio/temp-score.wav")} /> : null}
      {guideAudio
        ? TL.narration.map((n) => {
            // N11 dipecah menjadi N11a ("SENTINEL.") dan N11b ("Security, Without the Noise.") sebagai WAV.
            // Durasi Sequence sampai akhir film: berkas pendek berhenti sendiri, jadi ekor kata tidak pernah terpotong
            // (bug lama: N11 dipotong di f2232 sehingga "Without the Noise" hilang).
            const file = n.id.startsWith("N11") ? `${n.id}.wav` : `${n.id}.mp3`;
            return (
              <Sequence key={n.id} from={n.start} durationInFrames={TOTAL - n.start} layout="none">
                <Audio src={staticFile(`assets/generated/vo-guide/${file}`)} />
              </Sequence>
            );
          })
        : null}
    </AbsoluteFill>
  );
};
