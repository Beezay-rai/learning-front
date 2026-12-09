"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CircularProgress, Box, Typography } from "@mui/material";
import { signinCallback } from "@/lib/auth/authService";

export default function CallbackPage() {
  const router = useRouter();
  useEffect(() => {
    const fetchData = async () => {
      try {
        await signinCallback();
        router.push("/dashboard");
      } catch (err) {
        console.error("Error during signin callback:", err);
        router.replace("/");
      }
    };

    fetchData();
  }, [router]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        gap: 2,
      }}
    >
      <CircularProgress />
      <Typography variant="h6">Completing login…</Typography>
    </Box>
  );
}
