import { Canvas } from "../canvas";
import { ElementInitializer } from "../elements/elementInitializer";
import { LayerManager } from "./layerManager";
import { setState, getState } from "../stateManager";
import { SelectionManager } from "./selectionManager";
import { ExportManager } from "./exportManager";

export class ApplicationBar {
  constructor() {
    this.attachListeners();
  }

  private attachListeners(): void {
    const menuBtn = document.getElementById("menu-button");
    if (menuBtn) {
      menuBtn.addEventListener("mouseup", this.handleMenuClick);
    }

    const menu = document.getElementById("menu");
    if (menu) {
      menu.addEventListener("focusout", this.handleMenuFocusOut);
    }

    const openBtn = document.getElementById("open-button");
    if (openBtn) {
      openBtn.addEventListener("mouseup", this.handleOpen);
    }

    const saveBtn = document.getElementById("save-button");
    if (saveBtn) {
      saveBtn.addEventListener("mouseup", this.handleSave);
    }

    const exportPngBtn = document.getElementById("export-png-button");
    if (exportPngBtn) {
      exportPngBtn.addEventListener("mouseup", this.handleExportPNG);
    }

    const printBtn = document.getElementById("print-button");
    if (printBtn) {
      printBtn.addEventListener("mouseup", this.handlePrint);
    }
  }

  private handleMenuClick = (): void => {
    const menu = document.getElementById("menu");
    if (menu) {
      if (menu.style.display === "none" || !menu.style.display) {
        menu.style.display = "block";
        (menu as HTMLElement).focus();
      } else {
        menu.style.display = "none";
      }
    }
  };

  private handleMenuFocusOut = (): void => {
    const menu = document.getElementById("menu");
    if (menu) {
      menu.style.display = "none";
    }
  };

  private handleOpen = (): void => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".svg";
    input.addEventListener("change", (event: Event) => {
      const files = (event.target as HTMLInputElement).files;
      const file = files ? files[0] : null;
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result !== "string") return;
        const svgContent = result;
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgContent, "image/svg+xml");

        SelectionManager.unSelectAll();
        const elementsGroup = document.getElementById("elements");
        if (elementsGroup) elementsGroup.innerHTML = "";
        getState().undoStack.length = 0;
        getState().redoStack.length = 0;

        const importedLayers = doc.querySelectorAll("[data-name]");
        let firstImportedLayerId: string | null = null;
        if (importedLayers.length > 0) {
          importedLayers.forEach((layerEl) => {
            const name = layerEl.getAttribute("data-name") || "Layer";
            const layer = LayerManager.addLayer(name);
            if (!firstImportedLayerId) firstImportedLayerId = layer.id;
            const opacity = layerEl.getAttribute("opacity");
            if (opacity) {
              layer.setAttribute("data-layer-opacity", opacity);
              layer.setAttribute("opacity", opacity);
            }
            const shapes = layerEl.querySelectorAll("line, rect, circle, path, text");
            shapes.forEach((shape) => {
              const imported = document.importNode(shape, true);
              if (imported instanceof SVGElement) {
                layer.appendChild(imported);
                ElementInitializer.initialize(imported);
              }
            });
          });
        } else {
          const layer = LayerManager.addLayer("Imported");
          firstImportedLayerId = layer.id;
          const shapes = doc.querySelectorAll("line, rect, circle, path, text");
          shapes.forEach((shape) => {
            const imported = document.importNode(shape, true);
            if (imported instanceof SVGElement) {
              layer.appendChild(imported);
              ElementInitializer.initialize(imported);
            }
          });
        }
        if (firstImportedLayerId) {
          const layerId = firstImportedLayerId;
          setState((s) => ({ ...s, activeLayerId: layerId }));
        }
      };
      reader.readAsText(file);
    });
    input.click();
    const menu = document.getElementById("menu");
    if (menu) menu.style.display = "none";
  };

  private handleSave = (): void => {
    const canvas = Canvas.getCanvasElement();
    const clone = canvas.cloneNode(true) as SVGElement;
    const markers = clone.querySelectorAll("#markers");
    markers.forEach((m) => m.remove());
    const rubberBand = clone.querySelector("#rubber-band");
    if (rubberBand) rubberBand.remove();
    const grid = clone.querySelector("#grid");
    if (grid) grid.innerHTML = "";
    const selected = clone.querySelectorAll('[data-selected="true"]');
    selected.forEach((el) => {
      const svgEl = el as SVGElement;
      const origStroke = svgEl.getAttribute("data-original-stroke") || "#ffffff";
      svgEl.removeAttribute("data-selected");
      svgEl.removeAttribute("data-original-stroke");
      svgEl.setAttribute("stroke", origStroke);
    });
    clone.querySelectorAll(".layer").forEach((layer) => {
      layer.removeAttribute("data-layer-locked");
      layer.removeAttribute("data-layer-visible");
      layer.removeAttribute("data-layer-opacity");
      const name = layer.getAttribute("data-layer-name");
      if (name) layer.setAttribute("data-name", name);
      layer.removeAttribute("data-layer-name");
      layer.removeAttribute("class");
    });
    const svgData = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "drawing.svg";
    a.click();
    URL.revokeObjectURL(url);
    const menu = document.getElementById("menu");
    if (menu) menu.style.display = "none";
  };

  private handleExportPNG = (): void => {
    ExportManager.exportToPNG();
    const menu = document.getElementById("menu");
    if (menu) menu.style.display = "none";
  };

  private handlePrint = (): void => {
    ExportManager.printCanvas();
    const menu = document.getElementById("menu");
    if (menu) menu.style.display = "none";
  };
}
