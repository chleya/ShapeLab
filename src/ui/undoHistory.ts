import { getState } from "../stateManager";

export class UndoHistory {
  private static panel: HTMLDivElement | null = null;

  static show(): void {
    if (UndoHistory.panel) {
      UndoHistory.close();
      return;
    }

    const state = getState();
    const undoStack = state.undoStack;
    const redoStack = state.redoStack;

    const panel = document.createElement("div");
    panel.id = "undo-history-panel";
    panel.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 360px; max-height: 500px;
      color: #c9d1d9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "操作历史";
    title.style.cssText = "margin: 0 0 16px 0; font-size: 16px; color: #e6edf3;";
    panel.appendChild(title);

    const undoSection = document.createElement("div");
    undoSection.style.cssText = "margin-bottom: 16px;";
    const undoTitle = document.createElement("div");
    undoTitle.style.cssText = "font-size: 12px; color: #8b949e; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;";
    undoTitle.textContent = `撤销栈 (${undoStack.length})`;
    undoSection.appendChild(undoTitle);

    const undoList = document.createElement("div");
    undoList.style.cssText = "max-height: 180px; overflow-y: auto;";
    if (undoStack.length === 0) {
      const empty = document.createElement("div");
      empty.style.cssText = "color: #484f58; font-size: 12px; padding: 4px 0;";
      empty.textContent = "（空）";
      undoList.appendChild(empty);
    } else {
      for (let i = undoStack.length - 1; i >= 0; i--) {
        const cmd = undoStack[i];
        const item = document.createElement("div");
        item.style.cssText = `
          padding: 4px 8px; font-size: 12px; border-radius: 3px; margin-bottom: 2px;
          color: ${i === undoStack.length - 1 ? "#e6edf3" : "#8b949e"};
          background: ${i === undoStack.length - 1 ? "#21262d" : "transparent"};
        `;
        const idx = document.createElement("span");
        idx.style.cssText = "color: #484f58; margin-right: 8px; font-family: monospace;";
        idx.textContent = `[${i + 1}]`;
        item.appendChild(idx);
        item.appendChild(document.createTextNode(cmd.description));
        undoList.appendChild(item);
      }
    }
    undoSection.appendChild(undoList);
    panel.appendChild(undoSection);

    const redoSection = document.createElement("div");
    const redoTitle = document.createElement("div");
    redoTitle.style.cssText = "font-size: 12px; color: #8b949e; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;";
    redoTitle.textContent = `重做栈 (${redoStack.length})`;
    redoSection.appendChild(redoTitle);

    const redoList = document.createElement("div");
    redoList.style.cssText = "max-height: 180px; overflow-y: auto;";
    if (redoStack.length === 0) {
      const empty = document.createElement("div");
      empty.style.cssText = "color: #484f58; font-size: 12px; padding: 4px 0;";
      empty.textContent = "（空）";
      redoList.appendChild(empty);
    } else {
      for (let i = redoStack.length - 1; i >= 0; i--) {
        const cmd = redoStack[i];
        const item = document.createElement("div");
        item.style.cssText = "padding: 4px 8px; font-size: 12px; border-radius: 3px; margin-bottom: 2px; color: #8b949e;";
        const idx = document.createElement("span");
        idx.style.cssText = "color: #484f58; margin-right: 8px; font-family: monospace;";
        idx.textContent = `[${i + 1}]`;
        item.appendChild(idx);
        item.appendChild(document.createTextNode(cmd.description));
        redoList.appendChild(item);
      }
    }
    redoSection.appendChild(redoList);
    panel.appendChild(redoSection);

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px;";

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "关闭";
    closeBtn.style.cssText = "padding: 8px 16px; border: 1px solid #30363d; border-radius: 4px; background: #21262d; color: #c9d1d9; cursor: pointer; font-size: 13px;";
    closeBtn.addEventListener("click", () => UndoHistory.close());
    buttonBar.appendChild(closeBtn);
    panel.appendChild(buttonBar);

    document.body.appendChild(panel);
    UndoHistory.panel = panel;

    panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") UndoHistory.close();
    });
  }

  static close(): void {
    if (UndoHistory.panel) {
      UndoHistory.panel.remove();
      UndoHistory.panel = null;
    }
  }
}
