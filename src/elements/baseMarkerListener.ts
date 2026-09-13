import { Canvas } from "../canvas";
import { getState, setState, pushCommand, AppState } from "../stateManager";
import { toSvgPoint, oSnap } from "../utility";
import { ModifyCommand } from "../commands";
import { getElementIdFromMarkerId } from "./marker";

export abstract class BaseMarkerListener {
  protected canvas: SVGElement = Canvas.getCanvasElement();
  protected marker: SVGElement;
  protected isCenter: boolean;
  private beforeState: string | null = null;
  private beforeMarkerState: Record<string, string> = {};

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    this.marker = marker;
    this.isCenter = isCenter;
    this.marker.addEventListener("mousedown", this.markerMouseDown);
  }

  protected abstract moveElement(dx: number, dy: number): void;
  protected abstract editElement(x: number, y: number, shiftKey?: boolean): void;

  protected getParentElement(): SVGElement | null {
    const parentId = getElementIdFromMarkerId(this.marker.id);
    const parent = document.getElementById(parentId);
    return parent as unknown as SVGElement | null;
  }

  private markerMouseDown = (event: MouseEvent): void => {
    event.stopPropagation();
    const parent = this.getParentElement();
    if (!parent) return;

    const updates: Partial<AppState> = {
      isEditing: true,
      selectedElement: parent,
    };
    if (this.isCenter) {
      updates.isMoving = true;
    }
    this.onMouseDownInit(parent);
    setState((s: AppState) => ({ ...s, ...updates }));

    this.beforeState = ModifyCommand.captureState(parent);
    this.beforeMarkerState = ModifyCommand.captureMarkerState(parent);
    this.canvas.addEventListener("mousemove", this.canvasMouseMove);
    this.canvas.addEventListener("mouseup", this.canvasMouseUp);
  };

  protected onMouseDownInit(_parent: SVGElement): void {}

  private canvasMouseMove = (event: MouseEvent): void => {
    if (!getState().isEditing) return;
    const parent = getState().selectedElement;
    if (!parent) return;

    if (getState().isMoving) {
      const zoom = this.getZoom();
      this.moveElement(event.movementX / zoom, event.movementY / zoom);
    } else {
      let { x, y } = this.getEventSvgPoint(event);
      ({ x, y } = this.applySnapAndOrtho(x, y));
      const shiftKey = event.shiftKey;
      this.editElement(x, y, shiftKey);
    }
  };

  private canvasMouseUp = (): void => {
    if (!getState().isEditing) return;
    const parent = getState().selectedElement;
    if (parent && this.beforeState) {
      const afterState = ModifyCommand.captureState(parent);
      if (this.beforeState !== afterState) {
        const cmd = new ModifyCommand(parent, this.beforeState, afterState);
        cmd.captureNewMarkerState();
        cmd.setOldMarkerState(this.beforeMarkerState);
        pushCommand(cmd);
      }
    }
    this.beforeState = null;
    setState((s: AppState) => ({ ...s, isMoving: false, isEditing: false, startPoint: null, secondPoint: null }));
    this.canvas.removeEventListener("mousemove", this.canvasMouseMove);
    this.canvas.removeEventListener("mouseup", this.canvasMouseUp);
  };

  protected getEventSvgPoint(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return toSvgPoint(this.canvas, Math.round(event.clientX - rect.left), Math.round(event.clientY - rect.top));
  }

  protected applySnap(x: number, y: number): { x: number; y: number } {
    if (getState().oSnap) {
      const state = getState();
      const snap = oSnap(x, y, { gridSpacing: state.gridSpacing, snapDistance: state.snapDistance });
      if (snap) return { x: snap.x, y: snap.y };
    }
    return { x, y };
  }

  protected applyOrtho(x: number, y: number, anchorX: number, anchorY: number): { x: number; y: number } {
    if (getState().ortho) {
      if (Math.abs(x - anchorX) < Math.abs(y - anchorY)) {
        x = anchorX;
      } else {
        y = anchorY;
      }
    }
    return { x, y };
  }

  protected applySnapAndOrtho(x: number, y: number): { x: number; y: number } {
    const sp = getState().startPoint;
    if (sp) ({ x, y } = this.applyOrtho(x, y, sp.x, sp.y));
    ({ x, y } = this.applySnap(x, y));
    return { x, y };
  }

  protected getZoom(): number {
    return getState().zoom || 1;
  }
}
