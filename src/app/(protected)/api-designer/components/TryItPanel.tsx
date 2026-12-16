"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Play, Square, X } from "lucide-react";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { useQueryClient } from "@tanstack/react-query";
import { methodColorMap } from "@/common/constants/HttpMethodColor";
import { getWorkflowById } from "@/services/apiServices/workflow/useWorkflowService";
import KeyValueRows from "../../workflow/components/KeyValueRows";
import { JsonBlock } from "../../workflow/components/ExecutionHistory";
import { runWorkflow } from "../../workflow/lib/executor";
import { useResolveRestResource } from "../../workflow/lib/useWorkflowRunner";
import { buildWorkflowDocument } from "../../workflow/schemas/workflowDocument";
import {
  matchResource,
  runMediation,
  type MediationResult,
  type TraceEntry,
} from "../lib/mediationRuntime";
import type { ApiDocument, KeyValueRow } from "../mediators/types";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

const samplePath = (context: string, uriTemplate: string) =>
  `${context.replace(/\/$/, "")}${uriTemplate === "/" ? "" : uriTemplate}`.replace(/\{\w+\}/g, "1") || "/";

interface TryItPanelProps {
  doc: ApiDocument;
  /** Resource currently open in the designer; pre-fills method and path */
  method: string;
  uriTemplate: string;
  onTrace: (trace: TraceEntry[]) => void;
  onClose: () => void;
}

/** "Try it" console: sends a test request through the API's mediation flows in the browser. */
export default function TryItPanel({ doc, method: resourceMethod, uriTemplate, onTrace, onClose }: TryItPanelProps) {
  const [method, setMethod] = useState(resourceMethod);
  const [path, setPath] = useState(samplePath(doc.context, uriTemplate));
  const [headers, setHeaders] = useState<KeyValueRow[]>([{ key: "Content-Type", value: "application/json" }]);
  const [bodyText, setBodyText] = useState('{\n  "name": "Widget"\n}');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MediationResult | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();
  const resolveRest = useResolveRestResource();

  // follow the resource selected in the designer
  useEffect(() => {
    setMethod(resourceMethod);
    setPath(samplePath(doc.context, uriTemplate));
  }, [resourceMethod, uriTemplate, doc.context]);

  const send = useCallback(async () => {
    setError(null);
    setResult(null);
    let body: unknown = undefined;
    if (method !== "GET" && method !== "DELETE" && bodyText.trim()) {
      try {
        body = JSON.parse(bodyText);
      } catch {
        body = bodyText;
      }
    }
    const match = matchResource(doc, method, path);
    if (!match) {
      setError(`No ${method} resource of ${doc.context} matches ${path}`);
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    const trace: TraceEntry[] = [];
    onTrace([]);
    try {
      const outcome = await runMediation(
        match.resource,
        {
          method,
          path,
          headers: Object.fromEntries(headers.filter((h) => h.key.trim()).map((h) => [h.key.trim(), h.value])),
          body,
        },
        match,
        {
          signal: controller.signal,
          resolveResource: (id) => resolveRest({ id }),
          runWorkflow: async (workflowId, input) => {
            const workflow = await queryClient.fetchQuery({
              queryKey: ["workflows", workflowId],
              queryFn: () => getWorkflowById(workflowId),
            });
            const snapshot = workflow.canvasSnapshot ?? { nodes: [], edges: [] };
            const wfDoc = buildWorkflowDocument(snapshot.nodes, snapshot.edges, {
              name: workflow.name,
              description: workflow.description,
            });
            return runWorkflow(wfDoc, input, {
              signal: controller.signal,
              resolveResource: (ref) => resolveRest(ref),
            });
          },
          onTrace: (entry) => {
            trace.push(entry);
            onTrace([...trace]);
          },
        },
      );
      setResult(outcome);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }, [method, path, headers, bodyText, doc, onTrace, queryClient, resolveRest]);

  const status = result?.response.status ?? 0;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <Typography variant="subtitle2" fontWeight={700} sx={{ flex: 1 }}>
          Try it
        </Typography>
        <IconButton size="small" onClick={onClose} aria-label="Close Try it">
          <X size={16} />
        </IconButton>
      </Box>
      <Typography variant="caption" color="text.secondary">
        Runs the flows in your browser; Call mediators reach real APIs through the proxy.
      </Typography>

      <Stack direction="row" spacing={1}>
        <TextField
          select
          size="small"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          sx={{ width: 110, "& .MuiSelect-select": { color: methodColorMap[method], fontWeight: 700 } }}
        >
          {METHODS.map((m) => (
            <MenuItem key={m} value={m}>
              {m}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          fullWidth
          value={path}
          onChange={(e) => setPath(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !running && send()}
          InputProps={{ sx: { fontFamily: "monospace", fontSize: 13 } }}
        />
      </Stack>

      <KeyValueRows title="Headers" rows={headers} onChange={setHeaders} keyPlaceholder="Header" valuePlaceholder="value" />

      {method !== "GET" && method !== "DELETE" && (
        <>
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            BODY
          </Typography>
          <Box sx={{ border: 1, borderColor: "divider", borderRadius: 1 }}>
            <CodeMirror
              value={bodyText}
              height="120px"
              extensions={[json()]}
              onChange={setBodyText}
              basicSetup={{ lineNumbers: false, foldGutter: false }}
            />
          </Box>
        </>
      )}

      <Stack direction="row" spacing={1}>
        <Button variant="contained" startIcon={<Play size={16} />} onClick={send} disabled={running}>
          Send
        </Button>
        <Button
          variant="outlined"
          color="error"
          startIcon={<Square size={16} />}
          disabled={!running}
          onClick={() => controllerRef.current?.abort()}
        >
          Stop
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {result && (
        <>
          <Divider />
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ flex: 1 }}>
              RESPONSE
            </Typography>
            {result.faulted && <Chip size="small" color="warning" label="fault sequence" />}
            <Chip
              size="small"
              color={status < 300 ? "success" : status < 500 ? "warning" : "error"}
              label={status}
            />
          </Box>
          {Object.keys(result.response.headers).length > 0 && (
            <JsonBlock value={result.response.headers} maxHeight={90} />
          )}
          <JsonBlock value={result.response.body ?? ""} maxHeight={200} />

          <Typography variant="caption" fontWeight={700} color="text.secondary">
            MEDIATION TRACE
          </Typography>
          <Stack spacing={0.5}>
            {result.trace.map((t) => (
              <Box
                key={t.id}
                sx={{
                  p: 0.75,
                  borderRadius: 1,
                  border: 1,
                  borderColor: t.status === "error" ? "error.light" : "divider",
                  bgcolor: t.sequence === "fault" ? "#fff7ed" : "background.paper",
                }}
              >
                <Box sx={{ display: "flex", gap: 1, alignItems: "baseline" }}>
                  <Typography variant="caption" fontWeight={700} sx={{ flex: 1 }}>
                    {t.sequence === "fault" ? "⚠ " : ""}
                    {t.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.durationMs} ms
                  </Typography>
                </Box>
                {t.message && (
                  <Typography
                    variant="caption"
                    component="div"
                    color={t.status === "error" ? "error" : "text.secondary"}
                    sx={{ fontFamily: "monospace", wordBreak: "break-word" }}
                  >
                    {t.message}
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </>
      )}
    </Box>
  );
}
