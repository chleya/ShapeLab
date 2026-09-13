import { Command } from "../stateManager";
import { getElementsGroup, findMarkersForElement, getMarkersGroup } from "../elements/marker";
import { ElementInitializer } from "../elements/elementInitializer";
import { projectPointOnLine } from "../utility";

export class BreakCommand implements Command {
  description = "Break Line";
  private elementId: string;
  private breakPoint: { x: number; y: number };
  private createdElementId: string | null = null;
  private originalAttrs: Record<string, string> = {};
  private createdMarkers: string[] = [];

  constructor(elementId: string, breakPoint: { x: number; y: number }) {
    this.elementId = elementId;
    this.breakPoint = breakPoint;
  }

  execute(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    if (el.tagName.toLowerCase() !== "line") return;

    this.breakLine(el);
  }

  private breakLine(line: SVGElement): void {
    const x1 = parseFloat(line.getAttribute("x1") ?? "0");
    const y1 = parseFloat(line.getAttribute("y1") ?? "0");
    const x2 = parseFloat(line.getAttribute("x2") ?? "0");
    const y2 = parseFloat(line.getAttribute("y2") ?? "0");

    this.originalAttrs = {
      x1: line.getAttribute("x1") ?? "",
      y1: line.getAttribute("y1") ?? "",
      x2: line.getAttribute("x2") ?? "",
      y2: line.getAttribute("y2") ?? "",
    };

    const projected = projectPointOnLine(this.breakPoint.x, this.breakPoint.y, x1, y1, x2, y2);
    const bpX = projected.x;
    const bpY = projected.y;

    line.setAttribute("x2", bpX.toFixed(2));
    line.setAttribute("y2", bpY.toFixed(2));

    const svgNS = "http://www.w3.org/2000/svg";
    const newLine = document.createElementNS(svgNS, "line");

    newLine.setAttribute("x1", bpX.toFixed(2));
    newLine.setAttribute("y1", bpY.toFixed(2));
    newLine.setAttribute("x2", x2.toFixed(2));
    newLine.setAttribute("y2", y2.toFixed(2));

    newLine.setAttribute("stroke", line.getAttribute("stroke") ?? "#ffffff");
    newLine.setAttribute("stroke-width", line.getAttribute("stroke-width") ?? "1");
    newLine.setAttribute("opacity", line.getAttribute("opacity") ?? "1");

    const dashArray = line.getAttribute("stroke-dasharray");
    if (dashArray) newLine.setAttribute("stroke-dasharray", dashArray);
    const lineCap = line.getAttribute("stroke-linecap");
    if (lineCap) newLine.setAttribute("stroke-linecap", lineCap);
    const lineJoin = line.getAttribute("stroke-linejoin");
    if (lineJoin) newLine.setAttribute("stroke-linejoin", lineJoin);
    const fill = line.getAttribute("fill");
    if (fill) newLine.setAttribute("fill", fill);

    newLine.id = `line_break_${Date.now()}`;

    getElementsGroup().appendChild(newLine);
    ElementInitializer.initialize(newLine);

    this.createdElementId = newLine.id;

    this.updateLineMarkers(line);
  }

  private updateLineMarkers(el: SVGElement): void {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");

    const sm = document.getElementById("marker_start_" + el.id);
    const em = document.getElementById("marker_end_" + el.id);
    const cm = document.getElementById("marker_center_" + el.id);

    if (sm) { sm.setAttribute("cx", x1.toString()); sm.setAttribute("cy", y1.toString()); }
    if (em) { em.setAttribute("cx", x2.toString()); em.setAttribute("cy", y2.toString()); }
    if (cm) {
      cm.setAttribute("cx", ((x1 + x2) / 2).toString());
      cm.setAttribute("cy", ((y1 + y2) / 2).toString());
    }
  }

  undo(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (el) {
      Object.entries(this.originalAttrs).forEach(([key, value]) => {
        if (value) el.setAttribute(key, value);
      });
      this.updateLineMarkers(el);
    }

    if (this.createdElementId) {
      const newEl = document.getElementById(this.createdElementId);
      if (newEl) {
        const markers = findMarkersForElement(this.createdElementId);
        markers.forEach((m) => m.remove());
        newEl.remove();
      }
      this.createdElementId = null;
    }
    this.createdMarkers = [];
  }
}
