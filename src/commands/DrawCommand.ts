import { Command } from "../stateManager";
import { detachElement, reattachElement, DetachResult, getElementsGroup } from "../elements/marker";

export class DrawCommand implements Command {
  description = "Draw Element";
  private element: SVGElement;
  private detachInfo: DetachResult | null = null;

  constructor(element: SVGElement) {
    this.element = element;
    this.description = `Draw ${element.tagName}`;
  }

  execute(): void {
    if (this.detachInfo) {
      reattachElement(this.element, this.detachInfo);
      this.detachInfo = null;
    } else {
      const elementsGroup = getElementsGroup();
      if (elementsGroup && !this.element.parentElement) {
        elementsGroup.appendChild(this.element);
      }
    }
  }

  undo(): void {
    this.detachInfo = detachElement(this.element);
  }
}
