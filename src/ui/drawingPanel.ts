import { setState, getState } from "../stateManager";
import { Canvas } from "../canvas";
import { LineListener } from "../elements/line/line";
import { RectangleListener } from "../elements/rectangle/rectangle";
import { CircleListener } from "../elements/circle/circle";
import { EllipseListener } from "../elements/ellipse/ellipse";
import { PolylineListener } from "../elements/polyline/polyline";
import { PolygonListener } from "../elements/polygon/polygon";
import { ArcListener } from "../elements/arc/arc";
import { TextListener } from "../elements/text/text";
import { SelectTool } from "./selectTool";
import { detachElement } from "../elements/marker";

interface ToolListeners {
  attach: () => void;
  detach: () => void;
}

const TOOL_LISTENERS: Record<string, ToolListeners> = {
  select: { attach: SelectTool.attachListenersToCanvas, detach: SelectTool.detachListenersFromCanvas },
  line: { attach: LineListener.attachListenersToCanvas, detach: LineListener.detachListenersFromCanvas },
  rectangle: { attach: RectangleListener.attachListenersToCanvas, detach: RectangleListener.detachListenersFromCanvas },
  circle: { attach: CircleListener.attachListenersToCanvas, detach: CircleListener.detachListenersFromCanvas },
  ellipse: { attach: EllipseListener.attachListenersToCanvas, detach: EllipseListener.detachListenersFromCanvas },
  polyline: { attach: PolylineListener.attachListenersToCanvas, detach: PolylineListener.detachListenersFromCanvas },
  polygon: { attach: PolygonListener.attachListenersToCanvas, detach: PolygonListener.detachListenersFromCanvas },
  arc: { attach: ArcListener.attachListenersToCanvas, detach: ArcListener.detachListenersFromCanvas },
  text: { attach: TextListener.attachListenersToCanvas, detach: TextListener.detachListenersFromCanvas },
};

export class DrawingPanel {
  private static currentTool: string | null = null;

  constructor() {
    this.attachButtonListeners();
  }

  private attachButtonListeners(): void {
    Object.keys(TOOL_LISTENERS).forEach((tool) => {
      const btn = document.getElementById(tool + "-button");
      if (btn) btn.addEventListener("click", () => DrawingPanel.switchTool(tool));
    });
  }

  static switchTool(tool: string): void {
    if (getState().isDrawing || getState().isEditing) {
      DrawingPanel.cancelCurrentDrawing();
    }
    DrawingPanel.detachCurrentListeners();
    Canvas.unSelectAll();
    setState((s) => ({ ...s, selectedDrawing: tool }));
    DrawingPanel.highlightButton(tool);
    DrawingPanel.currentTool = tool;
    const listeners = TOOL_LISTENERS[tool];
    if (listeners) listeners.attach();
    DrawingPanel.updateCursor(tool);
  }

  private static cancelCurrentDrawing(): void {
    const state = getState();
    if (state.isDrawing && state.selectedElement) {
      detachElement(state.selectedElement);
    }
    setState((s) => ({
      ...s,
      isDrawing: false,
      isEditing: false,
      isMoving: false,
      selectedElement: null,
      startPoint: null,
      secondPoint: null,
    }));
  }

  static detachCurrentListeners(): void {
    if (!DrawingPanel.currentTool) return;
    const listeners = TOOL_LISTENERS[DrawingPanel.currentTool];
    if (listeners) listeners.detach();
    DrawingPanel.currentTool = null;
  }

  private static highlightButton(tool: string): void {
    document.querySelectorAll(".drawing-panel-button").forEach((btn) => {
      btn.classList.remove("active");
    });
    const button = document.getElementById(tool + "-button");
    if (button) button.classList.add("active");
  }

  private static updateCursor(tool: string): void {
    const canvas = Canvas.getCanvasElement();
    canvas.style.cursor = tool === "select" ? "default" : "crosshair";
  }
}
