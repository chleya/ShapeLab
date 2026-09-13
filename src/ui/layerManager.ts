import { getState, setState } from "../stateManager";

export interface LayerInfo {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
}

export class LayerManager {
  static init(): void {
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) return;
    const existingLayers = elementsGroup.querySelectorAll(".layer");
    if (existingLayers.length === 0) {
      const layer = LayerManager.addLayer("Layer 1");
      setState((s) => ({ ...s, activeLayerId: layer.id }));
    } else {
      const current = getState().activeLayerId;
      const exists = document.getElementById(current);
      if (!exists || !exists.classList.contains("layer")) {
        setState((s) => ({ ...s, activeLayerId: existingLayers[0].id }));
      }
    }
  }

  static addLayer(name?: string): SVGGElement {
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) throw new Error("Elements group not found");
    const layerCount = elementsGroup.querySelectorAll(".layer").length;
    const id = `layer-${Date.now()}`;
    const layerName = name || `Layer ${layerCount + 1}`;

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("id", id);
    g.setAttribute("class", "layer");
    g.setAttribute("data-layer-name", layerName);
    g.setAttribute("data-layer-visible", "true");
    g.setAttribute("data-layer-locked", "false");
    g.setAttribute("data-layer-opacity", "1");
    elementsGroup.appendChild(g);

    return g;
  }

  static removeLayer(layerId: string): void {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) return;
    const layers = elementsGroup.querySelectorAll(".layer");
    if (layers.length <= 1) return;
    layer.remove();
    const remaining = elementsGroup.querySelectorAll(".layer");
    if (remaining.length > 0) {
      const firstId = remaining[0].id;
      if (getState().activeLayerId === layerId) {
        setState((s) => ({ ...s, activeLayerId: firstId }));
      }
    }
  }

  static getActiveLayer(): SVGGElement | null {
    const layer = document.getElementById(getState().activeLayerId);
    if (layer && layer.classList.contains("layer")) return layer as unknown as SVGGElement;
    const elementsGroup = document.getElementById("elements");
    if (elementsGroup) {
      const first = elementsGroup.querySelector(".layer");
      if (first) return first as SVGGElement;
    }
    return null;
  }

  static setActiveLayer(layerId: string): void {
    const layer = document.getElementById(layerId);
    if (!layer || !layer.classList.contains("layer")) return;
    setState((s) => ({ ...s, activeLayerId: layerId }));
  }

  static toggleVisibility(layerId: string): void {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    const isVisible = layer.getAttribute("data-layer-visible") !== "false";
    layer.setAttribute("data-layer-visible", isVisible ? "false" : "true");
    layer.style.display = isVisible ? "none" : "";
  }

  static toggleLock(layerId: string): void {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    const isLocked = layer.getAttribute("data-layer-locked") === "true";
    layer.setAttribute("data-layer-locked", isLocked ? "false" : "true");
  }

  static isLayerLocked(layerId: string): boolean {
    const layer = document.getElementById(layerId);
    if (!layer) return false;
    return layer.getAttribute("data-layer-locked") === "true";
  }

  static isLayerVisible(layerId: string): boolean {
    const layer = document.getElementById(layerId);
    if (!layer) return true;
    return layer.getAttribute("data-layer-visible") !== "false";
  }

  static getLayerForElement(el: SVGElement): SVGGElement | null {
    const parent = el.parentElement;
    if (!parent) return null;
    if (parent.classList.contains("layer")) return parent as unknown as SVGGElement;
    return null;
  }

  static isElementLayerLocked(el: SVGElement): boolean {
    const layer = LayerManager.getLayerForElement(el);
    if (!layer) return false;
    return LayerManager.isLayerLocked(layer.id);
  }

  static isElementLayerVisible(el: SVGElement): boolean {
    const layer = LayerManager.getLayerForElement(el);
    if (!layer) return true;
    return LayerManager.isLayerVisible(layer.id);
  }

  static renameLayer(layerId: string, name: string): void {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    layer.setAttribute("data-layer-name", name);
  }

  static setOpacity(layerId: string, opacity: number): void {
    const layer = document.getElementById(layerId);
    if (!layer) return;
    const clamped = Math.max(0, Math.min(1, opacity));
    layer.setAttribute("data-layer-opacity", clamped.toString());
    layer.setAttribute("opacity", clamped.toString());
  }

  static getOpacity(layerId: string): number {
    const layer = document.getElementById(layerId);
    if (!layer) return 1;
    const val = parseFloat(layer.getAttribute("data-layer-opacity") || "1");
    return isNaN(val) ? 1 : val;
  }

  static getLayers(): LayerInfo[] {
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) return [];
    const layers: LayerInfo[] = [];
    elementsGroup.querySelectorAll(".layer").forEach((g) => {
      const el = g as SVGGElement;
      layers.push({
        id: el.id,
        name: el.getAttribute("data-layer-name") || el.id,
        visible: el.getAttribute("data-layer-visible") !== "false",
        locked: el.getAttribute("data-layer-locked") === "true",
        opacity: parseFloat(el.getAttribute("data-layer-opacity") || "1") || 1,
      });
    });
    return layers;
  }
}
