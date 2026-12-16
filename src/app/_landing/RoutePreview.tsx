"use client";

import {
  Box,
  Container,
  Typography,
  Stack,
  Chip,
} from "@mui/material";
import { colors } from "./theme";
import { sampleRoutes } from "./content";

export function RoutePreview() {
  return (
    <Box
      id="protocols"
      sx={{
        bgcolor: colors.surface,
        borderTop: `1px solid ${colors.border}`,
        borderBottom: `1px solid ${colors.border}`,
      }}
    >
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
        <Stack spacing={1} sx={{ mb: 5, maxWidth: 560 }}>
          <Typography
            sx={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: { xs: "1.6rem", md: "2rem" },
              color: colors.textPrimary,
            }}
          >
            A route is just configuration
          </Typography>
          <Typography sx={{ color: colors.textSecondary, lineHeight: 1.7 }}>
            Protocol and auth are settings on the route, not decisions baked
            into your code. Change either one without touching the other.
          </Typography>
        </Stack>

        <Stack spacing={2}>
          {sampleRoutes.map((route) => (
            <Box
              key={route.path}
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "auto 1fr auto auto" },
                gap: { xs: 1.5, sm: 3 },
                alignItems: "center",
                bgcolor: colors.surfaceAlt,
                border: `1px solid ${colors.border}`,
                borderRadius: 2,
                px: 3,
                py: 2,
              }}
            >
              <Typography
                sx={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.8rem",
                  color: colors.copper,
                  fontWeight: 600,
                }}
              >
                {route.method}
              </Typography>
              <Typography
                sx={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.9rem",
                  color: colors.textPrimary,
                }}
              >
                {route.path}
              </Typography>
              <Chip
                label={route.protocol}
                size="small"
                sx={{
                  bgcolor: colors.copperSoft,
                  color: colors.copper,
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  height: 24,
                  justifySelf: { xs: "start", sm: "center" },
                }}
              />
              <Chip
                label={route.auth}
                size="small"
                sx={{
                  bgcolor: colors.tealSoft,
                  color: colors.teal,
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  height: 24,
                  justifySelf: { xs: "start", sm: "end" },
                }}
              />
            </Box>
          ))}
        </Stack>
      </Container>
    </Box>
  );
}
