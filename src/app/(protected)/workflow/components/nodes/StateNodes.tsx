"use client";

import type { NodeProps } from "@xyflow/react";
import { StateCard } from "./StateCard";

/* ═══════════════════════════════════════════════════════════
   Node renderers
═══════════════════════════════════════════════════════════ */

export function TaskNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Task"
      data={data as Record<string, unknown>}
    />
  );
}

export function PassNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Pass"
      data={data as Record<string, unknown>}
    />
  );
}

export function WaitNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Wait"
      data={data as Record<string, unknown>}
    />
  );
}

export function MapNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Map"
      data={data as Record<string, unknown>}
    />
  );
}

/* ── Succeed ──────────────────────────────────────────────── */
export function SucceedNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Succeed"
      data={data as Record<string, unknown>}
    />
  );
}

/* ── Fail ─────────────────────────────────────────────────── */
export function FailNode({ id, data, selected }: NodeProps) {
  return (
    <StateCard
      id={id}
      selected={!!selected}
      type="Fail"
      data={data as Record<string, unknown>}
    />
  );
}
