// SENTINEL — Premium Motion Graphics Commercial (±92 detik, audio-first). Visual mengikuti VO ElevenLabs asli
// ("Roger"), yang TIDAK diubah tempo/pitch-nya: hanya digeser VO_OFFSET agar ada jeda pembuka 0,8 s.
// mode "final"  = 60 fps; S05–S08 = rekaman nyata take 9 (UIStage90), S09 = penutup baru (S9Closing).
// mode "animatic" = 30 fps; S05–S09 memakai take 8 + kamera film 75 detik yang dipetakan ulang (AnimaticUI.tsx).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import "../lib/fonts";
import { DemoLabel } from "../scenes/UIStage";
import { EdCam, Field } from "./common";
import { S1Data, S1_OUT } from "./S1Data";
import { DOLLY, S2Case, fieldOpacity } from "./S2Case";
import { S3Noise, S3_END, S3_START } from "./S3Noise";
import { S4Reveal, SWEEP } from "./S4Reveal";
import { AnimaticBadge, AnimaticUI, oldFrame } from "./AnimaticUI";
import { UIStage90 } from "./UIStage90";
import { S9Closing, S9T } from "./S9Closing";
import { Captions90 } from "./Captions90";
import { TOTAL_S, VO_OFFSET } from "./time";

// audio "mix" = public/assets/audio/v90/sentinel-mix.wav (VO asli + musik + SFX, tools/v90/audio/score.py), mulai frame 0.
// audio "vo"  = VO ElevenLabs asli saja (digeser VO_OFFSET). "none" = senyap.
export type Film90Props = { mode: "final" | "animatic"; captions: boolean; vo?: boolean; audio?: "mix" | "vo" | "none" };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Film90: React.FC<Film90Props> = ({ mode, captions, vo = true, audio }) => {
  const track = audio ?? (vo ? "vo" : "none");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const animatic = mode === "animatic";
  const layers: React.ReactNode[] = [];
  const uiLayer = animatic ? <AnimaticUI t={t} /> : <UIStage90 t={t} />;

  // S03 di bawah latar editorial: tampak saat latar memudar dalam dorong-tembus.
  if (t >= S3_START && t < S3_END + 0.02) layers.push(<S3Noise key="s3" t={t} />);
  if (t < DOLLY.t1 + 0.05) layers.push(<Field key="field" t={t} opacity={fieldOpacity(t)} />);
  if (t < DOLLY.t1 + 0.05)
    layers.push(
      <EdCam key="ed" t={t}>
        {t < S1_OUT + 0.8 ? <S1Data t={t} /> : null}
        {t >= S1_OUT - 0.05 ? <S2Case t={t} /> : null}
      </EdCam>,
    );
  if (t >= S3_END && t < SWEEP.t1 + 0.16) layers.push(<S4Reveal key="s4" t={t} uiBehind={uiLayer} />);
  if (t >= SWEEP.t1 + 0.16 && (animatic || t < S9T.start + 0.9)) layers.push(<React.Fragment key="ui">{uiLayer}</React.Fragment>);
  if (!animatic && t >= S9T.start) layers.push(<S9Closing key="s9" t={t} />);

  const f = oldFrame(t);
  const demoO = animatic
    ? interpolate(f, [772, 786, 2072, 2092], [0, 1, 1, 0], clamp)
    : interpolate(t, [SWEEP.t1 + 0.3, SWEEP.t1 + 0.55, S9T.bukan - 0.1, S9T.bukan + 0.4], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {layers}
      {demoO > 0 ? <DemoLabel opacity={demoO} /> : null}
      {captions ? <Captions90 t={t} /> : null}
      {animatic ? <AnimaticBadge t={t} /> : null}
      {track === "mix" ? <Audio src={staticFile("assets/audio/v90/sentinel-mix.wav")} /> : null}
      {track === "vo" ? (
        <Sequence from={Math.round(VO_OFFSET * fps)} durationInFrames={Math.round((TOTAL_S - VO_OFFSET) * fps)} layout="none">
          <Audio src={staticFile("assets/audio/vo-roger/vo-roger.mp3")} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};
