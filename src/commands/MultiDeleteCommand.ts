import { Command } from "../stateManager";
import { detachElement, reattachElement, DetachResult } from "../elements/marker";

export class MultiDeleteCommand implements Command {
  description = "Delete Elements";
  private elements: SVGElement[];
  private detachInfos: DetachResult[] = [];

  constructor(elements: SVGElement[]) {
    this.elements = [...elements];
  }

  execute(): void {
    this.detachInfos = this.elements.map((el) => detachElement(el));
  }

  undo(): void {
    this.elements.forEach((el, i) => {
      if (this.detachInfos[i]) {
        reattachElement(el, this.detachInfos[i]);
      }
    });
  }
}
