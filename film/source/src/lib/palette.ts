// Palet film (ART-DIRECTION.md §2). Navy dan biru mengikuti identitas SENTINEL; cyan untuk cahaya layar;
// amber hangat untuk lampu meja dan kulit; coral hanya sebagai aksen ancaman.
export const C = {
  // Malam dan navy
  ink: "#040A17",
  night: "#071226",
  navy: "#0B1F42",
  page: "#0F2854",
  deep: "#0C2148",
  blue: "#1C4D8D",
  accent: "#4988C4",
  ice: "#BDE8F5",
  white: "#EEF3FA",
  // Cahaya
  cyan: "#5FD8F5",
  cyanHot: "#B9F1FF",
  cyanDeep: "#1A7FA8",
  amber: "#FFB46B",
  amberDeep: "#C9732F",
  // Aksen ancaman
  coral: "#FF5E62",
  coralSoft: "#FF8A80",
  // Teks netral (sama dengan UI SENTINEL)
  t1: "#F1F5F9",
  t2: "#CBD5E1",
  t3: "#94A3B8",
} as const;

export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
