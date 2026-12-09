"use client";

import { Box } from "@mui/material";
import { signinRedirect } from "@/lib/auth/authService";
import { display, body, mono, colors } from "./_landing/theme";
import { Navbar } from "./_landing/Navbar";
import { Hero } from "./_landing/Hero";
import { RoutePreview } from "./_landing/RoutePreview";
import { FeatureGrid } from "./_landing/FeatureGrid";
import { HowItWorks } from "./_landing/HowItWorks";
import { Footer } from "./_landing/Footer";

export default function HomePage() {
  const handleLogin = () => {
    signinRedirect();
  };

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
      <Navbar onLogin={handleLogin} />
      <Hero onLogin={handleLogin} />
      <RoutePreview />
      <FeatureGrid />
      <HowItWorks />
      <Footer />
    </Box>
  );
}
