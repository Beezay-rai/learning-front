"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { ArrowLeft, Code2, Download, FlaskConical, Save } from "lucide-react";
import { ReactFlowProvider } from "@xyflow/react";
import { toast } from "react-toastify";

import useApiDesignerService from "@/services/apiServices/apiDesigner/useApiDesignerService";
import DocumentPreviewDialog, { downloadText } from "@/components/flow/DocumentPreviewDialog";
import type { NodeRunStatus } from "../../../workflow/lib/useWorkflowRunner";
import FlowCanvas, { type FlowUpdater } from "../../components/FlowCanvas";
import MediatorPalette from "../../components/MediatorPalette";
import MediatorProperties from "../../components/MediatorProperties";
import ResourceList from "../../components/ResourceList";
import TryItPanel from "../../components/TryItPanel";
import { apiDocumentToXml, buildApiDocument, type FlowIssue } from "../../lib/apiDocument";
import type { TraceEntry } from "../../lib/mediationRuntime";
import { newResource } from "../../templates";
import type { ApiDefinition, MediatorFlow, MediatorNodeData } from "../../mediators/types";

type Sequence = "inSequence" | "faultSequence";

export default function ApiDesignerPage() {
  const params = useParams();
  const apiId = params?.id as string;
  const { useGetApiDefinitionById, useUpdateApiDefinition } = useApiDesignerService();
  const { data: saved, isLoading, error } = useGetApiDefinitionById(apiId);
  const { mutateAsync: updateApi, isPending: isSaving } = useUpdateApiDefinition();

  const [draft, setDraft] = useState<ApiDefinition | null>(null);
  const [dirty, setDirty] = useState(false);
  const [resourceId, setResourceId] = useState<string | null>(null);
  const [sequence, setSequence] = useState<Sequence>("inSequence");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [tryOpen, setTryOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [trace, setTrace] = useState<TraceEntry[]>([]);

  // take the saved definition as the working draft once it loads
  useEffect(() => {
    if (saved && (!draft || draft.id !== saved.id)) {
      setDraft(structuredClone(saved));
      setResourceId(saved.resources[0]?.id ?? null);
      setDirty(false);
    }
  }, [saved, draft]);

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const resource = draft?.resources.find((r) => r.id === resourceId) ?? draft?.resources[0];
  const flow: MediatorFlow | undefined = resource?.[sequence];
  const selectedNode = flow?.nodes.find((n) => n.id === selectedNodeId && n.type === "mediator");

  const editDraft = useCallback((update: (d: ApiDefinition) => ApiDefinition) => {
    setDraft((d) => (d ? update(d) : d));
    setDirty(true);
  }, []);

  const updateFlow: FlowUpdater = useCallback(
    (update) => {
      if (!resource) return;
      editDraft((d) => ({
        ...d,
        resources: d.resources.map((r) => (r.id === resource.id ? { ...r, [sequence]: update(r[sequence]) } : r)),
      }));
    },
    [editDraft, resource, sequence],
  );

  const { document, issues } = useMemo(() => {
    const found: FlowIssue[] = [];
    return { document: draft ? buildApiDocument(draft, found) : null, issues: found };
  }, [draft]);

  const statuses = useMemo(() => {
    const map: Record<string, NodeRunStatus> = {};
    for (const t of trace) if (t.nodeId) map[t.nodeId] = t.status === "error" ? "failed" : "succeeded";
    return map;
  }, [trace]);

  const handleSave = async () => {
    if (!draft) return;
    try {
      await updateApi({ id: draft.id, payload: { resources: draft.resources } });
      setDirty(false);
      toast.success("API saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save the API");
    }
  };

  if (isLoading || (!draft && !error)) {
    return <Box sx={{ p: 4 }}>Loading API…</Box>;
  }
  if (error || !draft || !document) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">This API could not be found.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ height: "calc(100vh - 64px)", display: "flex", flexDirection: "column" }}>
      {/* toolbar */}
      <Paper
        elevation={0}
        sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: "divider", display: "flex", alignItems: "center", gap: 2 }}
      >
        <Link href="/api-designer">
          <IconButton size="small" aria-label="Back to APIs">
            <ArrowLeft size={20} />
          </IconButton>
        </Link>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" noWrap>
            {draft.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace" }}>
            {draft.context} · v{draft.version}
          </Typography>
        </Box>
        <Chip size="small" label={draft.status} color={draft.status === "published" ? "success" : "warning"} variant="outlined" />
        {dirty && <Chip size="small" label="Unsaved" color="info" />}
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<Code2 size={18} />} onClick={() => setPreviewOpen(true)}>
            Source
          </Button>
          <Button
            variant="outlined"
            startIcon={<Download size={18} />}
            onClick={() => downloadText(JSON.stringify(draft, null, 2), `${draft.name}.api.json`, "application/json")}
          >
            Export
          </Button>
          <Button
            variant={tryOpen ? "contained" : "outlined"}
            color="success"
            startIcon={<FlaskConical size={18} />}
            onClick={() => setTryOpen((o) => !o)}
          >
            Try it
          </Button>
          <Button variant="contained" startIcon={<Save size={18} />} onClick={handleSave} disabled={isSaving || !dirty}>
            {isSaving ? "Saving…" : "Save"}
          </Button>
        </Stack>
      </Paper>

      <Box sx={{ flex: 1, display: "flex", minHeight: 0 }}>
        {/* left: resources + palette */}
        <Box sx={{ width: 260, borderRight: 1, borderColor: "divider", p: 1.5, overflow: "auto" }}>
          <ResourceList
            context={draft.context}
            resources={draft.resources}
            selectedId={resource?.id}
            onSelect={(id) => {
              setResourceId(id);
              setSelectedNodeId(null);
              setTrace([]);
            }}
            onAdd={(method, uriTemplate) => {
              const created = newResource(method, uriTemplate);
              editDraft((d) => ({ ...d, resources: [...d.resources, created] }));
              setResourceId(created.id);
              setSequence("inSequence");
              setSelectedNodeId(null);
            }}
            onUpdate={(id, patch) =>
              editDraft((d) => ({ ...d, resources: d.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
            }
            onDelete={(id) => {
              editDraft((d) => ({ ...d, resources: d.resources.filter((r) => r.id !== id) }));
              if (id === resource?.id) setResourceId(null);
            }}
          />
          <Divider sx={{ my: 1.5 }} />
          <MediatorPalette />
        </Box>

        {/* centre: sequence tabs + canvas */}
        <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <Tabs
            value={sequence}
            onChange={(_, value: Sequence) => {
              setSequence(value);
              setSelectedNodeId(null);
            }}
            sx={{ borderBottom: 1, borderColor: "divider", minHeight: 40, "& .MuiTab-root": { minHeight: 40 } }}
          >
            <Tab value="inSequence" label="In sequence" />
            <Tab value="faultSequence" label="Fault sequence" />
          </Tabs>
          <Box sx={{ flex: 1, position: "relative" }}>
            {flow && (
              <ReactFlowProvider key={`${resource?.id}-${sequence}`}>
                <FlowCanvas
                  flow={flow}
                  onChange={updateFlow}
                  selectedNodeId={selectedNodeId}
                  onSelect={setSelectedNodeId}
                  statuses={statuses}
                />
              </ReactFlowProvider>
            )}
          </Box>
          {issues.length > 0 && (
            <Alert severity="warning" sx={{ borderRadius: 0, py: 0 }}>
              {issues.length} issue{issues.length > 1 ? "s" : ""}: {issues[0].message}
              {issues.length > 1 ? " (see Source for all)" : ""}
            </Alert>
          )}
        </Box>

        {/* right: properties / try it */}
        <Box sx={{ width: 380, borderLeft: 1, borderColor: "divider", p: 2, overflow: "auto" }}>
          {tryOpen && resource ? (
            <TryItPanel
              doc={document}
              method={resource.method}
              uriTemplate={resource.uriTemplate}
              onTrace={setTrace}
              onClose={() => {
                setTryOpen(false);
                setTrace([]);
              }}
            />
          ) : selectedNode ? (
            <MediatorProperties
              key={selectedNode.id}
              data={selectedNode.data as MediatorNodeData}
              onChange={(data) =>
                updateFlow((f) => ({
                  ...f,
                  nodes: f.nodes.map((n) => (n.id === selectedNode.id ? { ...n, data } : n)),
                }))
              }
              onDelete={() => {
                updateFlow((f) => ({
                  nodes: f.nodes.filter((n) => n.id !== selectedNode.id),
                  edges: f.edges.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id),
                }));
                setSelectedNodeId(null);
              }}
            />
          ) : (
            <Box sx={{ color: "text.secondary" }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.primary">
                {resource ? `${resource.method} ${draft.context}${resource.uriTemplate === "/" ? "" : resource.uriTemplate}` : "No resource"}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Drag mediators from the left onto the canvas and connect them from the Request node.
                Click a mediator to edit it.
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                The <strong>fault sequence</strong> runs when any mediator fails; the error is in{" "}
                <code>$.vars.error</code>.
              </Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Templates can read <code>$.body</code>, <code>$.headers</code>, <code>$.query</code>,{" "}
                <code>$.pathParams</code>, <code>$.vars</code> and <code>$.request</code>.
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      <DocumentPreviewDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="API source"
        subtitle="Compiled mediation flows of every resource"
        fileName={draft.name}
        render={(format) => (format === "json" ? JSON.stringify(document, null, 2) : apiDocumentToXml(document))}
        footer={
          issues.length > 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {issues.map((issue, i) => (
                <div key={i}>{issue.message}</div>
              ))}
            </Alert>
          )
        }
      />
    </Box>
  );
}
