import {
  AlertOctagon,
  FileCode2,
  Filter,
  Heading,
  ListChecks,
  ScrollText,
  Send,
  Tag,
  Undo2,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { parseCondition, parsePath } from "@/lib/invoke/dataPath";
import type { MediatorConfig, MediatorConfigMap, MediatorKind } from "./types";

export interface MediatorMeta {
  label: string;
  tagline: string;
  icon: LucideIcon;
  colors: { bg: string; border: string; text: string; accent: string };
  /** Group shown in the palette */
  group: "Core" | "Transform" | "Flow" | "Integrate";
}

export const MEDIATORS: Record<MediatorKind, MediatorMeta> = {
  Log: {
    label: "Log",
    tagline: "Write a message to the trace",
    icon: ScrollText,
    group: "Core",
    colors: { bg: "#f8fafc", border: "#e2e8f0", text: "#475569", accent: "#64748b" },
  },
  Property: {
    label: "Property",
    tagline: "Set or remove a variable ($.vars.x)",
    icon: Tag,
    group: "Core",
    colors: { bg: "#fefce8", border: "#fde68a", text: "#a16207", accent: "#eab308" },
  },
  Validate: {
    label: "Validate",
    tagline: "Check required fields and types",
    icon: ListChecks,
    group: "Core",
    colors: { bg: "#ecfeff", border: "#a5f3fc", text: "#0e7490", accent: "#06b6d4" },
  },
  PayloadFactory: {
    label: "Payload Factory",
    tagline: "Build a new body from a template",
    icon: FileCode2,
    group: "Transform",
    colors: { bg: "#fff7ed", border: "#fed7aa", text: "#c2410c", accent: "#f97316" },
  },
  Header: {
    label: "Header",
    tagline: "Set or remove a response header",
    icon: Heading,
    group: "Transform",
    colors: { bg: "#fdf4ff", border: "#f5d0fe", text: "#a21caf", accent: "#d946ef" },
  },
  Filter: {
    label: "Filter",
    tagline: "Branch on a condition (then / else)",
    icon: Filter,
    group: "Flow",
    colors: { bg: "#f5f3ff", border: "#ddd6fe", text: "#6d28d9", accent: "#8b5cf6" },
  },
  Call: {
    label: "Call",
    tagline: "Invoke a saved RestBuilder API",
    icon: Send,
    group: "Integrate",
    colors: { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8", accent: "#3b82f6" },
  },
  CallWorkflow: {
    label: "Call Workflow",
    tagline: "Run a saved state machine",
    icon: Workflow,
    group: "Integrate",
    colors: { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857", accent: "#10b981" },
  },
  Respond: {
    label: "Respond",
    tagline: "Send the response to the client",
    icon: Undo2,
    group: "Flow",
    colors: { bg: "#f0fdf4", border: "#86efac", text: "#15803d", accent: "#16a34a" },
  },
  Fault: {
    label: "Fault",
    tagline: "Return an error response",
    icon: AlertOctagon,
    group: "Flow",
    colors: { bg: "#fff1f2", border: "#fecdd3", text: "#b91c1c", accent: "#ef4444" },
  },
};

export const MEDIATOR_ORDER: MediatorKind[] = [
  "Log",
  "Property",
  "Validate",
  "PayloadFactory",
  "Header",
  "Filter",
  "Call",
  "CallWorkflow",
  "Respond",
  "Fault",
];

export const MEDIATOR_DEFAULTS: { [K in MediatorKind]: MediatorConfigMap[K] } = {
  Log: { level: "info", message: "Request {{ $.request.method }} {{ $.request.path }}" },
  Property: { action: "set", name: "", value: "" },
  Validate: { rules: [{ key: "$.body.name", value: "string" }] },
  PayloadFactory: { template: '{\n  "data": {{ $.body }}\n}', contentType: "application/json" },
  Header: { action: "set", name: "X-Powered-By", value: "api-designer" },
  Filter: { condition: '$.body.status eq "ok"' },
  Call: { resourceId: 0, resource: "", parameters: [], inputPath: "$.body", resultPath: "$.body" },
  CallWorkflow: { workflowId: "", workflow: "", inputPath: "$.body", resultPath: "$.body" },
  Respond: { status: 200, headers: [], body: "" },
  Fault: { status: 400, error: "BadRequest", message: "{{ $.vars.error.cause }}" },
};

export const VALIDATE_TYPES = ["string", "number", "boolean", "object", "array", "any"] as const;

export const defaultConfig = (kind: MediatorKind): MediatorConfig =>
  structuredClone(MEDIATOR_DEFAULTS[kind]);

const pathOk = (path: string) => {
  try {
    parsePath(path);
    return true;
  } catch {
    return false;
  }
};

/** Problems that would stop a mediator from running; empty when valid. */
export function validateMediator(kind: MediatorKind, config: MediatorConfig): string[] {
  const issues: string[] = [];
  switch (kind) {
    case "Property": {
      const c = config as MediatorConfigMap["Property"];
      if (!/^[A-Za-z_][\w]*$/.test(c.name)) issues.push("Variable name must be a simple identifier");
      break;
    }
    case "Validate": {
      const c = config as MediatorConfigMap["Validate"];
      c.rules.forEach((rule, i) => {
        if (!pathOk(rule.key)) issues.push(`Rule ${i + 1}: path must look like $.body.field`);
        if (!(VALIDATE_TYPES as readonly string[]).includes(rule.value)) {
          issues.push(`Rule ${i + 1}: type must be one of ${VALIDATE_TYPES.join(", ")}`);
        }
      });
      break;
    }
    case "Header": {
      const c = config as MediatorConfigMap["Header"];
      if (!/^[A-Za-z0-9-]+$/.test(c.name)) issues.push("Header name is required (letters, digits, -)");
      break;
    }
    case "Filter": {
      const c = config as MediatorConfigMap["Filter"];
      const parsed = parseCondition(c.condition);
      if (!parsed || parsed === "default") issues.push('Condition must look like $.body.status eq "ok"');
      break;
    }
    case "Call": {
      const c = config as MediatorConfigMap["Call"];
      if (!c.resourceId) issues.push("Pick a RestBuilder API");
      if (!pathOk(c.inputPath) || !pathOk(c.resultPath)) issues.push("Input and result paths must start with $");
      break;
    }
    case "CallWorkflow": {
      const c = config as MediatorConfigMap["CallWorkflow"];
      if (!c.workflowId) issues.push("Pick a workflow");
      if (!pathOk(c.inputPath) || !pathOk(c.resultPath)) issues.push("Input and result paths must start with $");
      break;
    }
    case "Respond":
    case "Fault": {
      const status = Number((config as { status: number }).status);
      if (!Number.isInteger(status) || status < 100 || status > 599) issues.push("Status must be 100–599");
      break;
    }
  }
  return issues;
}
