import { Canvas } from "../canvas";
import { SelectionManager } from "./selectionManager";
import { LayerManager } from "./layerManager";
import { isCanvasBackground } from "../utility";
import { HoverInfo } from "./hoverInfo";

export class HoverHighlight {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static hoveredElement: SVGElement | null = null;
  private static originalStroke: string | null = null;
  private static originalStrokeWidth: string | null = null;

  static init(): void {
    HoverHighlight.canvas.addEventListener("mousemove", HoverHighlight.handleMouseMove);
    HoverHighlight.canvas.addEventListener("mouseleave", HoverHighlight.handleMouseLeave);
  }

  private static handleMouseMove(event: MouseEvent): void {
    const target = event.target as SVGElement;

    if (isCanvasBackground(target)) {
      HoverHighlight.clearHover();
      return;
    }

    const element = target.closest("#elements .layer > *") as SVGElement | null;
    if (!element || element === HoverHighlight.hoveredElement) {
      if (element) {
        HoverInfo.show(element, event.clientX, event.clientY);
      }
      return;
    }

    if (LayerManager.isElementLayerLocked(element)) return;
    if (!LayerManager.isElementLayerVisible(element)) return;

    if (HoverHighlight.hoveredElement && HoverHighlight.hoveredElement !== element) {
      HoverHighlight.clearHover();
    }

    if (!element.getAttribute("data-selected")) {
      HoverHighlight.setHover(element);
    }

    HoverInfo.show(element, event.clientX, event.clientY);
  }

  private static handleMouseLeave(): void {
    HoverHighlight.clearHover();
  }

  private static setHover(element: SVGElement): void {
    HoverHighlight.hoveredElement = element;
    HoverHighlight.originalStroke = element.getAttribute("stroke");
    HoverHighlight.originalStrokeWidth = element.getAttribute("stroke-width");

    element.setAttribute("data-hovered", "true");
    element.style.cursor = "pointer";

    // 高亮效果：加粗描边 + 改变颜色
    const currentWidth = parseFloat(HoverHighlight.originalStrokeWidth || "1");
    element.setAttribute("stroke-width", Math.min(currentWidth * 1.5, 3).toString());
    element.style.filter = "drop-shadow(0 0 4px rgba(88, 166, 255, 0.6))";
  }

  private static clearHover(): void {
    HoverInfo.remove();

    if (HoverHighlight.hoveredElement) {
      const el = HoverHighlight.hoveredElement;
      el.removeAttribute("data-hovered");

      if (HoverHighlight.originalStroke !== null) {
        el.setAttribute("stroke", HoverHighlight.originalStroke);
      }
      if (HoverHighlight.originalStrokeWidth !== null) {
        el.setAttribute("stroke-width", HoverHighlight.originalStrokeWidth);
      }
      el.style.filter = "";
      el.style.cursor = "";

      HoverHighlight.hoveredElement = null;
      HoverHighlight.originalStroke = null;
      HoverHighlight.originalStrokeWidth = null;
    }
  }

  static isHovered(element: SVGElement): boolean {
    return element.getAttribute("data-hovered") === "true";
  }
}
