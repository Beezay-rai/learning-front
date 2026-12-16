"use client";

import { Box, Typography } from "@mui/material";
import { Lock } from "lucide-react";
import {
  ReactFlow,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeTypes,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { colors } from "./theme";

export type ProtocolNode = Node<{ label: string }, "protocol">;
export type GatewayNode = Node<Record<string, never>, "gateway">;
export type AuthNode = Node<Record<string, never>, "auth">;
export type ServiceNode = Node<{ label: string }, "service">;
export type DiagramNode = ProtocolNode | GatewayNode | AuthNode | ServiceNode;

export const handleDotStyle = (color: string) => ({
  width: 8,
  height: 8,
  background: color,
  border: `1px solid ${colors.surface}`,
});

export function ProtocolNodeView({ data }: NodeProps<ProtocolNode>) {
  return (
    <Box
      sx={{
        width: 120,
        height: 48,
        borderRadius: "10px",
        bgcolor: colors.surfaceAlt,
        border: `1.5px solid ${colors.copper}`,
        display: "grid",
        placeItems: "center",
      }}
    >
      <Typography sx={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: colors.copper }}>
        {data.label}
      </Typography>
      <Handle type="source" position={Position.Right} style={handleDotStyle(colors.copper)} />
    </Box>
  );
}

export function GatewayNodeView() {
  return (
    <Box
      sx={{
        width: 100,
        height: 100,
        borderRadius: "50%",
        bgcolor: colors.surfaceAlt,
        border: `2px solid ${colors.copper}`,
        display: "grid",
        placeItems: "center",
      }}
    >
      <Handle type="target" position={Position.Left} style={handleDotStyle(colors.copper)} />
      <Typography
        sx={{
          fontFamily: "var(--font-mono)",
          fontSize: "0.65rem",
          letterSpacing: "0.06em",
          color: colors.textPrimary,
          textAlign: "center",
          lineHeight: 1.3,
        }}
      >
        GATE
        <br />
        WAY
      </Typography>
      <Handle type="source" position={Position.Right} style={handleDotStyle(colors.teal)} />
    </Box>
  );
}

export function AuthNodeView() {
  return (
    <Box
      sx={{
        width: 84,
        height: 84,
        borderRadius: "50%",
        bgcolor: colors.tealSoft,
        border: `2px solid ${colors.teal}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.3,
      }}
    >
      <Handle type="target" position={Position.Left} style={handleDotStyle(colors.teal)} />
      <Lock size={15} color={colors.teal} />
      <Typography
        sx={{ fontFamily: "var(--font-mono)", fontSize: "0.62rem", letterSpacing: "0.08em", color: colors.teal }}
      >
        AUTH
      </Typography>
      <Handle type="source" position={Position.Right} style={handleDotStyle(colors.teal)} />
    </Box>
  );
}

export function ServiceNodeView({ data }: NodeProps<ServiceNode>) {
  return (
    <Box
      sx={{
        width: 100,
        height: 44,
        borderRadius: "10px",
        bgcolor: colors.surfaceAlt,
        border: `1.5px solid ${colors.border}`,
        display: "grid",
        placeItems: "center",
      }}
    >
      <Handle type="target" position={Position.Left} style={handleDotStyle(colors.teal)} />
      <Typography sx={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: colors.textSecondary }}>
        {data.label}
      </Typography>
    </Box>
  );
}

export const diagramNodeTypes: NodeTypes = {
  protocol: ProtocolNodeView,
  gateway: GatewayNodeView,
  auth: AuthNodeView,
  service: ServiceNodeView,
};

export const diagramNodes: DiagramNode[] = [
  { id: "rest", type: "protocol", position: { x: 0, y: 20 }, data: { label: "REST" } },
  { id: "soap", type: "protocol", position: { x: 0, y: 180 }, data: { label: "SOAP" } },
  { id: "gateway", type: "gateway", position: { x: 220, y: 75 }, data: {} },
  { id: "auth", type: "auth", position: { x: 410, y: 83 }, data: {} },
  { id: "service-a", type: "service", position: { x: 560, y: 10 }, data: { label: "Service A" } },
  { id: "service-b", type: "service", position: { x: 560, y: 175 }, data: { label: "Service B" } },

];

export const diagramEdges: Edge[] = [
  { id: "rest-gateway", source: "rest", target: "gateway", animated: true, style: { stroke: colors.copper, strokeWidth: 2 } },
  { id: "soap-gateway", source: "soap", target: "gateway", animated: true, style: { stroke: colors.copper, strokeWidth: 2 } },
  { id: "gateway-auth", source: "gateway", target: "auth", animated: true, style: { stroke: colors.teal, strokeWidth: 2 } },
  { id: "auth-service-a", source: "auth", target: "service-a", animated: true, style: { stroke: colors.teal, strokeWidth: 2 } },
  { id: "auth-service-b", source: "auth", target: "service-b", animated: true, style: { stroke: colors.teal, strokeWidth: 2 } },
];

export function GatewayDiagram() {
  return (
    <Box
      sx={{
        bgcolor: colors.surface,
        border: `1px solid ${colors.border}`,
        borderRadius: 3,
        p: { xs: 1, md: 2 },
        height: { xs: 320, md: 380 },
      }}
    >
      <ReactFlow
        nodes={diagramNodes}
        edges={diagramEdges}
        nodeTypes={diagramNodeTypes}
        fitView
        fitViewOptions={{ padding: 0.25 }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        panOnScroll={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
      />
    </Box>
  );
}
