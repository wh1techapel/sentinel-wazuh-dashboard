import { Geist, Geist_Mono } from "next/font/google";

// Shared by the two root layouts (app/[lang] and app/docs) and the global 404 page.
export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const fontClasses = `${geistSans.variable} ${geistMono.variable} antialiased`;
