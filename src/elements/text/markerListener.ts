import { getState } from "../../stateManager";
import { Text } from "./text";
import { BaseMarkerListener } from "../baseMarkerListener";

export class TextMarkerListener extends BaseMarkerListener {

  constructor(marker: SVGCircleElement) {
    super(marker, true);
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const x = parseFloat(parent.getAttribute("x") ?? "0") + dx;
    const y = parseFloat(parent.getAttribute("y") ?? "0") + dy;
    Text.update(parent, x, y);
  }

  protected editElement(_x: number, _y: number, _shiftKey: boolean = false): void {
  }
}
