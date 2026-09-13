import { getState, executeCommand } from "../stateManager";
import { Canvas } from "../canvas";
import { UnitManager } from "./unitManager";
import { calculateEndpoint } from "../utility";
import { Line } from "../elements/line/line";
import { Rectangle } from "../elements/rectangle/rectangle";
import { Circle } from "../elements/circle/circle";
import { Ellipse } from "../elements/ellipse/ellipse";
import { Arc } from "../elements/arc/arc";
import { Polyline } from "../elements/polyline/polyline";
import { Polygon } from "../elements/polygon/polygon";
import { DrawCommand } from "../commands";
import { SnapIndicator } from "../snapIndicator";
import { setState, AppState } from "../stateManager";
import { DrawPreview } from "./drawPreview";

type LengthInputMode = "idle" | "active";

export class DrawingLengthInput {
  private static mode: LengthInputMode = "idle";
  private static inputStr = "";
  private static tooltip: HTMLDivElement | null = null;

  static isActive(): boolean {
    return DrawingLengthInput.mode === "active";
  }

  static handleKey(event: KeyboardEvent): boolean {
    if (!getState().isDrawing) return false;

    if (DrawingLengthInput.mode === "idle") {
      if (/^[0-9.]$/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
        DrawingLengthInput.mode = "active";
        DrawingLengthInput.inputStr = event.key;
        DrawingLengthInput.showTooltip();
        event.preventDefault();
        return true;
      }
      return false;
    }

    if (event.key === "Escape") {
      DrawingLengthInput.cancelInput();
      event.preventDefault();
      return true;
    }

    if (event.key === "Enter") {
      DrawingLengthInput.applyLength();
      event.preventDefault();
      return true;
    }

    if (event.key === "Backspace") {
      DrawingLengthInput.inputStr = DrawingLengthInput.inputStr.slice(0, -1);
      if (DrawingLengthInput.inputStr === "") {
        DrawingLengthInput.cancelInput();
      } else {
        DrawingLengthInput.updateTooltip();
      }
      event.preventDefault();
      return true;
    }

    if (/^[0-9.]$/.test(event.key)) {
      DrawingLengthInput.inputStr += event.key;
      DrawingLengthInput.updateTooltip();
      event.preventDefault();
      return true;
    }

    return true;
  }

  static applyLength(): void {
    if (DrawingLengthInput.inputStr === "") {
      DrawingLengthInput.cancelInput();
      return;
    }

    const value = parseFloat(DrawingLengthInput.inputStr);
    if (isNaN(value) || value <= 0) {
      DrawingLengthInput.cancelInput();
      return;
    }

    const pxValue = UnitManager.unitToPx(value);

    const state = getState();
    if (!state.isDrawing || !state.startPoint || !state.selectedElement) {
      DrawingLengthInput.cancelInput();
      return;
    }

    const sp = state.startPoint;
    const mp = state.mousePosition ?? sp;
    const element = state.selectedElement;
    const tag = element.tagName.toLowerCase();

    if (tag === "line") {
      let ep = calculateEndpoint(sp.x, sp.y, pxValue, mp.x, mp.y);
      if (state.ortho) {
        if (Math.abs(mp.x - sp.x) < Math.abs(mp.y - sp.y)) {
          ep = { x: sp.x, y: ep.y };
        } else {
          ep = { x: ep.x, y: sp.y };
        }
      }
      Line.update(element, sp.x, sp.y, ep.x, ep.y);
    } else if (tag === "rect") {
      const dx = mp.x - sp.x;
      const dy = mp.y - sp.y;
      const currentLen = Math.hypot(dx, dy);
      if (currentLen > 0) {
        const scale = pxValue / currentLen;
        const newDx = dx * scale;
        const newDy = dy * scale;
        const finalX = sp.x + newDx;
        const finalY = sp.y + newDy;
        Rectangle.update(element, sp.x, sp.y, finalX, finalY);
      } else {
        Rectangle.update(element, sp.x, sp.y, sp.x + pxValue, sp.y + pxValue);
      }
    } else if (tag === "circle") {
      Circle.update(element, sp.x, sp.y, pxValue);
    } else if (tag === "ellipse") {
      const dx = mp.x - sp.x;
      const dy = mp.y - sp.y;
      const currentLen = Math.hypot(dx, dy);
      if (currentLen > 0) {
        const scale = pxValue / currentLen;
        const newDx = dx * scale;
        const newDy = dy * scale;
        const finalX = sp.x + newDx;
        const finalY = sp.y + newDy;
        Ellipse.update(element, sp.x, sp.y, finalX, finalY);
      } else {
        Ellipse.update(element, sp.x, sp.y, sp.x + pxValue, sp.y + pxValue);
      }
    } else if (tag === "path") {
      const sec = state.secondPoint;
      if (!sec) {
        let ep = calculateEndpoint(sp.x, sp.y, pxValue, mp.x, mp.y);
        Arc.update(element, sp.x, sp.y, ep.x, ep.y);
      } else {
        const dx = mp.x - sec.x;
        const dy = mp.y - sec.y;
        const currentLen = Math.hypot(dx, dy);
        if (currentLen > 0) {
          const scale = pxValue / currentLen;
          const finalX = sec.x + dx * scale;
          const finalY = sec.y + dy * scale;
          Arc.update(element, sp.x, sp.y, sec.x, sec.y, finalX, finalY);
        }
      }
    } else if (tag === "polyline") {
      const points = Polyline.getPointsFromElement(element);
      if (points.length >= 1) {
        const lastFixed = points.length >= 2 ? points[points.length - 2] : sp;
        const ep = calculateEndpoint(lastFixed.x, lastFixed.y, pxValue, mp.x, mp.y);
        points[points.length - 1] = { x: ep.x, y: ep.y };
        const pointsStr = points.map(p => `${p.x},${p.y}`).join(" ");
        element.setAttribute("points", pointsStr);
        Polyline.updateMarkers(element, points);
      }
    } else if (tag === "polygon") {
      const points = Polygon.getPointsFromElement(element);
      if (points.length >= 1) {
        const lastFixed = points.length >= 2 ? points[points.length - 2] : sp;
        const ep = calculateEndpoint(lastFixed.x, lastFixed.y, pxValue, mp.x, mp.y);
        points[points.length - 1] = { x: ep.x, y: ep.y };
        const pointsStr = points.map(p => `${p.x},${p.y}`).join(" ");
        element.setAttribute("points", pointsStr);
        Polygon.updateMarkers(element, points);
      }
    }

    DrawingLengthInput.cancelInput();

    const finishTags = ["line", "rect", "circle", "ellipse"];
    if (finishTags.includes(tag)) {
      DrawingLengthInput.finishCurrentDrawing();
    }
  }

  private static finishCurrentDrawing(): void {
    const state = getState();
    const el = state.selectedElement;
    if (el) {
      executeCommand(new DrawCommand(el));
    }
    SnapIndicator.hide();
    DrawPreview.hide();
    const posBox = document.getElementById("position-box");
    if (posBox) posBox.style.display = "none";
    const lenBox = document.getElementById("length-box");
    if (lenBox) lenBox.style.display = "none";
    setState((s: AppState) => ({ ...s, selectedElement: null, startPoint: null, secondPoint: null, isDrawing: false }));
  }

  static cancelInput(): void {
    DrawingLengthInput.mode = "idle";
    DrawingLengthInput.inputStr = "";
    DrawingLengthInput.hideTooltip();
  }

  static reset(): void {
    DrawingLengthInput.mode = "idle";
    DrawingLengthInput.inputStr = "";
    DrawingLengthInput.hideTooltip();
  }

  private static showTooltip(): void {
    DrawingLengthInput.ensureTooltip();
    if (!DrawingLengthInput.tooltip) return;
    DrawingLengthInput.tooltip.style.display = "block";
    DrawingLengthInput.updateTooltip();
  }

  private static updateTooltip(): void {
    if (!DrawingLengthInput.tooltip) return;
    const unitLabel = UnitManager.getUnitShortLabel();
    DrawingLengthInput.tooltip.textContent = DrawingLengthInput.inputStr + " " + unitLabel;
    DrawingLengthInput.positionTooltip();
  }

  private static positionTooltip(): void {
    if (!DrawingLengthInput.tooltip) return;
    const state = getState();
    if (!state.mousePosition) return;

    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const svgPt = state.mousePosition;

    const screenX = svgPt.x * (rect.width / parseFloat(canvas.getAttribute("viewBox")?.split(" ")[2] ?? "1"));
    const screenY = svgPt.y * (rect.height / parseFloat(canvas.getAttribute("viewBox")?.split(" ")[3] ?? "1"));

    DrawingLengthInput.tooltip.style.left = `${screenX + 20}px`;
    DrawingLengthInput.tooltip.style.top = `${screenY - 30}px`;
  }

  private static hideTooltip(): void {
    if (DrawingLengthInput.tooltip) {
      DrawingLengthInput.tooltip.style.display = "none";
    }
  }

  private static ensureTooltip(): void {
    if (DrawingLengthInput.tooltip) return;

    const container = document.getElementById("canvas-container");
    if (!container) return;

    const div = document.createElement("div");
    div.id = "drawing-length-tooltip";
    div.style.cssText = "display:none;position:absolute;background:rgba(22,27,34,0.95);border:1px solid #58a6ff;border-radius:4px;padding:4px 8px;color:#58a6ff;font-size:13px;font-family:monospace;z-index:100;pointer-events:none;white-space:nowrap;";

    container.appendChild(div);
    DrawingLengthInput.tooltip = div;
  }
}
