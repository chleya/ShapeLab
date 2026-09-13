import { pushCommand } from "../stateManager";
import { StretchCommand } from "../commands/StretchCommand";
import { Canvas } from "../canvas";
import { SelectionManager } from "./selectionManager";
import { isCanvasBackground, toSvgPoint } from "../utility";

type StretchStep = "idle" | "selectBasePoint" | "stretching";

export class StretchTool {
  private static step: StretchStep = "idle";
  private static basePoint: { x: number; y: number } | null = null;
  private static stretchPreview: SVGElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static upHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (StretchTool.step !== "idle") {
      StretchTool.stop();
      return;
    }

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) {
      StretchTool.updateStatus("请先选择要拉伸的元素");
      return;
    }

    StretchTool.step = "selectBasePoint";
    StretchTool.basePoint = null;

    StretchTool.clickHandler = StretchTool.handleClick;
    StretchTool.moveHandler = StretchTool.handleMouseMove;
    StretchTool.upHandler = StretchTool.handleMouseUp;
    StretchTool.keyHandler = StretchTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("mousedown", StretchTool.clickHandler);
    canvas.addEventListener("mousemove", StretchTool.moveHandler);
    canvas.addEventListener("mouseup", StretchTool.upHandler);
    window.addEventListener("keydown", StretchTool.keyHandler);

    StretchTool.updateStatus("点击选择拉伸基点");
  }

  static stop(): void {
    StretchTool.step = "idle";
    StretchTool.basePoint = null;
    StretchTool.clearPreview();

    if (StretchTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousedown", StretchTool.clickHandler);
    }
    if (StretchTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", StretchTool.moveHandler);
    }
    if (StretchTool.upHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mouseup", StretchTool.upHandler);
    }
    if (StretchTool.keyHandler) {
      window.removeEventListener("keydown", StretchTool.keyHandler);
    }

    StretchTool.clickHandler = null;
    StretchTool.moveHandler = null;
    StretchTool.upHandler = null;
    StretchTool.keyHandler = null;

    StretchTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return StretchTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    if (StretchTool.step === "selectBasePoint") {
      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      StretchTool.basePoint = { x: svgPoint.x, y: svgPoint.y };
      StretchTool.step = "stretching";
      StretchTool.updateStatus("拖拽到目标位置（Escape取消）");
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    if (StretchTool.step !== "stretching" || !StretchTool.basePoint) return;

    StretchTool.clearPreview();

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    const dx = svgPoint.x - StretchTool.basePoint.x;
    const dy = svgPoint.y - StretchTool.basePoint.y;

    const previewLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    previewLine.setAttribute("x1", StretchTool.basePoint.x.toFixed(2));
    previewLine.setAttribute("y1", StretchTool.basePoint.y.toFixed(2));
    previewLine.setAttribute("x2", svgPoint.x.toFixed(2));
    previewLine.setAttribute("y2", svgPoint.y.toFixed(2));
    previewLine.setAttribute("stroke", "#f0883e");
    previewLine.setAttribute("stroke-width", "1.5");
    previewLine.setAttribute("stroke-dasharray", "6,3");
    previewLine.setAttribute("pointer-events", "none");
    previewLine.id = "stretch-preview-line";

    const markersGroup = document.getElementById("markers");
    if (markersGroup) markersGroup.appendChild(previewLine);
    StretchTool.stretchPreview = previewLine;
  }

  private static handleMouseUp(e: MouseEvent): void {
    if (StretchTool.step !== "stretching" || !StretchTool.basePoint) return;

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    const dx = svgPoint.x - StretchTool.basePoint.x;
    const dy = svgPoint.y - StretchTool.basePoint.y;

    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
      const selected = SelectionManager.getSelectedElements();
      const elementIds = selected.map((el) => el.id);

      const alwaysTrue: (attr: string, value: number) => boolean = () => true;
      pushCommand(new StretchCommand(elementIds, dx, dy, alwaysTrue));
    }

    StretchTool.stop();
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      StretchTool.stop();
    }
  }

  private static clearPreview(): void {
    if (StretchTool.stretchPreview) {
      StretchTool.stretchPreview.remove();
      StretchTool.stretchPreview = null;
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
