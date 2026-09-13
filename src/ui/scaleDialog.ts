import { pushCommand } from "../stateManager";
import { ScaleCommand } from "../commands/ScaleCommand";
import { SelectionManager } from "./selectionManager";

export class ScaleDialog {
  private static dialog: HTMLDivElement | null = null;

  static show(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    if (ScaleDialog.dialog) {
      ScaleDialog.dialog.remove();
    }

    const dialog = document.createElement("div");
    dialog.id = "scale-dialog";
    dialog.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 300px; color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "精确缩放";
    title.style.cssText = "margin: 0 0 16px 0; font-size: 16px; color: #e6edf3;";
    dialog.appendChild(title);

    const info = document.createElement("div");
    info.style.cssText = "margin-bottom: 12px; font-size: 13px; color: #8b949e;";
    info.textContent = `选中 ${selected.length} 个元素`;
    dialog.appendChild(info);

    const factorField = ScaleDialog.createField("缩放因子", 1.5, "scale-factor-input");
    dialog.appendChild(factorField);

    const presetContainer = document.createElement("div");
    presetContainer.style.cssText = "display: flex; gap: 6px; margin-bottom: 16px; flex-wrap: wrap;";

    const presets = [
      { label: "0.25×", value: 0.25 },
      { label: "0.5×", value: 0.5 },
      { label: "0.75×", value: 0.75 },
      { label: "1.5×", value: 1.5 },
      { label: "2×", value: 2 },
      { label: "3×", value: 3 },
    ];

    presets.forEach((preset) => {
      const btn = document.createElement("button");
      btn.textContent = preset.label;
      btn.style.cssText = `
        padding: 4px 10px; border: 1px solid #30363d; border-radius: 4px;
        background: #21262d; color: #c9d1d9; cursor: pointer; font-size: 12px;
      `;
      btn.addEventListener("click", () => {
        const input = document.getElementById("scale-factor-input") as HTMLInputElement;
        if (input) input.value = preset.value.toString();
      });
      presetContainer.appendChild(btn);
    });
    dialog.appendChild(presetContainer);

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display: flex; gap: 8px; justify-content: flex-end;";

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding: 8px 16px; border: 1px solid #30363d; border-radius: 4px; background: #21262d; color: #c9d1d9; cursor: pointer; font-size: 13px;";
    cancelBtn.addEventListener("click", () => ScaleDialog.close());

    const okBtn = document.createElement("button");
    okBtn.textContent = "确定";
    okBtn.style.cssText = "padding: 8px 16px; border: none; border-radius: 4px; background: #388bfd; color: #fff; cursor: pointer; font-size: 13px;";
    okBtn.addEventListener("click", () => {
      const factor = parseFloat(
        (document.getElementById("scale-factor-input") as HTMLInputElement)?.value || "1"
      );

      if (factor > 0 && factor !== 1) {
        selected.forEach((el) => {
          pushCommand(new ScaleCommand(el.id, factor));
        });
      }

      ScaleDialog.close();
    });

    buttonBar.appendChild(cancelBtn);
    buttonBar.appendChild(okBtn);
    dialog.appendChild(buttonBar);

    document.body.appendChild(dialog);
    ScaleDialog.dialog = dialog;

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") ScaleDialog.close();
      if (e.key === "Enter") okBtn.click();
    });

    (document.getElementById("scale-factor-input") as HTMLInputElement)?.focus();
  }

  static close(): void {
    if (ScaleDialog.dialog) {
      ScaleDialog.dialog.remove();
      ScaleDialog.dialog = null;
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
    input.min = "0.01";
    input.step = "0.1";
    input.style.cssText = `
      width: 100%; padding: 8px; border: 1px solid #30363d; border-radius: 4px;
      background: #0d1117; color: #e6edf3; font-size: 14px; box-sizing: border-box;
    `;
    item.appendChild(input);

    return item;
  }
}
