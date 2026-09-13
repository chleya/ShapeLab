import { Canvas } from "../canvas";
import { getState, setState, executeCommand, AppState } from "../stateManager";
import { toSvgPoint, oSnap } from "../utility";
import { SnapIndicator } from "../snapIndicator";
import { DrawCommand } from "../commands";
import { detachElement } from "./marker";
import { SelectionManager } from "../ui/selectionManager";
import { DrawingLengthInput } from "../ui/drawingLengthInput";

export interface DrawingHandlers {
  mouseUp: (event: MouseEvent) => void;
  mouseMove: (event: MouseEvent) => void;
  keyDown: (event: KeyboardEvent) => void;
  mouseDown?: (event: MouseEvent) => void;
  dblClick?: (event: MouseEvent) => void;
}

export class BaseElementListener {
  static canvas: SVGElement = Canvas.getCanvasElement();

  static attachDrawingListeners(handlers: DrawingHandlers): void {
    BaseElementListener.canvas.addEventListener("mouseup", handlers.mouseUp);
    BaseElementListener.canvas.addEventListener("mousemove", handlers.mouseMove);
    window.addEventListener("keydown", handlers.keyDown);
    if (handlers.mouseDown) {
      BaseElementListener.canvas.addEventListener("mousedown", handlers.mouseDown);
    }
    if (handlers.dblClick) {
      BaseElementListener.canvas.addEventListener("dblclick", handlers.dblClick);
    }
  }

  static detachDrawingListeners(handlers: DrawingHandlers): void {
    BaseElementListener.canvas.removeEventListener("mouseup", handlers.mouseUp);
    BaseElementListener.canvas.removeEventListener("mousemove", handlers.mouseMove);
    window.removeEventListener("keydown", handlers.keyDown);
    if (handlers.mouseDown) {
      BaseElementListener.canvas.removeEventListener("mousedown", handlers.mouseDown);
    }
    if (handlers.dblClick) {
      BaseElementListener.canvas.removeEventListener("dblclick", handlers.dblClick);
    }
  }

  static getEventSvgPoint(event: MouseEvent): { x: number; y: number } {
    const rect = BaseElementListener.canvas.getBoundingClientRect();
    const screenX = Math.round(event.clientX - rect.left);
    const screenY = Math.round(event.clientY - rect.top);
    return toSvgPoint(BaseElementListener.canvas, screenX, screenY);
  }

  static applySnap(x: number, y: number): { x: number; y: number } {
    if (getState().oSnap) {
      const state = getState();
      const snap = oSnap(x, y, { gridSpacing: state.gridSpacing, snapDistance: state.snapDistance });
      if (snap) {
        SnapIndicator.show(snap);
        return { x: snap.x, y: snap.y };
      }
    }
    SnapIndicator.hide();
    return { x, y };
  }

  static applyOrtho(x: number, y: number, anchorX: number, anchorY: number): { x: number; y: number } {
    if (getState().ortho) {
      if (Math.abs(x - anchorX) < Math.abs(y - anchorY)) {
        return { x: anchorX, y };
      } else {
        return { x, y: anchorY };
      }
    }
    return { x, y };
  }

  static applySnapAndOrtho(x: number, y: number, anchorX: number, anchorY: number): { x: number; y: number } {
    let result = BaseElementListener.applyOrtho(x, y, anchorX, anchorY);
    result = BaseElementListener.applySnap(result.x, result.y);
    return result;
  }

  static showPositionBox(event: MouseEvent): void {
    const box = document.getElementById("position-box");
    if (!box) return;
    box.style.display = "inline";
    box.style.left = `${event.offsetX + 10}px`;
    box.style.top = `${event.offsetY + 10}px`;
    const xInput = document.getElementById("x-input") as HTMLInputElement;
    const yInput = document.getElementById("y-input") as HTMLInputElement;
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    if (xInput) xInput.value = svgPt.x.toString();
    if (yInput) yInput.value = svgPt.y.toString();
  }

  static hidePositionBox(): void {
    const box = document.getElementById("position-box");
    if (box) box.style.display = "none";
  }

  static hideLengthBox(): void {
    const box = document.getElementById("length-box");
    if (box) box.style.display = "none";
  }

  static handleDrawingKeyDown(event: KeyboardEvent): boolean {
    if (getState().isDrawing) {
      return DrawingLengthInput.handleKey(event);
    }
    return false;
  }

  static finishDrawing(removeFn: (el: SVGElement) => void, cancel: boolean = false): void {
    const el = getState().selectedElement;
    if (cancel && el) {
      detachElement(el);
    } else if (el) {
      executeCommand(new DrawCommand(el));
    }
    SnapIndicator.hide();
    DrawingLengthInput.reset();
    setState((s: AppState) => ({ ...s, selectedElement: null, startPoint: null, secondPoint: null, isDrawing: false }));
    BaseElementListener.hidePositionBox();
    BaseElementListener.hideLengthBox();
  }

  static attachClickListener(el: SVGElement): void {
    el.addEventListener("click", (event: MouseEvent) => {
      event.stopPropagation();
      SelectionManager.select(el);
    });
  }

  static removeElement(el: SVGElement): void {
    detachElement(el);
    setState((s) => ({ ...s, selectedElement: null }));
  }
}
