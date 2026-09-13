import { getState, setState } from "../../stateManager";
import { Point } from "../point";
import { Line } from "./line";
import { BaseMarkerListener } from "../baseMarkerListener";
import { getMarkerPrefixFromId } from "../marker";

export class LineMarkerListener extends BaseMarkerListener {
  private markerType: string;

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    super(marker, isCenter);
    this.markerType = getMarkerPrefixFromId(marker.id);
  }

  protected onMouseDownInit(parent: SVGElement): void {
    if (this.isCenter || this.markerType === "center") return;
    const x1 = parseFloat(parent.getAttribute("x1") ?? "0");
    const y1 = parseFloat(parent.getAttribute("y1") ?? "0");
    const x2 = parseFloat(parent.getAttribute("x2") ?? "0");
    const y2 = parseFloat(parent.getAttribute("y2") ?? "0");
    const cx = parseFloat(this.marker.getAttribute("cx") ?? "0");
    const cy = parseFloat(this.marker.getAttribute("cy") ?? "0");
    if (cx === x1 && cy === y1) {
      setState((s) => ({ ...s, startPoint: new Point(x2, y2) }));
    } else {
      setState((s) => ({ ...s, startPoint: new Point(x1, y1) }));
    }
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const x1 = parseFloat(parent.getAttribute("x1") ?? "0") + dx;
    const y1 = parseFloat(parent.getAttribute("y1") ?? "0") + dy;
    const x2 = parseFloat(parent.getAttribute("x2") ?? "0") + dx;
    const y2 = parseFloat(parent.getAttribute("y2") ?? "0") + dy;
    Line.update(parent, x1, y1, x2, y2);
  }

  protected editElement(x: number, y: number, _shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const sp = getState().startPoint;
    if (sp) {
      Line.update(parent, sp.x, sp.y, x, y);
    }
  }
}
