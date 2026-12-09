"use client";

import { Box, Container, Typography, Stack } from "@mui/material";
import { colors } from "./theme";
import { features } from "./content";

export function FeatureGrid() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 8, md: 11 } }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          gap: 4,
        }}
      >
        {features.map(({ icon: Icon, title, description }) => (
          <Stack key={title} spacing={2}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                bgcolor: colors.copperSoft,
                display: "grid",
                placeItems: "center",
              }}
            >
              <Icon size={20} color={colors.copper} />
            </Box>
            <Typography
              sx={{
                fontFamily: "var(--font-display)",
                fontWeight: 600,
                fontSize: "1.15rem",
                color: colors.textPrimary,
              }}
            >
              {title}
            </Typography>
            <Typography sx={{ color: colors.textSecondary, lineHeight: 1.7, fontSize: "0.95rem" }}>
              {description}
            </Typography>
          </Stack>
        ))}
      </Box>
    </Container>
  );
}
