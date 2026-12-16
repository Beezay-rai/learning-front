// Pure geometry / layout helpers for the workflow canvas (no React state).
import type { Edge, Node } from "@xyflow/react";
import { PARALLEL_MIN_WIDTH, PARALLEL_MIN_HEIGHT, PARALLEL_HEADER_HEIGHT, PARALLEL_BRANCH_HANDLE } from "../components/nodes";

/** Layout used for nodes placed inside a Parallel container */
export const PARALLEL_CARD_WIDTH = 220;
export const PARALLEL_CARD_HEIGHT = 132;
export const PARALLEL_PADDING = 16;
export const PARALLEL_ROW_GAP = 14;
export const PARALLEL_COLUMN_STEP = 232;
/** Children start below the branch connector so it always has room to fan out */
export const PARALLEL_BODY_TOP = PARALLEL_HEADER_HEIGHT + 34;

/** Size of a node: its measured size, else its explicit style size. */
export const getNodeSize = (node: Node) => {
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

export const getContainerSize = (node: Node) => getNodeSize(node);

/** Canvas position of a node: every ancestor offset (containers can nest). */
export const getAbsolutePosition = (nodeId: string, nodes: Node[]) => {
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
export const getNodeDepth = (node: Node, nodes: Node[]) => {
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
export const hasAncestor = (nodeId: string, ancestorId: string, nodes: Node[]) => {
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
export const findDropContainer = (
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
export const resolveNodeCollision = (
  position: { x: number; y: number },
  size: { width: number; height: number },
  parentId: string | undefined,
  nodes: Node[],
  excludeNodeId?: string
) => {
  const siblings = nodes.filter(
    (n) => n.parentId === parentId && n.id !== excludeNodeId
  );

  const candidatePosition = { ...position };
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
export const layoutContainerChildren = (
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
export const fitContainerToChildren = (nodes: Node[], containerId: string): Node[] => {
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
export const normalizeBranchEdges = (nodes: Node[], edges: Edge[]): Edge[] => {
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
export const orderNodesByHierarchy = (nodes: Node[]): Node[] => {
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
export const normalizeCanvasNodes = (loaded: Node[]): Node[] =>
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
export const migrateParallelChildren = (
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
