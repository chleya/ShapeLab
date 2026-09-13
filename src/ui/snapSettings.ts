import { getState, setState } from "../stateManager";
import { SnapType } from "../utility";

interface SnapConfig {
  type: SnapType;
  label: string;
  description: string;
}

const SNAP_CONFIGS: SnapConfig[] = [
  { type: "endpoint", label: "端点", description: "捕捉线条/弧线的端点" },
  { type: "midpoint", label: "中点", description: "捕捉线条/弧线的中点" },
  { type: "center", label: "圆心", description: "捕捉圆/椭圆/弧线的圆心" },
  { type: "grid", label: "网格", description: "捕捉网格交叉点" },
  { type: "quadrant", label: "象限点", description: "捕捉圆的0°/90°/180°/270°点" },
  { type: "intersection", label: "交点", description: "捕捉两条线的交点" },
  { type: "perpendicular", label: "垂足", description: "捕捉点到直线的垂足" },
  { type: "tangent", label: "切点", description: "捕捉圆的切线切点" },
];

export class SnapSettings {
  private static dialog: HTMLDivElement | null = null;

  static show(): void {
    if (SnapSettings.dialog) {
      SnapSettings.dialog.remove();
    }

    const state = getState();
    const activeSnaps: SnapType[] = state.activeSnaps || [
      "endpoint", "midpoint", "center", "grid",
      "quadrant", "intersection", "perpendicular", "tangent",
    ];

    const dialog = document.createElement("div");
    dialog.id = "snap-settings-dialog";
    dialog.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 320px; color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "捕捉设置 (OSNAP Settings)";
    title.style.cssText = "margin:0 0 16px 0; font-size:16px; color:#58a6ff;";
    dialog.appendChild(title);

    const grid = document.createElement("div");
    grid.style.cssText = "display:grid; grid-template-columns:1fr 1fr; gap:8px;";

    SNAP_CONFIGS.forEach((config) => {
      const item = document.createElement("label");
      item.style.cssText = `
        display:flex; align-items:center; gap:8px; padding:8px;
        background: #0d1117; border: 1px solid #30363d; border-radius: 4px;
        cursor: pointer; font-size: 13px;
      `;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = activeSnaps.includes(config.type);
      checkbox.dataset.snapType = config.type || "";
      checkbox.style.cssText = "accent-color: #58a6ff; width:16px; height:16px;";

      const textContainer = document.createElement("div");
      const label = document.createElement("div");
      label.textContent = config.label;
      label.style.cssText = "font-weight:bold; color:#e6edf3;";
      const desc = document.createElement("div");
      desc.textContent = config.description;
      desc.style.cssText = "font-size:11px; color:#8b949e;";
      textContainer.appendChild(label);
      textContainer.appendChild(desc);

      item.appendChild(checkbox);
      item.appendChild(textContainer);
      grid.appendChild(item);
    });

    dialog.appendChild(grid);

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display:flex; gap:8px; margin-top:16px; justify-content:flex-end;";

    const selectAllBtn = document.createElement("button");
    selectAllBtn.textContent = "全选";
    selectAllBtn.style.cssText = `
      padding:6px 16px; background:#21262d; border:1px solid #30363d;
      border-radius:4px; color:#c9d1d9; cursor:pointer; font-size:13px;
    `;
    selectAllBtn.addEventListener("click", () => {
      dialog.querySelectorAll("input[type=checkbox]").forEach((cb) => {
        (cb as HTMLInputElement).checked = true;
      });
    });

    const clearAllBtn = document.createElement("button");
    clearAllBtn.textContent = "清除";
    clearAllBtn.style.cssText = `
      padding:6px 16px; background:#21262d; border:1px solid #30363d;
      border-radius:4px; color:#c9d1d9; cursor:pointer; font-size:13px;
    `;
    clearAllBtn.addEventListener("click", () => {
      dialog.querySelectorAll("input[type=checkbox]").forEach((cb) => {
        (cb as HTMLInputElement).checked = false;
      });
    });

    const okBtn = document.createElement("button");
    okBtn.textContent = "确定";
    okBtn.style.cssText = `
      padding:6px 16px; background:#238636; border:1px solid #2ea043;
      border-radius:4px; color:#ffffff; cursor:pointer; font-size:13px; font-weight:bold;
    `;
    okBtn.addEventListener("click", () => {
      const newSnaps: SnapType[] = [];
      dialog.querySelectorAll("input[type=checkbox]:checked").forEach((cb) => {
        const type = (cb as HTMLInputElement).dataset.snapType as SnapType;
        if (type) newSnaps.push(type);
      });

      setState((s) => ({
        ...s,
        oSnap: newSnaps.length > 0,
        activeSnaps: newSnaps,
      }));

      SnapSettings.close();
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = `
      padding:6px 16px; background:#21262d; border:1px solid #30363d;
      border-radius:4px; color:#c9d1d9; cursor:pointer; font-size:13px;
    `;
    cancelBtn.addEventListener("click", () => SnapSettings.close());

    buttonBar.appendChild(selectAllBtn);
    buttonBar.appendChild(clearAllBtn);
    buttonBar.appendChild(cancelBtn);
    buttonBar.appendChild(okBtn);
    dialog.appendChild(buttonBar);

    const overlay = document.createElement("div");
    overlay.id = "snap-settings-overlay";
    overlay.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;";
    overlay.addEventListener("click", () => SnapSettings.close());

    document.body.appendChild(overlay);
    document.body.appendChild(dialog);
    SnapSettings.dialog = dialog;
  }

  static close(): void {
    const overlay = document.getElementById("snap-settings-overlay");
    if (overlay) overlay.remove();
    if (SnapSettings.dialog) {
      SnapSettings.dialog.remove();
      SnapSettings.dialog = null;
    }
  }
}
