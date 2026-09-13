import { ApplicationBar } from "./ui/applicationBar";
import { DrawingPanel } from "./ui/drawingPanel";
import { EditingPanel } from "./ui/editingPanel";
import { StatusBar } from "./ui/statusBar";
import { LayerPanel } from "./ui/layerPanel";
import { ContextMenu } from "./ui/contextMenu";
import { HoverHighlight } from "./ui/hoverHighlight";
import { MeasureTool } from "./ui/measureTool";
import { DimensionTool } from "./ui/dimensionTool";
import { Canvas, CanvasContainer, Grid } from "./canvas";
import { Keyboard } from "./keyboard";

new ApplicationBar();
new DrawingPanel();
new EditingPanel();
const canvas = new Canvas();
const grid = new Grid();
canvas.setGrid(grid);
new CanvasContainer(grid);
new StatusBar();
new Keyboard();
new LayerPanel();
ContextMenu.init();
HoverHighlight.init();

// 初始化测量工具按钮
const measureBtn = document.getElementById("measure-button");
if (measureBtn) {
  measureBtn.addEventListener("click", () => {
    if (MeasureTool.isCurrentlyMeasuring()) {
      MeasureTool.stopMeasure();
      measureBtn.classList.remove("active");
    } else {
      MeasureTool.startMeasure("distance");
      measureBtn.classList.add("active");
    }
  });
}

// 初始化标注工具按钮
const dimensionBtn = document.getElementById("dimension-button");
if (dimensionBtn) {
  dimensionBtn.addEventListener("click", () => {
    if (DimensionTool.isCurrentlyDrawing()) {
      DimensionTool.stopDimension();
      dimensionBtn.classList.remove("active");
    } else {
      // 先停止测量（如果正在测量）
      if (MeasureTool.isCurrentlyMeasuring()) {
        MeasureTool.stopMeasure();
        const mBtn = document.getElementById("measure-button");
        if (mBtn) mBtn.classList.remove("active");
      }
      DimensionTool.startDimension();
      dimensionBtn.classList.add("active");
    }
  });
}
