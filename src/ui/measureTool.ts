import { Canvas } from "../canvas";
import { toSvgPoint } from "../utility";

export class MeasureTool {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static isMeasuring: boolean = false;
  private static measureType: "distance" | "angle" | "area" = "distance";
  private static startPoint: { x: number; y: number } | null = null;
  private static endPoint: { x: number; y: number } | null = null;
  private static measureLine: SVGLineElement | null = null;
  private static measureText: SVGTextElement | null = null;

  static startMeasure(type: "distance" | "angle" | "area" = "distance"): void {
    MeasureTool.measureType = type;
    MeasureTool.isMeasuring = true;
    MeasureTool.startPoint = null;
    MeasureTool.endPoint = null;
    
    MeasureTool.canvas.addEventListener("click", MeasureTool.handleClick);
    MeasureTool.canvas.addEventListener("mousemove", MeasureTool.handleMouseMove);
    MeasureTool.canvas.style.cursor = "crosshair";
  }

  static stopMeasure(): void {
    MeasureTool.isMeasuring = false;
    MeasureTool.cleanup();
    MeasureTool.canvas.removeEventListener("click", MeasureTool.handleClick);
    MeasureTool.canvas.removeEventListener("mousemove", MeasureTool.handleMouseMove);
    MeasureTool.canvas.style.cursor = "default";
  }

  private static cleanup(): void {
    if (MeasureTool.measureLine) {
      MeasureTool.measureLine.remove();
      MeasureTool.measureLine = null;
    }
    if (MeasureTool.measureText) {
      MeasureTool.measureText.remove();
      MeasureTool.measureText = null;
    }
  }

  private static handleClick = (event: MouseEvent): void => {
    if (!MeasureTool.isMeasuring) return;

    const rect = MeasureTool.canvas.getBoundingClientRect();
    const point = toSvgPoint(
      MeasureTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    if (MeasureTool.startPoint === null) {
      MeasureTool.startPoint = point;
    } else {
      MeasureTool.endPoint = point;
      
      // 显示最终结果
      MeasureTool.showFinalResult();

      // 如果是距离或面积测量，完成后停止；如果是角度，需要三个点
      if (MeasureTool.measureType !== "angle") {
        setTimeout(() => {
          MeasureTool.stopMeasure();
        }, 3000); // 3秒后自动清除
      } else {
        // 角度测量需要第三个点（如果已经有两个点）
        if (MeasureTool.startPoint && MeasureTool.endPoint) {
          // 重置为准备第三点
          MeasureTool.startPoint = MeasureTool.endPoint;
          MeasureTool.endPoint = null;
        }
      }
    }
  };

  private static handleMouseMove = (event: MouseEvent): void => {
    if (!MeasureTool.isMeasuring || !MeasureTool.startPoint) return;

    const rect = MeasureTool.canvas.getBoundingClientRect();
    const currentPoint = toSvgPoint(
      MeasureTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    MeasureTool.updateMeasureDisplay(MeasureTool.startPoint, currentPoint);
  };

  private static updateMeasureDisplay(p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    MeasureTool.cleanup();

    // 创建测量线
    const svgNS = "http://www.w3.org/2000/svg";
    MeasureTool.measureLine = document.createElementNS(svgNS, "line");
    MeasureTool.measureLine.setAttribute("x1", p1.x.toString());
    MeasureTool.measureLine.setAttribute("y1", p1.y.toString());
    MeasureTool.measureLine.setAttribute("x2", p2.x.toString());
    MeasureTool.measureLine.setAttribute("y2", p2.y.toString());
    MeasureTool.measureLine.setAttribute("stroke", "#f0883e");
    MeasureTool.measureLine.setAttribute("stroke-width", "2");
    MeasureTool.measureLine.setAttribute("stroke-dasharray", "5,5");
    MeasureTool.measureLine.setAttribute("pointer-events", "none");
    MeasureTool.canvas.appendChild(MeasureTool.measureLine);

    // 计算并显示测量值
    let measureText = "";
    switch (MeasureTool.measureType) {
      case "distance":
        const distance = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
        measureText = `距离: ${distance.toFixed(2)} px`;
        break;
      case "angle":
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
        measureText = `角度: ${angle.toFixed(2)}°`;
        break;
      case "area":
        const width = Math.abs(p2.x - p1.x);
        const height = Math.abs(p2.y - p1.y);
        const area = width * height;
        measureText = `面积: ${area.toFixed(2)} px² (${width.toFixed(0)} × ${height.toFixed(0)})`;
        break;
    }

    // 创建文本标签
    MeasureTool.measureText = document.createElementNS(svgNS, "text");
    MeasureTool.measureText.setAttribute("x", ((p1.x + p2.x) / 2).toString());
    MeasureTool.measureText.setAttribute("y", ((p1.y + p2.y) / 2 - 10).toString());
    MeasureTool.measureText.setAttribute("fill", "#f0883e");
    MeasureTool.measureText.setAttribute("font-size", "12");
    MeasureTool.measureText.setAttribute("font-weight", "bold");
    MeasureTool.measureText.setAttribute("pointer-events", "none");
    MeasureTool.measureText.textContent = measureText;
    MeasureTool.canvas.appendChild(MeasureTool.measureText);
  }

  private static showFinalResult(): void {
    if (!MeasureTool.startPoint || !MeasureTool.endPoint) return;

    const p1 = MeasureTool.startPoint;
    const p2 = MeasureTool.endPoint;

    let result = "";
    switch (MeasureTool.measureType) {
      case "distance": {
        const distance = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
        result = `✓ 测量结果：距离 = ${distance.toFixed(2)} px`;
        
        // 显示对角线距离（如果是矩形区域）
        const width = Math.abs(p2.x - p1.x);
        const height = Math.abs(p2.y - p1.y);
        if (width > 0 && height > 0) {
          result += `\n   宽度: ${width.toFixed(2)} px, 高度: ${height.toFixed(2)} px`;
        }
        break;
      }
      case "angle": {
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * (180 / Math.PI);
        result = `✓ 测量结果：角度 = ${angle.toFixed(2)}°`;
        break;
      }
      case "area": {
        const width = Math.abs(p2.x - p1.x);
        const height = Math.abs(p2.y - p1.y);
        const area = width * height;
        result = `✓ 测量结果：面积 = ${area.toFixed(2)} px² (${width.toFixed(0)} × ${height.toFixed(0)})`;
        break;
      }
    }

    console.log(result);

    // 在状态栏显示（如果有状态栏的话）
    const statusBar = document.getElementById("status-bar");
    if (statusBar) {
      const coordsEl = document.getElementById("coordinates");
      if (coordsEl) {
        coordsEl.textContent = result.split("\n")[0];
      }
    }
  }

  static isCurrentlyMeasuring(): boolean {
    return MeasureTool.isMeasuring;
  }
}
