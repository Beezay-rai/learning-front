"use client";

import { type ReactNode } from "react";
import {
  Box,
  Button,
  Typography,
  Stack,
  AppBar,
  Toolbar,
} from "@mui/material";
import { LogIn, Network } from "lucide-react";
import { signinRedirect } from "@/lib/auth/authService";
import { colors } from "./theme";

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Typography
      component="a"
      href={href}
      sx={{
        fontSize: "0.9rem",
        color: colors.textSecondary,
        textDecoration: "none",
        "&:hover": { color: colors.textPrimary },
      }}
    >
      {children}
    </Typography>
  );
}

export function Navbar() {
  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: "rgba(11, 18, 32, 0.8)",
        backdropFilter: "blur(10px)",
        borderBottom: `1px solid ${colors.border}`,
        boxShadow: "none",
      }}
    >
      <Toolbar sx={{ justifyContent: "space-between", py: 1.5 }}>
        <Stack direction="row" spacing={1.2} alignItems="center">
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: "8px",
              bgcolor: colors.copperSoft,
              border: `1px solid ${colors.copper}`,
              display: "grid",
              placeItems: "center",
            }}
          >
            <Network size={16} color={colors.copper} />
          </Box>
          <Typography
            sx={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: "1.15rem",
              letterSpacing: "-0.01em",
              color: colors.textPrimary,
            }}
          >
            Switchbay
          </Typography>
        </Stack>

        <Stack
          direction="row"
          spacing={4}
          alignItems="center"
          sx={{ display: { xs: "none", md: "flex" } }}
        >
          <NavLink href="#protocols">Protocols</NavLink>
          <NavLink href="#how-it-works">How it works</NavLink>
        </Stack>

        <Button
          variant="contained"
          startIcon={<LogIn size={16} />}
          onClick={() => signinRedirect()}
          sx={{
            bgcolor: colors.copper,
            color: "#fff",
            textTransform: "none",
            borderRadius: 2,
            fontWeight: 600,
            px: 2.5,
            "&:hover": { bgcolor: "#9A4D15" },
          }}
        >
          Log in
        </Button>
      </Toolbar>
    </AppBar>
  );
}
