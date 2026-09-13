import { pushCommand } from "../stateManager";
import { BreakCommand } from "../commands/BreakCommand";
import { Canvas } from "../canvas";
import { isCanvasBackground, toSvgPoint } from "../utility";

type BreakStep = "idle" | "selectLine" | "selectBreakPoint";

export class BreakTool {
  private static step: BreakStep = "idle";
  private static selectedLineId: string | null = null;
  private static highlightEl: SVGElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private static breakPreview: SVGElement | null = null;

  static start(): void {
    if (BreakTool.step !== "idle") {
      BreakTool.stop();
      return;
    }

    BreakTool.step = "selectLine";
    BreakTool.selectedLineId = null;

    BreakTool.clickHandler = BreakTool.handleClick;
    BreakTool.moveHandler = BreakTool.handleMouseMove;
    BreakTool.keyHandler = BreakTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", BreakTool.clickHandler);
    canvas.addEventListener("mousemove", BreakTool.moveHandler);
    window.addEventListener("keydown", BreakTool.keyHandler);

    BreakTool.updateStatus("点击选择要打断的直线");
  }

  static stop(): void {
    BreakTool.step = "idle";
    BreakTool.selectedLineId = null;
    BreakTool.clearHighlight();
    BreakTool.clearPreview();

    if (BreakTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", BreakTool.clickHandler);
    }
    if (BreakTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", BreakTool.moveHandler);
    }
    if (BreakTool.keyHandler) {
      window.removeEventListener("keydown", BreakTool.keyHandler);
    }

    BreakTool.clickHandler = null;
    BreakTool.moveHandler = null;
    BreakTool.keyHandler = null;

    BreakTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return BreakTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (isCanvasBackground(target)) {
      BreakTool.stop();
      return;
    }

    if (BreakTool.step === "selectLine") {
      const element = target.closest("#elements .layer line") as unknown as SVGElement;
      if (!element) return;

      BreakTool.selectedLineId = element.id;
      BreakTool.step = "selectBreakPoint";
      BreakTool.updateStatus("点击选择打断点（Escape取消）");
    } else if (BreakTool.step === "selectBreakPoint") {
      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      pushCommand(new BreakCommand(BreakTool.selectedLineId!, { x: svgPoint.x, y: svgPoint.y }));
      BreakTool.stop();
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (BreakTool.step === "selectLine") {
      BreakTool.clearHighlight();
      const element = target.closest("#elements .layer line") as unknown as SVGElement;
      if (element) {
        BreakTool.highlightElement(element, "#f0883e");
      }
    } else if (BreakTool.step === "selectBreakPoint") {
      BreakTool.clearPreview();

      const canvas = Canvas.getCanvasElement();
      const rect = canvas.getBoundingClientRect();
      const screenX = Math.round(e.clientX - rect.left);
      const screenY = Math.round(e.clientY - rect.top);
      const svgPoint = Canvas.toSvgPoint(screenX, screenY);

      const preview = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      preview.setAttribute("cx", svgPoint.x.toString());
      preview.setAttribute("cy", svgPoint.y.toString());
      preview.setAttribute("r", "4");
      preview.setAttribute("fill", "#f85149");
      preview.setAttribute("stroke", "#ffffff");
      preview.setAttribute("stroke-width", "1");
      preview.setAttribute("pointer-events", "none");
      preview.id = "break-preview";

      const markersGroup = document.getElementById("markers");
      if (markersGroup) markersGroup.appendChild(preview);

      BreakTool.breakPreview = preview;
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      BreakTool.stop();
    }
  }

  private static highlightElement(el: SVGElement, color: string): void {
    BreakTool.clearHighlight();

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
    highlight.id = "break-highlight";

    const markersGroup = document.getElementById("markers");
    if (markersGroup) markersGroup.appendChild(highlight);

    BreakTool.highlightEl = highlight;
  }

  private static clearHighlight(): void {
    if (BreakTool.highlightEl) {
      BreakTool.highlightEl.remove();
      BreakTool.highlightEl = null;
    }
  }

  private static clearPreview(): void {
    if (BreakTool.breakPreview) {
      BreakTool.breakPreview.remove();
      BreakTool.breakPreview = null;
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
