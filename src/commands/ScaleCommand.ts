import { Command } from "../stateManager";
import { getElementCenter, GEO_ATTRS } from "../utility";
import { findMarkersForElement } from "../elements/marker";

export class ScaleCommand implements Command {
  description = "Scale Element";
  private elementId: string;
  private scaleFactor: number;
  private originalAttrs: Record<string, string> = {};
  private originalMarkerAttrs: Record<string, Record<string, string>> = {};

  constructor(elementId: string, scaleFactor: number) {
    this.elementId = elementId;
    this.scaleFactor = scaleFactor;
  }

  execute(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    this.captureOriginalState(el);
    this.applyScale(el, this.scaleFactor);
  }

  undo(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    Object.entries(this.originalAttrs).forEach(([key, value]) => {
      if (value !== undefined) el.setAttribute(key, value);
    });

    Object.entries(this.originalMarkerAttrs).forEach(([markerId, attrs]) => {
      const marker = document.getElementById(markerId);
      if (marker) {
        Object.entries(attrs).forEach(([key, value]) => {
          marker.setAttribute(key, value);
        });
      }
    });
  }

  private captureOriginalState(el: SVGElement): void {
    const tag = el.tagName.toLowerCase();
    const geoAttrs = GEO_ATTRS[tag] || [];

    geoAttrs.forEach((attr) => {
      this.originalAttrs[attr] = el.getAttribute(attr) ?? "";
    });

    const markers = findMarkersForElement(el.id);
    markers.forEach((marker) => {
      this.originalMarkerAttrs[marker.id] = {
        cx: marker.getAttribute("cx") ?? "",
        cy: marker.getAttribute("cy") ?? "",
      };
    });
  }

  private applyScale(el: SVGElement, factor: number): void {
    const center = getElementCenter(el);
    if (!center) return;

    const tag = el.tagName.toLowerCase();

    switch (tag) {
      case "line": {
        this.scaleLine(el, factor, center);
        break;
      }
      case "rect": {
        this.scaleRect(el, factor, center);
        break;
      }
      case "circle": {
        this.scaleCircle(el, factor, center);
        break;
      }
      case "ellipse": {
        this.scaleEllipse(el, factor, center);
        break;
      }
      case "text": {
        this.scaleText(el, factor, center);
        break;
      }
    }

    this.updateMarkers(el);
  }

  private scaleLine(el: SVGElement, factor: number, center: { x: number; y: number }): void {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");

    el.setAttribute("x1", (center.x + (x1 - center.x) * factor).toFixed(2));
    el.setAttribute("y1", (center.y + (y1 - center.y) * factor).toFixed(2));
    el.setAttribute("x2", (center.x + (x2 - center.x) * factor).toFixed(2));
    el.setAttribute("y2", (center.y + (y2 - center.y) * factor).toFixed(2));
  }

  private scaleRect(el: SVGElement, factor: number, center: { x: number; y: number }): void {
    const x = parseFloat(el.getAttribute("x") ?? "0");
    const y = parseFloat(el.getAttribute("y") ?? "0");
    const w = parseFloat(el.getAttribute("width") ?? "0");
    const h = parseFloat(el.getAttribute("height") ?? "0");

    const newX = center.x + (x - center.x) * factor;
    const newY = center.y + (y - center.y) * factor;
    const newW = w * factor;
    const newH = h * factor;

    el.setAttribute("x", newX.toFixed(2));
    el.setAttribute("y", newY.toFixed(2));
    el.setAttribute("width", newW.toFixed(2));
    el.setAttribute("height", newH.toFixed(2));
  }

  private scaleCircle(el: SVGElement, factor: number, center: { x: number; y: number }): void {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const r = parseFloat(el.getAttribute("r") ?? "0");

    el.setAttribute("cx", (center.x + (cx - center.x) * factor).toFixed(2));
    el.setAttribute("cy", (center.y + (cy - center.y) * factor).toFixed(2));
    el.setAttribute("r", (r * factor).toFixed(2));
  }

  private scaleEllipse(el: SVGElement, factor: number, center: { x: number; y: number }): void {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const rx = parseFloat(el.getAttribute("rx") ?? "0");
    const ry = parseFloat(el.getAttribute("ry") ?? "0");

    el.setAttribute("cx", (center.x + (cx - center.x) * factor).toFixed(2));
    el.setAttribute("cy", (center.y + (cy - center.y) * factor).toFixed(2));
    el.setAttribute("rx", (rx * factor).toFixed(2));
    el.setAttribute("ry", (ry * factor).toFixed(2));
  }

  private scaleText(el: SVGElement, factor: number, center: { x: number; y: number }): void {
    const x = parseFloat(el.getAttribute("x") ?? "0");
    const y = parseFloat(el.getAttribute("y") ?? "0");
    const fontSize = parseFloat(el.getAttribute("font-size") ?? "14");

    el.setAttribute("x", (center.x + (x - center.x) * factor).toFixed(2));
    el.setAttribute("y", (center.y + (y - center.y) * factor).toFixed(2));
    el.setAttribute("font-size", (fontSize * factor).toFixed(2));
  }

  private updateMarkers(el: SVGElement): void {
    const center = getElementCenter(el);
    if (!center) return;

    const markers = findMarkersForElement(el.id);
    markers.forEach((marker) => {
      const mx = parseFloat(marker.getAttribute("cx") ?? "0");
      const my = parseFloat(marker.getAttribute("cy") ?? "0");

      const newMx = center.x + (mx - center.x) * this.scaleFactor;
      const newMy = center.y + (my - center.y) * this.scaleFactor;

      marker.setAttribute("cx", newMx.toFixed(2));
      marker.setAttribute("cy", newMy.toFixed(2));
    });
  }
}
