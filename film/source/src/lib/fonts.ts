// Font lokal (SIL OFL 1.1). Dimuat sekali di tingkat modul; loadFont menahan render sampai font siap.
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FONT_DISPLAY = "Archivo";
export const FONT_UI = "Inter";
export const FONT_MONO = "JetBrains Mono";

const inter = (w: number) =>
  loadFont({ family: FONT_UI, url: staticFile(`assets/originals/fonts/inter-latin-${w}-normal.woff2`), weight: String(w) });
const mono = (w: number) =>
  loadFont({ family: FONT_MONO, url: staticFile(`assets/originals/fonts/jetbrains-mono-latin-${w}-normal.woff2`), weight: String(w) });

loadFont({
  family: FONT_DISPLAY,
  url: staticFile("assets/originals/fonts/archivo-latin-wdth-normal.woff2"),
  weight: "100 900",
  stretch: "62% 125%",
});
[400, 500, 600, 700, 800].forEach(inter);
[400, 500, 700].forEach(mono);
