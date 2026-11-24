import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { TOTAL } from "./timeline";
import { Film90 } from "./v90/Film90";
import { FPS_ANIMATIC, FPS_FINAL, TOTAL_S } from "./v90/time";
import { FilmSchool } from "./school/FilmSchool";
import { V90LoopIn } from "./school/V90LoopIn";
import { SeamTest } from "./school/_qa/SeamTest";
import { TOTAL_S as SCHOOL_S } from "./school/time";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Film 75 detik (selesai, arsip): jangan diubah */}
      <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={30} width={1920} height={1080} defaultProps={{ animatic: false, guideAudio: true, captions: true, tempScore: true }} />
      <Composition id="Animatic" component={Film} durationInFrames={TOTAL} fps={30} width={1920} height={1080} defaultProps={{ animatic: true, guideAudio: true, captions: true, tempScore: true }} />
      {/* SENTINEL 90 detik, audio-first (VO ElevenLabs "Roger") */}
      <Composition id="V90" component={Film90} durationInFrames={Math.round(TOTAL_S * FPS_FINAL)} fps={FPS_FINAL} width={1920} height={1080} defaultProps={{ mode: "final" as const, captions: false, audio: "mix" as const }} />
      <Composition id="V90-Animatic" component={Film90} durationInFrames={Math.round(TOTAL_S * FPS_ANIMATIC)} fps={FPS_ANIMATIC} width={1920} height={1080} defaultProps={{ mode: "animatic" as const, captions: true, audio: "mix" as const }} />
      {/* SENTINEL for School — teaser "Coming Soon" (VO ElevenLabs "Roger" 12 Nov 2026); src/school/ */}
      <Composition id="School" component={FilmSchool} durationInFrames={Math.round(SCHOOL_S * 60)} fps={60} width={1920} height={1080} defaultProps={{ audio: "vo" as const }} />
      <Composition id="School-Preview" component={FilmSchool} durationInFrames={Math.round(SCHOOL_S * 30)} fps={30} width={1920} height={1080} defaultProps={{ audio: "vo" as const }} />
      <Composition id="QA-Seam" component={SeamTest} durationInFrames={1} fps={60} width={1920} height={1080} defaultProps={{ which: "v90" as const }} />
      <Composition id="V90-LoopIn" component={V90LoopIn} durationInFrames={60} fps={60} width={1920} height={1080} />
    </>
  );
};
