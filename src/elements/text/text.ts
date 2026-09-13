import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../marker";
import { TextMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";

export class Text {
  private id: string;
  private stroke: string;
  private fontSize: number;
  private opacity: number;

  constructor(stroke: string = "#ffffff", fontSize: number = 14, opacity: number = 1) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.fontSize = fontSize;
    this.opacity = opacity;
  }

  init(): SVGTextElement {
    const el: SVGTextElement = document.createElementNS("http://www.w3.org/2000/svg", "text");
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("fill", this.stroke);
    el.setAttribute("font-size", this.fontSize.toString());
    el.setAttribute("opacity", this.opacity.toString());
    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);
    createMarkers(this.id, MARKER_CONFIGS.text, (markerEl) => {
      new TextMarkerListener(markerEl);
    });
    return el;
  }

  static update(el: SVGElement, x: number, y: number, text: string = ""): SVGElement {
    el.setAttribute("x", x.toString());
    el.setAttribute("y", y.toString());
    if (text) el.textContent = text;
    const cm = document.getElementById("marker_c_" + el.id);
    if (cm) { cm.setAttribute("cx", x.toString()); cm.setAttribute("cy", y.toString()); }
    return el;
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const x = parseFloat(el.getAttribute("x") || "0") + dx;
    const y = parseFloat(el.getAttribute("y") || "0") + dy;
    Text.update(el, x, y);
  }

}

export class TextListener {
  private static handlers: DrawingHandlers = {
    mouseUp: TextListener.canvasMouseUp,
    mouseMove: TextListener.canvasMouseMove,
    keyDown: TextListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(TextListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(TextListener.handlers);
  }

  private static canvasMouseUp(event: MouseEvent): void {
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    if (!getState().isDrawing) {
      const text = new Text(getState().stroke, getState().fontSize, getState().opacity).init();
      setState((s) => ({ ...s, isDrawing: true, startPoint: new Point(svgPt.x, svgPt.y), selectedElement: text }));
      TextListener.showTextInput(svgPt.x, svgPt.y);
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    if (!getState().isDrawing) { BaseElementListener.showPositionBox(event); return; }
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      TextListener.finishDrawing(true);
    } else if (event.key === "Enter" && getState().isDrawing) {
      const textBox = document.getElementById("text-input") as HTMLInputElement;
      if (textBox.value) {
        const { element, startPoint: sp } = requireDrawingState();
        element.textContent = textBox.value;
        Text.update(element, sp.x, sp.y);
      }
      TextListener.finishDrawing();
    }
  }

  static finishDrawing(cancel: boolean = false): void {
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    const textBox = document.getElementById("text-box");
    if (textBox) textBox.style.display = "none";
    TextListener.detachListenersFromCanvas();
  }

  static showTextInput(x: number, y: number): void {
    const box = document.getElementById("text-box") as HTMLElement;
    if (!box) return;
    box.style.display = "inline";
    box.style.left = x + "px";
    box.style.top = y + "px";
    const input = document.getElementById("text-input") as HTMLInputElement;
    input.value = "";
    input.focus();
  }
}
