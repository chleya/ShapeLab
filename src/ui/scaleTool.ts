import { pushCommand } from "../stateManager";
import { ScaleCommand } from "../commands/ScaleCommand";
import { Canvas } from "../canvas";
import { SelectionManager } from "./selectionManager";
import { getElementCenter } from "../utility";
import { UnitManager } from "./unitManager";

type ScaleStep = "idle" | "selectBasePoint" | "scaling";

export class ScaleTool {
  private static step: ScaleStep = "idle";
  private static basePoint: { x: number; y: number } | null = null;
  private static scalePreview: SVGElement | null = null;
  private static scaleText: SVGTextElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static upHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (ScaleTool.step !== "idle") {
      ScaleTool.stop();
      return;
    }

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) {
      ScaleTool.updateStatus("请先选择要缩放的元素");
      return;
    }

    ScaleTool.step = "selectBasePoint";
    ScaleTool.basePoint = null;

    ScaleTool.clickHandler = ScaleTool.handleClick;
    ScaleTool.moveHandler = ScaleTool.handleMouseMove;
    ScaleTool.upHandler = ScaleTool.handleMouseUp;
    ScaleTool.keyHandler = ScaleTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("mousedown", ScaleTool.clickHandler);
    canvas.addEventListener("mousemove", ScaleTool.moveHandler);
    canvas.addEventListener("mouseup", ScaleTool.upHandler);
    window.addEventListener("keydown", ScaleTool.keyHandler);

    ScaleTool.updateStatus("点击选择缩放基点");
  }

  static stop(): void {
    ScaleTool.step = "idle";
    ScaleTool.basePoint = null;
    ScaleTool.clearPreview();

    if (ScaleTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousedown", ScaleTool.clickHandler);
    }
    if (ScaleTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", ScaleTool.moveHandler);
    }
    if (ScaleTool.upHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mouseup", ScaleTool.upHandler);
    }
    if (ScaleTool.keyHandler) {
      window.removeEventListener("keydown", ScaleTool.keyHandler);
    }

    ScaleTool.clickHandler = null;
    ScaleTool.moveHandler = null;
    ScaleTool.upHandler = null;
    ScaleTool.keyHandler = null;

    ScaleTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return ScaleTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    if (ScaleTool.step === "selectBasePoint") {
      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      ScaleTool.basePoint = { x: svgPoint.x, y: svgPoint.y };
      ScaleTool.step = "scaling";
      ScaleTool.updateStatus("拖拽缩放（Escape取消）");
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    if (ScaleTool.step !== "scaling" || !ScaleTool.basePoint) return;

    ScaleTool.clearPreview();

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    const baseDist = 50;
    const currentDist = Math.hypot(
      svgPoint.x - ScaleTool.basePoint.x,
      svgPoint.y - ScaleTool.basePoint.y
    );

    if (currentDist < 5) return;

    const factor = currentDist / baseDist;

    const previewLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
    previewLine.setAttribute("x1", ScaleTool.basePoint.x.toFixed(2));
    previewLine.setAttribute("y1", ScaleTool.basePoint.y.toFixed(2));
    previewLine.setAttribute("x2", svgPoint.x.toFixed(2));
    previewLine.setAttribute("y2", svgPoint.y.toFixed(2));
    previewLine.setAttribute("stroke", "#58a6ff");
    previewLine.setAttribute("stroke-width", "1.5");
    previewLine.setAttribute("stroke-dasharray", "6,3");
    previewLine.setAttribute("pointer-events", "none");
    previewLine.id = "scale-preview-line";

    const baseCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    baseCircle.setAttribute("cx", ScaleTool.basePoint.x.toFixed(2));
    baseCircle.setAttribute("cy", ScaleTool.basePoint.y.toFixed(2));
    baseCircle.setAttribute("r", "4");
    baseCircle.setAttribute("fill", "#58a6ff");
    baseCircle.setAttribute("pointer-events", "none");
    baseCircle.id = "scale-preview-base";

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", (svgPoint.x + 10).toFixed(2));
    text.setAttribute("y", (svgPoint.y - 10).toFixed(2));
    text.setAttribute("fill", "#58a6ff");
    text.setAttribute("font-size", "12");
    text.setAttribute("font-family", "monospace");
    text.setAttribute("pointer-events", "none");
    text.textContent = `${factor.toFixed(2)}×`;
    text.id = "scale-preview-text";

    const markersGroup = document.getElementById("markers");
    if (markersGroup) {
      markersGroup.appendChild(previewLine);
      markersGroup.appendChild(baseCircle);
      markersGroup.appendChild(text);
    }

    ScaleTool.scalePreview = previewLine;
    ScaleTool.scaleText = text;
  }

  private static handleMouseUp(e: MouseEvent): void {
    if (ScaleTool.step !== "scaling" || !ScaleTool.basePoint) return;

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    const baseDist = 50;
    const currentDist = Math.hypot(
      svgPoint.x - ScaleTool.basePoint.x,
      svgPoint.y - ScaleTool.basePoint.y
    );

    if (currentDist > 5) {
      const factor = currentDist / baseDist;
      const selected = SelectionManager.getSelectedElements();
      selected.forEach((el) => {
        pushCommand(new ScaleCommand(el.id, factor));
      });
    }

    ScaleTool.stop();
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      ScaleTool.stop();
    }
  }

  private static clearPreview(): void {
    const previewLine = document.getElementById("scale-preview-line");
    if (previewLine) previewLine.remove();
    const baseCircle = document.getElementById("scale-preview-base");
    if (baseCircle) baseCircle.remove();
    const text = document.getElementById("scale-preview-text");
    if (text) text.remove();
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
