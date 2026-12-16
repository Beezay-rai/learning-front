/**
 * Compiles the designer's canvases into an ordered mediator tree
 * (`ApiDocument`) and renders it as Synapse-style XML. The same document is
 * what the "Try it" runtime executes, so preview and behaviour never drift.
 */

import type { Edge, Node } from "@xyflow/react";
import { MEDIATORS } from "../mediators/catalog";
import {
  FILTER_ELSE,
  FILTER_THEN,
  REQUEST_NODE,
  type ApiDefinition,
  type ApiDocument,
  type MediatorConfigMap,
  type MediatorFlow,
  type MediatorNodeData,
  type MediatorStep,
} from "../mediators/types";

export interface FlowIssue {
  nodeId?: string;
  message: string;
}

/** Walk a canvas from its Request node, following edges, into a mediator list. */
export function compileFlow(flow: MediatorFlow, issues: FlowIssue[] = []): MediatorStep[] {
  const byId = new Map(flow.nodes.map((n) => [n.id, n]));
  const outgoing = new Map<string, Edge[]>();
  for (const edge of flow.edges) {
    const list = outgoing.get(edge.source) ?? [];
    list.push(edge);
    outgoing.set(edge.source, list);
  }

  const walk = (startId: string | undefined, seen: Set<string>): MediatorStep[] => {
    const steps: MediatorStep[] = [];
    let currentId = startId;
    while (currentId) {
      if (seen.has(currentId)) {
        issues.push({ nodeId: currentId, message: "Loops are not allowed in a mediation flow" });
        break;
      }
      seen.add(currentId);
      const node: Node | undefined = byId.get(currentId);
      if (!node) break;
      const data = node.data as MediatorNodeData;
      const step: MediatorStep = {
        id: node.id,
        kind: data.kind,
        name: data.label || MEDIATORS[data.kind].label,
        config: data.config,
      };
      steps.push(step);
      const edges = outgoing.get(node.id) ?? [];

      if (data.kind === "Filter") {
        const thenEdge = edges.find((e) => e.sourceHandle === FILTER_THEN);
        const elseEdge = edges.find((e) => e.sourceHandle === FILTER_ELSE);
        step.then = walk(thenEdge?.target, new Set(seen));
        step.else = walk(elseEdge?.target, new Set(seen));
        break; // a Filter ends the linear path; both branches carry on
      }
      if (data.kind === "Respond" || data.kind === "Fault") {
        if (edges.length) issues.push({ nodeId: node.id, message: `${step.name} ends the flow; its outgoing arrow is ignored` });
        break;
      }
      if (edges.length > 1) {
        issues.push({ nodeId: node.id, message: `${step.name} has ${edges.length} outgoing arrows; use a Filter to branch` });
      }
      currentId = edges[0]?.target;
    }
    return steps;
  };

  const request = flow.nodes.find((n) => n.type === REQUEST_NODE);
  if (!request) {
    issues.push({ message: "The flow has no Request node" });
    return [];
  }
  const first = (outgoing.get(request.id) ?? [])[0]?.target;
  const steps = walk(first, new Set());

  const reached = new Set<string>([request.id]);
  const mark = (list: MediatorStep[]) =>
    list.forEach((s) => {
      reached.add(s.id);
      if (s.then) mark(s.then);
      if (s.else) mark(s.else);
    });
  mark(steps);
  for (const node of flow.nodes) {
    if (!reached.has(node.id)) {
      issues.push({ nodeId: node.id, message: `"${(node.data as MediatorNodeData).label}" is not connected` });
    }
  }
  return steps;
}

export function buildApiDocument(def: ApiDefinition, issues: FlowIssue[] = []): ApiDocument {
  return {
    name: def.name,
    description: def.description,
    context: def.context,
    version: def.version,
    resources: def.resources.map((resource) => ({
      method: resource.method,
      uriTemplate: resource.uriTemplate,
      inSequence: compileFlow(resource.inSequence, issues),
      faultSequence: compileFlow(resource.faultSequence, issues),
    })),
  };
}

/* ─────────────────────────────── XML ─────────────────────────────── */

const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c] as string,
  );

function stepXml(step: MediatorStep, pad: string): string {
  const inner = `${pad}  `;
  switch (step.kind) {
    case "Log": {
      const c = step.config as MediatorConfigMap["Log"];
      return `${pad}<log level="${esc(c.level)}" description="${esc(step.name)}">\n${inner}<message>${esc(c.message)}</message>\n${pad}</log>`;
    }
    case "Property": {
      const c = step.config as MediatorConfigMap["Property"];
      return c.action === "remove"
        ? `${pad}<property name="${esc(c.name)}" action="remove"/>`
        : `${pad}<property name="${esc(c.name)}" expression="${esc(c.value)}"/>`;
    }
    case "Validate": {
      const c = step.config as MediatorConfigMap["Validate"];
      const rules = c.rules.map((r) => `${inner}<rule path="${esc(r.key)}" type="${esc(r.value)}"/>`).join("\n");
      return `${pad}<validate description="${esc(step.name)}">\n${rules}\n${pad}</validate>`;
    }
    case "PayloadFactory": {
      const c = step.config as MediatorConfigMap["PayloadFactory"];
      return `${pad}<payloadFactory media-type="${esc(c.contentType)}">\n${inner}<format>${esc(c.template)}</format>\n${pad}</payloadFactory>`;
    }
    case "Header": {
      const c = step.config as MediatorConfigMap["Header"];
      return c.action === "remove"
        ? `${pad}<header name="${esc(c.name)}" action="remove" scope="transport"/>`
        : `${pad}<header name="${esc(c.name)}" value="${esc(c.value)}" scope="transport"/>`;
    }
    case "Filter": {
      const c = step.config as MediatorConfigMap["Filter"];
      const branch = (tag: string, list?: MediatorStep[]) =>
        `${inner}<${tag}>\n${(list ?? []).map((s) => stepXml(s, `${inner}  `)).join("\n")}\n${inner}</${tag}>`;
      return `${pad}<filter condition="${esc(c.condition)}">\n${branch("then", step.then)}\n${branch("else", step.else)}\n${pad}</filter>`;
    }
    case "Call": {
      const c = step.config as MediatorConfigMap["Call"];
      return `${pad}<call description="${esc(step.name)}">\n${inner}<endpoint key="restbuilder:${esc(c.resourceId)}" name="${esc(c.resource)}"/>\n${pad}</call>`;
    }
    case "CallWorkflow": {
      const c = step.config as MediatorConfigMap["CallWorkflow"];
      return `${pad}<callWorkflow key="${esc(c.workflowId)}" name="${esc(c.workflow)}"/>`;
    }
    case "Respond": {
      const c = step.config as MediatorConfigMap["Respond"];
      return `${pad}<respond status="${esc(c.status)}"/>`;
    }
    case "Fault": {
      const c = step.config as MediatorConfigMap["Fault"];
      return `${pad}<makefault status="${esc(c.status)}" code="${esc(c.error)}">\n${inner}<reason>${esc(c.message)}</reason>\n${pad}</makefault>\n${pad}<respond/>`;
    }
  }
}

export function apiDocumentToXml(doc: ApiDocument): string {
  const resources = doc.resources
    .map((r) => {
      const seq = (tag: string, steps: MediatorStep[]) =>
        `    <${tag}>\n${steps.map((s) => stepXml(s, "      ")).join("\n")}\n    </${tag}>`;
      return [
        `  <resource methods="${esc(r.method)}" uri-template="${esc(r.uriTemplate)}">`,
        seq("inSequence", r.inSequence),
        seq("faultSequence", r.faultSequence),
        "  </resource>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<api xmlns="http://ws.apache.org/ns/synapse" name="${esc(doc.name)}" context="${esc(doc.context)}" version="${esc(doc.version)}">`,
    resources,
    "</api>",
  ].join("\n");
}
