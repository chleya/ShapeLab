import { setState, getState, requireDrawingState } from "../../stateManager";
import {
  lineLength,
  calculateCenterPoint,
  calculateEndpoint,
} from "../../utility";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { LineMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export class Line {
  private id: string;
  private stroke: string;
  private strokeWidth: number;
  private opacity: number;

  constructor(
    stroke: string = "#ffffff",
    strokeWidth: number = 1,
    opacity: number = 1
  ) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.strokeWidth = strokeWidth;
    this.opacity = opacity;
  }

  init(): SVGLineElement {
    const el: SVGLineElement = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "line"
    );
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("opacity", this.opacity.toString());

    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);

    createMarkers(this.id, MARKER_CONFIGS.line, (markerEl, isCenter) => {
      new LineMarkerListener(markerEl, isCenter);
    });

    return el;
  }

  static update(
    el: SVGElement,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): SVGElement {
    el.setAttribute("x1", x1.toString());
    el.setAttribute("y1", y1.toString());
    el.setAttribute("x2", x2.toString());
    el.setAttribute("y2", y2.toString());

    const sm = document.getElementById("marker_start_" + el.id);
    const em = document.getElementById("marker_end_" + el.id);
    const cm = document.getElementById("marker_center_" + el.id);

    if (sm) { sm.setAttribute("cx", x1.toString()); sm.setAttribute("cy", y1.toString()); }
    if (em) { em.setAttribute("cx", x2.toString()); em.setAttribute("cy", y2.toString()); }
    if (cm) {
      const c = calculateCenterPoint(x1, y1, x2, y2);
      cm.setAttribute("cx", c.x.toString());
      cm.setAttribute("cy", c.y.toString());
    }
    return el;
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const x1 = parseFloat(el.getAttribute("x1") || "0") + dx;
    const y1 = parseFloat(el.getAttribute("y1") || "0") + dy;
    const x2 = parseFloat(el.getAttribute("x2") || "0") + dx;
    const y2 = parseFloat(el.getAttribute("y2") || "0") + dy;
    Line.update(el, x1, y1, x2, y2);
  }

}

export class LineListener {
  private static handlers: DrawingHandlers = {
    mouseUp: LineListener.canvasMouseUp,
    mouseMove: LineListener.canvasMouseMove,
    keyDown: LineListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(LineListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(LineListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);

    if (!getState().isDrawing) {
      const line = new Line(
        getState().stroke,
        getState().strokeWidth,
        getState().opacity
      ).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: line }));
    } else {
      LineListener.finishDrawing();
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);

    if (!getState().isDrawing) {
      BaseElementListener.showPositionBox(event);
      return;
    }

    setState((s) => ({ ...s, mousePosition: new Point(svgPt.x, svgPt.y) }));

    const { startPoint: sp, element } = requireDrawingState();
    const { x: finalX, y: finalY } = BaseElementListener.applySnapAndOrtho(svgPt.x, svgPt.y, sp.x, sp.y);

    BaseElementListener.hidePositionBox();
    LineListener.showLengthInput(finalX, finalY);

    // 显示实时尺寸预览
    DrawPreview.init();
    DrawPreview.show(sp.x, sp.y, finalX, finalY);

    Line.update(
      element,
      sp.x,
      sp.y,
      finalX,
      finalY
    );
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") {
      LineListener.finishDrawing(true);
    } else if (event.key === "Enter") {
      LineListener.handleEnter();
    }
  }

  private static handleEnter(): void {
    if (!getState().isDrawing) {
      const xInput = document.getElementById("x-input") as HTMLInputElement;
      const yInput = document.getElementById("y-input") as HTMLInputElement;
      const line = new Line(getState().stroke, getState().strokeWidth, getState().opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(parseInt(xInput.value), parseInt(yInput.value)), selectedElement: line }));
    } else {
      LineListener.finishDrawing();
    }
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    LineListener.detachListenersFromCanvas();
  }

  static showLengthInput(x: number, y: number): void {
    const box = document.getElementById("length-box") as HTMLElement;
    if (!box) return;
    box.style.display = "inline";
    const sp = getState().startPoint;
    if (!sp) return;
    const c = calculateCenterPoint(sp.x, sp.y, x, y);
    box.style.left = `${c.x + 10}px`;
    box.style.top = `${c.y + 10}px`;
    const len = lineLength(sp.x, sp.y, x, y).toString();
    const input = document.getElementById("length-input") as HTMLInputElement;
    input.value = len;
  }
}
