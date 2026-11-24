// Pembuka iklan pertama KHUSUS file loop: 1 detik pertama V90 dirender ulang dari source dengan bidang navy (Field) yang
// sudah penuh di bawahnya (blend lighten). Di V90 asli bidang itu memudar dari hitam 0–0,55 s; di loop, frame sebelumnya
// adalah bidang yang sama (akhir teaser), jadi tidak boleh ada frame hitam. Isi lain identik (lighten = maks per kanal;
// titik peta & teks lebih terang dari bidang). Setelah 0,55 s hasilnya sama persis dengan V90 → disambung ke master asli.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Field } from "../v90/common";
import { Film90 } from "../v90/Film90";

export const V90LoopIn: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Field t={t} />
      <AbsoluteFill style={{ mixBlendMode: "lighten" }}>
        <Film90 mode="final" captions={false} audio="none" />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
