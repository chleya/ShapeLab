import { pushCommand } from "../stateManager";
import { TrimCommand } from "../commands/TrimCommand";
import { Canvas } from "../canvas";
import { isCanvasBackground, projectPointOnLine } from "../utility";

type TrimStep = "idle" | "selectLine" | "selectTrimPoint";

export class TrimTool {
  private static step: TrimStep = "idle";
  private static selectedLineId: string | null = null;
  private static highlightEl: SVGElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private static trimPreview: SVGElement | null = null;

  static start(): void {
    if (TrimTool.step !== "idle") {
      TrimTool.stop();
      return;
    }

    TrimTool.step = "selectLine";
    TrimTool.selectedLineId = null;

    TrimTool.clickHandler = TrimTool.handleClick;
    TrimTool.moveHandler = TrimTool.handleMouseMove;
    TrimTool.keyHandler = TrimTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", TrimTool.clickHandler);
    canvas.addEventListener("mousemove", TrimTool.moveHandler);
    window.addEventListener("keydown", TrimTool.keyHandler);

    TrimTool.updateStatus("点击选择要修剪的直线");
  }

  static stop(): void {
    TrimTool.step = "idle";
    TrimTool.selectedLineId = null;
    TrimTool.clearHighlight();
    TrimTool.clearPreview();

    if (TrimTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", TrimTool.clickHandler);
    }
    if (TrimTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", TrimTool.moveHandler);
    }
    if (TrimTool.keyHandler) {
      window.removeEventListener("keydown", TrimTool.keyHandler);
    }

    TrimTool.clickHandler = null;
    TrimTool.moveHandler = null;
    TrimTool.keyHandler = null;

    TrimTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return TrimTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (isCanvasBackground(target)) {
      TrimTool.stop();
      return;
    }

    if (TrimTool.step === "selectLine") {
      const element = target.closest("#elements .layer line") as unknown as SVGElement;
      if (!element) return;

      TrimTool.selectedLineId = element.id;
      TrimTool.step = "selectTrimPoint";
      TrimTool.updateStatus("点击选择修剪点（Escape取消）");
    } else if (TrimTool.step === "selectTrimPoint") {
      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      const line = document.getElementById(TrimTool.selectedLineId!) as unknown as SVGElement;
      if (!line) return;

      const x1 = parseFloat(line.getAttribute("x1") ?? "0");
      const y1 = parseFloat(line.getAttribute("y1") ?? "0");
      const x2 = parseFloat(line.getAttribute("x2") ?? "0");
      const y2 = parseFloat(line.getAttribute("y2") ?? "0");

      const d1 = Math.hypot(svgPoint.x - x1, svgPoint.y - y1);
      const d2 = Math.hypot(svgPoint.x - x2, svgPoint.y - y2);
      const trimStart = d1 < d2;

      pushCommand(new TrimCommand(TrimTool.selectedLineId!, trimStart, { x: svgPoint.x, y: svgPoint.y }));
      TrimTool.stop();
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (TrimTool.step === "selectLine") {
      TrimTool.clearHighlight();
      const element = target.closest("#elements .layer line") as unknown as SVGElement;
      if (element) {
        TrimTool.highlightElement(element, "#f0883e");
      }
    } else if (TrimTool.step === "selectTrimPoint") {
      TrimTool.clearPreview();

      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      const line = document.getElementById(TrimTool.selectedLineId!) as unknown as SVGElement;
      if (!line) return;

      const x1 = parseFloat(line.getAttribute("x1") ?? "0");
      const y1 = parseFloat(line.getAttribute("y1") ?? "0");
      const x2 = parseFloat(line.getAttribute("x2") ?? "0");
      const y2 = parseFloat(line.getAttribute("y2") ?? "0");

      const projected = projectPointOnLine(svgPoint.x, svgPoint.y, x1, y1, x2, y2);

      const preview = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      preview.setAttribute("cx", projected.x.toFixed(2));
      preview.setAttribute("cy", projected.y.toFixed(2));
      preview.setAttribute("r", "4");
      preview.setAttribute("fill", "#f85149");
      preview.setAttribute("stroke", "#ffffff");
      preview.setAttribute("stroke-width", "1");
      preview.setAttribute("pointer-events", "none");
      preview.id = "trim-preview";

      const markersGroup = document.getElementById("markers");
      if (markersGroup) markersGroup.appendChild(preview);

      TrimTool.trimPreview = preview;
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      TrimTool.stop();
    }
  }

  private static highlightElement(el: SVGElement, color: string): void {
    TrimTool.clearHighlight();

    const highlight = document.createElementNS("http://www.w3.org/2000/svg", "line");
    highlight.setAttribute("x1", el.getAttribute("x1") ?? "0");
    highlight.setAttribute("y1", el.getAttribute("y1") ?? "0");
    highlight.setAttribute("x2", el.getAttribute("x2") ?? "0");
    highlight.setAttribute("y2", el.getAttribute("y2") ?? "0");
    highlight.setAttribute("stroke", color);
    highlight.setAttribute("stroke-width", "3");
    highlight.setAttribute("stroke-dasharray", "5,3");
    highlight.setAttribute("fill", "none");
    highlight.setAttribute("pointer-events", "none");
    highlight.id = "trim-highlight";

    const markersGroup = document.getElementById("markers");
    if (markersGroup) markersGroup.appendChild(highlight);

    TrimTool.highlightEl = highlight;
  }

  private static clearHighlight(): void {
    if (TrimTool.highlightEl) {
      TrimTool.highlightEl.remove();
      TrimTool.highlightEl = null;
    }
  }

  private static clearPreview(): void {
    if (TrimTool.trimPreview) {
      TrimTool.trimPreview.remove();
      TrimTool.trimPreview = null;
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
