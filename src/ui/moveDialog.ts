import { pushCommand } from "../stateManager";
import { MoveCommand } from "../commands/MoveCommand";
import { SelectionManager } from "./selectionManager";
import { MOVE_DISPATCH } from "./selectTool";
import { UnitManager } from "./unitManager";

export class MoveDialog {
  private static dialog: HTMLDivElement | null = null;

  static show(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    if (MoveDialog.dialog) {
      MoveDialog.dialog.remove();
    }

    const dialog = document.createElement("div");
    dialog.id = "move-dialog";
    dialog.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 320px; color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "精确移动";
    title.style.cssText = "margin: 0 0 16px 0; font-size: 16px; color: #e6edf3;";
    dialog.appendChild(title);

    const modeLabel = document.createElement("div");
    modeLabel.style.cssText = "margin-bottom: 12px; font-size: 13px; color: #8b949e;";
    modeLabel.textContent = `选中 ${selected.length} 个元素 · 当前单位: ${UnitManager.getUnitShortLabel()}`;
    dialog.appendChild(modeLabel);

    const tabContainer = document.createElement("div");
    tabContainer.style.cssText = "display: flex; gap: 8px; margin-bottom: 16px;";

    const dxTab = document.createElement("button");
    dxTab.textContent = "增量 (dx/dy)";
    dxTab.style.cssText = "flex:1; padding:8px; border:1px solid #30363d; border-radius:4px; background:#21262d; color:#c9d1d9; cursor:pointer; font-size:13px;";
    const polarTab = document.createElement("button");
    polarTab.textContent = "极坐标 (距离/角度)";
    polarTab.style.cssText = "flex:1; padding:8px; border:1px solid #30363d; border-radius:4px; background:#21262d; color:#c9d1d9; cursor:pointer; font-size:13px;";

    tabContainer.appendChild(dxTab);
    tabContainer.appendChild(polarTab);
    dialog.appendChild(tabContainer);

    const dxPanel = document.createElement("div");
    dxPanel.id = "dx-panel";

    const dxInput = MoveDialog.createField("水平偏移 (dx)", 0, "dx-input");
    const dyInput = MoveDialog.createField("垂直偏移 (dy)", 0, "dy-input");
    dxPanel.appendChild(dxInput);
    dxPanel.appendChild(dyInput);
    dialog.appendChild(dxPanel);

    const polarPanel = document.createElement("div");
    polarPanel.id = "polar-panel";
    polarPanel.style.display = "none";

    const distInput = MoveDialog.createField("距离", 0, "dist-input");
    const angleInput = MoveDialog.createField("角度 (度)", 0, "angle-input");
    polarPanel.appendChild(distInput);
    polarPanel.appendChild(angleInput);
    dialog.appendChild(polarPanel);

    let isPolar = false;

    dxTab.addEventListener("click", () => {
      isPolar = false;
      dxTab.style.background = "#388bfd";
      dxTab.style.color = "#fff";
      polarTab.style.background = "#21262d";
      polarTab.style.color = "#c9d1d9";
      dxPanel.style.display = "block";
      polarPanel.style.display = "none";
    });

    polarTab.addEventListener("click", () => {
      isPolar = true;
      polarTab.style.background = "#388bfd";
      polarTab.style.color = "#fff";
      dxTab.style.background = "#21262d";
      dxTab.style.color = "#c9d1d9";
      dxPanel.style.display = "none";
      polarPanel.style.display = "block";
    });

    dxTab.click();

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display: flex; gap: 8px; margin-top: 16px; justify-content: flex-end;";

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding: 8px 16px; border: 1px solid #30363d; border-radius: 4px; background: #21262d; color: #c9d1d9; cursor: pointer; font-size: 13px;";
    cancelBtn.addEventListener("click", () => MoveDialog.close());

    const okBtn = document.createElement("button");
    okBtn.textContent = "确定";
    okBtn.style.cssText = "padding: 8px 16px; border: none; border-radius: 4px; background: #388bfd; color: #fff; cursor: pointer; font-size: 13px;";
    okBtn.addEventListener("click", () => {
      let dx: number;
      let dy: number;

      if (isPolar) {
        const distVal = parseFloat((document.getElementById("dist-input") as HTMLInputElement)?.value || "0");
        const angleVal = parseFloat((document.getElementById("angle-input") as HTMLInputElement)?.value || "0");
        const distPx = UnitManager.unitToPx(distVal);
        const rad = (angleVal * Math.PI) / 180;
        dx = distPx * Math.cos(rad);
        dy = distPx * Math.sin(rad);
      } else {
        const dxVal = parseFloat((document.getElementById("dx-input") as HTMLInputElement)?.value || "0");
        const dyVal = parseFloat((document.getElementById("dy-input") as HTMLInputElement)?.value || "0");
        dx = UnitManager.unitToPx(dxVal);
        dy = UnitManager.unitToPx(dyVal);
      }

      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        selected.forEach((el) => {
          const oldAttrs = MoveCommand.captureAttrs(el);
          const tag = el.tagName.toLowerCase();
          const mover = MOVE_DISPATCH[tag];
          if (mover) mover(el, dx, dy);
          const newAttrs = MoveCommand.captureAttrs(el);
          newAttrs["_dx"] = dx.toString();
          newAttrs["_dy"] = dy.toString();
          const oldWithDx = { ...oldAttrs, "_dx": "0", "_dy": "0" };
          pushCommand(new MoveCommand(el, oldWithDx, newAttrs));
        });
      }

      MoveDialog.close();
    });

    buttonBar.appendChild(cancelBtn);
    buttonBar.appendChild(okBtn);
    dialog.appendChild(buttonBar);

    document.body.appendChild(dialog);
    MoveDialog.dialog = dialog;

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") MoveDialog.close();
      if (e.key === "Enter") okBtn.click();
    });

    (document.getElementById("dx-input") as HTMLInputElement)?.focus();
  }

  static close(): void {
    if (MoveDialog.dialog) {
      MoveDialog.dialog.remove();
      MoveDialog.dialog = null;
    }
  }

  private static createField(labelText: string, value: number, id: string): HTMLDivElement {
    const item = document.createElement("div");
    item.style.cssText = "margin-bottom: 12px;";

    const label = document.createElement("label");
    label.textContent = labelText;
    label.style.cssText = "display: block; margin-bottom: 4px; font-size: 13px; color: #8b949e;";
    item.appendChild(label);

    const input = document.createElement("input");
    input.type = "number";
    input.id = id;
    input.value = value.toString();
    input.step = "0.1";
    input.style.cssText = `
      width: 100%; padding: 8px; border: 1px solid #30363d; border-radius: 4px;
      background: #0d1117; color: #e6edf3; font-size: 14px; box-sizing: border-box;
    `;
    item.appendChild(input);

    return item;
  }
}
