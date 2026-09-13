import { SnapResult } from "./utility";

export class SnapIndicator {
  private static indicator: SVGElement | null = null;
  private static crosshair1: SVGLineElement | null = null;
  private static crosshair2: SVGLineElement | null = null;

  static show(snapPoint: SnapResult): void {
    const markers = document.getElementById("markers");
    if (!markers) return;

    SnapIndicator.hide();

    if (snapPoint.type === "endpoint" || snapPoint.type === "center") {
      SnapIndicator.indicator = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      SnapIndicator.indicator.setAttribute("cx", snapPoint.x.toString());
      SnapIndicator.indicator.setAttribute("cy", snapPoint.y.toString());
      SnapIndicator.indicator.setAttribute("r", "6");
      SnapIndicator.indicator.setAttribute("fill", "none");
      SnapIndicator.indicator.setAttribute("stroke", "#3fb950");
      SnapIndicator.indicator.setAttribute("stroke-width", "2");
      SnapIndicator.indicator.setAttribute("pointer-events", "none");
      markers.appendChild(SnapIndicator.indicator);
    } else if (snapPoint.type === "midpoint") {
      SnapIndicator.indicator = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
      SnapIndicator.indicator.setAttribute("points", SnapIndicator.trianglePoints(snapPoint.x, snapPoint.y, 6));
      SnapIndicator.indicator.setAttribute("fill", "none");
      SnapIndicator.indicator.setAttribute("stroke", "#3fb950");
      SnapIndicator.indicator.setAttribute("stroke-width", "2");
      SnapIndicator.indicator.setAttribute("pointer-events", "none");
      markers.appendChild(SnapIndicator.indicator);
    } else if (snapPoint.type === "grid") {
      SnapIndicator.crosshair1 = document.createElementNS("http://www.w3.org/2000/svg", "line");
      SnapIndicator.crosshair1.setAttribute("x1", (snapPoint.x - 4).toString());
      SnapIndicator.crosshair1.setAttribute("y1", snapPoint.y.toString());
      SnapIndicator.crosshair1.setAttribute("x2", (snapPoint.x + 4).toString());
      SnapIndicator.crosshair1.setAttribute("y2", snapPoint.y.toString());
      SnapIndicator.crosshair1.setAttribute("stroke", "#8b949e");
      SnapIndicator.crosshair1.setAttribute("stroke-width", "1");
      SnapIndicator.crosshair1.setAttribute("pointer-events", "none");
      markers.appendChild(SnapIndicator.crosshair1);

      SnapIndicator.crosshair2 = document.createElementNS("http://www.w3.org/2000/svg", "line");
      SnapIndicator.crosshair2.setAttribute("x1", snapPoint.x.toString());
      SnapIndicator.crosshair2.setAttribute("y1", (snapPoint.y - 4).toString());
      SnapIndicator.crosshair2.setAttribute("x2", snapPoint.x.toString());
      SnapIndicator.crosshair2.setAttribute("y2", (snapPoint.y + 4).toString());
      SnapIndicator.crosshair2.setAttribute("stroke", "#8b949e");
      SnapIndicator.crosshair2.setAttribute("stroke-width", "1");
      SnapIndicator.crosshair2.setAttribute("pointer-events", "none");
      markers.appendChild(SnapIndicator.crosshair2);
    }
  }

  static hide(): void {
    if (SnapIndicator.indicator && SnapIndicator.indicator.parentElement) {
      SnapIndicator.indicator.parentElement.removeChild(SnapIndicator.indicator);
    }
    SnapIndicator.indicator = null;
    if (SnapIndicator.crosshair1 && SnapIndicator.crosshair1.parentElement) {
      SnapIndicator.crosshair1.parentElement.removeChild(SnapIndicator.crosshair1);
    }
    SnapIndicator.crosshair1 = null;
    if (SnapIndicator.crosshair2 && SnapIndicator.crosshair2.parentElement) {
      SnapIndicator.crosshair2.parentElement.removeChild(SnapIndicator.crosshair2);
    }
    SnapIndicator.crosshair2 = null;
  }

  private static trianglePoints(cx: number, cy: number, size: number): string {
    const h = size * Math.sqrt(3) / 2;
    const p1 = `${cx},${cy - h * 2 / 3}`;
    const p2 = `${cx - size / 2},${cy + h / 3}`;
    const p3 = `${cx + size / 2},${cy + h / 3}`;
    return `${p1} ${p2} ${p3}`;
  }
}
