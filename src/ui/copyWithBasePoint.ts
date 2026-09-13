import { getState, setState } from "../stateManager";
import { Canvas } from "../canvas";
import { SelectionManager } from "./selectionManager";
import { isCanvasBackground } from "../utility";

type CopyStep = "idle" | "selectBasePoint";

interface ClipboardEntry {
  tag: string;
  attrs: Record<string, string>;
  textContent: string | null;
  baseOffset: { x: number; y: number };
}

export class CopyWithBasePoint {
  private static step: CopyStep = "idle";
  private static basePoint: { x: number; y: number } | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;
  private static clipboard: ClipboardEntry[] = [];
  private static baseOffset: { x: number; y: number } = { x: 0, y: 0 };

  static startCopy(): void {
    if (CopyWithBasePoint.step !== "idle") {
      CopyWithBasePoint.stop();
      return;
    }

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) {
      CopyWithBasePoint.updateStatus("请先选择要复制的元素");
      return;
    }

    CopyWithBasePoint.step = "selectBasePoint";
    CopyWithBasePoint.basePoint = null;

    CopyWithBasePoint.clickHandler = CopyWithBasePoint.handleClick;
    CopyWithBasePoint.keyHandler = CopyWithBasePoint.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", CopyWithBasePoint.clickHandler);
    window.addEventListener("keydown", CopyWithBasePoint.keyHandler);

    CopyWithBasePoint.updateStatus("点击选择复制基点");
  }

  static startPaste(): void {
    if (CopyWithBasePoint.clipboard.length === 0) {
      CopyWithBasePoint.updateStatus("剪贴板为空，请先复制");
      return;
    }

    CopyWithBasePoint.step = "selectBasePoint";
    CopyWithBasePoint.basePoint = null;

    CopyWithBasePoint.clickHandler = CopyWithBasePoint.handlePasteClick;
    CopyWithBasePoint.keyHandler = CopyWithBasePoint.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", CopyWithBasePoint.clickHandler);
    window.addEventListener("keydown", CopyWithBasePoint.keyHandler);

    CopyWithBasePoint.updateStatus("点击选择粘贴基点");
  }

  static stop(): void {
    CopyWithBasePoint.step = "idle";
    CopyWithBasePoint.basePoint = null;

    if (CopyWithBasePoint.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", CopyWithBasePoint.clickHandler);
    }
    if (CopyWithBasePoint.keyHandler) {
      window.removeEventListener("keydown", CopyWithBasePoint.keyHandler);
    }

    CopyWithBasePoint.clickHandler = null;
    CopyWithBasePoint.keyHandler = null;

    CopyWithBasePoint.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return CopyWithBasePoint.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    CopyWithBasePoint.basePoint = { x: svgPoint.x, y: svgPoint.y };

    const selected = SelectionManager.getSelectedElements();
    CopyWithBasePoint.clipboard = [];
    CopyWithBasePoint.baseOffset = { x: svgPoint.x, y: svgPoint.y };

    selected.forEach((el) => {
      const tag = el.tagName.toLowerCase();
      const attrs: Record<string, string> = {};
      Array.from(el.attributes).forEach((attr) => {
        attrs[attr.name] = attr.value;
      });

      CopyWithBasePoint.clipboard.push({
        tag,
        attrs,
        textContent: el.textContent,
        baseOffset: { x: svgPoint.x, y: svgPoint.y },
      });
    });

    CopyWithBasePoint.updateStatus(`已复制 ${selected.length} 个元素，Ctrl+Shift+V 粘贴到基点`);
    CopyWithBasePoint.stop();
  }

  private static handlePasteClick(e: MouseEvent): void {
    const canvas = Canvas.getCanvasElement();
    const rect = canvas.getBoundingClientRect();
    const screenX = Math.round(e.clientX - rect.left);
    const screenY = Math.round(e.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);

    const dx = svgPoint.x - CopyWithBasePoint.baseOffset.x;
    const dy = svgPoint.y - CopyWithBasePoint.baseOffset.y;

    document.dispatchEvent(new CustomEvent("paste-with-offset", {
      detail: { dx, dy }
    }));

    CopyWithBasePoint.stop();
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      CopyWithBasePoint.stop();
    }
  }

  static getClipboard(): ClipboardEntry[] {
    return CopyWithBasePoint.clipboard;
  }

  static getBaseOffset(): { x: number; y: number } {
    return CopyWithBasePoint.baseOffset;
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
