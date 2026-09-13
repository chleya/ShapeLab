import { UnitManager } from "./unitManager";
import { getElementCenter, CONFIG } from "../utility";

export class HoverInfo {
  private static tooltip: HTMLDivElement | null = null;
  private static currentElementId: string | null = null;

  static show(el: SVGElement, screenX: number, screenY: number): void {
    if (el.id === HoverInfo.currentElementId) {
      HoverInfo.setPosition(screenX, screenY);
      return;
    }

    HoverInfo.currentElementId = el.id;
    HoverInfo.remove();

    const tag = el.tagName.toLowerCase();
    const typeLabel = HoverInfo.getTypeLabel(tag);
    const info = HoverInfo.getElementInfo(el);

    const tooltip = document.createElement("div");
    tooltip.id = "hover-info-tooltip";
    tooltip.style.cssText = `
      position: fixed; padding: 6px 10px; background: #1c2128;
      border: 1px solid #30363d; border-radius: 4px; color: #c9d1d9;
      font-size: 11px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', monospace;
      pointer-events: none; z-index: 15000; white-space: nowrap;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;

    const typeSpan = document.createElement("span");
    typeSpan.style.cssText = "color: #58a6ff; font-weight: 600; margin-right: 8px;";
    typeSpan.textContent = typeLabel;

    const infoSpan = document.createElement("span");
    infoSpan.style.cssText = "color: #8b949e;";
    infoSpan.textContent = info;

    tooltip.appendChild(typeSpan);
    tooltip.appendChild(infoSpan);

    document.body.appendChild(tooltip);
    HoverInfo.tooltip = tooltip;

    HoverInfo.setPosition(screenX, screenY);
  }

  static remove(): void {
    if (HoverInfo.tooltip) {
      HoverInfo.tooltip.remove();
      HoverInfo.tooltip = null;
    }
    HoverInfo.currentElementId = null;
  }

  private static setPosition(screenX: number, screenY: number): void {
    if (!HoverInfo.tooltip) return;
    HoverInfo.tooltip.style.left = `${screenX + CONFIG.HOVER_OFFSET}px`;
    HoverInfo.tooltip.style.top = `${screenY + CONFIG.HOVER_OFFSET}px`;
  }

  private static getTypeLabel(tag: string): string {
    const labels: Record<string, string> = {
      line: "直线", rect: "矩形", circle: "圆形", ellipse: "椭圆",
      polyline: "折线", polygon: "多边形", path: "弧线", text: "文本",
      g: "编组",
    };
    return labels[tag] || tag;
  }

  private static getElementInfo(el: SVGElement): string {
    const tag = el.tagName.toLowerCase();
    switch (tag) {
      case "line": {
        const x1 = parseFloat(el.getAttribute("x1") ?? "0");
        const y1 = parseFloat(el.getAttribute("y1") ?? "0");
        const x2 = parseFloat(el.getAttribute("x2") ?? "0");
        const y2 = parseFloat(el.getAttribute("y2") ?? "0");
        const len = Math.hypot(x2 - x1, y2 - y1);
        return `L=${UnitManager.formatDistance(len)}`;
      }
      case "rect": {
        const w = parseFloat(el.getAttribute("width") ?? "0");
        const h = parseFloat(el.getAttribute("height") ?? "0");
        return `${UnitManager.formatDistance(w)}×${UnitManager.formatDistance(h)}`;
      }
      case "circle": {
        const r = parseFloat(el.getAttribute("r") ?? "0");
        return `R=${UnitManager.formatDistance(r)}`;
      }
      case "ellipse": {
        const rx = parseFloat(el.getAttribute("rx") ?? "0");
        const ry = parseFloat(el.getAttribute("ry") ?? "0");
        return `RX=${UnitManager.formatDistance(rx)} RY=${UnitManager.formatDistance(ry)}`;
      }
      case "polyline":
      case "polygon": {
        const pointsStr = el.getAttribute("points") ?? "";
        const pairs = pointsStr.trim().split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
        const pointCount = pairs.length / 2;
        return `${pointCount}点`;
      }
      case "path": {
        const d = el.getAttribute("d") ?? "";
        const nums = d.match(/[\d.e+-]+/g)?.map(Number) || [];
        if (nums.length >= 6) {
          const x1 = nums[0], y1 = nums[1];
          const x2 = nums[nums.length - 2], y2 = nums[nums.length - 1];
          const len = Math.hypot(x2 - x1, y2 - y1);
          return `L≈${UnitManager.formatDistance(len)}`;
        }
        return "弧线";
      }
      case "text": {
        const content = el.textContent ?? "";
        return content.length > 20 ? content.slice(0, 20) + "…" : content;
      }
      default:
        return "";
    }
  }
}
