import { Command } from "../stateManager";
import { lineExtendIntersection } from "../utility";

export class ExtendCommand implements Command {
  description = "Extend Line";
  private elementId: string;
  private boundaryId: string;
  private originalAttrs: Record<string, string> = {};

  constructor(elementId: string, boundaryId: string) {
    this.elementId = elementId;
    this.boundaryId = boundaryId;
  }

  execute(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    const boundary = document.getElementById(this.boundaryId) as unknown as SVGElement;
    if (!el || !boundary) return;

    if (el.tagName.toLowerCase() !== "line" || boundary.tagName.toLowerCase() !== "line") return;

    this.extendLine(el, boundary);
  }

  private extendLine(line: SVGElement, boundary: SVGElement): void {
    const x1 = parseFloat(line.getAttribute("x1") ?? "0");
    const y1 = parseFloat(line.getAttribute("y1") ?? "0");
    const x2 = parseFloat(line.getAttribute("x2") ?? "0");
    const y2 = parseFloat(line.getAttribute("y2") ?? "0");

    const bx1 = parseFloat(boundary.getAttribute("x1") ?? "0");
    const by1 = parseFloat(boundary.getAttribute("y1") ?? "0");
    const bx2 = parseFloat(boundary.getAttribute("x2") ?? "0");
    const by2 = parseFloat(boundary.getAttribute("y2") ?? "0");

    this.originalAttrs = {
      x1: line.getAttribute("x1") ?? "",
      y1: line.getAttribute("y1") ?? "",
      x2: line.getAttribute("x2") ?? "",
      y2: line.getAttribute("y2") ?? "",
    };

    const intersection = lineExtendIntersection(x1, y1, x2, y2, bx1, by1, bx2, by2);
    if (!intersection) return;

    const d1 = Math.hypot(x1 - intersection.x, y1 - intersection.y);
    const d2 = Math.hypot(x2 - intersection.x, y2 - intersection.y);

    if (d1 > d2) {
      line.setAttribute("x2", intersection.x.toFixed(2));
      line.setAttribute("y2", intersection.y.toFixed(2));
    } else {
      line.setAttribute("x1", intersection.x.toFixed(2));
      line.setAttribute("y1", intersection.y.toFixed(2));
    }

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
    if (!el) return;

    Object.entries(this.originalAttrs).forEach(([key, value]) => {
      if (value) el.setAttribute(key, value);
    });

    this.updateLineMarkers(el);
  }

  static findNearestBoundary(lineId: string): string | null {
    const line = document.getElementById(lineId) as unknown as SVGElement;
    if (!line || line.tagName.toLowerCase() !== "line") return null;

    const x1 = parseFloat(line.getAttribute("x1") ?? "0");
    const y1 = parseFloat(line.getAttribute("y1") ?? "0");
    const x2 = parseFloat(line.getAttribute("x2") ?? "0");
    const y2 = parseFloat(line.getAttribute("y2") ?? "0");

    const allLines = document.querySelectorAll("#elements .layer line");
    let bestId: string | null = null;
    let bestDist = Infinity;

    allLines.forEach((boundary) => {
      if (boundary.id === lineId) return;

      const bx1 = parseFloat(boundary.getAttribute("x1") ?? "0");
      const by1 = parseFloat(boundary.getAttribute("y1") ?? "0");
      const bx2 = parseFloat(boundary.getAttribute("x2") ?? "0");
      const by2 = parseFloat(boundary.getAttribute("y2") ?? "0");

      const result = lineExtendIntersection(x1, y1, x2, y2, bx1, by1, bx2, by2);
      if (!result) return;

      const d1 = Math.hypot(x1 - result.x, y1 - result.y);
      const d2 = Math.hypot(x2 - result.x, y2 - result.y);
      const minEndDist = Math.min(d1, d2);

      if (minEndDist < bestDist) {
        bestDist = minEndDist;
        bestId = boundary.id;
      }
    });

    return bestId;
  }
}
