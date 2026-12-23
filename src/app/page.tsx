import { Box } from "@mui/material";
import { display, body, mono, colors } from "./_landing/theme";
import { Navbar } from "./_landing/Navbar";
import { Hero } from "./_landing/Hero";
import { RoutePreview } from "./_landing/RoutePreview";
import { FeatureGrid } from "./_landing/FeatureGrid";
import { HowItWorks } from "./_landing/HowItWorks";
import { Footer } from "./_landing/Footer";

// Server component: only the interactive pieces (Navbar, Hero) hydrate on the client.
export default function HomePage() {
  return (
    <Box
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      sx={{
        bgcolor: colors.bg,
        color: colors.textPrimary,
        minHeight: "100vh",
        fontFamily: "var(--font-body)",
      }}
    >
      <Navbar />
      <Hero />
      <RoutePreview />
      <FeatureGrid />
      <HowItWorks />
      <Footer />
    </Box>
  );
}
