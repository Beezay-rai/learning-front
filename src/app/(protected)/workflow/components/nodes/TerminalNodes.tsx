"use client";

import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { TOKEN } from "./theme";
import { hStyle } from "./StateCard";

/* ── Start ────────────────────────────────────────────────── */
export function StartNode({ selected }: NodeProps) {
  return (
    <div
      style={{
        width: 68,
        height: 68,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
        border: selected ? "3px solid #15803d" : "3px solid #86efac",
        boxShadow: selected
          ? "0 0 0 4px rgba(34,197,94,0.2), 0 4px 12px rgba(22,163,74,0.35)"
          : "0 4px 12px rgba(22,163,74,0.3)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "default",
        userSelect: "none",
        fontFamily: TOKEN.font,
      }}
    >
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ ...hStyle, background: "#15803d" }}
      />
      <span style={{ fontSize: 10, fontWeight: 800, color: "#fff", letterSpacing: 0.5 }}>
        START
      </span>
    </div>
  );
}

/* ── End ──────────────────────────────────────────────────── */
export function EndNode({ selected }: NodeProps) {
  return (
    <div
      style={{
        width: 68,
        height: 68,
        borderRadius: "50%",
        background: "linear-gradient(135deg, #374151 0%, #111827 100%)",
        border: selected ? "3px solid #9ca3af" : "3px solid #6b7280",
        boxShadow: selected
          ? "0 0 0 4px rgba(55,65,81,0.25), 0 4px 12px rgba(17,24,39,0.4)"
          : "0 4px 12px rgba(17,24,39,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "default",
        userSelect: "none",
        position: "relative",
        fontFamily: TOKEN.font,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ ...hStyle, background: "#6b7280" }}
      />
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #4b5563 0%, #1f2937 100%)",
          border: "2px solid #6b7280",
        }}
      />
      <span
        style={{
          position: "absolute",
          fontSize: 9,
          fontWeight: 800,
          color: "#fff",
          letterSpacing: 0.5,
        }}
      >
        END
      </span>
    </div>
  );
}
