import { ArrowRight, CheckCircle2, Clock, Cpu, GitBranch, GitFork, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Map as MapIcon } from "lucide-react";

/* ═══════════════════════════════════════════════════════════
   Design tokens
═══════════════════════════════════════════════════════════ */
export const TOKEN = {
  radius: 12,
  handleColor: "#6366f1",
  handleSize: 16,
  labelColor: "#0f172a",
  subColor: "#64748b",
  cardBg: "#ffffff",
  cardShadow: "0 2px 10px rgba(15,23,42,0.08)",
  cardShadowSelected:
    "0 0 0 3px rgba(99,102,241,0.16), 0 10px 24px rgba(15,23,42,0.12)",
  minWidth: 200,
  font: "'Inter', system-ui, sans-serif",
} as const;

/* ── Parallel container geometry (shared with the builder) ── */
export const PARALLEL_MIN_WIDTH = 500;
export const PARALLEL_MIN_HEIGHT = 320;
export const PARALLEL_HEADER_HEIGHT = 92;

/** Draggable dot under the header: dropping a node on it pulls the node inside */
export const PARALLEL_BRANCH_HANDLE = "parallel-branches";
/** Invisible anchor at the bottom of the container that branch arrows leave from */
export const PARALLEL_BRANCH_ANCHOR = "parallel-branch-anchor";
/** Bottom-edge inlet of a node that sits inside a Parallel container */
export const PARALLEL_CHILD_IN = "parallel-child-in";

/* ── State-type palettes (per-container theme) ────────────── */
export const STATE_PALETTE = {
  Task: { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8", accent: "#3b82f6" },
  Choice: { bg: "#f5f3ff", border: "#ddd6fe", text: "#6d28d9", accent: "#8b5cf6" },
  Parallel: { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857", accent: "#10b981" },
  Map: { bg: "#fff7ed", border: "#fed7aa", text: "#c2410c", accent: "#f97316" },
  Wait: { bg: "#fefce8", border: "#fde68a", text: "#a16207", accent: "#eab308" },
  Pass: { bg: "#f8fafc", border: "#e2e8f0", text: "#475569", accent: "#64748b" },
  Succeed: { bg: "#f0fdf4", border: "#86efac", text: "#15803d", accent: "#16a34a" },
  Fail: { bg: "#fff1f2", border: "#fecdd3", text: "#b91c1c", accent: "#ef4444" },
  Start: { bg: "#f0fdf4", border: "#86efac", text: "#15803d", accent: "#16a34a" },
  End: { bg: "#f8fafc", border: "#e2e8f0", text: "#475569", accent: "#64748b" },
} as const;

export type StateType = keyof typeof STATE_PALETTE;

/* ── Container icons (clean, line-based) ──────────────────── */
export const NODE_ICONS: Record<StateType, LucideIcon> = {
  Task: Cpu,
  Choice: GitBranch,
  Parallel: GitFork,
  Map: MapIcon,
  Wait: Clock,
  Pass: ArrowRight,
  Succeed: CheckCircle2,
  Fail: XCircle,
  Start: CheckCircle2,
  End: XCircle,
};

/* ── Type label + short tagline used when a node has none ─── */
export const NODE_META: Record<StateType, { label: string; tagline: string }> = {
  Task: { label: "Task", tagline: "Invoke a resource or service" },
  Choice: { label: "Choice", tagline: "Branch when a condition matches" },
  Parallel: { label: "Parallel", tagline: "Run branches at the same time" },
  Map: { label: "Map", tagline: "Iterate over each item in an array" },
  Wait: { label: "Wait", tagline: "Pause for a duration or event" },
  Pass: { label: "Pass", tagline: "Pass input through to output" },
  Succeed: { label: "Succeed", tagline: "End the workflow successfully" },
  Fail: { label: "Fail", tagline: "End the workflow with an error" },
  Start: { label: "Start", tagline: "Workflow entry point" },
  End: { label: "End", tagline: "Workflow termination point" },
};
