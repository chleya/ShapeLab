import { Canvas } from "../canvas";
import { getElementsGroup } from "../elements/marker";
import { ElementInitializer } from "../elements/elementInitializer";
import { pushCommand } from "../stateManager";
import { DrawCommand } from "../commands/DrawCommand";

type XLineStep = "idle" | "selectFirstPoint" | "selectSecondPoint";

export class ConstructionLine {
  private static step: XLineStep = "idle";
  private static firstPoint: { x: number; y: number } | null = null;
  private static preview: SVGElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (ConstructionLine.step !== "idle") {
      ConstructionLine.stop();
      return;
    }

    ConstructionLine.step = "selectFirstPoint";
    ConstructionLine.firstPoint = null;

    ConstructionLine.clickHandler = ConstructionLine.handleClick;
    ConstructionLine.moveHandler = ConstructionLine.handleMouseMove;
    ConstructionLine.keyHandler = ConstructionLine.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", ConstructionLine.clickHandler);
    canvas.addEventListener("mousemove", ConstructionLine.moveHandler);
    window.addEventListener("keydown", ConstructionLine.keyHandler);

    ConstructionLine.updateStatus("点击构造线第一点");
  }

  static stop(): void {
    ConstructionLine.step = "idle";
    ConstructionLine.firstPoint = null;
    ConstructionLine.clearPreview();

    if (ConstructionLine.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", ConstructionLine.clickHandler);
    }
    if (ConstructionLine.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", ConstructionLine.moveHandler);
    }
    if (ConstructionLine.keyHandler) {
      window.removeEventListener("keydown", ConstructionLine.keyHandler);
    }

    ConstructionLine.clickHandler = null;
    ConstructionLine.moveHandler = null;
    ConstructionLine.keyHandler = null;

    ConstructionLine.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return ConstructionLine.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    if (ConstructionLine.step === "selectFirstPoint") {
      ConstructionLine.firstPoint = { x: svgPoint.x, y: svgPoint.y };
      ConstructionLine.step = "selectSecondPoint";
      ConstructionLine.updateStatus("点击构造线第二点（Escape取消）");
    } else if (ConstructionLine.step === "selectSecondPoint") {
      if (!ConstructionLine.firstPoint) return;

      const p1 = ConstructionLine.firstPoint;
      const p2 = { x: svgPoint.x, y: svgPoint.y };

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;

      const extend = 50000;
      const nx = dx / len;
      const ny = dy / len;

      const startX = p1.x - nx * extend;
      const startY = p1.y - ny * extend;
      const endX = p1.x + nx * extend;
      const endY = p1.y + ny * extend;

      const svgNS = "http://www.w3.org/2000/svg";
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", startX.toFixed(2));
      line.setAttribute("y1", startY.toFixed(2));
      line.setAttribute("x2", endX.toFixed(2));
      line.setAttribute("y2", endY.toFixed(2));
      line.setAttribute("stroke", "#3fb950");
      line.setAttribute("stroke-width", "0.5");
      line.setAttribute("stroke-dasharray", "12,4,2,4");
      line.setAttribute("fill", "none");
      line.setAttribute("opacity", "0.4");
      line.setAttribute("data-construction", "true");
      line.id = `xline_${Date.now()}`;

      const group = getElementsGroup();
      group.appendChild(line);
      ElementInitializer.initialize(line);

      pushCommand(new DrawCommand(line));

      ConstructionLine.step = "selectFirstPoint";
      ConstructionLine.firstPoint = null;
      ConstructionLine.clearPreview();
      ConstructionLine.updateStatus("点击构造线第一点（Escape退出）");
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    ConstructionLine.clearPreview();

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    if (ConstructionLine.step === "selectSecondPoint" && ConstructionLine.firstPoint) {
      const p1 = ConstructionLine.firstPoint;
      const dx = svgPoint.x - p1.x;
      const dy = svgPoint.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;

      const extend = 50000;
      const nx = dx / len;
      const ny = dy / len;

      const startX = p1.x - nx * extend;
      const startY = p1.y - ny * extend;
      const endX = p1.x + nx * extend;
      const endY = p1.y + ny * extend;

      const preview = document.createElementNS("http://www.w3.org/2000/svg", "line");
      preview.setAttribute("x1", startX.toFixed(2));
      preview.setAttribute("y1", startY.toFixed(2));
      preview.setAttribute("x2", endX.toFixed(2));
      preview.setAttribute("y2", endY.toFixed(2));
      preview.setAttribute("stroke", "#3fb950");
      preview.setAttribute("stroke-width", "0.5");
      preview.setAttribute("stroke-dasharray", "12,4,2,4");
      preview.setAttribute("fill", "none");
      preview.setAttribute("opacity", "0.25");
      preview.setAttribute("pointer-events", "none");
      preview.id = "xline-preview";

      const markersGroup = document.getElementById("markers");
      if (markersGroup) markersGroup.appendChild(preview);
      ConstructionLine.preview = preview;
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      ConstructionLine.stop();
    }
  }

  private static clearPreview(): void {
    if (ConstructionLine.preview) {
      ConstructionLine.preview.remove();
      ConstructionLine.preview = null;
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
