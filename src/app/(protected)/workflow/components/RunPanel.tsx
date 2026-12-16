"use client";

import { useState } from "react";
import { Alert, Box, Button, Chip, Divider, IconButton, Stack, TextField, Typography } from "@mui/material";
import { Play, Square, X } from "lucide-react";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import ExecutionHistory, { JsonBlock } from "./ExecutionHistory";
import type { useWorkflowRunner } from "../lib/useWorkflowRunner";

type Runner = ReturnType<typeof useWorkflowRunner>;

const STATUS_COLOR = {
  IDLE: "default",
  RUNNING: "info",
  SUCCEEDED: "success",
  FAILED: "error",
  ABORTED: "warning",
} as const;

interface RunPanelProps {
  runner: Runner;
  onStart: (input: unknown) => void;
  onClose: () => void;
}

/** Right-hand panel of the builder: execution input, controls, result and event history. */
export default function RunPanel({ runner, onStart, onClose }: RunPanelProps) {
  const [inputText, setInputText] = useState('{\n  "id": 1\n}');
  const [inputError, setInputError] = useState<string | null>(null);
  const [eventPayload, setEventPayload] = useState("");
  const running = runner.status === "RUNNING";

  const start = () => {
    try {
      const input = inputText.trim() ? JSON.parse(inputText) : {};
      setInputError(null);
      onStart(input);
    } catch (err) {
      setInputError(err instanceof Error ? err.message : "Invalid JSON");
    }
  };

  const resume = () => {
    let payload: unknown = undefined;
    if (eventPayload.trim()) {
      try {
        payload = JSON.parse(eventPayload);
      } catch {
        payload = eventPayload;
      }
    }
    runner.pendingWait?.resolve(payload);
    setEventPayload("");
  };

  return (
    <Box
      sx={{
        width: 440,
        borderLeft: 1,
        borderColor: "divider",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
        minHeight: 0,
      }}
    >
      <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1 }}>
          Execute workflow
        </Typography>
        <Chip size="small" label={runner.status} color={STATUS_COLOR[runner.status]} />
        <IconButton size="small" onClick={onClose} aria-label="Close run panel">
          <X size={18} />
        </IconButton>
      </Box>
      <Divider />

      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.5, overflow: "auto", flex: 1 }}>
        <Typography variant="caption" fontWeight={700} color="text.secondary">
          INPUT (JSON)
        </Typography>
        <Box sx={{ border: 1, borderColor: inputError ? "error.main" : "divider", borderRadius: 1 }}>
          <CodeMirror
            value={inputText}
            height="130px"
            extensions={[json()]}
            onChange={setInputText}
            editable={!running}
            basicSetup={{ lineNumbers: false, foldGutter: false }}
          />
        </Box>
        {inputError && (
          <Typography variant="caption" color="error">
            {inputError}
          </Typography>
        )}

        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            startIcon={<Play size={16} />}
            onClick={start}
            disabled={running}
          >
            Start execution
          </Button>
          <Button
            variant="outlined"
            color="error"
            startIcon={<Square size={16} />}
            onClick={runner.stop}
            disabled={!running}
          >
            Stop
          </Button>
        </Stack>

        {runner.pendingWait && (
          <Alert severity="warning" sx={{ alignItems: "flex-start" }}>
            <Typography variant="body2" fontWeight={600}>
              “{runner.pendingWait.state}” is waiting for event “{runner.pendingWait.eventName}”
            </Typography>
            <TextField
              size="small"
              fullWidth
              placeholder='Optional event payload, e.g. {"approved": true}'
              value={eventPayload}
              onChange={(e) => setEventPayload(e.target.value)}
              sx={{ my: 1, bgcolor: "background.paper" }}
            />
            <Button size="small" variant="contained" color="warning" onClick={resume}>
              Send event &amp; resume
            </Button>
          </Alert>
        )}

        {runner.result?.status === "SUCCEEDED" && (
          <>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              OUTPUT
            </Typography>
            <JsonBlock value={runner.result.output} />
          </>
        )}
        {runner.result?.error && (
          <Alert severity={runner.result.status === "ABORTED" ? "warning" : "error"}>
            <strong>{runner.result.error.error}</strong>
            {runner.result.error.cause ? ` — ${runner.result.error.cause}` : ""}
          </Alert>
        )}

        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ mt: 1 }}>
          EVENT HISTORY ({runner.events.length})
        </Typography>
        <ExecutionHistory events={runner.events} />
      </Box>
    </Box>
  );
}
