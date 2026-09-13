import { getState } from "../../stateManager";
import { Arc } from "./arc";
import { BaseMarkerListener } from "../baseMarkerListener";
import { getMarkerPrefixFromId } from "../marker";

export class ArcMarkerListener extends BaseMarkerListener {
  private markerType: string;

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    super(marker, isCenter);
    this.markerType = getMarkerPrefixFromId(marker.id);
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const p1m = document.getElementById("marker_p1_" + parent.id);
    const p2m = document.getElementById("marker_p2_" + parent.id);
    const p3m = document.getElementById("marker_p3_" + parent.id);
    if (p1m && p2m && p3m) {
      const x1 = parseFloat(p1m.getAttribute("cx") ?? "0") + dx;
      const y1 = parseFloat(p1m.getAttribute("cy") ?? "0") + dy;
      const x2 = parseFloat(p2m.getAttribute("cx") ?? "0") + dx;
      const y2 = parseFloat(p2m.getAttribute("cy") ?? "0") + dy;
      const x3 = parseFloat(p3m.getAttribute("cx") ?? "0") + dx;
      const y3 = parseFloat(p3m.getAttribute("cy") ?? "0") + dy;
      Arc.update(parent, x1, y1, x2, y2, x3, y3);
    }
  }

  protected editElement(x: number, y: number, _shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const p1m = document.getElementById("marker_p1_" + parent.id);
    const p2m = document.getElementById("marker_p2_" + parent.id);
    const p3m = document.getElementById("marker_p3_" + parent.id);
    if (!p1m || !p2m || !p3m) return;

    const x1 = parseFloat(p1m.getAttribute("cx") ?? "0");
    const y1 = parseFloat(p1m.getAttribute("cy") ?? "0");
    const x2 = parseFloat(p2m.getAttribute("cx") ?? "0");
    const y2 = parseFloat(p2m.getAttribute("cy") ?? "0");
    const x3 = parseFloat(p3m.getAttribute("cx") ?? "0");
    const y3 = parseFloat(p3m.getAttribute("cy") ?? "0");

    if (this.markerType === "p1") {
      Arc.update(parent, x, y, x2, y2, x3, y3);
    } else if (this.markerType === "p2") {
      Arc.update(parent, x1, y1, x, y, x3, y3);
    } else if (this.markerType === "p3") {
      Arc.update(parent, x1, y1, x2, y2, x, y);
    }
  }
}
