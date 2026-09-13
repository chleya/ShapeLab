import { Point } from "./elements/point";
import { SnapType, CONFIG } from "./utility";
import { DrawingUnit } from "./ui/unitManager";

export interface Command {
  execute(): void;
  undo(): void;
  description: string;
}

export interface AppState {
  oSnap: boolean;
  ortho: boolean;
  activeSnaps: SnapType[];
  selectedElement: SVGElement | null;
  selectedElements: SVGElement[];
  selectedDrawing: string | null;
  isDrawing: boolean;
  isEditing: boolean;
  isMoving: boolean;
  startPoint: Point | null;
  secondPoint: Point | null;
  mousePosition: Point | null;
  zoom: number;
  stroke: string;
  strokeWidth: number;
  strokeDasharray: string;
  strokeLinecap: string;
  strokeLinejoin: string;
  fill: string;
  opacity: number;
  fontSize: number;
  originalStroke: string | null;
  activeLayerId: string;
  drawingUnit: DrawingUnit;
  gridSpacing: number;
  snapDistance: number;
  undoStack: Command[];
  redoStack: Command[];
}

let state: AppState = {
  oSnap: false,
  ortho: false,
  activeSnaps: ["endpoint", "midpoint", "center", "grid", "quadrant", "intersection", "perpendicular", "tangent"],
  selectedElement: null,
  selectedElements: [],
  selectedDrawing: null,
  isDrawing: false,
  isEditing: false,
  isMoving: false,
  startPoint: null,
  secondPoint: null,
  mousePosition: null,
  zoom: 1,
  stroke: "#ffffff",
  strokeWidth: 1,
  strokeDasharray: "",
  strokeLinecap: "butt",
  strokeLinejoin: "miter",
  fill: "transparent",
  opacity: 1,
  fontSize: 14,
  originalStroke: null,
  activeLayerId: "layer-1",
  drawingUnit: "px",
  gridSpacing: CONFIG.GRID_SIZE,
  snapDistance: CONFIG.SNAP_DISTANCE,
  undoStack: [],
  redoStack: [],
};

let subscribers: ((state: AppState) => void)[] = [];

function getState(): AppState {
  return state;
}

function setState(
  updater: AppState | ((prevState: AppState) => AppState)
): void {
  const nextState =
    typeof updater === "function" ? updater(state) : updater;

  if (nextState.isDrawing && nextState.isEditing) {
    console.warn("互斥违反: isDrawing 和 isEditing 不能同时为 true");
    return;
  }

  if (nextState.isMoving && !nextState.isEditing) {
    console.warn("互斥违反: isMoving=true 时 isEditing 必须为 true");
    return;
  }

  if (!nextState.selectedElement && nextState.isEditing) {
    console.warn("互斥违反: selectedElement=null 时 isEditing 必须为 false");
    nextState.isEditing = false;
    nextState.isMoving = false;
  }

  state = nextState;
  notifySubscribers();
}

function subscribe(callback: (state: AppState) => void): void {
  subscribers.push(callback);
}

function unsubscribe(callback: (state: AppState) => void): void {
  subscribers = subscribers.filter((cb) => cb !== callback);
}

function notifySubscribers(): void {
  subscribers.forEach((callback) => callback(state));
}

const MAX_UNDO_DEPTH = CONFIG.MAX_UNDO_DEPTH;

function executeCommand(command: Command): void {
  command.execute();
  state.undoStack.push(command);
  if (state.undoStack.length > MAX_UNDO_DEPTH) {
    state.undoStack.shift();
  }
  state.redoStack = [];
  notifySubscribers();
}

function pushCommand(command: Command): void {
  state.undoStack.push(command);
  if (state.undoStack.length > MAX_UNDO_DEPTH) {
    state.undoStack.shift();
  }
  state.redoStack = [];
  notifySubscribers();
}

function undo(): void {
  const command = state.undoStack.pop();
  if (command) {
    command.undo();
    state.redoStack.push(command);
    notifySubscribers();
  }
}

function redo(): void {
  const command = state.redoStack.pop();
  if (command) {
    command.execute();
    state.undoStack.push(command);
    notifySubscribers();
  }
}

function canSwitchTool(): boolean {
  return !state.isDrawing && !state.isEditing;
}

function requireDrawingState(): { element: SVGElement; startPoint: Point } {
  if (!state.selectedElement || !state.startPoint) {
    throw new Error("Drawing state required but not available");
  }
  return { element: state.selectedElement, startPoint: state.startPoint };
}

export {
  getState,
  setState,
  subscribe,
  unsubscribe,
  executeCommand,
  pushCommand,
  undo,
  redo,
  canSwitchTool,
  requireDrawingState,
};
