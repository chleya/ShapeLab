import { Command } from "../stateManager";
import { LayerManager } from "../ui/layerManager";

export class RenameLayerCommand implements Command {
  description = "Rename Layer";
  private layerId: string;
  private oldName: string;
  private newName: string;

  constructor(layerId: string, newName: string) {
    this.layerId = layerId;
    const layer = document.getElementById(layerId);
    this.oldName = layer?.getAttribute("data-layer-name") || "";
    this.newName = newName;
  }

  execute(): void {
    LayerManager.renameLayer(this.layerId, this.newName);
  }

  undo(): void {
    LayerManager.renameLayer(this.layerId, this.oldName);
  }
}
