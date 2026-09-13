import { Command } from "../stateManager";
import { ModifyCommand } from "./ModifyCommand";
import { GEO_ATTRS } from "../utility";

export class MoveCommand implements Command {
  description = "Move Element";
  private element: SVGElement;
  private oldAttrs: Record<string, string>;
  private newAttrs: Record<string, string>;
  private oldMarkerPositions: Record<string, string> = {};
  private newMarkerPositions: Record<string, string> = {};

  constructor(element: SVGElement, oldAttrs: Record<string, string>, newAttrs: Record<string, string>) {
    this.element = element;
    this.oldAttrs = oldAttrs;
    this.newAttrs = newAttrs;
    this.oldMarkerPositions = ModifyCommand.captureMarkerState(element);
    const dx = parseFloat(newAttrs["_dx"] || "0");
    const dy = parseFloat(newAttrs["_dy"] || "0");
    Object.entries(this.oldMarkerPositions).forEach(([prefix, pos]) => {
      const [cx, cy] = pos.split(",").map(Number);
      this.newMarkerPositions[prefix] = `${cx + dx},${cy + dy}`;
    });
  }

  execute(): void {
    this.applyAttrs(this.newAttrs);
    ModifyCommand.applyMarkerState(this.element, this.newMarkerPositions);
  }

  undo(): void {
    this.applyAttrs(this.oldAttrs);
    ModifyCommand.applyMarkerState(this.element, this.oldMarkerPositions);
  }

  private applyAttrs(attrs: Record<string, string>): void {
    Object.entries(attrs).forEach(([key, value]) => {
      if (!key.startsWith("_")) {
        this.element.setAttribute(key, value);
      }
    });
  }

  static captureAttrs(el: SVGElement): Record<string, string> {
    const state = JSON.parse(ModifyCommand.captureState(el));
    const tag = el.tagName.toLowerCase();
    const geoKeys = GEO_ATTRS[tag] || ["d"];
    const attrs: Record<string, string> = {};
    geoKeys.forEach((k) => {
      if (state[k]) attrs[k] = state[k];
    });
    return attrs;
  }
}
