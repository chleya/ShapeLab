import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { EllipseMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export class Ellipse {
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

  init(): SVGEllipseElement {
    const el: SVGEllipseElement = document.createElementNS(
      "http://www.w3.org/2000/svg", "ellipse"
    );
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", this.fill);
    el.setAttribute("opacity", this.opacity.toString());

    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);

    createMarkers(this.id, MARKER_CONFIGS.ellipse, (markerEl, isCenter) => {
      new EllipseMarkerListener(markerEl, isCenter);
    });

    return el;
  }

  static update(el: SVGElement, x1: number, y1: number, x2: number, y2: number): SVGElement {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const rx = Math.abs(x2 - x1) / 2;
    const ry = Math.abs(y2 - y1) / 2;
    el.setAttribute("cx", cx.toString());
    el.setAttribute("cy", cy.toString());
    el.setAttribute("rx", rx.toString());
    el.setAttribute("ry", ry.toString());
    Ellipse.updateMarkers(el, x1, y1, x2, y2);
    return el;
  }

  static updateFromCenterRxRy(el: SVGElement, cx: number, cy: number, rx: number, ry: number): SVGElement {
    const x1 = cx - rx;
    const y1 = cy - ry;
    const x2 = cx + rx;
    const y2 = cy + ry;
    el.setAttribute("cx", cx.toString());
    el.setAttribute("cy", cy.toString());
    el.setAttribute("rx", rx.toString());
    el.setAttribute("ry", ry.toString());
    Ellipse.updateMarkers(el, x1, y1, x2, y2);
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
    const cx = parseFloat(el.getAttribute("cx") || "0") + dx;
    const cy = parseFloat(el.getAttribute("cy") || "0") + dy;
    const rx = parseFloat(el.getAttribute("rx") || "0");
    const ry = parseFloat(el.getAttribute("ry") || "0");
    Ellipse.updateFromCenterRxRy(el, cx, cy, rx, ry);
  }
}

export class EllipseListener {
  private static handlers: DrawingHandlers = {
    mouseUp: EllipseListener.canvasMouseUp,
    mouseMove: EllipseListener.canvasMouseMove,
    keyDown: EllipseListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(EllipseListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(EllipseListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    if (!getState().isDrawing) {
      const ellipse = new Ellipse(getState().stroke, getState().strokeWidth, getState().fill, getState().opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: ellipse }));
    } else {
      EllipseListener.finishDrawing();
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
    Ellipse.update(element, sp2.x, sp2.y, finalX, finalY);

    // 显示实时尺寸预览
    DrawPreview.init();
    const cx = (sp2.x + finalX) / 2;
    const cy = (sp2.y + finalY) / 2;
    const rx = Math.abs(finalX - sp2.x) / 2;
    const ry = Math.abs(finalY - sp2.y) / 2;
    DrawPreview.showEllipse(cx, cy, rx, ry);
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") EllipseListener.finishDrawing(true);
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    EllipseListener.detachListenersFromCanvas();
  }
}