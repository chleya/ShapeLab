import { SelectionManager } from "./selectionManager";
import { TransformManager } from "./transformManager";
import { pushCommand } from "../stateManager";
import { DeleteCommand, MultiDeleteCommand, ExtendCommand, ScaleCommand } from "../commands";
import { ExtendTool } from "./extendTool";
import { BreakTool } from "./breakTool";
import { TrimTool } from "./trimTool";
import { StretchTool } from "./stretchTool";
import { ScaleTool } from "./scaleTool";
import { MoveDialog } from "./moveDialog";
import { ScaleDialog } from "./scaleDialog";
import { CommandPalette } from "./commandPalette";
import { QuickSelect } from "./quickSelect";
import { MirrorTool } from "./mirrorTool";
import { CopyWithBasePoint } from "./copyWithBasePoint";
import { MatchProp } from "./matchProp";
import { ConstructionLine } from "./constructionLine";
import { ExplodeCommand } from "../commands/ExplodeCommand";

export class ContextMenu {
  private static menu: HTMLDivElement | null = null;

  static init(): void {
    ContextMenu.createMenu();
    document.addEventListener("contextmenu", ContextMenu.handleContextMenu);
    document.addEventListener("click", ContextMenu.hide);
  }

  private static createMenu(): void {
    if (document.getElementById("context-menu")) return;

    const menu = document.createElement("div");
    menu.id = "context-menu";
    menu.className = "context-menu";
    menu.style.cssText = `
      position: fixed;
      background: #1f1f1f;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 4px 0;
      min-width: 160px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.5);
      z-index: 10000;
      display: none;
      font-size: 13px;
    `;

    const items = [
      { label: "删除 (Delete)", action: () => ContextMenu.deleteSelected() },
      { label: "复制 (Ctrl+C)", action: () => ContextMenu.copySelected() },
      { label: "---" },
      { label: "旋转 +15° (Ctrl+R)", action: () => TransformManager.rotateSelected(15) },
      { label: "旋转 -15° (Ctrl+Shift+R)", action: () => TransformManager.rotateSelected(-15) },
      { label: "---" },
      { label: "左对齐", action: () => TransformManager.alignLeft() },
      { label: "右对齐", action: () => TransformManager.alignRight() },
      { label: "顶部对齐", action: () => TransformManager.alignTop() },
      { label: "底部对齐", action: () => TransformManager.alignBottom() },
      { label: "水平居中", action: () => TransformManager.alignHorizontalCenter() },
      { label: "垂直居中", action: () => TransformManager.alignVerticalCenter() },
      { label: "---" },
      { label: "置顶 (Ctrl+])", action: () => TransformManager.bringToFront() },
      { label: "置底 (Ctrl+[)", action: () => TransformManager.sendToBack() },
      { label: "---" },
      { label: "水平镜像", action: () => TransformManager.flipHorizontal() },
      { label: "垂直镜像", action: () => TransformManager.flipVertical() },
      { label: "---" },
      { label: "编组 (Ctrl+G)", action: () => TransformManager.groupSelected() },
      { label: "解组 (Ctrl+Shift+G)", action: () => TransformManager.ungroupSelected() },
      { label: "---" },
      { label: "矩形阵列 (3×3)", action: () => TransformManager.rectangularArray(3, 3, 50, 50) },
      { label: "环形阵列 (6个)", action: () => TransformManager.polarArray(6, 360) },
      { label: "---" },
      { label: "偏移 (10px)", action: () => TransformManager.offsetSelected(10, "right") },
      { label: "圆角 (R10)", action: () => TransformManager.filletSelected(10) },
      { label: "倒角 (10px)", action: () => TransformManager.chamferSelected(10) },
      { label: "---" },
      { label: "延伸 (X)", action: () => ExtendTool.start() },
      { label: "打断 (B)", action: () => BreakTool.start() },
      { label: "修剪 (Shift+T)", action: () => TrimTool.start() },
      { label: "拉伸 (S)", action: () => StretchTool.start() },
      { label: "交互缩放", action: () => ScaleTool.start() },
      { label: "延伸到最近 (选中直线)", action: () => ContextMenu.extendToNearest() },
      { label: "---" },
      { label: "放大 2×", action: () => ContextMenu.scaleSelected(2) },
      { label: "缩小 0.5×", action: () => ContextMenu.scaleSelected(0.5) },
      { label: "---" },
      { label: "精确移动 (Ctrl+Shift+M)", action: () => MoveDialog.show() },
      { label: "精确缩放 (Ctrl+Shift+S)", action: () => ScaleDialog.show() },
      { label: "---" },
      { label: "镜像 (Shift+M)", action: () => MirrorTool.start() },
      { label: "复制基点 (Ctrl+Shift+C)", action: () => CopyWithBasePoint.startCopy() },
      { label: "---" },
      { label: "快速选择 (Ctrl+Shift+Q)", action: () => QuickSelect.show() },
      { label: "命令面板 (Ctrl+Space)", action: () => CommandPalette.show() },
      { label: "---" },
      { label: "特性匹配 (Ctrl+Shift+P)", action: () => MatchProp.start() },
      { label: "分解 (Ctrl+Shift+X)", action: () => ContextMenu.explodeSelected() },
      { label: "构造线 (Shift+L)", action: () => ConstructionLine.start() },
    ];

    items.forEach((item) => {
      if (item.label === "---") {
        const divider = document.createElement("div");
        divider.style.cssText = "height:1px;background:#30363d;margin:4px 8px;";
        menu.appendChild(divider);
        return;
      }
      const menuItem = document.createElement("div");
      menuItem.className = "context-menu-item";
      menuItem.textContent = item.label;
      menuItem.style.cssText = `
        padding: 8px 16px;
        cursor: pointer;
        color: #c9d1d9;
        transition: background 0.15s;
      `;
      menuItem.addEventListener("mouseenter", () => {
        menuItem.style.background = "#21262d";
      });
      menuItem.addEventListener("mouseleave", () => {
        menuItem.style.background = "";
      });
      menuItem.addEventListener("click", () => {
        if (item.action) item.action();
        ContextMenu.hide();
      });
      menu.appendChild(menuItem);
    });

    document.body.appendChild(menu);
    ContextMenu.menu = menu;
  }

  private static handleContextMenu(event: MouseEvent): void {
    event.preventDefault();

    // 检查是否在画布上
    const target = event.target as SVGElement;
    if (!target.closest("#canvas")) return;

    ContextMenu.show(event.clientX, event.clientY);
  }

  private static show(x: number, y: number): void {
    if (!ContextMenu.menu) return;

    // 确保菜单不超出屏幕边界
    const menuWidth = 180;
    const menuHeight = 500;
    const finalX = Math.min(x, window.innerWidth - menuWidth - 10);
    const finalY = Math.min(y, window.innerHeight - menuHeight - 10);

    ContextMenu.menu.style.left = `${finalX}px`;
    ContextMenu.menu.style.top = `${finalY}px`;
    ContextMenu.menu.style.display = "block";
  }

  static hide(): void {
    if (ContextMenu.menu) {
      ContextMenu.menu.style.display = "none";
    }
  }

  private static deleteSelected(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;
    if (selected.length === 1) {
      pushCommand(new DeleteCommand(selected[0]));
    } else {
      pushCommand(new MultiDeleteCommand(selected));
    }
  }

  private static copySelected(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    document.dispatchEvent(new KeyboardEvent("keydown", {
      key: "c",
      ctrlKey: true,
      bubbles: true,
    }));
  }

  private static extendToNearest(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    const el = selected[0];
    if (el.tagName.toLowerCase() !== "line") return;

    const boundaryId = ExtendCommand.findNearestBoundary(el.id);
    if (!boundaryId) return;

    pushCommand(new ExtendCommand(el.id, boundaryId));
  }

  private static scaleSelected(factor: number): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      pushCommand(new ScaleCommand(el.id, factor));
    });
  }

  private static explodeSelected(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      pushCommand(new ExplodeCommand(el.id));
    });
  }
}
