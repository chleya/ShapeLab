import { Command } from "../stateManager";
import { getElementsGroup } from "../elements/marker";
import { ElementInitializer } from "../elements/elementInitializer";

export class ExplodeCommand implements Command {
  description = "Explode Element";
  private elementId: string;
  private createdElementIds: string[] = [];
  private originalOuterHTML: string | null = null;
  private originalParentId: string | null = null;
  private originalNextSiblingId: string | null = null;

  constructor(elementId: string) {
    this.elementId = elementId;
  }

  execute(): void {
    const el = document.getElementById(this.elementId) as unknown as SVGElement;
    if (!el) return;

    const tag = el.tagName.toLowerCase();

    this.originalOuterHTML = el.outerHTML;
    this.originalParentId = el.parentElement?.id ?? null;
    this.originalNextSiblingId = el.nextElementSibling?.id ?? null;

    if (tag === "rect") {
      this.explodeRect(el);
    } else if (tag === "polygon" || tag === "polyline") {
      this.explodePoly(el, tag === "polygon");
    } else if (tag === "g" && el.getAttribute("data-group") === "true") {
      this.explodeGroup(el);
    } else {
      this.originalOuterHTML = null;
      return;
    }
  }

  undo(): void {
    this.createdElementIds.forEach((id) => {
      const newEl = document.getElementById(id);
      if (newEl) {
        const markers = document.querySelectorAll(`[id^="marker_"][id$="_${id}"]`);
        markers.forEach((m) => m.remove());
        newEl.remove();
      }
    });
    this.createdElementIds = [];

    if (this.originalOuterHTML) {
      const parent = this.originalParentId
        ? document.getElementById(this.originalParentId)
        : null;
      if (parent) {
        const temp = document.createElementNS("http://www.w3.org/2000/svg", "g");
        temp.innerHTML = this.originalOuterHTML;
        const restored = temp.firstElementChild as SVGElement;
        if (restored) {
          const nextSibling = this.originalNextSiblingId
            ? document.getElementById(this.originalNextSiblingId)
            : null;
          if (nextSibling) {
            parent.insertBefore(restored, nextSibling);
          } else {
            parent.appendChild(restored);
          }
          ElementInitializer.initialize(restored);
        }
      }
      this.originalOuterHTML = null;
    }
  }

  private explodeRect(rect: SVGElement): void {
    const x = parseFloat(rect.getAttribute("x") ?? "0");
    const y = parseFloat(rect.getAttribute("y") ?? "0");
    const w = parseFloat(rect.getAttribute("width") ?? "0");
    const h = parseFloat(rect.getAttribute("height") ?? "0");

    const stroke = rect.getAttribute("stroke") ?? "#ffffff";
    const strokeWidth = rect.getAttribute("stroke-width") ?? "1";
    const opacity = rect.getAttribute("opacity") ?? "1";
    const fill = rect.getAttribute("fill") ?? "none";
    const dashArray = rect.getAttribute("stroke-dasharray") ?? "";
    const lineCap = rect.getAttribute("stroke-linecap") ?? "";
    const lineJoin = rect.getAttribute("stroke-linejoin") ?? "";

    const lines = [
      { x1: x, y1: y, x2: x + w, y2: y },
      { x1: x + w, y1: y, x2: x + w, y2: y + h },
      { x1: x + w, y1: y + h, x2: x, y2: y + h },
      { x1: x, y1: y + h, x2: x, y2: y },
    ];

    const svgNS = "http://www.w3.org/2000/svg";
    const group = getElementsGroup();

    lines.forEach((l, i) => {
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", l.x1.toFixed(2));
      line.setAttribute("y1", l.y1.toFixed(2));
      line.setAttribute("x2", l.x2.toFixed(2));
      line.setAttribute("y2", l.y2.toFixed(2));
      line.setAttribute("stroke", stroke);
      line.setAttribute("stroke-width", strokeWidth);
      line.setAttribute("fill", fill);
      line.setAttribute("opacity", opacity);
      if (dashArray) line.setAttribute("stroke-dasharray", dashArray);
      if (lineCap) line.setAttribute("stroke-linecap", lineCap);
      if (lineJoin) line.setAttribute("stroke-linejoin", lineJoin);

      line.id = `line_explode_${Date.now()}_${i}`;
      group.appendChild(line);
      ElementInitializer.initialize(line);
      this.createdElementIds.push(line.id);
    });

    const markers = document.querySelectorAll(`[id^="marker_"][id$="_${rect.id}"]`);
    markers.forEach((m) => m.remove());
    rect.remove();
  }

  private explodePoly(poly: SVGElement, closed: boolean): void {
    const pointsStr = poly.getAttribute("points") ?? "";
    const pointPairs = pointsStr.trim().split(/\s+/).map((p) => {
      const [x, y] = p.split(",").map(Number);
      return { x, y };
    });

    if (pointPairs.length < 2) return;

    const stroke = poly.getAttribute("stroke") ?? "#ffffff";
    const strokeWidth = poly.getAttribute("stroke-width") ?? "1";
    const opacity = poly.getAttribute("opacity") ?? "1";
    const fill = poly.getAttribute("fill") ?? "none";
    const dashArray = poly.getAttribute("stroke-dasharray") ?? "";
    const lineCap = poly.getAttribute("stroke-linecap") ?? "";
    const lineJoin = poly.getAttribute("stroke-linejoin") ?? "";

    const svgNS = "http://www.w3.org/2000/svg";
    const group = getElementsGroup();
    const lineCount = closed ? pointPairs.length : pointPairs.length - 1;

    for (let i = 0; i < lineCount; i++) {
      const p1 = pointPairs[i];
      const p2 = pointPairs[(i + 1) % pointPairs.length];

      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", p1.x.toFixed(2));
      line.setAttribute("y1", p1.y.toFixed(2));
      line.setAttribute("x2", p2.x.toFixed(2));
      line.setAttribute("y2", p2.y.toFixed(2));
      line.setAttribute("stroke", stroke);
      line.setAttribute("stroke-width", strokeWidth);
      line.setAttribute("fill", fill);
      line.setAttribute("opacity", opacity);
      if (dashArray) line.setAttribute("stroke-dasharray", dashArray);
      if (lineCap) line.setAttribute("stroke-linecap", lineCap);
      if (lineJoin) line.setAttribute("stroke-linejoin", lineJoin);

      line.id = `line_explode_${Date.now()}_${i}`;
      group.appendChild(line);
      ElementInitializer.initialize(line);
      this.createdElementIds.push(line.id);
    }

    const markers = document.querySelectorAll(`[id^="marker_"][id$="_${poly.id}"]`);
    markers.forEach((m) => m.remove());
    poly.remove();
  }

  private explodeGroup(group: SVGElement): void {
    const children = Array.from(group.children);
    const parent = group.parentElement;
    if (!parent) return;

    children.forEach((child) => {
      const el = child as SVGElement;
      parent.insertBefore(el, group);
      ElementInitializer.initialize(el);
      this.createdElementIds.push(el.id);
    });

    const markers = document.querySelectorAll(`[id^="marker_"][id$="_${group.id}"]`);
    markers.forEach((m) => m.remove());
    group.remove();
  }
}
