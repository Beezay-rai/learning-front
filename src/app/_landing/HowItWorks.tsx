"use client";

import { Box, Container, Typography, Stack } from "@mui/material";
import { colors } from "./theme";
import { steps } from "./content";

export function HowItWorks() {
  return (
    <Box id="how-it-works" sx={{ bgcolor: colors.surface, borderTop: `1px solid ${colors.border}` }}>
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 11 } }}>
        <Typography
          sx={{
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: { xs: "1.6rem", md: "2rem" },
            color: colors.textPrimary,
            mb: 5,
          }}
        >
          How it works
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
            gap: 4,
          }}
        >
          {steps.map((step) => (
            <Stack key={step.number} spacing={1.5} sx={{ borderLeft: `2px solid ${colors.copper}`, pl: 2.5 }}>
              <Typography sx={{ fontFamily: "var(--font-mono)", color: colors.copper, fontSize: "0.85rem", fontWeight: 600 }}>
                {step.number}
              </Typography>
              <Typography sx={{ fontFamily: "var(--font-display)", fontWeight: 600, color: colors.textPrimary }}>
                {step.title}
              </Typography>
              <Typography sx={{ color: colors.textSecondary, fontSize: "0.9rem", lineHeight: 1.6 }}>
                {step.description}
              </Typography>
            </Stack>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
