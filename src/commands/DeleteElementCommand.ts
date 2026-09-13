import { Command } from "../stateManager";
import { detachElement, reattachElement, DetachResult } from "../elements/marker";

export class DeleteCommand implements Command {
  description = "Delete Element";
  private element: SVGElement;
  private detachInfo: DetachResult | null = null;

  constructor(element: SVGElement) {
    this.element = element;
  }

  execute(): void {
    this.detachInfo = detachElement(this.element);
  }

  undo(): void {
    if (this.detachInfo) {
      reattachElement(this.element, this.detachInfo);
    }
  }
}
