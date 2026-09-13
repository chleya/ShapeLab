import { canSwitchTool, undo, redo, getState, executeCommand, pushCommand, setState } from "./stateManager";
import { DrawingPanel } from "./ui/drawingPanel";
import { Canvas } from "./canvas";
import { DeleteCommand, MultiDeleteCommand } from "./commands";
import { ElementInitializer } from "./elements/elementInitializer";
import { SelectionManager } from "./ui/selectionManager";
import { getElementsGroup } from "./elements/marker";
import { LayerManager } from "./ui/layerManager";
import { TransformManager } from "./ui/transformManager";
import { MeasureTool } from "./ui/measureTool";
import { DimensionTool } from "./ui/dimensionTool";
import { ViewManager } from "./ui/viewManager";
import { ZoomWindow } from "./ui/zoomWindow";
import { SnapSettings } from "./ui/snapSettings";
import { GridSettings } from "./ui/gridSettings";
import { ExtendTool } from "./ui/extendTool";
import { BreakTool } from "./ui/breakTool";
import { TrimTool } from "./ui/trimTool";
import { StretchTool } from "./ui/stretchTool";
import { ScaleTool } from "./ui/scaleTool";
import { MoveDialog } from "./ui/moveDialog";
import { ScaleDialog } from "./ui/scaleDialog";
import { CommandPalette } from "./ui/commandPalette";
import { QuickSelect } from "./ui/quickSelect";
import { MirrorTool } from "./ui/mirrorTool";
import { CopyWithBasePoint } from "./ui/copyWithBasePoint";
import { UndoHistory } from "./ui/undoHistory";
import { CoordInput } from "./ui/coordInput";
import { MatchProp } from "./ui/matchProp";
import { ConstructionLine } from "./ui/constructionLine";
import { ExplodeCommand } from "./commands/ExplodeCommand";
import { GEO_ATTRS, STYLE_ATTRS, CONFIG } from "./utility";

interface ClipboardEntry {
  tag: string;
  attrs: Record<string, string>;
  textContent: string | null;
}

let clipboard: ClipboardEntry[] = [];

function stopAllTools(): void {
  if (MeasureTool.isCurrentlyMeasuring()) MeasureTool.stopMeasure();
  if (DimensionTool.isCurrentlyDrawing()) DimensionTool.stopDimension();
  if (ExtendTool.isCurrentlyActive()) ExtendTool.stop();
  if (BreakTool.isCurrentlyActive()) BreakTool.stop();
  if (TrimTool.isCurrentlyActive()) TrimTool.stop();
  if (StretchTool.isCurrentlyActive()) StretchTool.stop();
  if (ScaleTool.isCurrentlyActive()) ScaleTool.stop();
  if (MirrorTool.isCurrentlyActive()) MirrorTool.stop();
  if (CopyWithBasePoint.isCurrentlyActive()) CopyWithBasePoint.stop();
  if (CommandPalette.isCurrentlyActive()) CommandPalette.close();
  if (MatchProp.isCurrentlyActive()) MatchProp.stop();
  if (ConstructionLine.isCurrentlyActive()) ConstructionLine.stop();
}

function stopConflictingTools(): void {
  if (ExtendTool.isCurrentlyActive()) ExtendTool.stop();
  if (BreakTool.isCurrentlyActive()) BreakTool.stop();
  if (TrimTool.isCurrentlyActive()) TrimTool.stop();
  if (StretchTool.isCurrentlyActive()) StretchTool.stop();
  if (ScaleTool.isCurrentlyActive()) ScaleTool.stop();
  if (MirrorTool.isCurrentlyActive()) MirrorTool.stop();
  if (MeasureTool.isCurrentlyMeasuring()) MeasureTool.stopMeasure();
  if (DimensionTool.isCurrentlyDrawing()) DimensionTool.stopDimension();
  if (ZoomWindow.isCurrentlyActive()) ZoomWindow.stop();
  if (CopyWithBasePoint.isCurrentlyActive()) CopyWithBasePoint.stop();
  if (MatchProp.isCurrentlyActive()) MatchProp.stop();
  if (ConstructionLine.isCurrentlyActive()) ConstructionLine.stop();
}

export class Keyboard {
  constructor() {
    window.addEventListener("keydown", this.handleKeyDown);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey && event.key === "z") {
      event.preventDefault();
      undo();
      return;
    }
    if (event.ctrlKey && event.key === "y") {
      event.preventDefault();
      redo();
      return;
    }
    if (event.ctrlKey && event.key === "c") {
      event.preventDefault();
      this.handleCopy();
      return;
    }
    if (event.ctrlKey && event.key === "v") {
      event.preventDefault();
      this.handlePaste();
      return;
    }
    if (event.ctrlKey && event.key === "0") {
      event.preventDefault();
      this.handleResetView();
      return;
    }
    if (event.ctrlKey && event.key === "a") {
      event.preventDefault();
      SelectionManager.selectAll();
      return;
    }
    if (event.ctrlKey && event.key === "r") {
      event.preventDefault();
      TransformManager.rotateSelected(15);
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "R") {
      event.preventDefault();
      TransformManager.rotateSelected(-15);
      return;
    }
    if (event.ctrlKey && event.key === "BracketLeft") {
      event.preventDefault();
      TransformManager.sendToBack();
      return;
    }
    if (event.ctrlKey && event.key === "BracketRight") {
      event.preventDefault();
      TransformManager.bringToFront();
      return;
    }
    if (event.key === "F3") {
      event.preventDefault();
      setState((s) => ({ ...s, oSnap: !s.oSnap }));
      return;
    }
    if (event.key === "F2") {
      event.preventDefault();
      SnapSettings.show();
      return;
    }
    if (event.key === "F4") {
      event.preventDefault();
      GridSettings.show();
      return;
    }
    if (event.key === "F8") {
      event.preventDefault();
      setState((s) => ({ ...s, ortho: !s.ortho }));
      return;
    }
    if (event.ctrlKey && event.key === "g") {
      event.preventDefault();
      if (event.shiftKey) {
        TransformManager.ungroupSelected();
      } else {
        TransformManager.groupSelected();
      }
      return;
    }
    if (event.ctrlKey && event.key === "o") {
      event.preventDefault();
      TransformManager.offsetSelected(10, "right");
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "F") {
      event.preventDefault();
      TransformManager.filletSelected(10);
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "C") {
      // 不拦截，让浏览器处理
    }
    if (event.ctrlKey && event.shiftKey && event.key === "H") {
      event.preventDefault();
      TransformManager.chamferSelected(10);
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "S") {
      event.preventDefault();
      if (event.altKey) {
        TransformManager.scaleSelected(0.5);
      } else {
        ScaleDialog.show();
      }
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "M") {
      event.preventDefault();
      MoveDialog.show();
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "Q") {
      event.preventDefault();
      QuickSelect.show();
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "C") {
      event.preventDefault();
      CopyWithBasePoint.startCopy();
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "V") {
      event.preventDefault();
      CopyWithBasePoint.startPaste();
      return;
    }
    if (event.ctrlKey && event.key === " ") {
      event.preventDefault();
      CommandPalette.show();
      return;
    }
    if (event.ctrlKey && event.key === "h") {
      event.preventDefault();
      UndoHistory.show();
      return;
    }
    if (event.key === "`") {
      event.preventDefault();
      CoordInput.activate();
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "X") {
      event.preventDefault();
      const selected = SelectionManager.getSelectedElements();
      if (selected.length > 0) {
        selected.forEach((el) => {
          pushCommand(new ExplodeCommand(el.id));
        });
      }
      return;
    }
    if (event.ctrlKey && event.shiftKey && event.key === "P") {
      event.preventDefault();
      MatchProp.start();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      this.handleDelete();
      return;
    }
    if (event.key === "PageUp") {
      event.preventDefault();
      this.switchLayer(-1);
      return;
    }
    if (event.key === "PageDown") {
      event.preventDefault();
      this.switchLayer(1);
      return;
    }
    if (event.key === "F5") {
      event.preventDefault();
      ViewManager.saveView();
      return;
    }
    if (event.key === "F6") {
      event.preventDefault();
      const views = ViewManager.getViews();
      if (views.length > 0) {
        // 恢复最后一个保存的视图
        ViewManager.restoreView(views[views.length - 1].id);
      } else {
        console.log("没有保存的视图");
      }
      return;
    }
    if (event.key === "F7") {
      event.preventDefault();
      ViewManager.fitToScreen();
      return;
    }
    if (!canSwitchTool()) return;

    switch (event.key.toLowerCase()) {
      case "v":
        DrawingPanel.switchTool("select");
        break;
      case "l":
        if (event.shiftKey) {
          if (ConstructionLine.isCurrentlyActive()) {
            ConstructionLine.stop();
          } else {
            ConstructionLine.start();
          }
        } else {
          DrawingPanel.switchTool("line");
        }
        break;
      case "r":
        DrawingPanel.switchTool("rectangle");
        break;
      case "c":
        DrawingPanel.switchTool("circle");
        break;
      case "e":
        DrawingPanel.switchTool("ellipse");
        break;
      case "p":
        DrawingPanel.switchTool("polyline");
        break;
      case "g":
        DrawingPanel.switchTool("polygon");
        break;
      case "a":
        DrawingPanel.switchTool("arc");
        break;
      case "m":
        if (event.shiftKey) {
          if (MirrorTool.isCurrentlyActive()) {
            MirrorTool.stop();
          } else {
            stopConflictingTools();
            MirrorTool.start();
          }
        } else {
          if (MeasureTool.isCurrentlyMeasuring()) {
            MeasureTool.stopMeasure();
          } else {
            stopConflictingTools();
            MeasureTool.startMeasure("distance");
          }
        }
        break;
      case "d":
        if (DimensionTool.isCurrentlyDrawing()) {
          DimensionTool.stopDimension();
        } else {
          stopConflictingTools();
          DimensionTool.startDimension();
        }
        break;
      case "z":
        if (!event.ctrlKey) {
          if (ZoomWindow.isCurrentlyActive()) {
            ZoomWindow.stop();
          } else {
            stopConflictingTools();
            ZoomWindow.start();
          }
        }
        break;
      case "x":
        if (ExtendTool.isCurrentlyActive()) {
          ExtendTool.stop();
        } else {
          stopConflictingTools();
          ExtendTool.start();
        }
        break;
      case "b":
        if (BreakTool.isCurrentlyActive()) {
          BreakTool.stop();
        } else {
          stopConflictingTools();
          BreakTool.start();
        }
        break;
      case "s":
        if (!event.ctrlKey && !event.shiftKey) {
          if (StretchTool.isCurrentlyActive()) {
            StretchTool.stop();
          } else {
            stopConflictingTools();
            StretchTool.start();
          }
        }
        break;
      case "t":
        if (event.shiftKey) {
          if (TrimTool.isCurrentlyActive()) {
            TrimTool.stop();
          } else {
            stopConflictingTools();
            TrimTool.start();
          }
        } else {
          DrawingPanel.switchTool("text");
        }
        break;
      case "escape":
        Canvas.unSelectAll();
        stopAllTools();
        break;
    }
  };

  private handleDelete(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;
    if (selected.length === 1) {
      executeCommand(new DeleteCommand(selected[0]));
    } else {
      executeCommand(new MultiDeleteCommand(selected));
    }
    Canvas.unSelectAll();
  }

  private handleCopy(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;
    clipboard = selected.map((el) => {
      const tag = el.tagName.toLowerCase();
      const attrs: Record<string, string> = {};
      const geoAttrs = GEO_ATTRS[tag] || ["d"];
      const styleAttrs = STYLE_ATTRS;
      [...geoAttrs, ...styleAttrs].forEach((attr) => {
        const val = el.getAttribute(attr);
        if (val) attrs[attr] = val;
      });
      return { tag, attrs, textContent: el.textContent };
    });
  }

  private handlePaste(): void {
    if (clipboard.length === 0) return;
    const elementsGroup = getElementsGroup();
    if (!elementsGroup) return;

    const newElements: SVGElement[] = [];
    clipboard.forEach((entry) => {
      const { tag, attrs, textContent } = entry;
      const offsetAttrs = Keyboard.applyOffset(tag, attrs, CONFIG.PASTE_OFFSET);
      const el = document.createElementNS("http://www.w3.org/2000/svg", tag) as SVGElement;
      Object.entries(offsetAttrs).forEach(([key, value]) => {
        el.setAttribute(key, value);
      });
      if (tag === "path") el.setAttribute("fill", "none");
      if (textContent) el.textContent = textContent;
      elementsGroup.appendChild(el);
      ElementInitializer.initialize(el);
      newElements.push(el);
    });

    Canvas.unSelectAll();
    newElements.forEach((el) => {
      SelectionManager.select(el, true);
    });
  }

  static applyOffset(tag: string, attrs: Record<string, string>, offset: number): Record<string, string> {
    const result = { ...attrs };
    switch (tag) {
      case "line":
        result["x1"] = (parseFloat(attrs["x1"] || "0") + offset).toString();
        result["y1"] = (parseFloat(attrs["y1"] || "0") + offset).toString();
        result["x2"] = (parseFloat(attrs["x2"] || "0") + offset).toString();
        result["y2"] = (parseFloat(attrs["y2"] || "0") + offset).toString();
        break;
      case "rect":
        result["x"] = (parseFloat(attrs["x"] || "0") + offset).toString();
        result["y"] = (parseFloat(attrs["y"] || "0") + offset).toString();
        break;
      case "circle":
        result["cx"] = (parseFloat(attrs["cx"] || "0") + offset).toString();
        result["cy"] = (parseFloat(attrs["cy"] || "0") + offset).toString();
        break;
      case "text":
        result["x"] = (parseFloat(attrs["x"] || "0") + offset).toString();
        result["y"] = (parseFloat(attrs["y"] || "0") + offset).toString();
        break;
      case "ellipse":
        result["cx"] = (parseFloat(attrs["cx"] || "0") + offset).toString();
        result["cy"] = (parseFloat(attrs["cy"] || "0") + offset).toString();
        break;
      case "path":
        result["d"] = Keyboard.offsetPathD(attrs["d"] || "", offset);
        break;
    }
    return result;
  }

  static offsetPathD(d: string, offset: number): string {
    return d.replace(/([\d.e+-]+)/g, (match, num) => {
      return (parseFloat(num) + offset).toString();
    });
  }

  private handleResetView(): void {
    const canvas = Canvas.getCanvasElement();
    const container = document.getElementById("canvas-container");
    if (!container) return;
    canvas.setAttribute("viewBox", `0 0 ${container.clientWidth} ${container.clientHeight}`);
    setState((s) => ({ ...s, zoom: 1 }));
    const zoomEl = document.getElementById("zoom-value");
    if (zoomEl) zoomEl.textContent = "100%";
  }

  private switchLayer(direction: number): void {
    const layers = LayerManager.getLayers();
    if (layers.length === 0) return;
    const currentId = getState().activeLayerId;
    const currentIndex = layers.findIndex((l) => l.id === currentId);
    const newIndex = currentIndex + direction;
    if (newIndex < 0 || newIndex >= layers.length) return;
    LayerManager.setActiveLayer(layers[newIndex].id);
  }
}
