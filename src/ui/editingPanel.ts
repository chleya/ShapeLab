import { setState, getState, pushCommand, subscribe, unsubscribe } from "../stateManager";
import { Canvas } from "../canvas";
import { DeleteCommand, MultiDeleteCommand } from "../commands";
import { ModifyCommand } from "../commands/ModifyCommand";
import { SelectionManager } from "./selectionManager";
import { MOVE_DISPATCH } from "./selectTool";
import { getElementCenter } from "../utility";
import { UnitManager } from "./unitManager";

export class EditingPanel {
  private beforeStates: Map<string, string> = new Map();
  private stateCallback: (state: ReturnType<typeof getState>) => void;
  private syncing: boolean = false;

  constructor() {
    this.attachListeners();
    this.stateCallback = (state) => this.onStateChange(state);
    subscribe(this.stateCallback);
  }

  destroy(): void {
    unsubscribe(this.stateCallback);
  }

  private onStateChange(state: ReturnType<typeof getState>): void {
    if (state.selectedElement) {
      this.syncing = true;
      EditingPanel.syncFromElement(state.selectedElement);
      this.syncing = false;
    }
  }

  static syncFromElement(el: SVGElement): void {
    const strokeColor = document.getElementById("stroke-color") as HTMLInputElement;
    const strokeWidth = document.getElementById("stroke-width") as HTMLInputElement;
    const strokeDasharray = document.getElementById("stroke-dasharray") as HTMLSelectElement;
    const strokeLinecap = document.getElementById("stroke-linecap") as HTMLSelectElement;
    const strokeLinejoin = document.getElementById("stroke-linejoin") as HTMLSelectElement;
    const fillColor = document.getElementById("fill-color") as HTMLInputElement;
    const opacity = document.getElementById("opacity") as HTMLInputElement;
    const fontSize = document.getElementById("font-size") as HTMLInputElement;
    const geoInfo = document.getElementById("geo-info");

    if (strokeColor) strokeColor.value = el.getAttribute("data-original-stroke") || el.getAttribute("stroke") || "#ffffff";
    if (strokeWidth) strokeWidth.value = el.getAttribute("stroke-width") || "1";
    if (strokeDasharray) strokeDasharray.value = el.getAttribute("stroke-dasharray") || "";
    if (strokeLinecap) strokeLinecap.value = el.getAttribute("stroke-linecap") || "butt";
    if (strokeLinejoin) strokeLinejoin.value = el.getAttribute("stroke-linejoin") || "miter";
    if (fillColor) fillColor.value = el.getAttribute("fill") || "#000000";
    if (opacity) opacity.value = el.getAttribute("opacity") || "1";
    if (fontSize) fontSize.value = el.getAttribute("font-size") || "14";

    const xInput = document.getElementById("x-input") as HTMLInputElement;
    const yInput = document.getElementById("y-input") as HTMLInputElement;
    const center = getElementCenter(el);
    if (xInput && center) xInput.value = UnitManager.pxToUnit(center.x).toFixed(2);
    if (yInput && center) yInput.value = UnitManager.pxToUnit(center.y).toFixed(2);

    if (geoInfo) {
      const tag = el.tagName.toLowerCase();
      let infoText = "";
      switch (tag) {
        case "line": {
          const x1 = parseFloat(el.getAttribute("x1") || "0");
          const y1 = parseFloat(el.getAttribute("y1") || "0");
          const x2 = parseFloat(el.getAttribute("x2") || "0");
          const y2 = parseFloat(el.getAttribute("y2") || "0");
          const len = Math.hypot(x2 - x1, y2 - y1);
          infoText = `长度: ${UnitManager.formatDistance(len)} | 起点: ${UnitManager.formatCoordinate(x1, y1)} | 终点: ${UnitManager.formatCoordinate(x2, y2)}`;
          break;
        }
        case "rect": {
          const w = parseFloat(el.getAttribute("width") || "0");
          const h = parseFloat(el.getAttribute("height") || "0");
          infoText = `宽度: ${UnitManager.formatDistance(w)} | 高度: ${UnitManager.formatDistance(h)} | 面积: ${UnitManager.formatArea(w * h)}`;
          break;
        }
        case "circle": {
          const r = parseFloat(el.getAttribute("r") || "0");
          infoText = `半径: ${UnitManager.formatDistance(r)} | 直径: ${UnitManager.formatDistance(r * 2)} | 面积: ${UnitManager.formatArea(Math.PI * r * r)}`;
          break;
        }
        case "ellipse": {
          const rx = parseFloat(el.getAttribute("rx") || "0");
          const ry = parseFloat(el.getAttribute("ry") || "0");
          const area = Math.PI * rx * ry;
          infoText = `X轴半径: ${UnitManager.formatDistance(rx)} | Y轴半径: ${UnitManager.formatDistance(ry)} | 面积: ${UnitManager.formatArea(area)}`;
          break;
        }
        case "polyline": {
          const pointsStr = el.getAttribute("points") || "";
          const nums = pointsStr.trim().split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
          const points: { x: number; y: number }[] = [];
          for (let i = 0; i < nums.length - 1; i += 2) {
            points.push({ x: nums[i], y: nums[i + 1] });
          }
          let totalLen = 0;
          for (let i = 1; i < points.length; i++) {
            totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
          }
          infoText = `顶点数: ${points.length} | 总长度: ${UnitManager.formatDistance(totalLen)}`;
          break;
        }
        case "polygon": {
          const pointsStr = el.getAttribute("points") || "";
          const nums = pointsStr.trim().split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
          const points: { x: number; y: number }[] = [];
          for (let i = 0; i < nums.length - 1; i += 2) {
            points.push({ x: nums[i], y: nums[i + 1] });
          }
          let perimeter = 0;
          for (let i = 0; i < points.length; i++) {
            const next = points[(i + 1) % points.length];
            perimeter += Math.hypot(next.x - points[i].x, next.y - points[i].y);
          }
          // 使用鞋带公式计算面积
          let area = 0;
          for (let i = 0; i < points.length; i++) {
            const next = points[(i + 1) % points.length];
            area += points[i].x * next.y - next.x * points[i].y;
          }
          area = Math.abs(area) / 2;
          infoText = `顶点数: ${points.length} | 周长: ${UnitManager.formatDistance(perimeter)} | 面积: ${UnitManager.formatArea(area)}`;
          break;
        }
        case "path": {
          const d = el.getAttribute("d") || "";
          const nums = d.match(/[\d.e+-]+/g)?.map(Number) || [];
          if (nums.length >= 6) {
            const x1 = nums[0], y1 = nums[1];
            const x2 = nums[nums.length - 2], y2 = nums[nums.length - 1];
            const len = Math.hypot(x2 - x1, y2 - y1);
            infoText = `弦长: ${UnitManager.formatDistance(len)}`;
          }
          break;
        }
        case "text": {
          const x = parseFloat(el.getAttribute("x") || "0");
          const y = parseFloat(el.getAttribute("y") || "0");
          const textContent = el.textContent || "";
          infoText = `位置: ${UnitManager.formatCoordinate(x, y)} | 文本长度: ${textContent.length}字符`;
          break;
        }
        default:
          infoText = "";
      }
      geoInfo.textContent = infoText;
    }
  }

  private applyToAll(fn: (el: SVGElement) => void): void {
    SelectionManager.getSelectedElements().forEach(fn);
  }

  private bindStyleInput(
    elementId: string,
    stateKey: string,
    applyFn: (el: SVGElement, value: string) => void,
    parse: (raw: string) => string = (v) => v
  ): void {
    const input = document.getElementById(elementId) as HTMLInputElement;
    if (!input) return;
    input.addEventListener("focus", () => { this.captureBeforeStates(); });
    input.addEventListener("input", (event) => {
      if (this.syncing) return;
      const rawValue = (event.target as HTMLInputElement).value;
      const value = parse(rawValue);
      setState((s) => ({ ...s, [stateKey]: value }));
      this.applyToAll((el) => applyFn(el, value));
    });
    input.addEventListener("change", () => { this.pushModifyCommands(); });
  }

  private attachListeners(): void {
    this.bindStyleInput("stroke-color", "stroke", (el, value) => {
      el.setAttribute("data-original-stroke", value);
      el.setAttribute("stroke", value);
      if (el.tagName.toLowerCase() === "text") {
        el.setAttribute("fill", value);
      }
    });

    this.bindStyleInput("stroke-width", "strokeWidth", (el, value) => {
      el.setAttribute("stroke-width", value);
    }, (raw) => parseInt(raw).toString());

    this.bindStyleInput("stroke-dasharray", "strokeDasharray", (el, value) => {
      if (value) {
        el.setAttribute("stroke-dasharray", value);
      } else {
        el.removeAttribute("stroke-dasharray");
      }
    });

    this.bindStyleInput("stroke-linecap", "strokeLinecap", (el, value) => {
      el.setAttribute("stroke-linecap", value);
    });

    this.bindStyleInput("stroke-linejoin", "strokeLinejoin", (el, value) => {
      el.setAttribute("stroke-linejoin", value);
    });

    this.bindStyleInput("fill-color", "fill", (el, value) => {
      el.setAttribute("fill", value);
    });

    this.bindStyleInput("opacity", "opacity", (el, value) => {
      el.setAttribute("opacity", value);
    }, (raw) => parseFloat(raw).toString());

    this.bindStyleInput("font-size", "fontSize", (el, value) => {
      el.setAttribute("font-size", value);
    }, (raw) => parseInt(raw).toString());

    const deleteBtn = document.getElementById("delete-button");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => {
        const selected = SelectionManager.getSelectedElements();
        if (selected.length === 0) return;
        if (selected.length === 1) {
          pushCommand(new DeleteCommand(selected[0]));
        } else {
          pushCommand(new MultiDeleteCommand(selected));
        }
        Canvas.unSelectAll();
      });
    }

    const xInput = document.getElementById("x-input") as HTMLInputElement;
    const yInput = document.getElementById("y-input") as HTMLInputElement;

    if (xInput) {
      xInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const selected = SelectionManager.getSelectedElements();
          if (selected.length === 0) return;
          const newX = UnitManager.unitToPx(parseFloat(xInput.value) || 0);
          this.captureBeforeStates();
          selected.forEach((el) => {
            const center = getElementCenter(el);
            if (center) {
              const dx = newX - center.x;
              const mover = MOVE_DISPATCH[el.tagName.toLowerCase()];
              if (mover) mover(el, dx, 0);
            }
          });
          this.pushModifyCommands();
        }
      });
    }

    if (yInput) {
      yInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const selected = SelectionManager.getSelectedElements();
          if (selected.length === 0) return;
          const newY = UnitManager.unitToPx(parseFloat(yInput.value) || 0);
          this.captureBeforeStates();
          selected.forEach((el) => {
            const center = getElementCenter(el);
            if (center) {
              const dy = newY - center.y;
              const mover = MOVE_DISPATCH[el.tagName.toLowerCase()];
              if (mover) mover(el, 0, dy);
            }
          });
          this.pushModifyCommands();
        }
      });
    }
  }

  private captureBeforeStates(): void {
    this.beforeStates.clear();
    SelectionManager.getSelectedElements().forEach((el) => {
      this.beforeStates.set(el.id, ModifyCommand.captureState(el));
    });
  }

  private pushModifyCommands(): void {
    SelectionManager.getSelectedElements().forEach((el) => {
      const before = this.beforeStates.get(el.id);
      if (before) {
        const after = ModifyCommand.captureState(el);
        if (before !== after) {
          pushCommand(new ModifyCommand(el, before, after));
        }
      }
    });
    this.beforeStates.clear();
  }
}
