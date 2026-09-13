import { Command } from "../stateManager";
import { ElementInitializer } from "../elements/elementInitializer";
import { getElementsGroup } from "../elements/marker";

export class OffsetCommand implements Command {
  description = "Offset Element";
  private sourceElementId: string;
  private distance: number;
  private side: "left" | "right" | "inside" | "outside";
  private createdElementId: string | null = null;

  constructor(sourceElementId: string, distance: number, side: "left" | "right" | "inside" | "outside" = "right") {
    this.sourceElementId = sourceElementId;
    this.distance = distance;
    this.side = side;
  }

  execute(): void {
    const sourceEl = document.getElementById(this.sourceElementId) as unknown as SVGElement;
    if (!sourceEl) return;

    const tag = sourceEl.tagName.toLowerCase();
    let newEl: SVGElement | null = null;

    switch (tag) {
      case "line":
        newEl = this.offsetLine(sourceEl);
        break;
      case "rect":
        newEl = this.offsetRect(sourceEl);
        break;
      case "circle":
        newEl = this.offsetCircle(sourceEl);
        break;
      case "ellipse":
        newEl = this.offsetEllipse(sourceEl);
        break;
      default:
        newEl = this.offsetGeneric(sourceEl);
    }

    if (newEl) {
      this.createdElementId = newEl.id;
    }
  }

  private offsetLine(el: SVGElement): SVGElement | null {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len === 0) return null;

    const nx = -dy / len;
    const ny = dx / len;

    const sign = this.side === "left" ? -1 : 1;
    const offset = this.distance * sign;

    const clone = el.cloneNode(true) as SVGLineElement;
    clone.id = `${el.id}_offset_${Date.now()}`;
    clone.setAttribute("x1", (x1 + nx * offset).toFixed(2));
    clone.setAttribute("y1", (y1 + ny * offset).toFixed(2));
    clone.setAttribute("x2", (x2 + nx * offset).toFixed(2));
    clone.setAttribute("y2", (y2 + ny * offset).toFixed(2));

    this.cleanCloneAttributes(clone);
    getElementsGroup().appendChild(clone);
    ElementInitializer.initialize(clone);
    return clone;
  }

  private offsetRect(el: SVGElement): SVGElement | null {
    const x = parseFloat(el.getAttribute("x") ?? "0");
    const y = parseFloat(el.getAttribute("y") ?? "0");
    const w = parseFloat(el.getAttribute("width") ?? "0");
    const h = parseFloat(el.getAttribute("height") ?? "0");

    const sign = this.side === "inside" ? -1 : 1;
    const offset = this.distance * sign;

    const newX = x - offset;
    const newY = y - offset;
    const newW = w + 2 * offset;
    const newH = h + 2 * offset;

    if (newW <= 0 || newH <= 0) return null;

    const clone = el.cloneNode(true) as SVGRectElement;
    clone.id = `${el.id}_offset_${Date.now()}`;
    clone.setAttribute("x", newX.toFixed(2));
    clone.setAttribute("y", newY.toFixed(2));
    clone.setAttribute("width", newW.toFixed(2));
    clone.setAttribute("height", newH.toFixed(2));

    this.cleanCloneAttributes(clone);
    getElementsGroup().appendChild(clone);
    ElementInitializer.initialize(clone);
    return clone;
  }

  private offsetCircle(el: SVGElement): SVGElement | null {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const r = parseFloat(el.getAttribute("r") ?? "0");

    const sign = this.side === "inside" ? -1 : 1;
    const newR = r + this.distance * sign;

    if (newR <= 0) return null;

    const clone = el.cloneNode(true) as SVGCircleElement;
    clone.id = `${el.id}_offset_${Date.now()}`;
    clone.setAttribute("cx", cx.toFixed(2));
    clone.setAttribute("cy", cy.toFixed(2));
    clone.setAttribute("r", newR.toFixed(2));

    this.cleanCloneAttributes(clone);
    getElementsGroup().appendChild(clone);
    ElementInitializer.initialize(clone);
    return clone;
  }

  private offsetEllipse(el: SVGElement): SVGElement | null {
    const cx = parseFloat(el.getAttribute("cx") ?? "0");
    const cy = parseFloat(el.getAttribute("cy") ?? "0");
    const rx = parseFloat(el.getAttribute("rx") ?? "0");
    const ry = parseFloat(el.getAttribute("ry") ?? "0");

    const sign = this.side === "inside" ? -1 : 1;
    const newRx = rx + this.distance * sign;
    const newRy = ry + this.distance * sign;

    if (newRx <= 0 || newRy <= 0) return null;

    const clone = el.cloneNode(true) as SVGEllipseElement;
    clone.id = `${el.id}_offset_${Date.now()}`;
    clone.setAttribute("cx", cx.toFixed(2));
    clone.setAttribute("cy", cy.toFixed(2));
    clone.setAttribute("rx", newRx.toFixed(2));
    clone.setAttribute("ry", newRy.toFixed(2));

    this.cleanCloneAttributes(clone);
    getElementsGroup().appendChild(clone);
    ElementInitializer.initialize(clone);
    return clone;
  }

  private offsetGeneric(el: SVGElement): SVGElement | null {
    const clone = el.cloneNode(true) as SVGElement;
    clone.id = `${el.id}_offset_${Date.now()}`;

    this.cleanCloneAttributes(clone);
    getElementsGroup().appendChild(clone);
    ElementInitializer.initialize(clone);
    return clone;
  }

  private cleanCloneAttributes(clone: SVGElement): void {
    clone.removeAttribute("data-selected");
    clone.removeAttribute("data-original-stroke");
  }

  undo(): void {
    if (this.createdElementId) {
      const el = document.getElementById(this.createdElementId);
      if (el) el.remove();
      this.createdElementId = null;
    }
  }
}
