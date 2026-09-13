import { Command } from "../stateManager";
import { findMarkersForElement, getMarkerPrefixesForElement } from "../elements/marker";
import { GEO_ATTRS, STYLE_ATTRS } from "../utility";

export class ModifyCommand implements Command {
  description = "Modify Element";
  private element: SVGElement;
  private oldState: string;
  private newState: string;
  private oldMarkerState: Record<string, string> = {};
  private newMarkerState: Record<string, string> = {};

  constructor(element: SVGElement, oldState: string, newState: string) {
    this.element = element;
    this.oldState = oldState;
    this.newState = newState;
  }

  captureNewMarkerState(): void {
    const markers = findMarkersForElement(this.element.id);
    const prefixes = getMarkerPrefixesForElement(this.element);
    markers.forEach((marker) => {
      const prefix = prefixes.find((p) => marker.id.startsWith(p));
      if (prefix) {
        const cx = marker.getAttribute("cx") || "0";
        const cy = marker.getAttribute("cy") || "0";
        this.newMarkerState[prefix] = `${cx},${cy}`;
      }
    });
  }

  setOldMarkerState(state: Record<string, string>): void {
    this.oldMarkerState = state;
  }

  execute(): void {
    this.applyState(this.newState);
    ModifyCommand.applyMarkerState(this.element, this.newMarkerState);
  }

  undo(): void {
    this.applyState(this.oldState);
    ModifyCommand.applyMarkerState(this.element, this.oldMarkerState);
  }

  private applyState(state: string): void {
    try {
      const data = JSON.parse(state);
      Object.entries(data).forEach(([key, value]) => {
        this.element.setAttribute(key, value as string);
      });
    } catch (_e) {
      // ignore parse errors
    }
  }

  static applyMarkerState(element: SVGElement, markerState: Record<string, string>): void {
    Object.entries(markerState).forEach(([prefix, pos]) => {
      const marker = document.getElementById(prefix + element.id);
      if (marker) {
        const [cx, cy] = pos.split(",");
        marker.setAttribute("cx", cx);
        marker.setAttribute("cy", cy);
      }
    });
  }

  static captureState(element: SVGElement): string {
    const data: Record<string, string> = {};
    const tag = element.tagName.toLowerCase();
    const geoAttrs = GEO_ATTRS[tag] || ["d"];
    const styleAttrs = STYLE_ATTRS;
    [...geoAttrs, ...styleAttrs].forEach((attr) => {
      const val = element.getAttribute(attr);
      if (val) data[attr] = val;
    });
    return JSON.stringify(data);
  }

  static captureMarkerState(element: SVGElement): Record<string, string> {
    const markerState: Record<string, string> = {};
    const markers = findMarkersForElement(element.id);
    const prefixes = getMarkerPrefixesForElement(element);
    markers.forEach((marker) => {
      const prefix = prefixes.find((p) => marker.id.startsWith(p));
      if (prefix) {
        const cx = marker.getAttribute("cx") || "0";
        const cy = marker.getAttribute("cy") || "0";
        markerState[prefix] = `${cx},${cy}`;
      }
    });
    return markerState;
  }
}
