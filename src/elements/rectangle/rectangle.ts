import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { RectMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export class Rectangle {
  private id: string;
  private stroke: string;
  private strokeWidth: number;
  private fill: string;
  private opacity: number;

  constructor(
    stroke: string = "#ffffff",
    strokeWidth: number = 1,
    fill: string = "transparent",
    opacity: number = 1
  ) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.strokeWidth = strokeWidth;
    this.fill = fill;
    this.opacity = opacity;
  }

  init(): SVGRectElement {
    const el: SVGRectElement = document.createElementNS(
      "http://www.w3.org/2000/svg", "rect"
    );
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", this.fill);
    el.setAttribute("opacity", this.opacity.toString());

    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);

    createMarkers(this.id, MARKER_CONFIGS.rect, (markerEl, isCenter) => {
      new RectMarkerListener(markerEl, isCenter);
    });

    return el;
  }

  static update(el: SVGElement, x1: number, y1: number, x2: number, y2: number): SVGElement {
    const x = Math.min(x1, x2);
    const y = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    el.setAttribute("x", x.toString());
    el.setAttribute("y", y.toString());
    el.setAttribute("width", w.toString());
    el.setAttribute("height", h.toString());
    Rectangle.updateMarkers(el, x, y, x + w, y + h);
    return el;
  }

  static updateMarkers(el: SVGElement, x1: number, y1: number, x2: number, y2: number): void {
    const pts: Record<string, { x: number; y: number }> = {
      tl: { x: x1, y: y1 }, tr: { x: x2, y: y1 },
      br: { x: x2, y: y2 }, bl: { x: x1, y: y2 },
      c: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 },
    };
    Object.entries(pts).forEach(([pos, pt]) => {
      const m = document.getElementById(`marker_${pos}_${el.id}`);
      if (m) { m.setAttribute("cx", pt.x.toString()); m.setAttribute("cy", pt.y.toString()); }
    });
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const x = parseFloat(el.getAttribute("x") || "0") + dx;
    const y = parseFloat(el.getAttribute("y") || "0") + dy;
    const w = parseFloat(el.getAttribute("width") || "0");
    const h = parseFloat(el.getAttribute("height") || "0");
    Rectangle.update(el, x, y, x + w, y + h);
  }

}

export class RectangleListener {
  private static handlers: DrawingHandlers = {
    mouseUp: RectangleListener.canvasMouseUp,
    mouseMove: RectangleListener.canvasMouseMove,
    keyDown: RectangleListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(RectangleListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(RectangleListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    if (!getState().isDrawing) {
      const rect = new Rectangle(getState().stroke, getState().strokeWidth, getState().fill, getState().opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: rect }));
    } else {
      RectangleListener.finishDrawing();
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    if (!getState().isDrawing) {
      BaseElementListener.showPositionBox(event);
      return;
    }
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    let finalX = svgPt.x;
    let finalY = svgPt.y;

    if (getState().ortho) {
      const { startPoint: sp } = requireDrawingState();
      const dx = finalX - sp.x;
      const dy = finalY - sp.y;
      const size = Math.max(Math.abs(dx), Math.abs(dy));
      finalX = sp.x + Math.sign(dx) * size;
      finalY = sp.y + Math.sign(dy) * size;
    }

    ({ x: finalX, y: finalY } = BaseElementListener.applySnap(finalX, finalY));

    BaseElementListener.hidePositionBox();
    const { element, startPoint: sp2 } = requireDrawingState();

    // 显示实时尺寸预览
    DrawPreview.init();
    DrawPreview.showRect(sp2.x, sp2.y, finalX, finalY);

    Rectangle.update(element, sp2.x, sp2.y, finalX, finalY);
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") RectangleListener.finishDrawing(true);
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    RectangleListener.detachListenersFromCanvas();
  }
}
