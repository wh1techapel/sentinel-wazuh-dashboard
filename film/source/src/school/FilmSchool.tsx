// SENTINEL for School — teaser "Coming Soon" (39,0 s, 60 fps, audio-first). Visual mengikuti VO ElevenLabs asli ("Roger"),
// yang TIDAK diubah tempo/pitch-nya: hanya digeser VO_OFFSET 1,0 s. Frame pertama = frame terakhir iklan SENTINEL pertama;
// frame terakhir = bidang navy pembuka iklan pertama (loop). Storyboard: docs/school/STORYBOARD.md.
import React from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import "../lib/fonts";
import { LightLine, p } from "../v90/common";
import { S1T, S1Trace, S1_END, s1Merged } from "./S1Trace";
import { S2Investigate, S2T } from "./S2Investigate";
import { S4T, S4Workspaces } from "./S4Workspaces";
import { S5Learn, S5T, S5_END, Stepper, stepperO } from "./S5Learn";
import { S67Brand, S6T } from "./S67Brand";
import { DemoLabelSchool } from "./ui";
import { TOTAL_S, VO_OFFSET } from "./time";

// audio "mix" = public/assets/audio/school/school-mix.wav (VO asli + musik + SFX, tools/school/audio/score_school.py), mulai 0.
// audio "vo"  = VO ElevenLabs asli saja (digeser VO_OFFSET). "none" = senyap.
export type FilmSchoolProps = { audio?: "mix" | "vo" | "none" };

export const FilmSchool: React.FC<FilmSchoolProps> = ({ audio = "vo" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const layers: React.ReactNode[] = [];
  if (t < S1_END) layers.push(<S1Trace key="s1" t={t} />);
  if (t >= S1T.uiIn0 && t < S2T.end) {
    layers.push(
      <AbsoluteFill
        key="s2"
        style={{ opacity: p(t, S1T.uiIn0, S1T.uiIn1, "standard") }}
      >
        <S2Investigate t={t} />
      </AbsoluteFill>,
    );
  }
  if (t >= S2T.end && t < S4T.out1 + 0.02)
    layers.push(<S4Workspaces key="s4" t={t} />);
  if (t >= S5T.in0 && t < S5_END) layers.push(<S5Learn key="s5" t={t} />);
  if (t >= S5_END) layers.push(<S67Brand key="s6" t={t} />);
  const merged = s1Merged(t);
  // label kejujuran selama semua bidikan UI (S2–S6 awal)
  const demoO =
    p(t, S1T.uiIn1 - 0.1, S1T.uiIn1 + 0.3) *
    (1 - p(t, S6T.uiOut0, S6T.uiOut0 + 0.4));
  return (
    <AbsoluteFill style={{ background: "#050b1a" }}>
      {layers}
      {merged.o > 0 ? (
        <LightLine cx={960} cy={540} w={merged.w} o={merged.o} thick={2.5} />
      ) : null}
      <Stepper t={t} o={stepperO(t)} />
      <DemoLabelSchool opacity={Math.min(1, demoO)} />
      {audio === "mix" ? (
        <Audio src={staticFile("assets/audio/school/school-mix.wav")} />
      ) : null}
      {audio === "vo" ? (
        <Sequence
          from={Math.round(VO_OFFSET * fps)}
          durationInFrames={Math.round((TOTAL_S - VO_OFFSET) * fps)}
          layout="none"
        >
          <Audio src={staticFile("assets/audio/vo-school/vo-school.mp3")} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
