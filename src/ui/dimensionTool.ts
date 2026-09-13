import { Canvas } from "../canvas";
import { toSvgPoint } from "../utility";

export class DimensionTool {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static isDrawing: boolean = false;
  private static startPoint: { x: number; y: number } | null = null;
  private static endPoint: { x: number; y: number } | null = null;
  private static dimensionGroup: SVGGElement | null = null;

  static startDimension(): void {
    DimensionTool.isDrawing = true;
    DimensionTool.startPoint = null;
    DimensionTool.endPoint = null;
    
    DimensionTool.canvas.addEventListener("click", DimensionTool.handleClick);
    DimensionTool.canvas.addEventListener("mousemove", DimensionTool.handleMouseMove);
    DimensionTool.canvas.style.cursor = "crosshair";
  }

  static stopDimension(): void {
    DimensionTool.isDrawing = false;
    DimensionTool.cleanup();
    DimensionTool.canvas.removeEventListener("click", DimensionTool.handleClick);
    DimensionTool.canvas.removeEventListener("mousemove", DimensionTool.handleMouseMove);
    DimensionTool.canvas.style.cursor = "default";
  }

  private static cleanup(): void {
    if (DimensionTool.dimensionGroup) {
      DimensionTool.dimensionGroup.remove();
      DimensionTool.dimensionGroup = null;
    }
  }

  private static handleClick = (event: MouseEvent): void => {
    if (!DimensionTool.isDrawing) return;

    const rect = DimensionTool.canvas.getBoundingClientRect();
    const point = toSvgPoint(
      DimensionTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    if (DimensionTool.startPoint === null) {
      DimensionTool.startPoint = point;
    } else {
      DimensionTool.endPoint = point;
      
      // 完成标注，保持显示
      console.log("✓ 标注完成");
    }
  };

  private static handleMouseMove = (event: MouseEvent): void => {
    if (!DimensionTool.isDrawing || !DimensionTool.startPoint) return;

    const rect = DimensionTool.canvas.getBoundingClientRect();
    const currentPoint = toSvgPoint(
      DimensionTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    DimensionTool.updateDimensionDisplay(DimensionTool.startPoint, currentPoint);
  };

  private static updateDimensionDisplay(p1: { x: number; y: number }, p2: { x: number; y: number }): void {
    DimensionTool.cleanup();

    // 创建标注组
    const svgNS = "http://www.w3.org/2000/svg";
    DimensionTool.dimensionGroup = document.createElementNS(svgNS, "g");
    DimensionTool.dimensionGroup.setAttribute("class", "dimension");
    DimensionTool.dimensionGroup.setAttribute("pointer-events", "none");
    DimensionTool.canvas.appendChild(DimensionTool.dimensionGroup);

    // 计算距离
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // 创建主尺寸线
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", p1.x.toString());
    line.setAttribute("y1", p1.y.toString());
    line.setAttribute("x2", p2.x.toString());
    line.setAttribute("y2", p2.y.toString());
    line.setAttribute("stroke", "#58a6ff");
    line.setAttribute("stroke-width", "1.5");
    line.setAttribute("stroke-dasharray", "4,2");
    DimensionTool.dimensionGroup.appendChild(line);

    // 创建箭头
    const arrowSize = 8;
    const angle = Math.atan2(dy, dx);

    // 起点箭头
    const arrow1 = DimensionTool.createArrow(p1.x, p1.y, angle + Math.PI, arrowSize);
    DimensionTool.dimensionGroup.appendChild(arrow1);

    // 终点箭头
    const arrow2 = DimensionTool.createArrow(p2.x, p2.y, angle, arrowSize);
    DimensionTool.dimensionGroup.appendChild(arrow2);

    // 创建延长线（如果需要）
    const extensionLength = 10;
    const perpAngle = angle + Math.PI / 2;
    
    // 计算偏移量（避免文字遮挡）
    const offset = 15;
    const offsetX = Math.cos(perpAngle) * offset;
    const offsetY = Math.sin(perpAngle) * offset;

    // 创建文本背景和文字
    const textX = (p1.x + p2.x) / 2 + offsetX;
    const textY = (p1.y + p2.y) / 2 + offsetY;

    const textBg = document.createElementNS(svgNS, "rect");
    textBg.setAttribute("x", (textX - 25).toString());
    textBg.setAttribute("y", (textY - 10).toString());
    textBg.setAttribute("width", "50");
    textBg.setAttribute("height", "16");
    textBg.setAttribute("fill", "#0d1117");
    textBg.setAttribute("rx", "3");
    DimensionTool.dimensionGroup.appendChild(textBg);

    const text = document.createElementNS(svgNS, "text");
    text.setAttribute("x", textX.toString());
    text.setAttribute("y", (textY + 4).toString()); // 垂直居中
    text.setAttribute("fill", "#58a6ff");
    text.setAttribute("font-size", "11");
    text.setAttribute("font-family", "Arial, sans-serif");
    text.setAttribute("font-weight", "bold");
    text.setAttribute("text-anchor", "middle");
    text.textContent = distance.toFixed(1);
    DimensionTool.dimensionGroup.appendChild(text);
  }

  private static createArrow(x: number, y: number, angle: number, size: number): SVGPathElement {
    const svgNS = "http://www.w3.org/2000/svg";
    const path = document.createElementNS(svgNS, "path");

    // 箭头形状（三角形）
    const points = [
      { x: 0, y: 0 },
      { x: -size * Math.cos(angle - Math.PI / 6), y: -size * Math.sin(angle - Math.PI / 6) },
      { x: -size * Math.cos(angle + Math.PI / 6), y: -size * Math.sin(angle + Math.PI / 6) },
    ];

    const d = `M ${points[0].x + x} ${points[0].y + y} L ${points[1].x + x} ${points[1].y + y} L ${points[2].x + x} ${points[2].y + y} Z`;
    
    path.setAttribute("d", d);
    path.setAttribute("fill", "#58a6ff");
    path.setAttribute("stroke", "none");

    return path;
  }

  static isCurrentlyDrawing(): boolean {
    return DimensionTool.isDrawing;
  }

  static addHorizontalDimension(y: number, x1: number, x2: number): void {
    DimensionTool.updateDimensionDisplay({ x: x1, y }, { x: x2, y });
  }

  static addVerticalDimension(x: number, y1: number, y2: number): void {
    DimensionTool.updateDimensionDisplay({ x, y: y1 }, { x, y: y2 });
  }
}
