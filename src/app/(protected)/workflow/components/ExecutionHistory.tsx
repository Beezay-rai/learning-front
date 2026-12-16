"use client";

import { Fragment, useState } from "react";
import {
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ExecutionEvent, ExecutionEventType } from "../lib/executor";

const EVENT_COLOR: Partial<Record<ExecutionEventType, "success" | "error" | "warning" | "info">> = {
  ExecutionSucceeded: "success",
  TaskSucceeded: "success",
  ExecutionFailed: "error",
  ExecutionAborted: "error",
  TaskFailed: "error",
  TaskRetry: "warning",
  TaskCaught: "warning",
  WaitStarted: "warning",
  TaskScheduled: "info",
};

export const JsonBlock = ({ value, maxHeight = 240 }: { value: unknown; maxHeight?: number }) => (
  <Box
    component="pre"
    sx={{
      m: 0,
      p: 1.25,
      borderRadius: 1,
      bgcolor: "#0f172a",
      color: "#e2e8f0",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      fontSize: 11,
      lineHeight: 1.5,
      overflow: "auto",
      maxHeight,
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
    }}
  >
    {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
  </Box>
);

/** Step Functions–style execution event history: one row per event, expandable. */
export default function ExecutionHistory({ events }: { events: ExecutionEvent[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const start = events[0] ? new Date(events[0].timestamp).getTime() : 0;

  if (events.length === 0) {
    return (
      <Typography variant="caption" color="text.secondary">
        No events yet.
      </Typography>
    );
  }

  return (
    <Table size="small" stickyHeader>
      <TableHead>
        <TableRow>
          <TableCell width={28} />
          <TableCell width={36}>#</TableCell>
          <TableCell>Type</TableCell>
          <TableCell>State</TableCell>
          <TableCell align="right">+ms</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {events.map((event) => {
          const expanded = open === event.id;
          const payload = {
            ...(event.input !== undefined ? { input: event.input } : {}),
            ...(event.output !== undefined ? { output: event.output } : {}),
            ...(event.error ? { error: event.error } : {}),
            ...(event.detail ? { detail: event.detail } : {}),
          };
          const hasPayload = Object.keys(payload).length > 0;
          return (
            <Fragment key={event.id}>
              <TableRow
                hover
                onClick={() => hasPayload && setOpen(expanded ? null : event.id)}
                sx={{ cursor: hasPayload ? "pointer" : "default" }}
              >
                <TableCell sx={{ px: 0.5 }}>
                  {hasPayload && (expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}
                </TableCell>
                <TableCell>{event.id}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={EVENT_COLOR[event.type] ?? "default"}
                    label={event.type}
                    sx={{ fontSize: 11 }}
                  />
                </TableCell>
                <TableCell sx={{ fontSize: 12 }}>{event.state ?? "—"}</TableCell>
                <TableCell align="right" sx={{ fontSize: 12, color: "text.secondary" }}>
                  {new Date(event.timestamp).getTime() - start}
                </TableCell>
              </TableRow>
              {expanded && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ bgcolor: "action.hover" }}>
                    <JsonBlock value={payload} />
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}
