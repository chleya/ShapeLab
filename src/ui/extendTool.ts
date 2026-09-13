import { pushCommand } from "../stateManager";
import { ExtendCommand } from "../commands/ExtendCommand";
import { Canvas } from "../canvas";
import { isCanvasBackground, toSvgPoint } from "../utility";

type ExtendStep = "idle" | "selectLine" | "selectBoundary";

export class ExtendTool {
  private static step: ExtendStep = "idle";
  private static selectedLineId: string | null = null;
  private static highlightEl: SVGElement | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (ExtendTool.step !== "idle") {
      ExtendTool.stop();
      return;
    }

    ExtendTool.step = "selectLine";
    ExtendTool.selectedLineId = null;

    ExtendTool.clickHandler = ExtendTool.handleClick;
    ExtendTool.moveHandler = ExtendTool.handleMouseMove;
    ExtendTool.keyHandler = ExtendTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", ExtendTool.clickHandler);
    canvas.addEventListener("mousemove", ExtendTool.moveHandler);
    window.addEventListener("keydown", ExtendTool.keyHandler);

    ExtendTool.updateStatus("点击选择要延伸的直线");
  }

  static stop(): void {
    ExtendTool.step = "idle";
    ExtendTool.selectedLineId = null;
    ExtendTool.clearHighlight();

    if (ExtendTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", ExtendTool.clickHandler);
    }
    if (ExtendTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", ExtendTool.moveHandler);
    }
    if (ExtendTool.keyHandler) {
      window.removeEventListener("keydown", ExtendTool.keyHandler);
    }

    ExtendTool.clickHandler = null;
    ExtendTool.moveHandler = null;
    ExtendTool.keyHandler = null;

    ExtendTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return ExtendTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (isCanvasBackground(target)) {
      ExtendTool.stop();
      return;
    }

    const element = target.closest("#elements .layer line") as unknown as SVGElement;
    if (!element) return;

    if (ExtendTool.step === "selectLine") {
      ExtendTool.selectedLineId = element.id;
      ExtendTool.step = "selectBoundary";
      ExtendTool.updateStatus("点击选择边界直线（Escape取消）");
    } else if (ExtendTool.step === "selectBoundary") {
      if (element.id === ExtendTool.selectedLineId) return;

      pushCommand(new ExtendCommand(ExtendTool.selectedLineId!, element.id));
      ExtendTool.stop();
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    const target = e.target as SVGElement;
    ExtendTool.clearHighlight();

    const element = target.closest("#elements .layer line") as unknown as SVGElement;
    if (!element) return;

    if (ExtendTool.step === "selectLine") {
      ExtendTool.highlightElement(element, "#f0883e");
    } else if (ExtendTool.step === "selectBoundary") {
      if (element.id !== ExtendTool.selectedLineId) {
        ExtendTool.highlightElement(element, "#58a6ff");
      }
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      ExtendTool.stop();
    }
  }

  private static highlightElement(el: SVGElement, color: string): void {
    ExtendTool.clearHighlight();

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
    highlight.id = "extend-highlight";

    const markersGroup = document.getElementById("markers");
    if (markersGroup) markersGroup.appendChild(highlight);

    ExtendTool.highlightEl = highlight;
  }

  private static clearHighlight(): void {
    if (ExtendTool.highlightEl) {
      ExtendTool.highlightEl.remove();
      ExtendTool.highlightEl = null;
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
