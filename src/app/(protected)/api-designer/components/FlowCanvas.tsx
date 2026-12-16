"use client";

import { useCallback, useMemo } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { runStatusStyle, type NodeRunStatus } from "../../workflow/lib/useWorkflowRunner";
import { MEDIATORS } from "../mediators/catalog";
import { mediatorNodeTypes } from "../mediators/MediatorNodes";
import {
  FILTER_ELSE,
  FILTER_THEN,
  type MediatorFlow,
  type MediatorKind,
  type MediatorNodeData,
} from "../mediators/types";
import { edge, mediatorNode } from "../templates";
import { MEDIATOR_DND_TYPE } from "./MediatorPalette";

export type FlowUpdater = (update: (flow: MediatorFlow) => MediatorFlow) => void;

interface FlowCanvasProps {
  flow: MediatorFlow;
  onChange: FlowUpdater;
  selectedNodeId: string | null;
  onSelect: (nodeId: string | null) => void;
  statuses?: Record<string, NodeRunStatus>;
}

/** Drag-and-drop mediation canvas for one sequence of one resource. */
export default function FlowCanvas({ flow, onChange, selectedNodeId, onSelect, statuses }: FlowCanvasProps) {
  const { screenToFlowPosition } = useReactFlow();

  const nodes = useMemo(
    () =>
      flow.nodes.map((node) => {
        const style = runStatusStyle(statuses?.[node.id]);
        return {
          ...node,
          selected: node.id === selectedNodeId,
          ...(style ? { style: { ...node.style, ...style } } : {}),
        };
      }),
    [flow.nodes, selectedNodeId, statuses],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      // selection is owned by the designer; everything else edits the flow
      const edits = changes.filter((c) => c.type !== "select");
      if (edits.length === 0) return;
      const removed = new Set(edits.filter((c) => c.type === "remove").map((c) => c.id));
      onChange((current) => ({
        nodes: applyNodeChanges(edits, current.nodes),
        edges: removed.size
          ? current.edges.filter((e) => !removed.has(e.source) && !removed.has(e.target))
          : current.edges,
      }));
      if (selectedNodeId && removed.has(selectedNodeId)) onSelect(null);
    },
    [onChange, onSelect, selectedNodeId],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      onChange((current) => ({ ...current, edges: applyEdgeChanges(changes, current.edges) })),
    [onChange],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || connection.source === connection.target) return;
      onChange((current) => ({
        ...current,
        // each output handle leads to exactly one next mediator
        edges: [
          ...current.edges.filter(
            (e) =>
              !(e.source === connection.source && (e.sourceHandle ?? null) === (connection.sourceHandle ?? null)),
          ),
          {
            ...edge(connection.source, connection.target, connection.sourceHandle ?? undefined),
            style:
              connection.sourceHandle === FILTER_THEN
                ? { stroke: "#16a34a" }
                : connection.sourceHandle === FILTER_ELSE
                  ? { stroke: "#ef4444" }
                  : undefined,
          },
        ],
      }));
    },
    [onChange],
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData(MEDIATOR_DND_TYPE) as MediatorKind;
      if (!kind || !MEDIATORS[kind]) return;
      const position = screenToFlowPosition({ x: event.clientX - 110, y: event.clientY - 30 });
      const node = mediatorNode(kind, position);
      onChange((current) => ({ ...current, nodes: [...current.nodes, node] }));
      onSelect(node.id);
    },
    [onChange, onSelect, screenToFlowPosition],
  );

  return (
    <div
      style={{ width: "100%", height: "100%" }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onDrop={onDrop}
    >
      <ReactFlow
        nodes={nodes}
        edges={flow.edges}
        nodeTypes={mediatorNodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => onSelect(node.data && "kind" in node.data ? node.id : null)}
        onPaneClick={() => onSelect(null)}
        deleteKeyCode={["Delete", "Backspace"]}
        defaultEdgeOptions={{
          labelStyle: { fontSize: 10, fontWeight: 700 },
          labelBgPadding: [5, 2] as [number, number],
          labelBgBorderRadius: 4,
          style: { strokeWidth: 1.5 },
        }}
        fitView
        fitViewOptions={{ maxZoom: 1 }}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(node) =>
            (node.data as MediatorNodeData)?.kind
              ? MEDIATORS[(node.data as MediatorNodeData).kind].colors.accent
              : "#0f172a"
          }
        />
      </ReactFlow>
    </div>
  );
}
