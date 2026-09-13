import { Command, getState } from "../stateManager";
import { LayerManager } from "../ui/layerManager";
import { SelectionManager } from "../ui/selectionManager";

export class RemoveLayerCommand implements Command {
  description = "Remove Layer";
  private layerId: string;
  private layerName: string = "";
  private layerIndex: number = -1;
  private layerVisible: string = "true";
  private layerLocked: string = "false";
  private layerOpacity: string = "1";
  private children: Node[] = [];
  private wasActive: boolean;
  private prevActiveLayerId: string = "";

  constructor(layerId: string) {
    this.layerId = layerId;
    this.wasActive = LayerManager.getActiveLayer()?.id === layerId;
  }

  execute(): void {
    const layer = document.getElementById(this.layerId);
    if (!layer) return;
    this.layerName = layer.getAttribute("data-layer-name") || "";
    this.layerVisible = layer.getAttribute("data-layer-visible") || "true";
    this.layerLocked = layer.getAttribute("data-layer-locked") || "false";
    this.layerOpacity = layer.getAttribute("data-layer-opacity") || "1";
    this.prevActiveLayerId = getState().activeLayerId;
    this.children = Array.from(layer.childNodes);

    const elementsGroup = document.getElementById("elements");
    if (elementsGroup) {
      const layers = Array.from(elementsGroup.querySelectorAll(".layer"));
      this.layerIndex = layers.indexOf(layer);
    }

    layer.querySelectorAll("[data-selected='true']").forEach((el) => {
      SelectionManager.deselect(el as SVGElement);
    });

    LayerManager.removeLayer(this.layerId);
  }

  undo(): void {
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) return;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("id", this.layerId);
    g.setAttribute("class", "layer");
    g.setAttribute("data-layer-name", this.layerName);
    g.setAttribute("data-layer-visible", this.layerVisible);
    g.setAttribute("data-layer-locked", this.layerLocked);
    g.setAttribute("data-layer-opacity", this.layerOpacity);
    g.setAttribute("opacity", this.layerOpacity);

    if (this.layerVisible === "false") {
      g.style.display = "none";
    }

    this.children.forEach((child) => {
      g.appendChild(child);
    });

    const existingLayers = elementsGroup.querySelectorAll(".layer");
    if (this.layerIndex >= 0 && this.layerIndex < existingLayers.length) {
      elementsGroup.insertBefore(g, existingLayers[this.layerIndex]);
    } else {
      elementsGroup.appendChild(g);
    }

    if (this.wasActive) {
      LayerManager.setActiveLayer(this.layerId);
    } else if (this.prevActiveLayerId) {
      const prev = document.getElementById(this.prevActiveLayerId);
      if (prev && prev.classList.contains("layer")) {
        LayerManager.setActiveLayer(this.prevActiveLayerId);
      }
    }
  }
}
