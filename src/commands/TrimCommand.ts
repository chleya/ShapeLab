import { Command } from "../stateManager";

export class TrimCommand implements Command {
  description = "Trim Element";
  private elementId: string;
  private trimStart: boolean;
  private newEndpoint: { x: number; y: number };
  private originalAttrs: Record<string, string> = {};

  constructor(elementId: string, trimStart: boolean, newEndpoint: { x: number; y: number }) {
    this.elementId = elementId;
    this.trimStart = trimStart;
    this.newEndpoint = newEndpoint;
  }

  execute(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    const tag = el.tagName.toLowerCase();
    if (tag !== "line") return;

    // 保存原始属性
    this.originalAttrs = {
      x1: el.getAttribute("x1") ?? "",
      y1: el.getAttribute("y1") ?? "",
      x2: el.getAttribute("x2") ?? "",
      y2: el.getAttribute("y2") ?? "",
    };

    // 修剪
    if (this.trimStart) {
      el.setAttribute("x1", this.newEndpoint.x.toFixed(2));
      el.setAttribute("y1", this.newEndpoint.y.toFixed(2));
    } else {
      el.setAttribute("x2", this.newEndpoint.x.toFixed(2));
      el.setAttribute("y2", this.newEndpoint.y.toFixed(2));
    }

    // 更新 marker
    this.updateLineMarkers(el);
  }

  private updateLineMarkers(el: SVGElement): void {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");

    const sm = document.getElementById("marker_start_" + el.id);
    const em = document.getElementById("marker_end_" + el.id);
    const cm = document.getElementById("marker_center_" + el.id);

    if (sm) { sm.setAttribute("cx", x1.toString()); sm.setAttribute("cy", y1.toString()); }
    if (em) { em.setAttribute("cx", x2.toString()); em.setAttribute("cy", y2.toString()); }
    if (cm) {
      cm.setAttribute("cx", ((x1 + x2) / 2).toString());
      cm.setAttribute("cy", ((y1 + y2) / 2).toString());
    }
  }

  undo(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    Object.entries(this.originalAttrs).forEach(([key, value]) => {
      if (value) el.setAttribute(key, value);
    });

    this.updateLineMarkers(el);
  }
}
