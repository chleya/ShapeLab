import { Command, getState } from "../stateManager";
import { LayerManager } from "../ui/layerManager";

export class AddLayerCommand implements Command {
  description = "Add Layer";
  private layerId: string = "";
  private layerName: string;
  private prevActiveLayerId: string = "";

  constructor(name?: string) {
    this.layerName = name || "";
  }

  execute(): void {
    this.prevActiveLayerId = getState().activeLayerId;
    const layer = LayerManager.addLayer(this.layerName || undefined);
    this.layerId = layer.id;
    LayerManager.setActiveLayer(this.layerId);
  }

  undo(): void {
    LayerManager.removeLayer(this.layerId);
    if (this.prevActiveLayerId) {
      const prev = document.getElementById(this.prevActiveLayerId);
      if (prev && prev.classList.contains("layer")) {
        LayerManager.setActiveLayer(this.prevActiveLayerId);
      }
    }
  }

  getLayerId(): string {
    return this.layerId;
  }
}
