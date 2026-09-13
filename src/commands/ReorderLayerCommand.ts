import { Command } from "../stateManager";

export class ReorderLayerCommand implements Command {
  description = "Reorder Layer";
  private layerId: string;
  private fromIndex: number = -1;
  private toIndex: number = -1;

  constructor(layerId: string, fromIndex: number, toIndex: number) {
    this.layerId = layerId;
    this.fromIndex = fromIndex;
    this.toIndex = toIndex;
  }

  execute(): void {
    const elementsGroup = document.getElementById("elements");
    const layer = document.getElementById(this.layerId);
    if (!elementsGroup || !layer) return;

    const layers = Array.from(elementsGroup.querySelectorAll(".layer"));
    this.fromIndex = layers.indexOf(layer);
    if (this.fromIndex < 0) return;

    if (this.toIndex < 0 || this.toIndex >= layers.length) return;

    if (this.toIndex > this.fromIndex) {
      const refNode = layers[this.toIndex].nextElementSibling;
      if (refNode) {
        elementsGroup.insertBefore(layer, refNode);
      } else {
        elementsGroup.appendChild(layer);
      }
    } else {
      elementsGroup.insertBefore(layer, layers[this.toIndex]);
    }
  }

  undo(): void {
    const elementsGroup = document.getElementById("elements");
    const layer = document.getElementById(this.layerId);
    if (!elementsGroup || !layer || this.fromIndex < 0) return;

    const layers = Array.from(elementsGroup.querySelectorAll(".layer"));

    if (this.fromIndex >= layers.length) {
      elementsGroup.appendChild(layer);
    } else {
      elementsGroup.insertBefore(layer, layers[this.fromIndex]);
    }
  }
}
