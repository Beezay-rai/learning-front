import type { Edge, Node } from "@xyflow/react";
import type { HttpMethod } from "@/common/types/httpmethod";
import type { KeyValueRow } from "../../workflow/schemas/nodeSchema";

export type { KeyValueRow };

/** Mediators available in the palette (WSO2 / Synapse style). */
export type MediatorKind =
  | "Log"
  | "Property"
  | "Validate"
  | "PayloadFactory"
  | "Header"
  | "Filter"
  | "Call"
  | "CallWorkflow"
  | "Respond"
  | "Fault";

export interface MediatorConfigMap {
  Log: { level: "info" | "warn" | "error"; message: string };
  Property: { action: "set" | "remove"; name: string; value: string };
  /** Each row: key = path such as `$.body.email`, value = expected type */
  Validate: { rules: KeyValueRow[] };
  PayloadFactory: { template: string; contentType: string };
  Header: { action: "set" | "remove"; name: string; value: string };
  Filter: { condition: string };
  Call: {
    resourceId: number;
    resource: string;
    parameters: KeyValueRow[];
    inputPath: string;
    resultPath: string;
  };
  CallWorkflow: { workflowId: string; workflow: string; inputPath: string; resultPath: string };
  Respond: { status: number; headers: KeyValueRow[]; body: string };
  Fault: { status: number; error: string; message: string };
}

export type MediatorConfig<K extends MediatorKind = MediatorKind> = MediatorConfigMap[K];

/** `data` of a mediator node on the canvas. */
export interface MediatorNodeData extends Record<string, unknown> {
  kind: MediatorKind;
  label: string;
  config: MediatorConfig;
}

/** Canvas node types */
export const REQUEST_NODE = "request";
export const MEDIATOR_NODE = "mediator";
/** Filter output handles */
export const FILTER_THEN = "then";
export const FILTER_ELSE = "else";

export interface MediatorFlow {
  nodes: Node[];
  edges: Edge[];
}

export interface ApiResource {
  id: string;
  method: HttpMethod;
  /** Path below the API context, e.g. `/{id}` */
  uriTemplate: string;
  description?: string;
  inSequence: MediatorFlow;
  faultSequence: MediatorFlow;
}

export type ApiStatus = "draft" | "published";

export interface ApiDefinition {
  id: string;
  name: string;
  description: string;
  /** Base path, e.g. `/orders` */
  context: string;
  version: string;
  status: ApiStatus;
  resources: ApiResource[];
  createdAt: string;
  updatedAt: string;
}

export type ApiDefinitionRequest = Pick<
  ApiDefinition,
  "name" | "description" | "context" | "version" | "status"
>;

/* ───────── compiled document (export, XML and runtime input) ───────── */

export interface MediatorStep {
  /** canvas node id, so runs can be traced back to the canvas */
  id: string;
  kind: MediatorKind;
  name: string;
  config: MediatorConfig;
  then?: MediatorStep[];
  else?: MediatorStep[];
}

export interface ApiResourceDocument {
  method: HttpMethod;
  uriTemplate: string;
  inSequence: MediatorStep[];
  faultSequence: MediatorStep[];
}

export interface ApiDocument {
  name: string;
  description: string;
  context: string;
  version: string;
  resources: ApiResourceDocument[];
}
