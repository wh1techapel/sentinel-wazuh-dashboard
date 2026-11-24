// QA sementara: membandingkan frame sambungan (bukan bagian film).
import React from "react";
import { AbsoluteFill } from "remotion";
import "../../lib/fonts";
import { S9Closing } from "../../v90/S9Closing";
import { S1Trace } from "../S1Trace";

export const SeamTest: React.FC<{ which: "v90" | "v90at92" | "s1" }> = ({ which }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {which === "v90" ? <S9Closing t={5519 / 60} /> : which === "v90at92" ? <S9Closing t={92.0} /> : <S1Trace t={0} />}
  </AbsoluteFill>
);
