/**
 * Small, dependency-free data helpers shared by the workflow executor and the
 * API designer's mediation runtime:
 *  - `$.a.b[0]` path get / set
 *  - `{{ $.path }}` template rendering
 *  - a safe condition evaluator (no eval)
 */

type Segment = string | number;

/** Parse `$.a.b[0]["c d"]` into segments. `$` alone means the whole document. */
export function parsePath(path: string): Segment[] {
  const trimmed = path.trim();
  if (trimmed === "$" || trimmed === "") return [];
  if (!trimmed.startsWith("$")) throw new Error(`Path must start with "$": ${path}`);

  const segments: Segment[] = [];
  const re = /\.([A-Za-z_$][\w$-]*)|\[(\d+)\]|\[["']([^"']*)["']\]/g;
  let index = 1;
  let match: RegExpExecArray | null;
  re.lastIndex = 1;
  while ((match = re.exec(trimmed))) {
    if (match.index !== index) break;
    if (match[1] !== undefined) segments.push(match[1]);
    else if (match[2] !== undefined) segments.push(Number(match[2]));
    else segments.push(match[3]);
    index = re.lastIndex;
  }
  if (index !== trimmed.length) throw new Error(`Invalid path: ${path}`);
  return segments;
}

export function getPath(data: unknown, path: string): unknown {
  let current: unknown = data;
  for (const segment of parsePath(path)) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current;
}

/** Immutably set `value` at `path`; `$` replaces the whole document. */
export function setPath(data: unknown, path: string, value: unknown): unknown {
  const segments = parsePath(path);
  if (segments.length === 0) return value;

  const write = (node: unknown, depth: number): unknown => {
    const key = segments[depth];
    const base: Record<string | number, unknown> | unknown[] =
      Array.isArray(node)
        ? [...node]
        : node && typeof node === "object"
          ? { ...(node as object) }
          : typeof key === "number"
            ? []
            : {};
    const container = base as Record<string | number, unknown>;
    container[key] =
      depth === segments.length - 1 ? value : write(container[key], depth + 1);
    return base;
  };
  return write(data, 0);
}

const stringify = (value: unknown) =>
  value === undefined || value === null
    ? ""
    : typeof value === "object"
      ? JSON.stringify(value)
      : String(value);

/**
 * Replace `{{ $.path }}` placeholders with values from `data`.
 * A template that is only one placeholder keeps the value's JSON form.
 */
export function renderTemplate(template: string, data: unknown): string {
  return template.replace(/\{\{\s*(\$[^}]*?)\s*\}\}/g, (_, path: string) => {
    try {
      return stringify(getPath(data, path));
    } catch {
      return "";
    }
  });
}

/** Render a template and parse it as JSON if it looks like JSON. */
export function renderJsonTemplate(template: string, data: unknown): unknown {
  const text = renderTemplate(template, data);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/* ─────────────────────────── conditions ─────────────────────────── */

export type ConditionOp =
  | "eq"
  | "ne"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "exists"
  | "notExists"
  | "contains"
  | "matches";

export const CONDITION_OPS: ConditionOp[] = [
  "eq", "ne", "gt", "gte", "lt", "lte", "exists", "notExists", "contains", "matches",
];

export interface ConditionRule {
  variable: string; // $.path
  op: ConditionOp;
  value?: string;
}

const coerce = (raw: string | undefined, like: unknown): unknown => {
  if (raw === undefined) return undefined;
  if (typeof like === "number") return Number(raw);
  if (typeof like === "boolean") return raw === "true";
  if (raw === "null") return null;
  return raw;
};

export function evaluateRule(rule: ConditionRule, data: unknown): boolean {
  let actual: unknown;
  try {
    actual = getPath(data, rule.variable);
  } catch {
    return false;
  }
  const expected = coerce(rule.value, actual);

  switch (rule.op) {
    case "exists":
      return actual !== undefined && actual !== null;
    case "notExists":
      return actual === undefined || actual === null;
    case "eq":
      return actual === expected || String(actual) === rule.value;
    case "ne":
      return !(actual === expected || String(actual) === rule.value);
    case "gt":
      return Number(actual) > Number(rule.value);
    case "gte":
      return Number(actual) >= Number(rule.value);
    case "lt":
      return Number(actual) < Number(rule.value);
    case "lte":
      return Number(actual) <= Number(rule.value);
    case "contains":
      return Array.isArray(actual)
        ? actual.some((item) => String(item) === rule.value)
        : String(actual ?? "").includes(rule.value ?? "");
    case "matches":
      try {
        return new RegExp(rule.value ?? "").test(String(actual ?? ""));
      } catch {
        return false;
      }
    default:
      return false;
  }
}

/**
 * Parse a one-line condition such as `$.status eq "ok"`, `$.count gt 3`
 * or `$.user exists`. Returns null when the text cannot be parsed.
 * The words "default", "otherwise" and an empty string mean "always true".
 */
export function parseCondition(text: string): ConditionRule | "default" | null {
  const trimmed = text.trim();
  if (!trimmed || /^(default|otherwise|else)$/i.test(trimmed)) return "default";

  const symbolic: Record<string, ConditionOp> = {
    "==": "eq", "===": "eq", "!=": "ne", "!==": "ne",
    ">": "gt", ">=": "gte", "<": "lt", "<=": "lte",
  };
  const match =
    /^(\$\S*)\s+(eq|ne|gt|gte|lt|lte|exists|notExists|contains|matches|==|===|!=|!==|>=|<=|>|<)\s*(.*)$/i.exec(
      trimmed,
    );
  if (!match) return null;
  const [, variable, rawOp, rawValue] = match;
  const op =
    symbolic[rawOp] ??
    (CONDITION_OPS.find((o) => o.toLowerCase() === rawOp.toLowerCase()) as ConditionOp);
  const value = rawValue.trim().replace(/^["'](.*)["']$/, "$1");
  return { variable, op, value: value || undefined };
}

/** Evaluate a condition written as text (see `parseCondition`). */
export function evaluateCondition(text: string, data: unknown): boolean {
  const parsed = parseCondition(text);
  if (parsed === "default") return true;
  if (!parsed) return false;
  return evaluateRule(parsed, data);
}
