import { getState } from "../../stateManager";
import { Circle } from "./circle";
import { BaseMarkerListener } from "../baseMarkerListener";

export class CircleMarkerListener extends BaseMarkerListener {

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const cx = parseFloat(parent.getAttribute("cx") ?? "0") + dx;
    const cy = parseFloat(parent.getAttribute("cy") ?? "0") + dy;
    const r = parseFloat(parent.getAttribute("r") ?? "0");
    Circle.update(parent, cx, cy, r);
  }

  protected editElement(x: number, y: number, _shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const cx = parseFloat(parent.getAttribute("cx") ?? "0");
    const cy = parseFloat(parent.getAttribute("cy") ?? "0");
    Circle.update(parent, cx, cy, Math.hypot(cx - x, cy - y));
  }
}
