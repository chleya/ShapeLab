import { setState, getState, requireDrawingState } from "../../stateManager";
import { createArc } from "../../utility";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { ArcMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export class Arc {
  private id: string;
  private stroke: string;
  private strokeWidth: number;
  private opacity: number;

  constructor(stroke: string = "#ffffff", strokeWidth: number = 1, opacity: number = 1) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.strokeWidth = strokeWidth;
    this.opacity = opacity;
  }

  init(): SVGPathElement {
    const el: SVGPathElement = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", "none");
    el.setAttribute("opacity", this.opacity.toString());
    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);
    createMarkers(this.id, MARKER_CONFIGS.path, (markerEl, isCenter) => {
      new ArcMarkerListener(markerEl, isCenter);
    });
    return el;
  }

  static update(el: SVGElement, x1: number, y1: number, x2: number, y2: number, x3?: number, y3?: number): SVGElement {
    if (x3 !== undefined && y3 !== undefined) {
      const arc = createArc(x1, y1, x2, y2, x3, y3);
      if (arc) {
        el.setAttribute("d", arc.d);
        const cm = document.getElementById("marker_c_" + el.id);
        if (cm) { cm.setAttribute("cx", arc.cx.toString()); cm.setAttribute("cy", arc.cy.toString()); }
      }
    }
    ["p1", "p2", "p3"].forEach((pos, i) => {
      const m = document.getElementById("marker_" + pos + "_" + el.id);
      if (m) {
        const xs = [x1, x2, x3 || 0];
        const ys = [y1, y2, y3 || 0];
        m.setAttribute("cx", xs[i].toString());
        m.setAttribute("cy", ys[i].toString());
      }
    });
    return el;
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const p1m = document.getElementById("marker_p1_" + el.id);
    const p2m = document.getElementById("marker_p2_" + el.id);
    const p3m = document.getElementById("marker_p3_" + el.id);
    if (p1m && p2m && p3m) {
      const x1 = parseFloat(p1m.getAttribute("cx") || "0") + dx;
      const y1 = parseFloat(p1m.getAttribute("cy") || "0") + dy;
      const x2 = parseFloat(p2m.getAttribute("cx") || "0") + dx;
      const y2 = parseFloat(p2m.getAttribute("cy") || "0") + dy;
      const x3 = parseFloat(p3m.getAttribute("cx") || "0") + dx;
      const y3 = parseFloat(p3m.getAttribute("cy") || "0") + dy;
      Arc.update(el, x1, y1, x2, y2, x3, y3);
    }
  }

}

export class ArcListener {
  private static handlers: DrawingHandlers = {
    mouseUp: ArcListener.canvasMouseUp,
    mouseMove: ArcListener.canvasMouseMove,
    keyDown: ArcListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(ArcListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(ArcListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    const state = getState();

    if (!state.isDrawing) {
      const arc = new Arc(state.stroke, state.strokeWidth, state.opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: arc }));
    } else if (!state.secondPoint) {
      setState((s) => ({ ...s, secondPoint: new Point(svgPt.x, svgPt.y) }));
    } else {
      ArcListener.finishDrawing();
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    if (!getState().isDrawing) { BaseElementListener.showPositionBox(event); return; }
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    const { x: finalX, y: finalY } = BaseElementListener.applySnap(svgPt.x, svgPt.y);
    BaseElementListener.hidePositionBox();
    const { element, startPoint: sp } = requireDrawingState();
    const sec = getState().secondPoint;

    // 显示实时尺寸预览
    DrawPreview.init();
    if (!sec) {
      DrawPreview.show(sp.x, sp.y, finalX, finalY);
      Arc.update(element, sp.x, sp.y, finalX, finalY);
    } else {
      Arc.update(element, sp.x, sp.y, sec.x, sec.y, finalX, finalY);
    }
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") ArcListener.finishDrawing(true);
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    ArcListener.detachListenersFromCanvas();
  }
}
