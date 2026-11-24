// Render beberapa frame sekaligus (satu bundle) + lembar kontak, untuk QA visual cepat.
// Pemakaian: node tools/stills.mjs <CompId> <frame,frame,...> <outDir> [scale] [propsJSON]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const [id, framesArg, outDir, scaleArg = "0.5", propsArg = "{}"] = process.argv.slice(2);
const frames = framesArg.split(",").map(Number);
const scale = Number(scaleArg);
const inputProps = JSON.parse(propsArg);
mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id, inputProps });
const files = [];
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, "0")}.png`);
  await renderStill({ composition, serveUrl, output, frame, inputProps, scale });
  files.push(output);
  console.log("frame", frame);
}
const cols = Math.min(4, files.length);
const args = ["-v", "error", "-y"];
for (const f of files) args.push("-i", f);
const lab = files.map((_, i) => `[${i}]drawtext=text='f${frames[i]}':x=10:y=10:fontsize=28:fontcolor=yellow:box=1:boxcolor=black@0.6[v${i}]`).join(";");
const rows = Math.ceil(files.length / cols);
const pad = cols * rows - files.length;
let chain = lab;
const ins = files.map((_, i) => `[v${i}]`).join("");
if (pad > 0) {
  chain += `;color=c=black:s=${Math.round(1920 * scale)}x${Math.round(1080 * scale)}:d=1[blank]`;
}
const blanks = pad > 0 ? Array.from({ length: pad }, () => "[blank]").join("") : "";
const all = ins + blanks;
const layout = Array.from({ length: cols * rows }, (_, i) => `${(i % cols) * Math.round(1920 * scale)}_${Math.floor(i / cols) * Math.round(1080 * scale)}`).join("|");
const fc = pad > 1 ? `${chain};[blank]split=${pad}${Array.from({ length: pad }, (_, i) => `[b${i}]`).join("")}` : chain;
const all2 = pad > 1 ? ins + Array.from({ length: pad }, (_, i) => `[b${i}]`).join("") : all;
args.push("-filter_complex", `${fc};${all2}xstack=inputs=${cols * rows}:layout=${layout}`, "-frames:v", "1", path.join(outDir, "sheet.jpg"));
execFileSync("ffmpeg", args, { stdio: "inherit" });
console.log("sheet", path.join(outDir, "sheet.jpg"));
