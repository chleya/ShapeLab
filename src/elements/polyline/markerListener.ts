import { getState } from "../../stateManager";
import { Polyline } from "./polyline";
import { BaseMarkerListener } from "../baseMarkerListener";
import { getMarkerPrefixFromId } from "../marker";

export class PolylineMarkerListener extends BaseMarkerListener {
  private markerPos: string;
  private pointIndex: number = -1;

  constructor(marker: SVGCircleElement, isCenter: boolean = false) {
    super(marker, isCenter);
    this.markerPos = getMarkerPrefixFromId(marker.id);
    if (this.markerPos.startsWith("p")) {
      this.pointIndex = parseInt(this.markerPos.slice(1));
    }
  }

  protected moveElement(dx: number, dy: number): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    Polyline.move(parent, dx, dy);
  }

  protected editElement(x: number, y: number, _shiftKey: boolean = false): void {
    const parent = getState().selectedElement;
    if (!parent) return;
    if (this.pointIndex >= 0) {
      // 是点marker，更新对应点位置
      Polyline.updatePoint(parent, this.pointIndex, x, y);
    }
  }
}