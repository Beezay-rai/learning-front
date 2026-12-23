"use client";

import { Handle, Position, useStore } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { TOKEN, PARALLEL_CHILD_IN, STATE_PALETTE, NODE_ICONS, NODE_META } from "./theme";
import { InlineLabel, hStyle } from "./StateCard";

/* ── Choice (rectangle with two outgoing branches) ────────── */
export function ChoiceNode({ id, data, selected }: NodeProps) {
  const p = STATE_PALETTE.Choice;
  const nested = useStore((store) =>
    Boolean(store.nodes.find((node) => node.id === id)?.parentId)
  );
  const Icon = NODE_ICONS.Choice;
  const d = data as Record<string, unknown>;
  const rows = Array.isArray(d.conditions)
    ? (d.conditions as Array<{ condition?: string; targetNodeId?: string }>)
    : [];
  const description =
    typeof d.description === "string" && d.description.trim()
      ? (d.description as string)
      : NODE_META.Choice.tagline;

  return (
    <div
      style={{
        position: "relative",
        width: 220,
        background: TOKEN.cardBg,
        border: selected ? `2px solid ${p.accent}` : `1.5px solid ${p.border}`,
        borderRadius: TOKEN.radius,
        boxShadow: selected ? TOKEN.cardShadowSelected : TOKEN.cardShadow,
        cursor: "grab",
        userSelect: "none",
        fontFamily: TOKEN.font,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ ...hStyle, background: p.accent }}
      />

      {/* themed header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "7px 10px",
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
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon size={13} strokeWidth={2.4} />
        </span>
        <span
          style={{
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: 0.8,
            textTransform: "uppercase",
            color: p.text,
          }}
        >
          {NODE_META.Choice.label}
        </span>
      </div>

      <div style={{ padding: "9px 11px 16px" }}>
        <InlineLabel nodeId={id} value={d.label as string} maxWidth={190} />

        <div
          style={{
            marginTop: 3,
            fontSize: 10.5,
            lineHeight: 1.35,
            color: TOKEN.subColor,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {description}
        </div>

        {/* condition list — one per branch */}
        <div style={{ marginTop: 7, display: "flex", flexDirection: "column", gap: 3 }}>
          {rows.map((row, index) => {
            const condition = row?.condition;
            return (
              <div key={index} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: condition ? p.accent : p.border,
                    color: "#ffffff",
                    fontSize: 9,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {index + 1}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: condition ? p.text : "#94a3b8",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    flex: 1,
                  }}
                >
                  {condition || "no condition set"}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* outgoing branches - one for each condition */}
      {rows.map((_, index) => (
        <Handle
          key={index}
          id={`branch-${index}`}
          type="source"
          position={Position.Bottom}
          style={{
            ...hStyle,
            background: p.accent,
            left: `${10 + index * 20}%`,
          }}
        />
      ))}

      {/* branch arrows from the parallel container enter at the bottom edge */}
      {nested && (
        <Handle
          id={PARALLEL_CHILD_IN}
          type="target"
          position={Position.Bottom}
          style={{ ...hStyle, background: p.accent, left: "calc(50% + 18px)" }}
        />
      )}
    </div>
  );
}
