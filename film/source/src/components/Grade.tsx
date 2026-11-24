// Satsuei (komposit akhir) yang halus: vignette dan grain film. Tidak dipakai di atas UI yang diperbesar.
import React from "react";
import { AbsoluteFill } from "remotion";

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.55 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(2,6,16,${strength}) 100%)`,
    }}
  />
);

export const Grain: React.FC<{ frame: number; opacity?: number }> = ({ frame, opacity = 0.07 }) => (
  <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "overlay", opacity }}>
    <svg width="100%" height="100%">
      <filter id={`grain${frame % 24}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={(frame % 24) + 1} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#grain${frame % 24})`} />
    </svg>
  </AbsoluteFill>
);
