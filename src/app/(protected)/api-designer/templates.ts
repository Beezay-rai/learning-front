import type { Edge, Node } from "@xyflow/react";
import type { HttpMethod } from "@/common/types/httpmethod";
import { MEDIATORS, defaultConfig } from "./mediators/catalog";
import {
  FILTER_ELSE,
  FILTER_THEN,
  MEDIATOR_NODE,
  REQUEST_NODE,
  type ApiResource,
  type MediatorConfig,
  type MediatorFlow,
  type MediatorKind,
  type MediatorNodeData,
} from "./mediators/types";

export const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const STEP_Y = 130;
export const FLOW_X = 120;

export function requestNode(): Node {
  return { id: uid("req"), type: REQUEST_NODE, position: { x: FLOW_X, y: 0 }, data: { label: "Request" }, deletable: false };
}

export function mediatorNode(
  kind: MediatorKind,
  position: { x: number; y: number },
  config?: Partial<MediatorConfig>,
  label?: string,
): Node<MediatorNodeData> {
  return {
    id: uid(kind.toLowerCase()),
    type: MEDIATOR_NODE,
    position,
    data: {
      kind,
      label: label ?? MEDIATORS[kind].label,
      config: { ...defaultConfig(kind), ...config } as MediatorConfig,
    },
  };
}

export const edge = (source: string, target: string, sourceHandle?: string): Edge => ({
  id: uid("e"),
  source,
  target,
  sourceHandle,
  label: sourceHandle,
});

type ChainStep = { kind: MediatorKind; config?: Partial<MediatorConfig>; label?: string };

/** Request → step1 → step2 … laid out top to bottom. */
export function chainFlow(steps: ChainStep[]): MediatorFlow {
  const request = requestNode();
  const nodes: Node[] = [request];
  const edges: Edge[] = [];
  let previous = request.id;
  steps.forEach((step, i) => {
    const node = mediatorNode(step.kind, { x: FLOW_X - 20, y: (i + 1) * STEP_Y }, step.config, step.label);
    nodes.push(node);
    edges.push(edge(previous, node.id));
    previous = node.id;
  });
  return { nodes, edges };
}

export const defaultFaultFlow = () =>
  chainFlow([
    { kind: "Log", config: { level: "error", message: "{{ $.vars.error.error }}: {{ $.vars.error.cause }}" } },
    {
      kind: "Respond",
      config: { status: 500, body: '{ "error": "{{ $.vars.error.error }}", "cause": "{{ $.vars.error.cause }}" }' },
      label: "Error response",
    },
  ]);

export function newResource(
  method: HttpMethod = "GET",
  uriTemplate = "/",
  inSequence: MediatorFlow = chainFlow([{ kind: "Respond", config: { body: '{ "message": "ok" }' } }]),
  faultSequence: MediatorFlow = defaultFaultFlow(),
): ApiResource {
  return { id: uid("res"), method, uriTemplate, inSequence, faultSequence };
}

/* ───────────────────────────── templates ───────────────────────────── */

export interface ApiTemplate {
  id: string;
  name: string;
  description: string;
  build: () => ApiResource[];
}

export const API_TEMPLATES: ApiTemplate[] = [
  {
    id: "blank",
    name: "Blank API",
    description: "One GET / resource that returns a fixed message",
    build: () => [newResource()],
  },
  {
    id: "proxy",
    name: "Proxy to RestBuilder API",
    description: "GET /{id} → Call a saved RestBuilder API → Respond with its body",
    build: () => [
      newResource(
        "GET",
        "/{id}",
        chainFlow([
          { kind: "Log" },
          { kind: "Call", config: { inputPath: "$.pathParams" } },
          { kind: "Respond" },
        ]),
      ),
    ],
  },
  {
    id: "validate-transform",
    name: "Validate → Transform → Call → Respond",
    description: "POST / that checks the body, reshapes it, calls a backend and returns 201",
    build: () => {
      const inSequence = chainFlow([
        { kind: "Validate", config: { rules: [{ key: "$.body.name", value: "string" }] } },
        { kind: "Property", config: { action: "set", name: "requestPath", value: "{{ $.request.path }}" } },
        {
          kind: "PayloadFactory",
          config: { template: '{\n  "title": "{{ $.body.name }}",\n  "source": "api-designer"\n}' },
        },
        { kind: "Call" },
        { kind: "Respond", config: { status: 201 } },
      ]);
      const faultSequence = chainFlow([
        {
          kind: "Filter",
          config: { condition: '$.vars.error.error eq "ValidationError"' },
        },
      ]);
      const filter = faultSequence.nodes[1];
      const bad = mediatorNode("Fault", { x: FLOW_X - 160, y: 2 * STEP_Y }, { status: 400, error: "ValidationError" });
      const other = mediatorNode(
        "Respond",
        { x: FLOW_X + 140, y: 2 * STEP_Y },
        { status: 502, body: '{ "error": "{{ $.vars.error.error }}", "cause": "{{ $.vars.error.cause }}" }' },
        "Upstream error",
      );
      faultSequence.nodes.push(bad, other);
      faultSequence.edges.push(edge(filter.id, bad.id, FILTER_THEN), edge(filter.id, other.id, FILTER_ELSE));
      return [newResource("POST", "/", inSequence, faultSequence)];
    },
  },
  {
    id: "workflow",
    name: "Orchestrate workflow",
    description: "POST /run → run a saved workflow with the request body → Respond with its output",
    build: () => [
      newResource(
        "POST",
        "/run",
        chainFlow([{ kind: "CallWorkflow" }, { kind: "Respond" }]),
      ),
    ],
  },
];
