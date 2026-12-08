"use client";

import { useCallback, useState, useMemo, useRef } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  NodeMouseHandler,
  OnNodeDrag,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  Stack,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { Save, ArrowLeft, Trash2, Code2 } from "lucide-react";
import { useParams } from "next/navigation";
import { toast } from "react-toastify";
import Link from "next/link";

import {
  nodeTypes,
  STATE_PALETTE,
  PARALLEL_MIN_WIDTH,
  PARALLEL_MIN_HEIGHT,
  PARALLEL_HEADER_HEIGHT,
  PARALLEL_BRANCH_HANDLE,
} from "../../components/WorkflowNodes";
import NodeForm from "../../components/NodeForm";
import NodePalette from "../../components/NodePalette";
import { routes } from "@/app/routes.generated";
import useWorkflowService from "@/services/apiServices/workflow/useWorkflowService";
import type {
  ChoiceNodeFormData,
  NodeFormData,
  ParallelNodeFormData,
  StateType,
} from "../../schemas/nodeSchema";
import { nodeDefaults } from "../../schemas/nodeSchema";
import {
  buildWorkflowDocument,
  workflowDocumentToXml,
} from "../../schemas/workflowDocument";

/** Layout used for nodes placed inside a Parallel container */
const PARALLEL_CARD_WIDTH = 220;
const PARALLEL_CARD_HEIGHT = 132;
const PARALLEL_PADDING = 16;
const PARALLEL_ROW_GAP = 14;
const PARALLEL_COLUMN_STEP = 232;
/** Children start below the branch connector so it always has room to fan out */
const PARALLEL_BODY_TOP = PARALLEL_HEADER_HEIGHT + 34;

/** Size of a node: its measured size, else its explicit style size. */
const getNodeSize = (node: Node) => {
  const styleWidth =
    typeof node.style?.width === "number" ? node.style.width : 0;
  const styleHeight =
    typeof node.style?.height === "number" ? node.style.height : 0;
  const isContainer = node.type === "Parallel";

  return {
    width:
      Math.max(node.measured?.width ?? 0, styleWidth) ||
      (isContainer ? PARALLEL_MIN_WIDTH : PARALLEL_CARD_WIDTH),
    height:
      Math.max(node.measured?.height ?? 0, styleHeight) ||
      (isContainer ? PARALLEL_MIN_HEIGHT : PARALLEL_CARD_HEIGHT),
  };
};

const getContainerSize = (node: Node) => getNodeSize(node);

/** Canvas position of a node: every ancestor offset (containers can nest). */
const getAbsolutePosition = (nodeId: string, nodes: Node[]) => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const seen = new Set<string>();
  let current = byId.get(nodeId);
  let x = 0;
  let y = 0;

  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    x += current.position.x;
    y += current.position.y;
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return { x, y };
};

/** How many containers a node sits in. */
const getNodeDepth = (node: Node, nodes: Node[]) => {
  const byId = new Map(nodes.map((entry) => [entry.id, entry]));
  const seen = new Set<string>();
  let current: Node | undefined = node;
  let depth = 0;

  while (current?.parentId && !seen.has(current.id)) {
    seen.add(current.id);
    current = byId.get(current.parentId);
    if (!current) break;
    depth += 1;
  }

  return depth;
};

/** True when `ancestorId` is one of `nodeId`'s parents. */
const hasAncestor = (nodeId: string, ancestorId: string, nodes: Node[]) => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const seen = new Set<string>();
  let current = byId.get(nodeId);

  while (current?.parentId && !seen.has(current.id)) {
    seen.add(current.id);
    if (current.parentId === ancestorId) return true;
    current = byId.get(current.parentId);
  }

  return false;
};

/** Deepest Parallel container under a canvas point. */
const findDropContainer = (
  nodes: Node[],
  position: { x: number; y: number }
) => {
  let found: Node | undefined;
  let foundDepth = -1;

  for (const node of nodes) {
    if (node.type !== "Parallel") continue;

    const origin = getAbsolutePosition(node.id, nodes);
    const { width, height } = getNodeSize(node);
    const inside =
      position.x >= origin.x &&
      position.x <= origin.x + width &&
      position.y >= origin.y &&
      position.y <= origin.y + height;
    if (!inside) continue;

    const depth = getNodeDepth(node, nodes);
    if (depth > foundDepth) {
      found = node;
      foundDepth = depth;
    }
  }

  return found;
};

/** Resolves node overlap / collisions by shifting the candidate position until clear. */
const resolveNodeCollision = (
  position: { x: number; y: number },
  size: { width: number; height: number },
  parentId: string | undefined,
  nodes: Node[],
  excludeNodeId?: string
) => {
  const siblings = nodes.filter(
    (n) => n.parentId === parentId && n.id !== excludeNodeId
  );

  let candidatePosition = { ...position };
  let hasCollision = true;
  let attempts = 0;
  const maxAttempts = 50;

  while (hasCollision && attempts < maxAttempts) {
    hasCollision = false;

    for (const sibling of siblings) {
      const siblingSize = getNodeSize(sibling);

      if (
        candidatePosition.x < sibling.position.x + siblingSize.width &&
        candidatePosition.x + size.width > sibling.position.x &&
        candidatePosition.y < sibling.position.y + siblingSize.height &&
        candidatePosition.y + size.height > sibling.position.y
      ) {
        hasCollision = true;

        // Shift candidatePosition to the right of the sibling
        candidatePosition.x = sibling.position.x + siblingSize.width + 16;

        if (parentId) {
          const parent = nodes.find((n) => n.id === parentId);
          const parentWidth = parent ? getContainerSize(parent).width : 800;
          if (candidatePosition.x + size.width > parentWidth - PARALLEL_PADDING) {
            candidatePosition.x = PARALLEL_PADDING;
            candidatePosition.y = sibling.position.y + siblingSize.height + 16;
          }
        } else {
          // For root level nodes
          if (candidatePosition.x > sibling.position.x + 400) {
            candidatePosition.x = sibling.position.x;
            candidatePosition.y = sibling.position.y + siblingSize.height + 24;
          }
        }

        break;
      }
    }
    attempts++;
  }

  return candidatePosition;
};

/** Wrapping row layout for the nodes of a container body. */
const layoutContainerChildren = (
  nodes: Node[],
  containerId: string,
  childIds: string[],
  wrapWidth?: number
): Node[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const container = byId.get(containerId);
  if (!container) return nodes;

  const width = wrapWidth ?? getNodeSize(container).width;
  const positions = new Map<string, { x: number; y: number }>();
  let cursorX = PARALLEL_PADDING;
  let cursorY = PARALLEL_BODY_TOP;
  let rowHeight = 0;

  childIds.forEach((id) => {
    const child = byId.get(id);
    if (!child || id === containerId) return;

    const size = getNodeSize(child);
    if (
      cursorX > PARALLEL_PADDING &&
      cursorX + size.width + PARALLEL_PADDING > width
    ) {
      cursorX = PARALLEL_PADDING;
      cursorY += rowHeight + PARALLEL_ROW_GAP;
      rowHeight = 0;
    }

    positions.set(id, { x: cursorX, y: cursorY });
    cursorX += size.width + PARALLEL_ROW_GAP;
    rowHeight = Math.max(rowHeight, size.height);
  });

  return nodes.map((node) => {
    const position = positions.get(node.id);
    return position ? { ...node, position } : node;
  });
};

/** Grows a container — and every container holding it — so its children fit. */
const fitContainerToChildren = (nodes: Node[], containerId: string): Node[] => {
  let next = nodes;
  const seen = new Set<string>();
  let currentId: string | undefined = containerId;

  while (currentId && !seen.has(currentId)) {
    seen.add(currentId);
    const container = next.find((node) => node.id === currentId);
    if (!container) break;

    const children = next.filter((node) => node.parentId === currentId);
    if (children.length > 0) {
      let right = PARALLEL_PADDING;
      let bottom = PARALLEL_BODY_TOP;
      children.forEach((child) => {
        const size = getNodeSize(child);
        right = Math.max(
          right,
          child.position.x + size.width + PARALLEL_PADDING
        );
        bottom = Math.max(
          bottom,
          child.position.y + size.height + PARALLEL_PADDING
        );
      });

      // responsive: the container always matches its content (within its minimums)
      next = next.map((node) =>
        node.id === currentId
          ? {
              ...node,
              style: {
                ...node.style,
                width: Math.max(PARALLEL_MIN_WIDTH, right),
                height: Math.max(PARALLEL_MIN_HEIGHT, bottom),
              },
            }
          : node
      );
    }

    currentId = container.parentId;
  }

  return next;
};

/** Arrows from a container to one of its own children always leave the branch connector. */
const normalizeBranchEdges = (nodes: Node[], edges: Edge[]): Edge[] => {
  const children = new Set(
    nodes
      .filter((node) => node.parentId)
      .map((node) => `${node.parentId}::${node.id}`)
  );

  const normalized: Edge[] = [];

  edges.forEach((edge) => {
    const source = nodes.find((node) => node.id === edge.source);
    if (source?.type !== "Parallel") {
      normalized.push(edge);
      return;
    }

    const isDirectChild = children.has(`${edge.source}::${edge.target}`);

    if (edge.sourceHandle === PARALLEL_BRANCH_HANDLE) {
      // branch arrows belong to direct children; anything else leaving the
      // container (next step / End node) leaves from the bottom connector
      normalized.push(
        isDirectChild
          ? { ...edge, type: "smoothstep" as const }
          : { ...edge, sourceHandle: null }
      );
      return;
    }

    normalized.push(
      isDirectChild
        ? { ...edge, sourceHandle: PARALLEL_BRANCH_HANDLE }
        : edge
    );
  });

  return normalized;
};

/**
 * React Flow looks up a node's parent while building its internal lookup, so a
 * parent MUST come before its children in the nodes array. Otherwise the child
 * is not dragged with its container and `extent: "parent"` is ignored.
 */
const orderNodesByHierarchy = (nodes: Node[]): Node[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));

  const depthOf = (node: Node, seen: Set<string>): number => {
    if (!node.parentId || seen.has(node.id)) return 0;
    const parent = byId.get(node.parentId);
    if (!parent) return 0;
    seen.add(node.id);
    return 1 + depthOf(parent, seen);
  };

  return nodes
    .map((node, index) => ({ node, index, depth: depthOf(node, new Set<string>()) }))
    .sort((a, b) => a.depth - b.depth || a.index - b.index)
    .map((entry) => entry.node);
};

/** Make sure parallel containers always have a measurable size and children stay attached. */
const normalizeCanvasNodes = (loaded: Node[]): Node[] =>
  orderNodesByHierarchy(
    loaded.map((node) => {
      // Start and End belong on the canvas itself, never inside a container
      if ((node.type === "start" || node.type === "end") && node.parentId) {
        const absolute = getAbsolutePosition(node.id, loaded);
        return {
          ...node,
          parentId: undefined,
          extent: undefined,
          position: absolute,
        };
      }
      if (node.type === "Parallel") {
        const { width, height } = getContainerSize(node);
        return { ...node, style: { ...node.style, width, height } };
      }
      if (node.parentId && node.extent !== "parent") {
        return { ...node, extent: "parent" as const };
      }
      return node;
    })
  );

/**
 * Snapshots saved before the Parallel container existed linked its branches with
 * arrows. Turn those targets into children inside the container on load.
 */
const migrateParallelChildren = (
  loaded: Node[],
  loadedEdges: Edge[]
): { nodes: Node[]; edges: Edge[] } => {
  const nodes = normalizeCanvasNodes(loaded);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const assignments = new Map<string, string[]>();

  nodes.forEach((container) => {
    if (container.type !== "Parallel") return;
    const stored =
      (container.data as { targetNodeIds?: string[] })?.targetNodeIds ?? [];
    const linked = loadedEdges
      .filter((edge) => edge.source === container.id)
      .map((edge) => edge.target);
    const ids = Array.from(new Set([...stored, ...linked])).filter(
      (id) =>
        id !== container.id &&
        byId.has(id) &&
        byId.get(id)?.type !== "Parallel" &&
        byId.get(id)?.type !== "start" &&
        byId.get(id)?.type !== "end"
    );
    if (ids.length > 0) assignments.set(container.id, ids);
  });

  if (assignments.size === 0) {
    return { nodes, edges: normalizeBranchEdges(nodes, loadedEdges) };
  }

  const childAssignments = new Map<string, { parentId: string; index: number }>();
  const layouts = new Map<string, { width: number; height: number }>();

  assignments.forEach((ids, containerId) => {
    const container = byId.get(containerId);
    if (!container) return;
    // legacy snapshots are rebuilt as a single horizontal row as well
    const { width, height } = getContainerSize(container);
    layouts.set(containerId, {
      width: Math.max(
        width,
        PARALLEL_PADDING * 2 +
          ids.length * PARALLEL_CARD_WIDTH +
          Math.max(0, ids.length - 1) * PARALLEL_ROW_GAP
      ),
      height: Math.max(
        height,
        PARALLEL_BODY_TOP + PARALLEL_CARD_HEIGHT + PARALLEL_PADDING
      ),
    });
    ids.forEach((id, index) => {
      if (!childAssignments.has(id)) childAssignments.set(id, { parentId: containerId, index });
    });
  });

  const nextNodes = nodes.map((node) => {
    const layout = layouts.get(node.id);
    if (layout) {
      return { ...node, style: { ...node.style, ...layout } };
    }

    const assignment = childAssignments.get(node.id);
    if (!assignment) return node;

    return {
      ...node,
      parentId: assignment.parentId,
      extent: "parent" as const,
      position: {
        x:
          PARALLEL_PADDING +
          assignment.index * (PARALLEL_CARD_WIDTH + PARALLEL_ROW_GAP),
        y: PARALLEL_BODY_TOP,
      },
    };
  });

  const nextEdges = loadedEdges.filter(
    (edge) =>
      childAssignments.get(edge.target)?.parentId !== edge.source &&
      childAssignments.get(edge.source)?.parentId !== edge.target
  );

  return {
    nodes: orderNodesByHierarchy(nextNodes),
    edges: normalizeBranchEdges(nextNodes, nextEdges),
  };
};

function WorkflowBuilder() {
  const params = useParams();
  const workflowId = params?.id as string;
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();

  const { useGetWorkflowById, useSaveCanvasSnapshot } = useWorkflowService();
  const { data: workflow, isLoading } = useGetWorkflowById(workflowId);
  const { mutateAsync: saveCanvas, isPending: isSaving } = useSaveCanvasSnapshot();

  // Merged document preview
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFormat, setPreviewFormat] = useState<"json" | "xml">("json");

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState(
    workflow?.canvasSnapshot?.nodes ?? []
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(
    workflow?.canvasSnapshot?.edges ?? []
  );

  // Node form state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"add" | "edit">("add");
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [pendingNodeType, setPendingNodeType] = useState<StateType | null>(null);
  const [pendingNodePosition, setPendingNodePosition] = useState<{ x: number; y: number } | null>(null);
  const [pendingParentId, setPendingParentId] = useState<string | null>(null);

  // Initialize canvas with start and end nodes if empty
  const initializeCanvas = useCallback(() => {
    if (nodes.length === 0) {
      const startNode: Node = {
        id: "start-node",
        type: "start",
        position: { x: 250, y: 50 },
        data: { label: "Start" },
        draggable: true,
      };
      const endNode: Node = {
        id: "end-node",
        type: "end",
        position: { x: 250, y: 500 },
        data: { label: "End" },
        draggable: true,
      };
      setNodes([startNode, endNode]);
    }
  }, [nodes.length, setNodes]);

  // Initialize on mount
  useMemo(() => {
    if (!isLoading && workflow?.canvasSnapshot?.nodes) {
      const migrated = migrateParallelChildren(
        workflow.canvasSnapshot.nodes,
        workflow.canvasSnapshot.edges
      );
      setNodes(migrated.nodes);
      setEdges(migrated.edges);
    } else if (!isLoading && nodes.length === 0) {
      initializeCanvas();
    }
  }, [workflow, isLoading]);

  // Handle node selection
  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      setSelectedNodes([node.id]);
    },
    []
  );

  // Snap a node back inside its container or prevent overlapping on drag stop
  const onNodeDragStop: OnNodeDrag = useCallback(
    (_, node) => {
      const nodeSize = getNodeSize(node);
      let targetPosition = { ...node.position };

      if (node.parentId) {
        const parent = nodes.find((n) => n.id === node.parentId);
        if (parent) {
          const { width, height } = getContainerSize(parent);
          targetPosition = {
            x: Math.min(
              Math.max(PARALLEL_PADDING, node.position.x),
              Math.max(PARALLEL_PADDING, width - nodeSize.width - PARALLEL_PADDING)
            ),
            y: Math.min(
              Math.max(PARALLEL_BODY_TOP, node.position.y),
              Math.max(PARALLEL_BODY_TOP, height - nodeSize.height - PARALLEL_PADDING)
            ),
          };
        }
      }

      const resolvedPosition = resolveNodeCollision(
        targetPosition,
        nodeSize,
        node.parentId,
        nodes,
        node.id
      );

      if (
        resolvedPosition.x === node.position.x &&
        resolvedPosition.y === node.position.y
      ) {
        return;
      }

      setNodes((nds) => {
        const nextNodes = nds.map((n) =>
          n.id === node.id ? { ...n, position: resolvedPosition } : n
        );
        return node.parentId
          ? orderNodesByHierarchy(
              fitContainerToChildren(nextNodes, node.parentId)
            )
          : nextNodes;
      });
    },
    [nodes, setNodes]
  );

  // Handle drag and drop from palette
  const onDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();

      const type = event.dataTransfer.getData("application/reactflow");
      if (!type) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const nodeType = type as StateType;

      // Dropping inside a Parallel container makes the node one of its children;
      // containers can be nested, so the deepest container under the cursor wins
      const parent = findDropContainer(nodes, position);

      // Set pending node info and open form
      setPendingNodeType(nodeType);
      setPendingNodePosition(position);
      setPendingParentId(parent?.id ?? null);
      setFormMode("add");
      setEditingNodeId(null);
      setFormOpen(true);
    },
    [screenToFlowPosition, nodes]
  );

  // Open form to edit existing node
  const handleEditNode = useCallback((nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    setFormMode("edit");
    setEditingNodeId(nodeId);
    setFormOpen(true);
  }, [nodes]);

  // Draw the arrow to a target chosen in the form (e.g. Choice → next node)
  const linkTargetNode = useCallback(
    (
      sourceId: string,
      targetNodeId?: string,
      options?: { sourceHandle?: string | null; label?: string }
    ) => {
      if (!targetNodeId || targetNodeId === sourceId) return;
      setEdges((eds) => {
        const existing = eds.find(
          (e) => e.source === sourceId && e.target === targetNodeId
        );
        if (existing) {
          return eds.map((e) =>
            e.id === existing.id
              ? {
                  ...e,
                  sourceHandle: options?.sourceHandle ?? e.sourceHandle,
                  label: options?.label ?? e.label,
                }
              : e
          );
        }
        return addEdge(
          {
            source: sourceId,
            target: targetNodeId,
            sourceHandle: options?.sourceHandle ?? null,
            targetHandle: null,
            ...(options?.label ? { label: options.label } : {}),
          },
          eds
        );
      });

      // Update the source node with next step information
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === sourceId) {
            const targetNode = nds.find((n) => n.id === targetNodeId);
            if (!targetNode) return node;

            // For Choice nodes, store next steps in the conditions array
            if (node.type === "Choice") {
              return node; // Choice nodes handle next steps via conditions
            }

            // For other nodes, update the next field
            return {
              ...node,
              data: {
                ...node.data,
                next: targetNodeId,
                nextLabel: (targetNode.data as { label?: string })?.label || targetNode.type,
              },
            };
          }
          return node;
        })
      );
    },
    [setEdges, setNodes]
  );

  // Choice branches: each condition gets its own labelled arrow
  const connectConditions = useCallback(
    (sourceId: string, data: ChoiceNodeFormData) => {
      (data.conditions ?? []).forEach((row, index) => {
        if (!row.targetNodeId) return;
        linkTargetNode(sourceId, row.targetNodeId, {
          sourceHandle: `branch-${index}`,
          label: row.condition || `Branch ${index + 1}`,
        });
      });
    },
    [linkTargetNode]
  );

  // Parallel children live inside the container (and optionally get a branch arrow)
  const moveIntoContainer = useCallback(
    (
      containerId: string,
      childIds: string[],
      options?: { branchArrows?: boolean }
    ) => {
      const withBranchArrows = options?.branchArrows !== false;
      // a container can never be moved inside one of its own children
      const ids = childIds.filter(
        (id) => id && id !== containerId && !hasAncestor(containerId, id, nodes)
      );
      if (ids.length === 0) return;

      setNodes((nds) => {
        const container = nds.find((n) => n.id === containerId);
        if (!container) return nds;

        // every moved node belongs to exactly one container
        const withParents = nds.map((node) =>
          ids.includes(node.id)
            ? { ...node, parentId: containerId, extent: "parent" as const }
            : node
        );

        // re-tile the existing children together with the new ones so nothing
        // overlaps when a child node brings in another node
        const existingChildIds = nds
          .filter(
            (node) => node.parentId === containerId && !ids.includes(node.id)
          )
          .sort(
            (a, b) =>
              a.position.y - b.position.y || a.position.x - b.position.x
          )
          .map((node) => node.id);

        const allChildIds = [...existingChildIds, ...ids];

        // keep every child on ONE horizontal row: the container widens instead of
        // wrapping the next child onto a second line
        const rowWidth =
          allChildIds.reduce((total, id) => {
            const child = nds.find((node) => node.id === id);
            return total + (child ? getNodeSize(child).width : 0);
          }, 0) +
          Math.max(0, allChildIds.length - 1) * PARALLEL_ROW_GAP +
          PARALLEL_PADDING * 2;
        const wrapWidth = Math.max(PARALLEL_MIN_WIDTH, rowWidth);

        const placed = layoutContainerChildren(
          withParents,
          containerId,
          allChildIds,
          wrapWidth
        );

        // the container (parent) has to sit before its children
        return orderNodesByHierarchy(fitContainerToChildren(placed, containerId));
      });

      // Create arrows from parallel container to each child node
      setEdges((eds) => {
        // Remove old edges between container and children (if any)
        const filteredEdges = eds.filter(
          (e) =>
            !(e.source === containerId && ids.includes(e.target)) &&
            !(e.target === containerId && ids.includes(e.source))
        );

        // Branch arrows drop vertically out of the container's branch connector and
        // then split towards each child (orthogonal, so it reads as a parallel fork)
        const newEdges = ids.map((childId) => ({
          id: `${containerId}-${childId}`,
          source: containerId,
          target: childId,
          sourceHandle: PARALLEL_BRANCH_HANDLE,
          targetHandle: null,
          type: "smoothstep" as const,
        }));

        return withBranchArrows
          ? [...filteredEdges, ...newEdges]
          : filteredEdges;
      });
    },
    [nodes, setNodes, setEdges]
  );

  // Handle connection between nodes
  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);

      if (!sourceNode || !targetNode) return;

      // Connecting to a Parallel container's branch connector (its second handle)
      // instantly makes the connected node a child of that container. Start and End
      // always stay outside, connected from the container's bottom connector.
      if (
        sourceNode.type === "Parallel" &&
        connection.sourceHandle === PARALLEL_BRANCH_HANDLE
      ) {
        if (targetNode.type === "start" || targetNode.type === "end") {
          setEdges((eds) =>
            addEdge({ ...connection, sourceHandle: null }, eds)
          );
          return;
        }
        if (targetNode.id !== sourceNode.id) {
          moveIntoContainer(sourceNode.id, [targetNode.id]);
        }
        return;
      }

      // Validate connection based on parent relationships
      const sourceParentId = sourceNode.parentId;
      const targetParentId = targetNode.parentId;

      // Connection rules:
      // 1. Both nodes in the same parallel container (same parentId) - ALLOWED
      // 2. Both nodes outside any container (both no parent) - ALLOWED
      // 3. Source is a child node, target is any other node - ALLOWED (plain arrow)
      // 4. Source is outer node, target is a Parallel container - ALLOWED (pointing to parallel)
      // 5. Source is outer node, target is a child node inside parallel - NOT ALLOWED

      // A child node inside a container pulls the connected node into the same
      // container (a sibling inside it) — without an arrow from the container's
      // connector. Only the connection the user made is kept.
      if (
        sourceParentId &&
        targetParentId !== sourceParentId &&
        sourceNode.type !== "Parallel" &&
        targetNode.type !== "start" &&
        targetNode.type !== "end"
      ) {
        if (hasAncestor(sourceParentId, targetNode.id, nodes)) {
          toast.error("A container cannot become a child of its own child");
          return;
        }
        moveIntoContainer(sourceParentId, [targetNode.id], {
          branchArrows: false,
        });
      }

      // Case: Source is outside, target is inside a parallel container
      if (!sourceParentId && targetParentId) {
        // Only allowed if target is a Parallel container itself (not a child inside one)
        if (targetNode.type !== "Parallel") {
          toast.error(
            "Cannot connect outer nodes to child nodes inside parallel containers"
          );
          return;
        }
      }

      setEdges((eds) => addEdge(connection, eds));

      // Update the source node's data with the next step
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === connection.source) {
            const targetNode = nds.find((n) => n.id === connection.target);
            if (!targetNode) return node;

            // Update node data with next step information
            return {
              ...node,
              data: {
                ...node.data,
                next: connection.target,
                nextLabel: (targetNode.data as { label?: string })?.label || targetNode.type,
              },
            };
          }
          return node;
        })
      );
    },
    [moveIntoContainer, nodes, setEdges, setNodes]
  );

  // Handle form submission
  const handleFormSubmit = useCallback(
    (data: NodeFormData) => {
      const parallelTargets =
        (data as ParallelNodeFormData).targetNodeIds ?? [];

      if (formMode === "add") {
        // Add new node at drag position or default position
        const absolute = pendingNodePosition || { x: 250, y: 250 };
        const parent = pendingParentId
          ? nodes.find((n) => n.id === pendingParentId)
          : undefined;
        const nodeSize = {
          width: data.type === "Parallel" ? PARALLEL_MIN_WIDTH : PARALLEL_CARD_WIDTH,
          height:
            data.type === "Parallel" ? PARALLEL_MIN_HEIGHT : PARALLEL_CARD_HEIGHT,
        };
        const basePosition = parent
          ? (() => {
              // containers can be nested, so the parent origin includes its ancestors
              const origin = getAbsolutePosition(parent.id, nodes);
              const { width, height } = getContainerSize(parent);
              return {
                x: Math.min(
                  Math.max(PARALLEL_PADDING, absolute.x - origin.x),
                  Math.max(PARALLEL_PADDING, width - nodeSize.width - PARALLEL_PADDING)
                ),
                y: Math.min(
                  Math.max(PARALLEL_BODY_TOP, absolute.y - origin.y),
                  Math.max(
                    PARALLEL_BODY_TOP,
                    height - nodeSize.height - PARALLEL_PADDING
                  )
                ),
              };
            })()
          : absolute;

        const position = resolveNodeCollision(
          basePosition,
          nodeSize,
          parent?.id,
          nodes
        );

        const newNode: Node = {
          id: `node-${Date.now()}`,
          type: data.type,
          position,
          data: { ...data },
          ...(parent ? { parentId: parent.id, extent: "parent" as const } : {}),
          ...(data.type === "Parallel"
            ? {
                style: {
                  width: PARALLEL_MIN_WIDTH,
                  height: PARALLEL_MIN_HEIGHT,
                },
              }
            : {}),
        };
        setNodes((nds) => {
          const withNew = [...nds, newNode];
          // grow the container (and the containers holding it) so the node fits
          const fitted = parent
            ? fitContainerToChildren(withNew, parent.id)
            : withNew;
          return orderNodesByHierarchy(fitted);
        });

        if (data.type === "Choice") {
          connectConditions(newNode.id, data as ChoiceNodeFormData);
        } else if (data.type === "Parallel") {
          moveIntoContainer(newNode.id, parallelTargets);
        }

        toast.success("Node added successfully");
        setPendingNodeType(null);
        setPendingNodePosition(null);
        setPendingParentId(null);
      } else if (formMode === "edit" && editingNodeId) {
        // Update existing node
        setNodes((nds) =>
          nds.map((node) =>
            node.id === editingNodeId
              ? { ...node, data: { ...node.data, ...data } }
              : node
          )
        );
        if (data.type === "Choice") {
          connectConditions(editingNodeId, data as ChoiceNodeFormData);
        } else if (data.type === "Parallel") {
          moveIntoContainer(editingNodeId, parallelTargets);
        }
        toast.success("Node updated successfully");
      }
      setFormOpen(false);
    },
    [
      formMode,
      editingNodeId,
      pendingNodePosition,
      pendingParentId,
      nodes,
      setNodes,
      connectConditions,
      moveIntoContainer,
    ]
  );

  // Delete selected nodes
  const handleDeleteSelected = useCallback(() => {
    if (selectedNodes.length === 0) return;

    // Filter out start and end nodes from deletion
    const filteredSelectedNodes = selectedNodes.filter(
      (id) => id !== "start-node" && id !== "end-node"
    );

    if (filteredSelectedNodes.length === 0) {
      toast.warning("Start and end nodes cannot be deleted");
      return;
    }

    const removed = new Set(filteredSelectedNodes);
    setNodes((nds) => {
      const positions = new Map(nds.map((node) => [node.id, node.position]));
      return orderNodesByHierarchy(
        nds
          .filter((node) => !removed.has(node.id))
          .map((node) => {
            if (!node.parentId || !removed.has(node.parentId)) return node;
            // lift children of a deleted container back onto the canvas
            const parentPosition = positions.get(node.parentId) ?? { x: 0, y: 0 };
            return {
              ...node,
              parentId: undefined,
              extent: undefined,
              position: {
                x: node.position.x + parentPosition.x,
                y: node.position.y + parentPosition.y,
              },
            };
          })
      );
    });
    setEdges((eds) => {
      const filteredEdges = eds.filter(
        (edge) =>
          !filteredSelectedNodes.includes(edge.source) &&
          !filteredSelectedNodes.includes(edge.target)
      );

      // Clean up next references for edges that were deleted
      setNodes((nds) =>
        nds.map((node) => {
          if (node.data?.next && removed.has(node.data.next as string)) {
            // Remove next reference if the target node was deleted
            return {
              ...node,
              data: {
                ...node.data,
                next: undefined,
                nextLabel: undefined,
              },
            };
          }
          return node;
        })
      );

      return filteredEdges;
    });
    setSelectedNodes([]);
    toast.success(`Deleted ${filteredSelectedNodes.length} node(s)`);
  }, [selectedNodes, setNodes, setEdges]);

  // Save canvas
  const handleSave = useCallback(async () => {
    try {
      await saveCanvas({
        id: workflowId,
        nodes,
        edges,
      });
      toast.success("Workflow saved successfully");
    } catch (error) {
      toast.error("Failed to save workflow");
      console.error(error);
    }
  }, [workflowId, nodes, edges, saveCanvas]);

  const getEditingNodeData = useMemo(() => {
    if (!editingNodeId) return undefined;
    const node = nodes.find((n) => n.id === editingNodeId);
    if (!node) return undefined;

    const data = node.data as Partial<NodeFormData>;
    const linkedTargets = edges
      .filter((e) => e.source === editingNodeId)
      .map((e) => e.target);
    const hydrated: Record<string, unknown> = {
      ...(data as Record<string, unknown>),
    };

    // Pre-select the nodes this container is already connected to
    if (node.type === "Choice") {
      const choice = data as ChoiceNodeFormData;
      hydrated.conditions =
        (choice.conditions?.length ?? 0) > 0
          ? choice.conditions
          : linkedTargets.map((targetId) => ({
              condition: choice.condition ?? "",
              targetNodeId: targetId,
            }));
    }

    if (node.type === "Parallel") {
      const parallel = data as ParallelNodeFormData;
      const children = nodes
        .filter((child) => child.parentId === editingNodeId)
        .map((child) => child.id);
      hydrated.targetNodeIds = Array.from(
        new Set([
          ...(parallel.targetNodeIds?.length
            ? parallel.targetNodeIds
            : linkedTargets),
          ...children,
        ])
      ).filter((id) => id !== editingNodeId);
    }

    return hydrated as Partial<NodeFormData>;
  }, [editingNodeId, nodes, edges]);

  const getPendingNodeDefaultData = useMemo(() => {
    if (!pendingNodeType) return undefined;
    return nodeDefaults[pendingNodeType] as Partial<NodeFormData>;
  }, [pendingNodeType]);

  // Containers a branch/condition can point at
  const availableTargets = useMemo(
    () =>
      nodes
        .filter((n) => n.type !== "start" && n.type !== "end")
        .map((n) => ({
          id: n.id,
          label: (n.data as { label?: string })?.label || String(n.type),
          type: String(n.type),
          parentId: n.parentId,
        })),
    [nodes]
  );

  // Filter targets based on editing node's parent context
  // - If editing a node inside a parallel container, only show siblings (same parent)
  // - If editing a node outside containers:
  //   * Can point to other outer nodes
  //   * Can point to Parallel containers (even though they're "outer" nodes)
  //   * Cannot point to child nodes inside parallel containers
  const branchTargets = useMemo(() => {
    const editingNode = nodes.find((n) => n.id === editingNodeId);
    // when adding, the container the node was dropped into decides the context
    const contextParentId =
      formMode === "edit" ? editingNode?.parentId : pendingParentId ?? undefined;

    return availableTargets.filter((target) => {
      // Never offer the container itself as one of its own targets/children
      if (target.id === editingNodeId) return false;

      // A node inside a container only points at its siblings
      if (contextParentId) {
        return target.parentId === contextParentId;
      }

      // Outer nodes point at other outer nodes (including Parallel containers)
      return !target.parentId;
    });
  }, [availableTargets, editingNodeId, formMode, pendingParentId, nodes]);

  // Merged JSON document of every container on the canvas
  const mergedDocument = useMemo(
    () =>
      buildWorkflowDocument(nodes, edges, {
        name: workflow?.name ?? "Workflow",
        description: workflow?.description ?? "",
      }),
    [nodes, edges, workflow?.name, workflow?.description]
  );

  if (isLoading) {
    return (
      <Box
        sx={{
          height: "calc(100vh - 64px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Typography>Loading workflow...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: "calc(100vh - 64px)", display: "flex", flexDirection: "column" }}>
      {/* Top toolbar */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Link href={routes["(protected)"].workflow.index}>
            <IconButton size="small">
              <ArrowLeft size={20} />
            </IconButton>
          </Link>
          <Box>
            <Typography variant="h6">{workflow?.name || "Workflow Builder"}</Typography>
            <Typography variant="caption" color="text.secondary">
              {workflow?.description || "Visual workflow designer"}
            </Typography>
          </Box>
          <Chip
            label={`${nodes.filter((n) => n.type !== "start" && n.type !== "end").length} nodes`}
            size="small"
            variant="outlined"
          />
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<Code2 size={18} />}
            onClick={() => setPreviewOpen(true)}
          >
            Preview
          </Button>
          {selectedNodes.length > 0 && (
            <Button
              variant="outlined"
              color="error"
              startIcon={<Trash2 size={18} />}
              onClick={handleDeleteSelected}
            >
              Delete ({selectedNodes.length})
            </Button>
          )}
          <Button
            variant="contained"
            startIcon={<Save size={18} />}
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </Stack>
      </Paper>

      {/* Canvas and palette */}
      <Box sx={{ flex: 1, display: "flex" }}>
        {/* Left panel - Node palette */}
        <Box sx={{ width: 280, borderRight: 1, borderColor: "divider", p: 2 }}>
          <NodePalette />
        </Box>

        {/* Right panel - Canvas */}
        <Box sx={{ flex: 1, position: "relative" }}>
          <div
            ref={reactFlowWrapper}
            style={{ width: "100%", height: "100%" }}
            onDragOver={onDragOver}
            onDrop={onDrop}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onNodeDragStop={onNodeDragStop}
              onNodeDoubleClick={(_, node) => handleEditNode(node.id)}
              nodeTypes={nodeTypes}
              connectionRadius={32}
              defaultEdgeOptions={{
                labelStyle: { fontSize: 10, fontWeight: 600, fill: "#6d28d9" },
                labelBgStyle: { fill: "#f5f3ff", fillOpacity: 1 },
                labelBgPadding: [6, 3] as [number, number],
                labelBgBorderRadius: 4,
                style: { strokeWidth: 1.5 },
              }}
              fitView
              attributionPosition="bottom-left"
            >
              <Background />
              <Controls />
              <MiniMap
                nodeColor={(node) => {
                  const type = node.type as StateType;
                  return STATE_PALETTE[type]?.accent ?? "#94a3b8";
                }}
              />
            </ReactFlow>
          </div>
        </Box>
      </Box>

      {/* Node form modal */}
      <NodeForm
        open={formOpen}
        // remount per node so the form never keeps the previously edited node
        key={
          formMode === "edit"
            ? `edit-${editingNodeId ?? "none"}`
            : `add-${pendingNodeType ?? "none"}`
        }
        onClose={() => {
          setFormOpen(false);
          setEditingNodeId(null);
          setPendingNodeType(null);
          setPendingNodePosition(null);
          setPendingParentId(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={getEditingNodeData || getPendingNodeDefaultData}
        mode={formMode}
        availableNodes={branchTargets}
      />

      {/* Merged workflow document preview */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={600}>
              Workflow Document
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Merged schema of every container on the canvas
            </Typography>
          </Box>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={previewFormat}
            onChange={(_, value: "json" | "xml" | null) => {
              if (value) setPreviewFormat(value);
            }}
          >
            <ToggleButton value="json">JSON</ToggleButton>
            <ToggleButton value="xml">XML</ToggleButton>
          </ToggleButtonGroup>
        </DialogTitle>

        <Divider />

        <DialogContent>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 2,
              borderRadius: 1.5,
              bgcolor: "#0f172a",
              color: "#e2e8f0",
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
              fontSize: 12,
              lineHeight: 1.6,
              overflow: "auto",
              maxHeight: "60vh",
            }}
          >
            {previewFormat === "json"
              ? JSON.stringify(mergedDocument, null, 2)
              : workflowDocumentToXml(mergedDocument)}
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function WorkflowBuilderPage() {
  return (
    <ReactFlowProvider>
      <WorkflowBuilder />
    </ReactFlowProvider>
  );
}