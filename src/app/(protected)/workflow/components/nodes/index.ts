// Workflow canvas node renderers, theme and palette.
export * from "./theme";
export * from "./StateNodes";
export { ParallelNode } from "./ParallelNode";
export { ChoiceNode } from "./ChoiceNode";
export * from "./TerminalNodes";
import { StateType } from "./theme";
import { TaskNode, PassNode, WaitNode, MapNode, SucceedNode, FailNode } from "./StateNodes";
import { ParallelNode } from "./ParallelNode";
import { ChoiceNode } from "./ChoiceNode";
import { StartNode, EndNode } from "./TerminalNodes";

/* ═══════════════════════════════════════════════════════════
   nodeTypes registry  (passed to <ReactFlow nodeTypes={…} />)
═══════════════════════════════════════════════════════════ */
export const nodeTypes = {
  start: StartNode,
  end: EndNode,
  Task: TaskNode,
  Choice: ChoiceNode,
  Parallel: ParallelNode,
  Map: MapNode,
  Wait: WaitNode,
  Pass: PassNode,
  Succeed: SucceedNode,
  Fail: FailNode,
};

/* ═══════════════════════════════════════════════════════════
   Palette items  (used by the left panel in the builder)
═══════════════════════════════════════════════════════════ */
export interface PaletteItem {
  type: StateType;
  label: string;
  description: string;
}

export const PALETTE_ITEMS: PaletteItem[] = [
  { type: "Task", label: "Task", description: "Invoke a resource" },
  { type: "Choice", label: "Choice", description: "Branch on condition" },
  { type: "Parallel", label: "Parallel", description: "Run branches in parallel" },
  { type: "Map", label: "Map", description: "Iterate over array" },
  { type: "Wait", label: "Wait", description: "Delay or wait for event" },
  { type: "Pass", label: "Pass", description: "Pass input to output" },
  { type: "Succeed", label: "Succeed", description: "End successfully" },
  { type: "Fail", label: "Fail", description: "End with error" },
];
