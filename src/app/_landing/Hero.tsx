"use client";

import {
  Box,
  Button,
  Container,
  Typography,
  Stack,
  Chip,
} from "@mui/material";
import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import { colors } from "./theme";
import { signinRedirect } from "@/lib/auth/authService";

// React Flow is heavy and purely decorative here: load it after the page paints.
const GatewayDiagram = dynamic(
  () => import("./GatewayDiagram").then((m) => m.GatewayDiagram),
  { ssr: false },
);

export function Hero() {
  return (
    <Container maxWidth="lg" sx={{ pt: { xs: 8, md: 12 }, pb: { xs: 6, md: 10 } }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "1.1fr 1fr" },
          gap: { xs: 6, md: 4 },
          alignItems: "center",
        }}
      >
        <Stack spacing={3}>
          <Chip
            label="API GATEWAY"
            sx={{
              alignSelf: "flex-start",
              bgcolor: colors.copperSoft,
              color: colors.copper,
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.08em",
              fontWeight: 600,
              borderRadius: 1,
              height: 26,
            }}
          />
          <Typography
            sx={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: 1.1,
              fontSize: { xs: "2.4rem", md: "3.4rem" },
              color: colors.textPrimary,
            }}
          >
            Plug in any protocol.
            <br />
            Route out one gateway.
          </Typography>
          <Typography
            sx={{
              color: colors.textSecondary,
              fontSize: "1.05rem",
              lineHeight: 1.7,
              maxWidth: 480,
            }}
          >
            Switchbay builds REST and SOAP APIs from a single control plane,
            and lets every route carry its own auth strategy — API key,
            OAuth2, JWT, or mutual TLS — changed at runtime, never a redeploy.
          </Typography>
          <Stack direction="row" spacing={2} sx={{ pt: 1 }}>
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowRight size={16} />}
              onClick={() => signinRedirect()}
              sx={{
                bgcolor: colors.copper,
                color: "#fff",
                textTransform: "none",
                borderRadius: 2,
                fontWeight: 600,
                px: 3.5,
                "&:hover": { bgcolor: "#9A4D15" },
              }}
            >
              Get started
            </Button>
            <Button
              component="a"
              href="#how-it-works"
              variant="outlined"
              size="large"
              sx={{
                borderColor: colors.border,
                color: colors.textPrimary,
                textTransform: "none",
                borderRadius: 2,
                fontWeight: 600,
                px: 3.5,
                "&:hover": { borderColor: colors.copper, bgcolor: "transparent" },
              }}
            >
              See how it works
            </Button>
          </Stack>
        </Stack>

        <Box
          sx={{
            bgcolor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: 3,
            p: { xs: 1, md: 2 },
            height: { xs: 320, md: 380 },
          }}
        >
          <GatewayDiagram />
        </Box>
      </Box>
    </Container>
  );
}
