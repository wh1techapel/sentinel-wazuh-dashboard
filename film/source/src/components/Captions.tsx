// Subtitle Bahasa Indonesia. Animatic: waktu dari guide TTS (vo-guide.json) di jendela TIMELINE.json.
// Final (CP-09): diganti waktu kata narasi final. Maks 2 baris, aman di atas label data demonstrasi.
import React from "react";
import { TL } from "../timeline";
import vo from "../generated/vo-guide.json";
import { FONT_UI } from "../lib/fonts";

type Cue = { start: number; end: number; text: string };
const GUIDE = vo as unknown as Record<string, { lead: number; speech: number }>;

// N11a/N11b tidak diberi subtitle: logo dan tagline di layar sudah menampilkan kata yang sama.
export const CUES: Cue[] = TL.narration.filter((n) => !n.id.startsWith("N11")).map((n) => {
  const g = GUIDE[n.id] ?? GUIDE[n.id.replace(/[ab]$/, "")];
  const speech = g ? g.speech * 30 * 1.06 : n.end - n.start;
  const start = n.start;
  const end = Math.min(n.end + 18, Math.round(start + speech + 14));
  return { start, end, text: n.text };
});

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  const cue = CUES.find((c) => frame >= c.start && frame < c.end);
  if (!cue) return null;
  const o = Math.min(1, (frame - cue.start) / 4, (cue.end - frame) / 4);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, display: "flex", justifyContent: "center", opacity: o }}>
      <div
        style={{
          maxWidth: 1040,
          padding: "10px 22px",
          borderRadius: 8,
          background: "rgba(3, 8, 20, 0.55)",
          color: "#F8FAFC",
          fontFamily: FONT_UI,
          fontWeight: 600,
          fontSize: 34,
          lineHeight: 1.32,
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};
