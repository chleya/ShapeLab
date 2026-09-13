import { getState } from "../../stateManager";
import { Rectangle } from "./rectangle";
import { BaseMarkerListener } from "../baseMarkerListener";
import { getMarkerPrefixFromId } from "../marker";

export class RectMarkerListener extends BaseMarkerListener {
  private markerPos: string;

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    super(marker, isCenter);
    this.markerPos = getMarkerPrefixFromId(marker.id);
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const x = parseFloat(parent.getAttribute("x") ?? "0");
    const y = parseFloat(parent.getAttribute("y") ?? "0");
    const w = parseFloat(parent.getAttribute("width") ?? "0");
    const h = parseFloat(parent.getAttribute("height") ?? "0");
    Rectangle.update(parent, x + dx, y + dy, x + w + dx, y + h + dy);
  }

  protected editElement(x: number, y: number, shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const px = parseFloat(parent.getAttribute("x") ?? "0");
    const py = parseFloat(parent.getAttribute("y") ?? "0");
    const w = parseFloat(parent.getAttribute("width") ?? "0");
    const h = parseFloat(parent.getAttribute("height") ?? "0");
    const right = px + w;
    const bottom = py + h;

    if (shiftKey && w > 0 && h > 0) {
      switch (this.markerPos) {
        case "tl": {
          const newW = right - x;
          const newH = bottom - y;
          const scale = Math.min(newW / w, newH / h);
          const finalW = w * scale;
          const finalH = h * scale;
          Rectangle.update(parent, right - finalW, bottom - finalH, right, bottom);
          break;
        }
        case "tr": {
          const newW = x - px;
          const newH = bottom - y;
          const scale = Math.min(newW / w, newH / h);
          const finalW = w * scale;
          const finalH = h * scale;
          Rectangle.update(parent, px, bottom - finalH, px + finalW, bottom);
          break;
        }
        case "br": {
          const newW = x - px;
          const newH = y - py;
          const scale = Math.min(newW / w, newH / h);
          const finalW = w * scale;
          const finalH = h * scale;
          Rectangle.update(parent, px, py, px + finalW, py + finalH);
          break;
        }
        case "bl": {
          const newW = right - x;
          const newH = y - py;
          const scale = Math.min(newW / w, newH / h);
          const finalW = w * scale;
          const finalH = h * scale;
          Rectangle.update(parent, right - finalW, py, right, py + finalH);
          break;
        }
        default:
          Rectangle.update(parent, px, py, x, y);
      }
    } else {
      switch (this.markerPos) {
        case "tl": Rectangle.update(parent, x, y, right, bottom); break;
        case "tr": Rectangle.update(parent, px, y, x, bottom); break;
        case "br": Rectangle.update(parent, px, py, x, y); break;
        case "bl": Rectangle.update(parent, x, py, right, y); break;
        default: Rectangle.update(parent, px, py, x, y);
      }
    }
  }
}
