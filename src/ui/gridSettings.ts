import { getState, setState } from "../stateManager";
import { UnitManager } from "./unitManager";

export class GridSettings {
  private static dialog: HTMLDivElement | null = null;

  static show(): void {
    if (GridSettings.dialog) {
      GridSettings.dialog.remove();
    }

    const state = getState();
    const gridSpacing = state.gridSpacing || 10;
    const snapDistance = state.snapDistance || 10;

    const dialog = document.createElement("div");
    dialog.id = "grid-settings-dialog";
    dialog.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 300px; color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "网格与捕捉设置";
    title.style.cssText = "margin:0 0 16px 0; font-size:16px; color:#58a6ff;";
    dialog.appendChild(title);

    const createField = (labelText: string, value: number, id: string, min: number, max: number, step: number) => {
      const item = document.createElement("div");
      item.style.cssText = "margin-bottom:12px;";

      const label = document.createElement("label");
      label.textContent = labelText;
      label.style.cssText = "display:block; margin-bottom:4px; font-size:13px; color:#8b949e;";
      item.appendChild(label);

      const input = document.createElement("input");
      input.type = "number";
      input.id = id;
      input.value = value.toString();
      input.min = min.toString();
      input.max = max.toString();
      input.step = step.toString();
      input.style.cssText = `
        width: 100%; padding: 6px 8px; background: #0d1117; border: 1px solid #30363d;
        border-radius: 4px; color: #e6edf3; font-size: 14px; box-sizing: border-box;
      `;
      item.appendChild(input);

      return item;
    };

    dialog.appendChild(createField(`网格间距 (${UnitManager.getUnitShortLabel()})`, UnitManager.pxToUnit(gridSpacing), "grid-spacing-input", 1, 1000, 1));
    dialog.appendChild(createField(`捕捉距离 (${UnitManager.getUnitShortLabel()})`, UnitManager.pxToUnit(snapDistance), "snap-distance-input", 1, 100, 1));

    const note = document.createElement("div");
    note.textContent = `当前单位: ${UnitManager.getUnitLabel()} (${UnitManager.getUnitShortLabel()})`;
    note.style.cssText = "font-size:11px; color:#8b949e; margin-bottom:12px;";
    dialog.appendChild(note);

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display:flex; gap:8px; justify-content:flex-end;";

    const okBtn = document.createElement("button");
    okBtn.textContent = "确定";
    okBtn.style.cssText = `
      padding:6px 16px; background:#238636; border:1px solid #2ea043;
      border-radius:4px; color:#ffffff; cursor:pointer; font-size:13px; font-weight:bold;
    `;
    okBtn.addEventListener("click", () => {
      const spacingInput = document.getElementById("grid-spacing-input") as HTMLInputElement;
      const distanceInput = document.getElementById("snap-distance-input") as HTMLInputElement;

      const newSpacing = UnitManager.unitToPx(parseFloat(spacingInput?.value || "10"));
      const newDistance = UnitManager.unitToPx(parseFloat(distanceInput?.value || "10"));

      setState((s) => ({
        ...s,
        gridSpacing: Math.max(1, newSpacing),
        snapDistance: Math.max(1, newDistance),
      }));

      GridSettings.close();
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = `
      padding:6px 16px; background:#21262d; border:1px solid #30363d;
      border-radius:4px; color:#c9d1d9; cursor:pointer; font-size:13px;
    `;
    cancelBtn.addEventListener("click", () => GridSettings.close());

    buttonBar.appendChild(cancelBtn);
    buttonBar.appendChild(okBtn);
    dialog.appendChild(buttonBar);

    const overlay = document.createElement("div");
    overlay.id = "grid-settings-overlay";
    overlay.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;";
    overlay.addEventListener("click", () => GridSettings.close());

    document.body.appendChild(overlay);
    document.body.appendChild(dialog);
    GridSettings.dialog = dialog;
  }

  static close(): void {
    const overlay = document.getElementById("grid-settings-overlay");
    if (overlay) overlay.remove();
    if (GridSettings.dialog) {
      GridSettings.dialog.remove();
      GridSettings.dialog = null;
    }
  }
}
