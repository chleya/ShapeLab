import { pushCommand } from "../stateManager";
import { ModifyCommand } from "../commands/ModifyCommand";
import { Canvas } from "../canvas";
import { SelectionManager } from "./selectionManager";
import { getElementCenter, GEO_ATTRS } from "../utility";

type MirrorStep = "idle" | "selectFirstPoint" | "selectSecondPoint";

export class MirrorTool {
  private static step: MirrorStep = "idle";
  private static firstPoint: { x: number; y: number } | null = null;
  private static mirrorPreview: SVGElement[] = [];
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (MirrorTool.step !== "idle") {
      MirrorTool.stop();
      return;
    }

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) {
      MirrorTool.updateStatus("请先选择要镜像的元素");
      return;
    }

    MirrorTool.step = "selectFirstPoint";
    MirrorTool.firstPoint = null;

    MirrorTool.clickHandler = MirrorTool.handleClick;
    MirrorTool.moveHandler = MirrorTool.handleMouseMove;
    MirrorTool.keyHandler = MirrorTool.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", MirrorTool.clickHandler);
    canvas.addEventListener("mousemove", MirrorTool.moveHandler);
    window.addEventListener("keydown", MirrorTool.keyHandler);

    MirrorTool.updateStatus("点击选择镜像轴第一点");
  }

  static stop(): void {
    MirrorTool.step = "idle";
    MirrorTool.firstPoint = null;
    MirrorTool.clearPreview();

    if (MirrorTool.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", MirrorTool.clickHandler);
    }
    if (MirrorTool.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", MirrorTool.moveHandler);
    }
    if (MirrorTool.keyHandler) {
      window.removeEventListener("keydown", MirrorTool.keyHandler);
    }

    MirrorTool.clickHandler = null;
    MirrorTool.moveHandler = null;
    MirrorTool.keyHandler = null;

    MirrorTool.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return MirrorTool.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    if (MirrorTool.step === "selectFirstPoint") {
      MirrorTool.firstPoint = { x: svgPoint.x, y: svgPoint.y };
      MirrorTool.step = "selectSecondPoint";
      MirrorTool.updateStatus("点击选择镜像轴第二点（Escape取消）");
    } else if (MirrorTool.step === "selectSecondPoint") {
      if (!MirrorTool.firstPoint) return;

      const selected = SelectionManager.getSelectedElements();
      selected.forEach((el) => {
        const oldState = ModifyCommand.captureState(el);
        const oldMarkerState = ModifyCommand.captureMarkerState(el);

        MirrorTool.mirrorElement(el, MirrorTool.firstPoint!, svgPoint);

        const cmd = new ModifyCommand(el, oldState, ModifyCommand.captureState(el));
        cmd.setOldMarkerState(oldMarkerState);
        cmd.captureNewMarkerState();
        pushCommand(cmd);
      });

      MirrorTool.stop();
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    MirrorTool.clearPreview();

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    if (MirrorTool.step === "selectFirstPoint") {
      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot.setAttribute("cx", svgPoint.x.toFixed(2));
      dot.setAttribute("cy", svgPoint.y.toFixed(2));
      dot.setAttribute("r", "3");
      dot.setAttribute("fill", "#a371f7");
      dot.setAttribute("pointer-events", "none");
      dot.id = "mirror-preview-dot";
      const markersGroup = document.getElementById("markers");
      if (markersGroup) markersGroup.appendChild(dot);
      MirrorTool.mirrorPreview.push(dot);
    } else if (MirrorTool.step === "selectSecondPoint" && MirrorTool.firstPoint) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", MirrorTool.firstPoint.x.toFixed(2));
      line.setAttribute("y1", MirrorTool.firstPoint.y.toFixed(2));
      line.setAttribute("x2", svgPoint.x.toFixed(2));
      line.setAttribute("y2", svgPoint.y.toFixed(2));
      line.setAttribute("stroke", "#a371f7");
      line.setAttribute("stroke-width", "1.5");
      line.setAttribute("stroke-dasharray", "8,4");
      line.setAttribute("pointer-events", "none");
      line.id = "mirror-preview-line";
      const markersGroup = document.getElementById("markers");
      if (markersGroup) markersGroup.appendChild(line);
      MirrorTool.mirrorPreview.push(line);

      const dot1 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot1.setAttribute("cx", MirrorTool.firstPoint.x.toFixed(2));
      dot1.setAttribute("cy", MirrorTool.firstPoint.y.toFixed(2));
      dot1.setAttribute("r", "4");
      dot1.setAttribute("fill", "#a371f7");
      dot1.setAttribute("pointer-events", "none");
      dot1.id = "mirror-preview-p1";
      if (markersGroup) markersGroup.appendChild(dot1);
      MirrorTool.mirrorPreview.push(dot1);

      const dot2 = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dot2.setAttribute("cx", svgPoint.x.toFixed(2));
      dot2.setAttribute("cy", svgPoint.y.toFixed(2));
      dot2.setAttribute("r", "4");
      dot2.setAttribute("fill", "#a371f7");
      dot2.setAttribute("pointer-events", "none");
      dot2.id = "mirror-preview-p2";
      if (markersGroup) markersGroup.appendChild(dot2);
      MirrorTool.mirrorPreview.push(dot2);
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      MirrorTool.stop();
    }
  }

  private static mirrorElement(el: SVGElement, p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    const tag = el.tagName.toLowerCase();
    const geoAttrs = GEO_ATTRS[tag];

    if (!geoAttrs) return;

    if (tag === "polyline" || tag === "polygon") {
      MirrorTool.mirrorPoints(el, p1, p2);
      MirrorTool.updateElementMarkers(el, p1, p2);
      return;
    }

    if (tag === "path") {
      MirrorTool.mirrorPathD(el, p1, p2);
      MirrorTool.updateElementMarkers(el, p1, p2);
      return;
    }

    const numericXAttrs = ["x1", "x2", "x", "cx"];
    const numericYAttrs = ["y1", "y2", "y", "cy"];

    geoAttrs.forEach((attr) => {
      const val = parseFloat(el.getAttribute(attr) ?? "0");
      if (numericXAttrs.includes(attr) || numericYAttrs.includes(attr)) {
        const isX = numericXAttrs.includes(attr);
        const mirrored = MirrorTool.mirrorCoordinate(val, isX, p1, p2);
        el.setAttribute(attr, mirrored.toFixed(2));
      } else if (attr === "width" || attr === "height" || attr === "r" || attr === "rx" || attr === "ry") {
        // Dimensions don't change in mirror
      }
    });

    MirrorTool.updateElementMarkers(el, p1, p2);
  }

  private static mirrorCoordinate(val: number, isX: boolean, p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-10) return val;

    const otherVal = isX ? 0 : 0;
    const t = isX
      ? ((val - p1.x) * dx + (otherVal) * dy) / lenSq
      : ((otherVal) * dx + (val - p1.y) * dy) / lenSq;

    const projX = p1.x + t * dx;
    const projY = p1.y + t * dy;

    const fullVal = isX ? val : val;
    const fullOther = isX ? 0 : val;
    const perpX = fullVal - projX;
    const perpY = fullOther - projY;

    const mirroredX = projX - perpX;
    const mirroredY = projY - perpY;

    return isX ? mirroredX : mirroredY;
  }

  private static mirrorPoint(x: number, y: number, p1: { x: number; y: number }, p2: { x: number; y: number }): { x: number; y: number } {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-10) return { x, y };

    const t = ((x - p1.x) * dx + (y - p1.y) * dy) / lenSq;
    const projX = p1.x + t * dx;
    const projY = p1.y + t * dy;

    return {
      x: 2 * projX - x,
      y: 2 * projY - y,
    };
  }

  private static mirrorPoints(el: SVGElement, p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    const pointsStr = el.getAttribute("points") ?? "";
    const pointPairs = pointsStr.trim().split(/\s+/);
    const newPoints: string[] = [];

    pointPairs.forEach((pair) => {
      const [px, py] = pair.split(",").map(Number);
      const mirrored = MirrorTool.mirrorPoint(px, py, p1, p2);
      newPoints.push(`${mirrored.x.toFixed(2)},${mirrored.y.toFixed(2)}`);
    });

    el.setAttribute("points", newPoints.join(" "));
  }

  private static mirrorPathD(el: SVGElement, p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    const d = el.getAttribute("d") ?? "";
    const commands = d.match(/[MmLlHhVvAaCcSsQqTtZz][^MmLlHhVvAaCcSsQqTtZz]*/g);
    if (!commands) return;

    let newPath = "";
    commands.forEach((cmd) => {
      const type = cmd[0];
      const nums = cmd.slice(1).trim().match(/[-+]?[\d.e+-]+/g)?.map(Number) || [];

      switch (type) {
        case "M":
        case "L": {
          if (nums.length >= 2) {
            const mirrored = MirrorTool.mirrorPoint(nums[0], nums[1], p1, p2);
            nums[0] = mirrored.x;
            nums[1] = mirrored.y;
          }
          break;
        }
        case "A": {
          if (nums.length >= 7) {
            const mirrored = MirrorTool.mirrorPoint(nums[5], nums[6], p1, p2);
            nums[5] = mirrored.x;
            nums[6] = mirrored.y;
          }
          break;
        }
      }

      newPath += type + nums.map((n) => n.toFixed(2)).join(" ") + " ";
    });

    el.setAttribute("d", newPath.trim());
  }

  private static updateElementMarkers(el: SVGElement, p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    const markers = document.querySelectorAll(`[id^="marker_"][id$="_${el.id}"]`);
    markers.forEach((marker) => {
      const mx = parseFloat(marker.getAttribute("cx") ?? "0");
      const my = parseFloat(marker.getAttribute("cy") ?? "0");
      const mirrored = MirrorTool.mirrorPoint(mx, my, p1, p2);
      marker.setAttribute("cx", mirrored.x.toFixed(2));
      marker.setAttribute("cy", mirrored.y.toFixed(2));
    });
  }

  private static clearPreview(): void {
    MirrorTool.mirrorPreview.forEach((el) => el.remove());
    MirrorTool.mirrorPreview = [];
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
