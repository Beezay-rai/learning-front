"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Handle, Position, useReactFlow, useStore } from "@xyflow/react";
import { TOKEN, PARALLEL_CHILD_IN, STATE_PALETTE, StateType, NODE_ICONS, NODE_META } from "./theme";

/* ═══════════════════════════════════════════════════════════
   Inline-editable label  (shared)
═══════════════════════════════════════════════════════════ */
export function InlineLabel({
  nodeId,
  value,
  color = TOKEN.labelColor,
  fontSize = 13,
  maxWidth = 168,
  center = false,
}: {
  nodeId: string;
  value: string;
  color?: string;
  fontSize?: number;
  maxWidth?: number;
  center?: boolean;
}) {
  const { updateNodeData } = useReactFlow();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);
  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const commit = useCallback(() => {
    const v = draft.trim() || value;
    updateNodeData(nodeId, { label: v });
    setDraft(v);
    setEditing(false);
  }, [draft, nodeId, updateNodeData, value]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
          e.stopPropagation();
        }}
        style={{
          fontSize,
          fontWeight: 600,
          color,
          background: "#f8fafc",
          border: "1.5px solid #6366f1",
          borderRadius: 4,
          padding: "2px 6px",
          width: "100%",
          outline: "none",
          textAlign: center ? "center" : "left",
          fontFamily: TOKEN.font,
        }}
      />
    );
  }

  return (
    <span
      title="Double-click to rename"
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      style={{
        fontSize,
        fontWeight: 600,
        color,
        cursor: "text",
        paddingBottom: 1,
        display: "inline-block",
        maxWidth,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        textAlign: center ? "center" : "left",
        fontFamily: TOKEN.font,
      }}
    >
      {draft || "Untitled"}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════
   Handle helpers
═══════════════════════════════════════════════════════════ */
export const hStyle = {
  background: TOKEN.handleColor,
  border: "2px solid #fff",
  width: TOKEN.handleSize,
  height: TOKEN.handleSize,
};

/* ═══════════════════════════════════════════════════════════
   Config summary rows  (type-specific detail line)
═══════════════════════════════════════════════════════════ */
export function getDetails(
  type: StateType,
  data: Record<string, unknown>,
): Array<[string, string]> {
  const s = (v: unknown) =>
    v === undefined || v === null || v === "" ? "" : String(v);

  switch (type) {
    case "Task": {
      const rows: Array<[string, string]> = [];
      if (s(data.resource)) rows.push(["resource", s(data.resource)]);
      const policy = [
        s(data.timeout) ? `${s(data.timeout)}s timeout` : "",
        s(data.retryCount) ? `${s(data.retryCount)} retries` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      if (policy) rows.push(["policy", policy]);
      return rows;
    }
    case "Choice": {
      const rows = Array.isArray(data.conditions)
        ? (data.conditions as Array<{ condition?: string }>)
        : [];
      if (rows.length > 0) {
        return [
          ["rules", `${rows.length} condition${rows.length > 1 ? "s" : ""}`],
          ["when", rows[0]?.condition || "not set"],
        ];
      }
      return s(data.condition) ? [["when", s(data.condition)]] : [];
    }
    case "Parallel": {
      const targets = Array.isArray(data.targetNodeIds)
        ? (data.targetNodeIds as string[])
        : [];
      if (targets.length > 0) {
        return [["runs", `${targets.length} node${targets.length > 1 ? "s" : ""}`]];
      }
      return s(data.branches) ? [["branches", `${s(data.branches)} parallel`]] : [];
    }
    case "Map": {
      const rows: Array<[string, string]> = [];
      if (s(data.inputPath)) rows.push(["items", s(data.inputPath)]);
      if (s(data.itemVariable)) rows.push(["as", s(data.itemVariable)]);
      return rows;
    }
    case "Wait": {
      if (data.waitType === "timestamp")
        return s(data.timestamp) ? [["until", s(data.timestamp)]] : [];
      if (data.waitType === "event")
        return s(data.eventName) ? [["event", s(data.eventName)]] : [];
      return s(data.duration) ? [["wait", s(data.duration)]] : [];
    }
    case "Fail": {
      const rows: Array<[string, string]> = [];
      if (s(data.error)) rows.push(["error", s(data.error)]);
      if (s(data.cause)) rows.push(["cause", s(data.cause)]);
      return rows;
    }
    default:
      return [];
  }
}

/* ═══════════════════════════════════════════════════════════
   Themed container card  (Task / Parallel / Map / Wait / …)
═══════════════════════════════════════════════════════════ */
export interface CardProps {
  id: string;
  selected: boolean;
  type: StateType;
  data: Record<string, unknown>;
  /** extra handles: left/right source ids for Choice node */
  extraSourceHandles?: string[];
}

export function StateCard({ id, selected, type, data, extraSourceHandles }: CardProps) {
  const p = STATE_PALETTE[type];
  const nested = useStore((store) =>
    Boolean(store.nodes.find((node) => node.id === id)?.parentId)
  );
  const Icon = NODE_ICONS[type];
  const meta = NODE_META[type];
  const details = getDetails(type, data);
  const description =
    typeof data.description === "string" && data.description.trim()
      ? (data.description as string)
      : meta.tagline;

  return (
    <div
      style={{
        position: "relative",
        minWidth: TOKEN.minWidth,
        maxWidth: 260,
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

      {/* themed header: icon + container type */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "7px 10px",
          background: p.bg,
          borderBottom: `1px solid ${p.border}`,
          // rounds the header itself — the card must not clip its handles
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
          {meta.label}
        </span>
      </div>

      {/* name + description + config */}
      <div style={{ padding: "9px 11px 11px" }}>
        <InlineLabel nodeId={id} value={data.label as string} />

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

        {details.length > 0 && (
          <div
            style={{
              marginTop: 7,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {details.map(([key, value]) => (
              <div
                key={key}
                style={{ display: "flex", alignItems: "baseline", gap: 6 }}
              >
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    color: "#94a3b8",
                    minWidth: 46,
                    flexShrink: 0,
                  }}
                >
                  {key}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    color: p.text,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    flex: 1,
                  }}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{ ...hStyle, background: p.accent }}
      />

      {/* branch arrows from the parallel container enter at the bottom edge */}
      {nested && (
        <Handle
          id={PARALLEL_CHILD_IN}
          type="target"
          position={Position.Bottom}
          style={{ ...hStyle, background: p.accent, left: "calc(50% + 18px)" }}
        />
      )}

      {extraSourceHandles?.map((hid) => (
        <Handle
          key={hid}
          id={hid}
          type="source"
          position={hid === "left" ? Position.Left : Position.Right}
          style={{ ...hStyle, background: p.accent }}
        />
      ))}
    </div>
  );
}
