"use client";

import { Handle, Position, useStore } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { TOKEN, PARALLEL_MIN_WIDTH, PARALLEL_MIN_HEIGHT, PARALLEL_HEADER_HEIGHT, PARALLEL_BRANCH_HANDLE, PARALLEL_BRANCH_ANCHOR, PARALLEL_CHILD_IN, STATE_PALETTE, NODE_ICONS, NODE_META } from "./theme";
import { InlineLabel, hStyle } from "./StateCard";

export function ParallelNode({ id, data, selected }: NodeProps) {
  const p = STATE_PALETTE.Parallel;
  const Icon = NODE_ICONS.Parallel;
  const d = data as Record<string, unknown>;
  const childCount = useStore(
    (store) => store.nodes.filter((node) => node.parentId === id).length
  );
  const nested = useStore((store) =>
    Boolean(store.nodes.find((node) => node.id === id)?.parentId)
  );
  const description =
    typeof d.description === "string" && d.description.trim()
      ? (d.description as string)
      : NODE_META.Parallel.tagline;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minWidth: PARALLEL_MIN_WIDTH,
        minHeight: PARALLEL_MIN_HEIGHT,
        background: "rgba(236,253,245,0.5)",
        border: selected ? `2px solid ${p.accent}` : `1.5px dashed ${p.border}`,
        borderRadius: TOKEN.radius,
        boxShadow: selected ? TOKEN.cardShadowSelected : TOKEN.cardShadow,
        fontFamily: TOKEN.font,
        userSelect: "none",
        cursor: "grab",
        boxSizing: "border-box",
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        style={{ ...hStyle, background: p.accent }}
      />

      {/* container header — fixed height so children start below it */}
      <div
        style={{
          height: PARALLEL_HEADER_HEIGHT,
          boxSizing: "border-box",
          padding: "10px 14px",
          background: "#ffffff",
          borderBottom: `1px solid ${p.border}`,
          borderRadius: `${TOKEN.radius}px ${TOKEN.radius}px 0 0`,
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
            {NODE_META.Parallel.label}
          </span>
          <span
            style={{
              marginLeft: "auto",
              padding: "1px 7px",
              borderRadius: 10,
              background: p.bg,
              border: `1px solid ${p.border}`,
              fontSize: 9,
              fontWeight: 700,
              color: p.text,
            }}
          >
            {childCount} {childCount === 1 ? "node" : "nodes"}
          </span>
        </div>

        <div style={{ marginTop: 6 }}>
          <InlineLabel nodeId={id} value={d.label as string} maxWidth={300} />
        </div>
        <div
          style={{
            marginTop: 1,
            fontSize: 10.5,
            lineHeight: 1.3,
            color: TOKEN.subColor,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {description}
        </div>
      </div>

      {/* empty-state hint only — children occupy this area */}
      {childCount === 0 && (
        <div
          style={{
            position: "absolute",
            inset: `${PARALLEL_HEADER_HEIGHT + 12}px 14px 14px`,
            border: `1.5px dashed ${p.border}`,
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: 8,
            fontSize: 10,
            color: "#94a3b8",
            pointerEvents: "none",
          }}
        >
          Drop nodes here to run them in parallel
        </div>
      )}

      {/**
        The default (id-less) source handle must stay FIRST among the source
        handles, otherwise React Flow resolves an edge without a `sourceHandle`
        to the branch handle and the outgoing/End arrow starts in the middle.
      */}
      <Handle
        type="source"
        position={Position.Bottom}
        style={{ ...hStyle, background: p.accent }}
      />

      {/* draggable dot just below the header: dropping a node here pulls it in */}
      <Handle
        id={PARALLEL_BRANCH_HANDLE}
        type="source"
        position={Position.Top}
        style={{
          ...hStyle,
          background: p.accent,
          top: PARALLEL_HEADER_HEIGHT + 8,
          left: "50%",
          zIndex: 5,
        }}
      />

      {/*
        Branch arrows leave from an invisible anchor in the bottom band, so they
        rise into the bottom edge of each child instead of crossing the cards.
      */}
      <Handle
        id={PARALLEL_BRANCH_ANCHOR}
        type="source"
        position={Position.Bottom}
        style={{
          ...hStyle,
          background: "transparent",
          border: "none",
          boxShadow: "none",
          top: "auto",
          bottom: 26,
          left: "50%",
          pointerEvents: "none",
        }}
      />

      {/* branch arrows from the enclosing container enter at the bottom edge */}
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
