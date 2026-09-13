import { Command } from "../stateManager";
import { LayerManager } from "../ui/layerManager";

export class SetLayerOpacityCommand implements Command {
  description = "Set Layer Opacity";
  private layerId: string;
  private oldOpacity: number;
  private newOpacity: number;

  constructor(layerId: string, newOpacity: number) {
    this.layerId = layerId;
    this.oldOpacity = LayerManager.getOpacity(layerId);
    this.newOpacity = Math.max(0, Math.min(1, newOpacity));
  }

  execute(): void {
    LayerManager.setOpacity(this.layerId, this.newOpacity);
  }

  undo(): void {
    LayerManager.setOpacity(this.layerId, this.oldOpacity);
  }
}
