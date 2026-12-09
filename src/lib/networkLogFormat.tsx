// Formatting helpers shared by the Network Logs page and the floating NetworkLogPanel.
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

// ─── Types ────────────────────────────────────────────────────────────

export type MethodFilter = "ALL" | "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type StatusFilter = "ALL" | "2xx" | "3xx" | "4xx" | "5xx" | "ERR";

// ─── Helper fns ───────────────────────────────────────────────────────

export const METHOD_COLORS: Record<string, string> = {
    GET: "#10b981",
    POST: "#3b82f6",
    PUT: "#f59e0b",
    PATCH: "#8b5cf6",
    DELETE: "#ef4444",
    OPTIONS: "#64748b",
    HEAD: "#64748b",
};

export const SOURCE_COLORS: Record<string, string> = {
    "Core API": "#6366f1",
    "Identity Server": "#ec4899",
    "Gateway API": "#06b6d4",
    "Orchestrator API": "#f97316",
};

export function statusColor(s: number | null): "success" | "warning" | "error" | "default" {
    if (s === null) return "default";
    if (s < 300) return "success";
    if (s < 400) return "warning";
    return "error";
}

export function statusIcon(s: number | null) {
    if (s === null) return <InfoOutlinedIcon fontSize="small" sx={{ color: "#94a3b8" }} />;
    if (s < 300) return <CheckCircleOutlineIcon fontSize="small" sx={{ color: "#10b981" }} />;
    if (s < 400) return <WarningAmberIcon fontSize="small" sx={{ color: "#f59e0b" }} />;
    return <ErrorOutlineIcon fontSize="small" sx={{ color: "#ef4444" }} />;
}

export function formatBytes(bytes: number | null): string {
    if (bytes === null || bytes === 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(ms: number | null): string {
    if (ms === null) return "pending…";
    if (ms < 1000) return `${Math.round(ms)} ms`;
    return `${(ms / 1000).toFixed(2)} s`;
}

export function formatTime(ts: number): string {
    return new Date(ts).toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
}

export function tryPrettyJson(data: unknown): string {
    if (data === null || data === undefined) return "";
    if (typeof data === "string") {
        try {
            return JSON.stringify(JSON.parse(data), null, 2);
        } catch {
            return data;
        }
    }
    try {
        return JSON.stringify(data, null, 2);
    } catch {
        return String(data);
    }
}
