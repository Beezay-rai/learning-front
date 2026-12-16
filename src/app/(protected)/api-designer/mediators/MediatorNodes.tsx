"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { ArrowDownToLine } from "lucide-react";
import { TOKEN } from "../../workflow/components/nodes/theme";
import { hStyle } from "../../workflow/components/nodes/StateCard";
import { MEDIATORS, validateMediator } from "./catalog";
import {
  FILTER_ELSE,
  FILTER_THEN,
  MEDIATOR_NODE,
  REQUEST_NODE,
  type MediatorConfigMap,
  type MediatorNodeData,
} from "./types";

/** One-line summary of a mediator's configuration, shown on its card. */
function summary(data: MediatorNodeData): string {
  const c = data.config;
  switch (data.kind) {
    case "Log":
      return (c as MediatorConfigMap["Log"]).message;
    case "Property": {
      const p = c as MediatorConfigMap["Property"];
      return p.action === "remove" ? `remove $.vars.${p.name}` : `$.vars.${p.name} = ${p.value}`;
    }
    case "Validate":
      return (c as MediatorConfigMap["Validate"]).rules.map((r) => `${r.key}: ${r.value}`).join(", ");
    case "PayloadFactory":
      return (c as MediatorConfigMap["PayloadFactory"]).template.replace(/\s+/g, " ");
    case "Header": {
      const h = c as MediatorConfigMap["Header"];
      return h.action === "remove" ? `remove ${h.name}` : `${h.name}: ${h.value}`;
    }
    case "Filter":
      return (c as MediatorConfigMap["Filter"]).condition;
    case "Call":
      return (c as MediatorConfigMap["Call"]).resource || "no API selected";
    case "CallWorkflow":
      return (c as MediatorConfigMap["CallWorkflow"]).workflow || "no workflow selected";
    case "Respond":
      return `${(c as MediatorConfigMap["Respond"]).status}`;
    case "Fault": {
      const f = c as MediatorConfigMap["Fault"];
      return `${f.status} ${f.error}`;
    }
  }
}

export function MediatorNode({ data, selected }: NodeProps) {
  const d = data as MediatorNodeData;
  const meta = MEDIATORS[d.kind];
  const p = meta.colors;
  const Icon = meta.icon;
  const invalid = validateMediator(d.kind, d.config).length > 0;
  const terminal = d.kind === "Respond" || d.kind === "Fault";

  return (
    <div
      style={{
        position: "relative",
        width: 220,
        background: TOKEN.cardBg,
        border: selected ? `2px solid ${p.accent}` : `1.5px solid ${invalid ? "#f87171" : p.border}`,
        borderRadius: TOKEN.radius,
        boxShadow: selected ? TOKEN.cardShadowSelected : TOKEN.cardShadow,
        fontFamily: TOKEN.font,
        cursor: "grab",
      }}
      title={invalid ? validateMediator(d.kind, d.config).join("\n") : undefined}
    >
      <Handle type="target" position={Position.Top} style={{ ...hStyle, background: p.accent }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 10px",
          background: p.bg,
          borderBottom: `1px solid ${p.border}`,
          borderRadius: `${TOKEN.radius}px ${TOKEN.radius}px 0 0`,
        }}
      >
        <span
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            background: p.accent,
            color: "#fff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={13} strokeWidth={2.4} />
        </span>
        <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.8, textTransform: "uppercase", color: p.text }}>
          {meta.label}
        </span>
        {invalid && <span style={{ marginLeft: "auto", fontSize: 10, color: "#dc2626", fontWeight: 700 }}>!</span>}
      </div>
      <div style={{ padding: "8px 11px 10px" }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: TOKEN.labelColor }}>{d.label}</div>
        <div
          style={{
            marginTop: 3,
            fontSize: 10.5,
            color: TOKEN.subColor,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "ui-monospace, Menlo, Consolas, monospace",
          }}
        >
          {summary(d) || meta.tagline}
        </div>
      </div>

      {d.kind === "Filter" ? (
        <>
          <Handle
            id={FILTER_THEN}
            type="source"
            position={Position.Bottom}
            style={{ ...hStyle, left: "28%", background: "#16a34a" }}
          />
          <Handle
            id={FILTER_ELSE}
            type="source"
            position={Position.Bottom}
            style={{ ...hStyle, left: "72%", background: "#ef4444" }}
          />
          <div
            style={{
              position: "absolute",
              bottom: -26,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "space-around",
              fontSize: 9,
              fontWeight: 700,
              color: TOKEN.subColor,
              pointerEvents: "none",
            }}
          >
            <span>THEN</span>
            <span>ELSE</span>
          </div>
        </>
      ) : (
        !terminal && <Handle type="source" position={Position.Bottom} style={{ ...hStyle, background: p.accent }} />
      )}
    </div>
  );
}

export function RequestNode({ data }: NodeProps) {
  const label = (data as { label?: string }).label ?? "Request";
  return (
    <div
      style={{
        padding: "8px 16px",
        borderRadius: 999,
        background: "#0f172a",
        color: "#fff",
        fontFamily: TOKEN.font,
        fontSize: 12,
        fontWeight: 700,
        display: "flex",
        alignItems: "center",
        gap: 6,
        boxShadow: TOKEN.cardShadow,
      }}
    >
      <ArrowDownToLine size={14} />
      {label}
      <Handle type="source" position={Position.Bottom} style={{ ...hStyle, background: "#0f172a" }} />
    </div>
  );
}

export const mediatorNodeTypes = {
  [REQUEST_NODE]: RequestNode,
  [MEDIATOR_NODE]: MediatorNode,
};
