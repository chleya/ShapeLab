import { Command } from "../stateManager";
import { LayerManager } from "../ui/layerManager";

export class MoveToLayerCommand implements Command {
  description = "Move to Layer";
  private element: SVGElement;
  private targetLayerId: string;
  private sourceLayerId: string;

  constructor(element: SVGElement, targetLayerId: string) {
    this.element = element;
    this.targetLayerId = targetLayerId;
    const parent = element.parentElement;
    this.sourceLayerId = parent?.id || "";
  }

  execute(): void {
    if (LayerManager.isLayerLocked(this.targetLayerId)) return;
    if (!LayerManager.isLayerVisible(this.targetLayerId)) return;
    const targetLayer = document.getElementById(this.targetLayerId);
    if (!targetLayer || !this.element.parentElement) return;
    targetLayer.appendChild(this.element);
  }

  undo(): void {
    const sourceLayer = document.getElementById(this.sourceLayerId);
    if (!sourceLayer) return;
    sourceLayer.appendChild(this.element);
  }
}
