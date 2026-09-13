import { setState, getState, subscribe } from "../stateManager";
import { LayerManager } from "./layerManager";
import { SnapSettings } from "./snapSettings";
import { GridSettings } from "./gridSettings";
import { UnitManager, DrawingUnit } from "./unitManager";

export class StatusBar {
  constructor() {
    this.attachListeners();
    this.updateInitialDisplay();
    subscribe(() => this.updateLayerDisplay());
  }

  private attachListeners(): void {
    const oSnapBtn = document.getElementById("o-snap");
    if (oSnapBtn) {
      oSnapBtn.addEventListener("click", () => {
        setState((s) => ({ ...s, oSnap: !s.oSnap }));
        this.updateToggleButton("o-snap", getState().oSnap);
      });
      oSnapBtn.addEventListener("dblclick", () => {
        SnapSettings.show();
      });
    }

    const orthoBtn = document.getElementById("ortho");
    if (orthoBtn) {
      orthoBtn.addEventListener("click", () => {
        setState((s) => ({ ...s, ortho: !s.ortho }));
        this.updateToggleButton("ortho", getState().ortho);
      });
    }

    const unitSelect = document.getElementById("unit-select") as HTMLSelectElement;
    if (unitSelect) {
      unitSelect.addEventListener("change", () => {
        UnitManager.setUnit(unitSelect.value as DrawingUnit);
      });
    }

    const gridSettingsBtn = document.getElementById("grid-settings-button");
    if (gridSettingsBtn) {
      gridSettingsBtn.addEventListener("click", () => {
        GridSettings.show();
      });
    }
  }

  private updateInitialDisplay(): void {
    this.updateToggleButton("o-snap", getState().oSnap);
    this.updateToggleButton("ortho", getState().ortho);
    this.updateLayerDisplay();
  }

  private updateToggleButton(elementId: string, isActive: boolean): void {
    const btn = document.getElementById(elementId);
    if (btn) {
      btn.style.color = isActive ? "#fff" : "#8b949e";
      btn.style.fontWeight = isActive ? "bold" : "normal";
    }
  }

  private updateLayerDisplay(): void {
    const el = document.getElementById("layer-name-display");
    if (!el) return;
    const layer = LayerManager.getActiveLayer();
    if (layer) {
      el.textContent = layer.getAttribute("data-layer-name") || layer.id;
    } else {
      el.textContent = "-";
    }
  }
}
