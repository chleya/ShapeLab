import { SelectionManager } from "./selectionManager";
import { DrawingPanel } from "./drawingPanel";
import { TransformManager } from "./transformManager";
import { Canvas } from "../canvas";
import { ExtendTool } from "./extendTool";
import { BreakTool } from "./breakTool";
import { TrimTool } from "./trimTool";
import { StretchTool } from "./stretchTool";
import { ScaleTool } from "./scaleTool";
import { MoveDialog } from "./moveDialog";
import { ScaleDialog } from "./scaleDialog";
import { SnapSettings } from "./snapSettings";
import { GridSettings } from "./gridSettings";
import { MeasureTool } from "./measureTool";
import { DimensionTool } from "./dimensionTool";
import { ZoomWindow } from "./zoomWindow";
import { ViewManager } from "./viewManager";
import { ExportManager } from "./exportManager";
import { QuickSelect } from "./quickSelect";
import { MirrorTool } from "./mirrorTool";
import { CopyWithBasePoint } from "./copyWithBasePoint";
import { MatchProp } from "./matchProp";
import { ConstructionLine } from "./constructionLine";
import { ExplodeCommand } from "../commands/ExplodeCommand";
import { pushCommand } from "../stateManager";

interface CommandEntry {
  name: string;
  shortcut: string;
  category: string;
  action: () => void;
}

const COMMANDS: CommandEntry[] = [
  { name: "直线", shortcut: "L", category: "绘图", action: () => DrawingPanel.switchTool("line") },
  { name: "矩形", shortcut: "R", category: "绘图", action: () => DrawingPanel.switchTool("rectangle") },
  { name: "圆形", shortcut: "C", category: "绘图", action: () => DrawingPanel.switchTool("circle") },
  { name: "椭圆", shortcut: "E", category: "绘图", action: () => DrawingPanel.switchTool("ellipse") },
  { name: "弧线", shortcut: "A", category: "绘图", action: () => DrawingPanel.switchTool("arc") },
  { name: "折线", shortcut: "P", category: "绘图", action: () => DrawingPanel.switchTool("polyline") },
  { name: "多边形", shortcut: "G", category: "绘图", action: () => DrawingPanel.switchTool("polygon") },
  { name: "文本", shortcut: "T", category: "绘图", action: () => DrawingPanel.switchTool("text") },
  { name: "选择", shortcut: "V", category: "工具", action: () => DrawingPanel.switchTool("select") },
  { name: "延伸", shortcut: "X", category: "编辑", action: () => ExtendTool.start() },
  { name: "打断", shortcut: "B", category: "编辑", action: () => BreakTool.start() },
  { name: "修剪", shortcut: "Shift+T", category: "编辑", action: () => TrimTool.start() },
  { name: "拉伸", shortcut: "S", category: "编辑", action: () => StretchTool.start() },
  { name: "交互缩放", shortcut: "", category: "编辑", action: () => ScaleTool.start() },
  { name: "镜像", shortcut: "Shift+M", category: "编辑", action: () => MirrorTool.start() },
  { name: "精确移动", shortcut: "Ctrl+Shift+M", category: "编辑", action: () => MoveDialog.show() },
  { name: "精确缩放", shortcut: "Ctrl+Shift+S", category: "编辑", action: () => ScaleDialog.show() },
  { name: "旋转 +15°", shortcut: "Ctrl+R", category: "编辑", action: () => TransformManager.rotateSelected(15) },
  { name: "旋转 -15°", shortcut: "Ctrl+Shift+R", category: "编辑", action: () => TransformManager.rotateSelected(-15) },
  { name: "偏移", shortcut: "Ctrl+O", category: "编辑", action: () => TransformManager.offsetSelected(10, "right") },
  { name: "圆角", shortcut: "Ctrl+Shift+F", category: "编辑", action: () => TransformManager.filletSelected(10) },
  { name: "倒角", shortcut: "Ctrl+Shift+H", category: "编辑", action: () => TransformManager.chamferSelected(10) },
  { name: "编组", shortcut: "Ctrl+G", category: "编辑", action: () => TransformManager.groupSelected() },
  { name: "解组", shortcut: "Ctrl+Shift+G", category: "编辑", action: () => TransformManager.ungroupSelected() },
  { name: "水平翻转", shortcut: "", category: "编辑", action: () => TransformManager.flipHorizontal() },
  { name: "垂直翻转", shortcut: "", category: "编辑", action: () => TransformManager.flipVertical() },
  { name: "置顶", shortcut: "Ctrl+]", category: "编辑", action: () => TransformManager.bringToFront() },
  { name: "置底", shortcut: "Ctrl+[", category: "编辑", action: () => TransformManager.sendToBack() },
  { name: "测量", shortcut: "M", category: "工具", action: () => MeasureTool.startMeasure("distance") },
  { name: "标注", shortcut: "D", category: "工具", action: () => DimensionTool.startDimension() },
  { name: "缩放窗口", shortcut: "Z", category: "视图", action: () => ZoomWindow.start() },
  { name: "适应屏幕", shortcut: "F7", category: "视图", action: () => ViewManager.fitToScreen() },
  { name: "保存视图", shortcut: "F5", category: "视图", action: () => ViewManager.saveView() },
  { name: "恢复视图", shortcut: "F6", category: "视图", action: () => ViewManager.restoreView("default") },
  { name: "捕捉设置", shortcut: "F2", category: "设置", action: () => SnapSettings.show() },
  { name: "网格设置", shortcut: "F4", category: "设置", action: () => GridSettings.show() },
  { name: "全选", shortcut: "Ctrl+A", category: "选择", action: () => SelectionManager.selectAll() },
  { name: "取消选择", shortcut: "Escape", category: "选择", action: () => Canvas.unSelectAll() },
  { name: "快速选择", shortcut: "Ctrl+Shift+Q", category: "选择", action: () => QuickSelect.show() },
  { name: "复制基点", shortcut: "Ctrl+Shift+C", category: "编辑", action: () => CopyWithBasePoint.startCopy() },
  { name: "特性匹配", shortcut: "Ctrl+Shift+P", category: "编辑", action: () => MatchProp.start() },
  { name: "分解", shortcut: "Ctrl+Shift+X", category: "编辑", action: () => {
    const selected = SelectionManager.getSelectedElements();
    selected.forEach((el) => pushCommand(new ExplodeCommand(el.id)));
  }},
  { name: "构造线", shortcut: "Shift+L", category: "绘图", action: () => ConstructionLine.start() },
  { name: "导出 PNG", shortcut: "", category: "文件", action: () => ExportManager.exportToPNG() },
  { name: "打印", shortcut: "", category: "文件", action: () => ExportManager.printCanvas() },
];

export class CommandPalette {
  private static overlay: HTMLDivElement | null = null;
  private static input: HTMLInputElement | null = null;
  private static listEl: HTMLDivElement | null = null;
  private static filteredCommands: CommandEntry[] = [...COMMANDS];
  private static selectedIndex: number = 0;

  static show(): void {
    if (CommandPalette.overlay) {
      CommandPalette.close();
      return;
    }

    const overlay = document.createElement("div");
    overlay.id = "command-palette-overlay";
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.5); z-index: 20000;
      display: flex; justify-content: center; padding-top: 80px;
    `;

    const container = document.createElement("div");
    container.style.cssText = `
      width: 480px; max-height: 400px; background: #161b22;
      border: 1px solid #30363d; border-radius: 8px;
      box-shadow: 0 16px 64px rgba(0,0,0,0.5); overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;

    const input = document.createElement("input");
    input.id = "command-palette-input";
    input.type = "text";
    input.placeholder = "输入命令名称或快捷键…";
    input.style.cssText = `
      width: 100%; padding: 12px 16px; border: none; border-bottom: 1px solid #30363d;
      background: #0d1117; color: #e6edf3; font-size: 14px; box-sizing: border-box;
      outline: none;
    `;

    const list = document.createElement("div");
    list.id = "command-palette-list";
    list.style.cssText = `
      max-height: 340px; overflow-y: auto; padding: 4px 0;
    `;

    container.appendChild(input);
    container.appendChild(list);
    overlay.appendChild(container);
    document.body.appendChild(overlay);

    CommandPalette.overlay = overlay;
    CommandPalette.input = input;
    CommandPalette.listEl = list;
    CommandPalette.selectedIndex = 0;

    input.addEventListener("input", () => CommandPalette.filter());
    input.addEventListener("keydown", (e) => CommandPalette.handleKeyDown(e));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) CommandPalette.close();
    });

    CommandPalette.filter();
    input.focus();
  }

  static close(): void {
    if (CommandPalette.overlay) {
      CommandPalette.overlay.remove();
      CommandPalette.overlay = null;
      CommandPalette.input = null;
      CommandPalette.listEl = null;
    }
  }

  static isCurrentlyActive(): boolean {
    return CommandPalette.overlay !== null;
  }

  private static filter(): void {
    const query = CommandPalette.input?.value.toLowerCase().trim() ?? "";
    CommandPalette.filteredCommands = COMMANDS.filter((cmd) => {
      if (!query) return true;
      return cmd.name.toLowerCase().includes(query) ||
             cmd.shortcut.toLowerCase().includes(query) ||
             cmd.category.toLowerCase().includes(query);
    });
    CommandPalette.selectedIndex = 0;
    CommandPalette.renderList();
  }

  private static renderList(): void {
    if (!CommandPalette.listEl) return;
    CommandPalette.listEl.innerHTML = "";

    CommandPalette.filteredCommands.forEach((cmd, index) => {
      const item = document.createElement("div");
      item.style.cssText = `
        display: flex; align-items: center; padding: 8px 16px; cursor: pointer;
        color: ${index === CommandPalette.selectedIndex ? "#fff" : "#c9d1d9"};
        background: ${index === CommandPalette.selectedIndex ? "#388bfd" : "transparent"};
      `;

      const nameSpan = document.createElement("span");
      nameSpan.style.cssText = "flex: 1; font-size: 14px;";
      nameSpan.textContent = cmd.name;

      const categorySpan = document.createElement("span");
      categorySpan.style.cssText = "font-size: 11px; color: #8b949e; margin-right: 12px;";
      categorySpan.textContent = cmd.category;

      const shortcutSpan = document.createElement("span");
      shortcutSpan.style.cssText = `
        font-size: 11px; padding: 2px 6px; border-radius: 3px;
        background: #21262d; color: #8b949e; font-family: monospace;
      `;
      shortcutSpan.textContent = cmd.shortcut;

      item.appendChild(nameSpan);
      item.appendChild(categorySpan);
      item.appendChild(shortcutSpan);

      item.addEventListener("mouseenter", () => {
        CommandPalette.selectedIndex = index;
        CommandPalette.renderList();
      });

      item.addEventListener("click", () => {
        CommandPalette.execute(index);
      });

      CommandPalette.listEl!.appendChild(item);
    });
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      CommandPalette.close();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      CommandPalette.selectedIndex = Math.min(
        CommandPalette.selectedIndex + 1,
        CommandPalette.filteredCommands.length - 1
      );
      CommandPalette.renderList();
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      CommandPalette.selectedIndex = Math.max(CommandPalette.selectedIndex - 1, 0);
      CommandPalette.renderList();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      CommandPalette.execute(CommandPalette.selectedIndex);
      return;
    }
  }

  private static execute(index: number): void {
    const cmd = CommandPalette.filteredCommands[index];
    if (!cmd) return;

    CommandPalette.close();
    cmd.action();
  }
}
