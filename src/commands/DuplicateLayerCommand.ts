import { Command } from "../stateManager";
import { LayerManager } from "../ui/layerManager";
import { ElementInitializer } from "../elements/elementInitializer";

export class DuplicateLayerCommand implements Command {
  description = "Duplicate Layer";
  private sourceLayerId: string;
  private newLayerId: string = "";

  constructor(sourceLayerId: string) {
    this.sourceLayerId = sourceLayerId;
  }

  execute(): void {
    const sourceLayer = document.getElementById(this.sourceLayerId);
    if (!sourceLayer) return;
    const sourceName = sourceLayer.getAttribute("data-layer-name") || "Layer";
    const newLayer = LayerManager.addLayer(sourceName + " (copy)");
    this.newLayerId = newLayer.id;

    const sourceOpacity = sourceLayer.getAttribute("data-layer-opacity") || "1";
    newLayer.setAttribute("data-layer-opacity", sourceOpacity);
    newLayer.setAttribute("opacity", sourceOpacity);

    const children = Array.from(sourceLayer.children);
    children.forEach((child) => {
      const clone = child.cloneNode(true) as SVGElement;
      if (clone instanceof SVGElement) {
        clone.setAttribute("id", crypto.randomUUID());
        clone.removeAttribute("data-selected");
        clone.removeAttribute("data-original-stroke");
        newLayer.appendChild(clone);
        ElementInitializer.initialize(clone);
      }
    });

    LayerManager.setActiveLayer(this.newLayerId);
  }

  undo(): void {
    if (this.newLayerId) {
      LayerManager.removeLayer(this.newLayerId);
    }
  }
}
