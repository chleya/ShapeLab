import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { CircleMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export class Circle {
  private id: string;
  private stroke: string;
  private strokeWidth: number;
  private fill: string;
  private opacity: number;

  constructor(stroke: string = "#ffffff", strokeWidth: number = 1, fill: string = "transparent", opacity: number = 1) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.strokeWidth = strokeWidth;
    this.fill = fill;
    this.opacity = opacity;
  }

  init(): SVGCircleElement {
    const el: SVGCircleElement = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", this.fill);
    el.setAttribute("opacity", this.opacity.toString());
    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);
    createMarkers(this.id, MARKER_CONFIGS.circle, (markerEl, isCenter) => {
      new CircleMarkerListener(markerEl, isCenter);
    });
    return el;
  }

  static update(el: SVGElement, cx: number, cy: number, r: number): SVGElement {
    el.setAttribute("cx", cx.toString());
    el.setAttribute("cy", cy.toString());
    el.setAttribute("r", r.toString());
    const cm = document.getElementById("marker_c_" + el.id);
    const em = document.getElementById("marker_e_" + el.id);
    if (cm) { cm.setAttribute("cx", cx.toString()); cm.setAttribute("cy", cy.toString()); }
    if (em) { em.setAttribute("cx", (cx + r).toString()); em.setAttribute("cy", cy.toString()); }
    return el;
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const cx = parseFloat(el.getAttribute("cx") || "0") + dx;
    const cy = parseFloat(el.getAttribute("cy") || "0") + dy;
    const r = parseFloat(el.getAttribute("r") || "0");
    Circle.update(el, cx, cy, r);
  }

}

export class CircleListener {
  private static handlers: DrawingHandlers = {
    mouseUp: CircleListener.canvasMouseUp,
    mouseMove: CircleListener.canvasMouseMove,
    keyDown: CircleListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(CircleListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(CircleListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    if (!getState().isDrawing) {
      const circle = new Circle(getState().stroke, getState().strokeWidth, getState().fill, getState().opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: circle }));
    } else {
      CircleListener.finishDrawing();
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    if (!getState().isDrawing) { BaseElementListener.showPositionBox(event); return; }
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    const { x: finalX, y: finalY } = BaseElementListener.applySnap(svgPt.x, svgPt.y);
    BaseElementListener.hidePositionBox();
    const { element, startPoint: sp } = requireDrawingState();
    const r = Math.hypot(sp.x - finalX, sp.y - finalY);

    // 显示实时尺寸预览
    DrawPreview.init();
    DrawPreview.showCircle(sp.x, sp.y, r);

    Circle.update(element, sp.x, sp.y, r);
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") CircleListener.finishDrawing(true);
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    CircleListener.detachListenersFromCanvas();
  }
}
