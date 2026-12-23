import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google";

export const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});
export const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});
export const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const colors = {
  bg: "#F8F9FB",
  surface: "#FFFFFF",
  surfaceAlt: "#F1F4F8",
  border: "rgba(15, 23, 42, 0.10)",
  copper: "#B5611E",
  copperSoft: "rgba(181, 97, 30, 0.10)",
  teal: "#1E8A85",
  tealSoft: "rgba(30, 138, 133, 0.10)",
  textPrimary: "#0F172A",
  textSecondary: "#5A6478",
} as const;
