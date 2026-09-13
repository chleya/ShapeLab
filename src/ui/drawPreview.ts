import { Canvas } from "../canvas";
import { toScreenPoint, lineLength, CONFIG } from "../utility";
import { getState } from "../stateManager";
import { UnitManager } from "./unitManager";

export class DrawPreview {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static previewGroup: SVGGElement | null = null;
  private static dimensionText: SVGTextElement | null = null;

  static init(): void {
    const existing = document.getElementById("draw-preview");
    if (existing) return;

    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    group.id = "draw-preview";
    group.style.pointerEvents = "none";

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.id = "draw-preview-text";
    text.setAttribute("fill", "#58a6ff");
    text.setAttribute("font-size", "12");
    text.setAttribute("font-family", "monospace");
    text.setAttribute("text-anchor", "middle");

    group.appendChild(text);
    Canvas.getCanvasElement().appendChild(group);

    DrawPreview.previewGroup = group;
    DrawPreview.dimensionText = text;
  }

  static show(x1: number, y1: number, x2: number, y2: number): void {
    if (!DrawPreview.previewGroup || !DrawPreview.dimensionText) {
      DrawPreview.init();
    }

    if (!getState().isDrawing) {
      DrawPreview.hide();
      return;
    }

    const len = lineLength(x1, y1, x2, y2);
    const dx = x2 - x1;
    const dy = y2 - y1;

    // 计算文本位置（在两点中点偏移）
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;

    // 根据方向调整文本位置
    let textX = midX;
    let textY = midY;

    if (Math.abs(dx) > Math.abs(dy)) {
      textY += (dy > 0 ? CONFIG.PREVIEW_OFFSET : -CONFIG.PREVIEW_OFFSET);
    } else {
      textX += (dx > 0 ? CONFIG.PREVIEW_OFFSET : -CONFIG.PREVIEW_OFFSET);
    }

    // 转换到屏幕坐标定位
    const screenPos = toScreenPoint(DrawPreview.canvas, textX, textY);

    DrawPreview.dimensionText!.setAttribute("x", String(screenPos.x));
    DrawPreview.dimensionText!.setAttribute("y", String(screenPos.y));
    DrawPreview.dimensionText!.textContent = UnitManager.formatDistance(len);

    DrawPreview.previewGroup!.setAttribute("visibility", "visible");
  }

  static showRect(x1: number, y1: number, x2: number, y2: number): void {
    if (!DrawPreview.previewGroup || !DrawPreview.dimensionText) {
      DrawPreview.init();
    }

    if (!getState().isDrawing) {
      DrawPreview.hide();
      return;
    }

    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    const area = w * h;

    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;

    const screenPos = toScreenPoint(DrawPreview.canvas, cx, cy);

    DrawPreview.dimensionText!.setAttribute("x", String(screenPos.x));
    DrawPreview.dimensionText!.setAttribute("y", String(screenPos.y));
    DrawPreview.dimensionText!.textContent = `${UnitManager.formatDistance(w)} × ${UnitManager.formatDistance(h)} (${UnitManager.formatArea(area)})`;

    DrawPreview.previewGroup!.setAttribute("visibility", "visible");
  }

  static showCircle(cx: number, cy: number, r: number): void {
    if (!DrawPreview.previewGroup || !DrawPreview.dimensionText) {
      DrawPreview.init();
    }

    if (!getState().isDrawing) {
      DrawPreview.hide();
      return;
    }

    const circumference = 2 * Math.PI * r;
    const area = Math.PI * r * r;

    const screenPos = toScreenPoint(DrawPreview.canvas, cx, cy - r - 15);

    DrawPreview.dimensionText!.setAttribute("x", String(screenPos.x));
    DrawPreview.dimensionText!.setAttribute("y", String(screenPos.y));
    DrawPreview.dimensionText!.textContent = `r=${UnitManager.formatDistance(r)} C=${UnitManager.formatDistance(circumference)} A=${UnitManager.formatArea(area)}`;

    DrawPreview.previewGroup!.setAttribute("visibility", "visible");
  }

  static showEllipse(cx: number, cy: number, rx: number, ry: number): void {
    if (!DrawPreview.previewGroup || !DrawPreview.dimensionText) {
      DrawPreview.init();
    }

    if (!getState().isDrawing) {
      DrawPreview.hide();
      return;
    }

    const maxR = Math.max(rx, ry);
    const area = Math.PI * rx * ry;

    const screenPos = toScreenPoint(DrawPreview.canvas, cx, cy - maxR - 15);

    DrawPreview.dimensionText!.setAttribute("x", String(screenPos.x));
    DrawPreview.dimensionText!.setAttribute("y", String(screenPos.y));
    DrawPreview.dimensionText!.textContent = `rx=${UnitManager.formatDistance(rx)} ry=${UnitManager.formatDistance(ry)} A=${UnitManager.formatArea(area)}`;

    DrawPreview.previewGroup!.setAttribute("visibility", "visible");
  }

  static showPolyline(points: { x: number; y: number }[]): void {
    if (!DrawPreview.previewGroup || !DrawPreview.dimensionText) {
      DrawPreview.init();
    }

    if (!getState().isDrawing) {
      DrawPreview.hide();
      return;
    }

    let totalLen = 0;
    for (let i = 1; i < points.length; i++) {
      totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }

    const last = points[points.length - 1];
    const screenPos = toScreenPoint(DrawPreview.canvas, last.x, last.y - 15);

    DrawPreview.dimensionText!.setAttribute("x", String(screenPos.x));
    DrawPreview.dimensionText!.setAttribute("y", String(screenPos.y));
    DrawPreview.dimensionText!.textContent = `${points.length}点 L=${UnitManager.formatDistance(totalLen)}`;

    DrawPreview.previewGroup!.setAttribute("visibility", "visible");
  }

  static hide(): void {
    if (DrawPreview.previewGroup) {
      DrawPreview.previewGroup.setAttribute("visibility", "hidden");
    }
  }
}
