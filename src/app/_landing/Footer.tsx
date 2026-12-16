"use client";

import { Box, Container, Typography, Stack } from "@mui/material";
import { colors } from "./theme";

export function Footer() {
  return (
    <Box sx={{ borderTop: `1px solid ${colors.border}` }}>
      <Container maxWidth="lg" sx={{ py: 5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography sx={{ fontFamily: "var(--font-display)", fontWeight: 700, color: colors.textPrimary }}>
              Switchbay
            </Typography>
            <Typography sx={{ color: colors.textSecondary, fontSize: "0.85rem" }}>
              — built for teams who ship APIs, not glue code.
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: colors.teal }} />
            <Typography sx={{ color: colors.textSecondary, fontSize: "0.8rem", fontFamily: "var(--font-mono)" }}>
              All systems operational
            </Typography>
          </Stack>
        </Stack>
        <Typography sx={{ color: colors.textSecondary, fontSize: "0.78rem", mt: 3 }}>
          © {new Date().getFullYear()} Switchbay. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
}
