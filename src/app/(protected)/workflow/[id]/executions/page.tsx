"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
} from "@mui/material";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Background, Controls, ReactFlow, ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { nodeTypes } from "../../components/nodes";
import ExecutionHistory, { JsonBlock } from "../../components/ExecutionHistory";
import { runStatusStyle, statusByState } from "../../lib/useWorkflowRunner";
import useWorkflowExecutionService, {
  type WorkflowExecution,
} from "@/services/apiServices/workflow/useWorkflowExecutionService";
import { useDeleteWithConfirm } from "@/hooks/useDeleteWithConfirm";

const STATUS_COLOR = {
  SUCCEEDED: "success",
  FAILED: "error",
  ABORTED: "warning",
} as const;

const durationOf = (e: WorkflowExecution) =>
  `${((new Date(e.stoppedAt).getTime() - new Date(e.startedAt).getTime()) / 1000).toFixed(2)}s`;

/** Read-only canvas of the run, coloured by each state's final status. */
function ReplayCanvas({ execution }: { execution: WorkflowExecution }) {
  const nodes = useMemo(() => {
    const statuses = statusByState(execution.events);
    return execution.canvasSnapshot.nodes.map((node) => {
      const style = runStatusStyle(statuses[execution.stateNames[node.id] ?? ""]);
      return { ...node, selected: false, style: { ...node.style, ...style } };
    });
  }, [execution]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={execution.canvasSnapshot.edges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      fitView
    >
      <Background />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

export default function WorkflowExecutionsPage() {
  const params = useParams();
  const workflowId = params?.id as string;
  const { useGetExecutions, useDeleteExecution } = useWorkflowExecutionService();
  const { data, isLoading } = useGetExecutions({ workflowId });
  const { mutateAsync: deleteExecution } = useDeleteExecution();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const handleDelete = useDeleteWithConfirm(deleteExecution, {
    entityName: "Execution",
    onDeleted: () => setSelectedId(null),
  });

  const executions = data?.items ?? [];
  const selected = executions.find((e) => e.id === selectedId) ?? executions[0];

  return (
    <Box sx={{ height: "calc(100vh - 64px)", display: "flex", flexDirection: "column" }}>
      <Paper
        elevation={0}
        sx={{ p: 2, borderBottom: 1, borderColor: "divider", display: "flex", alignItems: "center", gap: 2 }}
      >
        <Link href={`/workflow/${workflowId}/builder`}>
          <IconButton size="small" aria-label="Back to builder">
            <ArrowLeft size={20} />
          </IconButton>
        </Link>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6">
            Executions{selected ? ` · ${selected.workflowName}` : ""}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Runs started from the builder, newest first (kept in this browser)
          </Typography>
        </Box>
        <Link href={`/workflow/${workflowId}/builder`}>
          <Button variant="outlined">Open builder</Button>
        </Link>
      </Paper>

      {!isLoading && executions.length === 0 ? (
        <Box sx={{ p: 4 }}>
          <Alert severity="info">
            No executions yet. Open the builder and use <strong>Execute</strong> to run this workflow.
          </Alert>
        </Box>
      ) : (
        <Box sx={{ flex: 1, display: "flex", minHeight: 0 }}>
          {/* run list */}
          <Box sx={{ width: 280, borderRight: 1, borderColor: "divider", overflow: "auto" }}>
            <List dense disablePadding>
              {executions.map((execution) => (
                <ListItemButton
                  key={execution.id}
                  selected={execution.id === selected?.id}
                  onClick={() => setSelectedId(execution.id)}
                >
                  <ListItemText
                    primary={new Date(execution.startedAt).toLocaleString()}
                    secondary={`${durationOf(execution)} · ${execution.events.length} events`}
                  />
                  <Chip size="small" label={execution.status} color={STATUS_COLOR[execution.status]} />
                </ListItemButton>
              ))}
            </List>
          </Box>

          {/* replay canvas */}
          <Box sx={{ flex: 1, position: "relative" }}>
            {selected && (
              <ReactFlowProvider key={selected.id}>
                <ReplayCanvas execution={selected} />
              </ReactFlowProvider>
            )}
          </Box>

          {/* details */}
          {selected && (
            <Box
              sx={{
                width: 440,
                borderLeft: 1,
                borderColor: "divider",
                p: 2,
                overflow: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Chip label={selected.status} color={STATUS_COLOR[selected.status]} size="small" />
                <Typography variant="body2" sx={{ flex: 1 }}>
                  {durationOf(selected)}
                </Typography>
                <Tooltip title="Delete this execution">
                  <IconButton size="small" onClick={() => handleDelete(selected.id)}>
                    <Trash2 size={16} />
                  </IconButton>
                </Tooltip>
              </Box>
              {selected.error && (
                <Alert severity={selected.status === "ABORTED" ? "warning" : "error"}>
                  <strong>{selected.error.error}</strong>
                  {selected.error.cause ? ` — ${selected.error.cause}` : ""}
                </Alert>
              )}
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                INPUT
              </Typography>
              <JsonBlock value={selected.input} maxHeight={160} />
              {selected.status === "SUCCEEDED" && (
                <>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    OUTPUT
                  </Typography>
                  <JsonBlock value={selected.output} maxHeight={160} />
                </>
              )}
              <Typography variant="caption" fontWeight={700} color="text.secondary">
                EVENT HISTORY
              </Typography>
              <ExecutionHistory events={selected.events} />
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
