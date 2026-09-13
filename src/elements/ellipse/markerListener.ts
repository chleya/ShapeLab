import { getState } from "../../stateManager";
import { Ellipse } from "./ellipse";
import { BaseMarkerListener } from "../baseMarkerListener";
import { getMarkerPrefixFromId } from "../marker";

export class EllipseMarkerListener extends BaseMarkerListener {
  private markerPos: string;

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    super(marker, isCenter);
    this.markerPos = getMarkerPrefixFromId(marker.id);
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const cx = parseFloat(parent.getAttribute("cx") ?? "0") + dx;
    const cy = parseFloat(parent.getAttribute("cy") ?? "0") + dy;
    const rx = parseFloat(parent.getAttribute("rx") ?? "0");
    const ry = parseFloat(parent.getAttribute("ry") ?? "0");
    Ellipse.updateFromCenterRxRy(parent, cx, cy, rx, ry);
  }

  protected editElement(x: number, y: number, shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    const cx = parseFloat(parent.getAttribute("cx") ?? "0");
    const cy = parseFloat(parent.getAttribute("cy") ?? "0");
    const rx = parseFloat(parent.getAttribute("rx") ?? "0");
    const ry = parseFloat(parent.getAttribute("ry") ?? "0");
    const x1 = cx - rx;
    const y1 = cy - ry;
    const x2 = cx + rx;
    const y2 = cy + ry;

    if (shiftKey && rx > 0 && ry > 0) {
      switch (this.markerPos) {
        case "tl": {
          const newRx = (x2 - x) / 2;
          const newRy = (y2 - y) / 2;
          const scale = Math.min(newRx / rx, newRy / ry);
          const finalRx = rx * scale;
          const finalRy = ry * scale;
          Ellipse.update(parent, x2 - finalRx * 2, y2 - finalRy * 2, x2, y2);
          break;
        }
        case "tr": {
          const newRx = (x - x1) / 2;
          const newRy = (y2 - y) / 2;
          const scale = Math.min(newRx / rx, newRy / ry);
          const finalRx = rx * scale;
          const finalRy = ry * scale;
          Ellipse.update(parent, x1, y2 - finalRy * 2, x1 + finalRx * 2, y2);
          break;
        }
        case "br": {
          const newRx = (x - x1) / 2;
          const newRy = (y - y1) / 2;
          const scale = Math.min(newRx / rx, newRy / ry);
          const finalRx = rx * scale;
          const finalRy = ry * scale;
          Ellipse.update(parent, x1, y1, x1 + finalRx * 2, y1 + finalRy * 2);
          break;
        }
        case "bl": {
          const newRx = (x2 - x) / 2;
          const newRy = (y - y1) / 2;
          const scale = Math.min(newRx / rx, newRy / ry);
          const finalRx = rx * scale;
          const finalRy = ry * scale;
          Ellipse.update(parent, x2 - finalRx * 2, y1, x2, y1 + finalRy * 2);
          break;
        }
        default:
          Ellipse.update(parent, x1, y1, x, y);
      }
    } else {
      switch (this.markerPos) {
        case "tl": Ellipse.update(parent, x, y, x2, y2); break;
        case "tr": Ellipse.update(parent, x1, y, x, y2); break;
        case "br": Ellipse.update(parent, x1, y1, x, y); break;
        case "bl": Ellipse.update(parent, x, y1, x2, y); break;
        default: Ellipse.update(parent, x1, y1, x, y);
      }
    }
  }
}
