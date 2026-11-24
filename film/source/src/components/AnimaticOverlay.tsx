// Overlay animatic (CP-08): adegan, timecode, frame, transisi aktif, narasi aktif.
import React from "react";
import { TL, sceneAt } from "../timeline";
import { FONT_MONO } from "../lib/fonts";

const tc = (f: number) => {
  const s = Math.floor(f / 30);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f % 30).padStart(2, "0")}`;
};

export const AnimaticOverlay: React.FC<{ frame: number }> = ({ frame }) => {
  const sc = sceneAt(frame);
  const tr = TL.transitions.find((t) => frame >= t.start && frame < t.end);
  const n = TL.narration.find((x) => frame >= x.start && frame < x.end);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, right: 0, fontFamily: FONT_MONO, fontSize: 18, color: "#F8FAFC" }}>
      <div style={{ position: "absolute", left: 16, top: 12, padding: "6px 10px", background: "rgba(0,0,0,0.6)", borderRadius: 4 }}>
        {sc.id} · {sc.title} {tr ? <span style={{ color: "#5FD8F5" }}> · Transisi {tr.id}: {tr.name}</span> : null}
      </div>
      <div style={{ position: "absolute", right: 16, top: 12, padding: "6px 10px", background: "rgba(0,0,0,0.6)", borderRadius: 4 }}>
        {tc(frame)} · f{frame} {n ? <span style={{ color: "#FFB46B" }}> · {n.id}</span> : null}
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, height: 4, width: `${(frame / 2249) * 100}%`, background: "#5FD8F5" }} />
    </div>
  );
};
