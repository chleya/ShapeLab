import { setState, getState } from "../stateManager";
import { getMarkerPrefixesForElement } from "../elements/marker";
import { LayerManager } from "./layerManager";

const HIGHLIGHT_COLOR = "#58a6ff";
const GROUP_HIGHLIGHT_COLOR = "#f0883e";

export class SelectionManager {
  static select(el: SVGElement, additive: boolean = false): void {
    if (getState().isDrawing) return;
    if (LayerManager.isElementLayerLocked(el)) return;
    if (!LayerManager.isElementLayerVisible(el)) return;

    // 如果点击的是组内的元素，改为选择整个组
    const parentGroup = el.parentElement;
    if (parentGroup && parentGroup.getAttribute("data-group") === "true") {
      el = parentGroup as unknown as SVGElement;
    }

    if (!additive) {
      SelectionManager.unSelectAll();
    }

    if (el.getAttribute("data-selected") === "true") {
      SelectionManager.deselect(el);
      return;
    }

    const origStroke = el.getAttribute("stroke") || "#ffffff";
    el.setAttribute("data-original-stroke", origStroke);
    el.setAttribute("data-selected", "true");

    // 组元素使用不同的高亮颜色
    const isGroup = el.getAttribute("data-group") === "true";
    el.setAttribute("stroke", isGroup ? GROUP_HIGHLIGHT_COLOR : HIGHLIGHT_COLOR);

    const current = getState().selectedElements;
    const next = additive ? [...current, el] : [el];
    setState((s) => ({ ...s, selectedElement: el, selectedElements: next, originalStroke: origStroke }));

    // 只有非组元素才显示 marker
    if (!isGroup) {
      const prefixes = getMarkerPrefixesForElement(el);
      prefixes.forEach((prefix) => {
        const m = document.getElementById(prefix + el.id);
        if (m) m.setAttribute("visibility", "visible");
      });
    }
  }

  static deselect(el: SVGElement): void {
    const origStroke = el.getAttribute("data-original-stroke") || "#ffffff";
    el.removeAttribute("data-selected");
    el.removeAttribute("data-original-stroke");
    el.setAttribute("stroke", origStroke);

    const isGroup = el.getAttribute("data-group") === "true";
    if (!isGroup) {
      const prefixes = getMarkerPrefixesForElement(el);
      prefixes.forEach((prefix) => {
        const m = document.getElementById(prefix + el.id);
        if (m) m.setAttribute("visibility", "hidden");
      });
    }

    const remaining = getState().selectedElements.filter((e) => e !== el);
    const lastSelected = remaining.length > 0 ? remaining[remaining.length - 1] : null;
    setState((s) => ({ ...s, selectedElement: lastSelected, selectedElements: remaining }));
  }

  static selectAll(): void {
    const canvas = document.getElementById("canvas");
    if (!canvas) return;
    const elements = canvas.querySelectorAll("#elements .layer > *");
    SelectionManager.unSelectAll();
    elements.forEach((el) => {
      const svgEl = el as SVGElement;
      // 跳过组内的子元素，只选择顶层元素和组
      if (el.parentElement?.getAttribute("data-group") === "true") return;
      if (!LayerManager.isElementLayerLocked(svgEl) && LayerManager.isElementLayerVisible(svgEl)) {
        SelectionManager.select(svgEl, true);
      }
    });
  }

  static unSelectAll(): void {
    setState((s) => ({ ...s, selectedElement: null, selectedElements: [], originalStroke: null }));
    const canvas = document.getElementById("canvas");
    if (!canvas) return;
    const markers = canvas.querySelectorAll("#markers circle");
    markers.forEach((m) => m.setAttribute("visibility", "hidden"));
    const selected = canvas.querySelectorAll('#elements [data-selected="true"]');
    selected.forEach((el) => {
      const svgEl = el as SVGElement;
      const origStroke = svgEl.getAttribute("data-original-stroke") || "#ffffff";
      svgEl.removeAttribute("data-selected");
      svgEl.removeAttribute("data-original-stroke");
      svgEl.setAttribute("stroke", origStroke);
    });
  }

  static getSelectedElements(): SVGElement[] {
    return getState().selectedElements;
  }

  static isGroupSelected(): boolean {
    const selected = getState().selectedElements;
    return selected.some((el) => el.getAttribute("data-group") === "true");
  }
}
