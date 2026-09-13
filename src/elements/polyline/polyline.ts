import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MarkerConfig } from "../marker";
import { PolylineMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { DrawPreview } from "../../ui/drawPreview";

export interface PolylinePoint {
  x: number;
  y: number;
}

export class Polyline {
  private id: string;
  private stroke: string;
  private strokeWidth: number;
  private fill: string;
  private opacity: number;
  private points: PolylinePoint[] = [];

  constructor(
    stroke: string = "#ffffff",
    strokeWidth: number = 1,
    fill: string = "transparent",
    opacity: number = 1
  ) {
    this.id = crypto.randomUUID();
    this.stroke = stroke;
    this.strokeWidth = strokeWidth;
    this.fill = fill;
    this.opacity = opacity;
  }

  init(initialPoints: PolylinePoint[] = []): SVGPolylineElement {
    const el: SVGPolylineElement = document.createElementNS(
      "http://www.w3.org/2000/svg", "polyline"
    );
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", "none"); // 折线默认无填充
    el.setAttribute("opacity", this.opacity.toString());
    this.points = initialPoints;
    this.updatePoints(el, this.points);

    getElementsGroup().appendChild(el);
    BaseElementListener.attachClickListener(el);
    this.createMarkers(el);

    return el;
  }

  private createMarkers(el: SVGElement): void {
    const configs: MarkerConfig[] = this.points.map((_, index) => ({
      prefix: `p${index}`,
      isCenter: false
    }));
    // 添加中心marker
    configs.push({ prefix: "c", isCenter: true });

    createMarkers(el.id, configs, (markerEl, isCenter) => {
      new PolylineMarkerListener(markerEl, isCenter);
    });
    Polyline.updateMarkers(el, this.points);
  }

  updatePoints(el: SVGElement, points: PolylinePoint[]): void {
    this.points = points;
    const pointsStr = points.map(p => `${p.x},${p.y}`).join(" ");
    el.setAttribute("points", pointsStr);
  }

  addPoint(el: SVGElement, x: number, y: number): void {
    this.points.push({ x, y });
    this.updatePoints(el, this.points);
    // 重新创建所有marker（因为点数量变了）
    // 先删除旧marker
    this.points.forEach((_, index) => {
      const m = document.getElementById(`marker_p${index}_${el.id}`);
      if (m) m.remove();
    });
    const cm = document.getElementById(`marker_c_${el.id}`);
    if (cm) cm.remove();
    this.createMarkers(el);
  }

  static updateMarkers(el: SVGElement, points: PolylinePoint[]): void {
    points.forEach((p, index) => {
      const m = document.getElementById(`marker_p${index}_${el.id}`);
      if (m) {
        m.setAttribute("cx", p.x.toString());
        m.setAttribute("cy", p.y.toString());
      }
    });
    // 更新中心marker
    if (points.length > 0) {
      const minX = Math.min(...points.map(p => p.x));
      const maxX = Math.max(...points.map(p => p.x));
      const minY = Math.min(...points.map(p => p.y));
      const maxY = Math.max(...points.map(p => p.y));
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      const cm = document.getElementById(`marker_c_${el.id}`);
      if (cm) {
        cm.setAttribute("cx", cx.toString());
        cm.setAttribute("cy", cy.toString());
      }
    }
  }

  static getPointsFromElement(el: SVGElement): PolylinePoint[] {
    const pointsStr = el.getAttribute("points") || "";
    if (!pointsStr) return [];
    return pointsStr.split(" ").filter(Boolean).map(pair => {
      const [x, y] = pair.split(",").map(Number);
      return { x, y };
    });
  }

  static updatePoint(el: SVGElement, pointIndex: number, x: number, y: number): void {
    const points = Polyline.getPointsFromElement(el);
    if (pointIndex >= 0 && pointIndex < points.length) {
      points[pointIndex] = { x, y };
      const pointsStr = points.map(p => `${p.x},${p.y}`).join(" ");
      el.setAttribute("points", pointsStr);
      Polyline.updateMarkers(el, points);
    }
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const points = Polyline.getPointsFromElement(el);
    const newPoints = points.map(p => ({ x: p.x + dx, y: p.y + dy }));
    const pointsStr = newPoints.map(p => `${p.x},${p.y}`).join(" ");
    el.setAttribute("points", pointsStr);
    Polyline.updateMarkers(el, newPoints);
  }
}

export class PolylineListener {
  private static handlers: DrawingHandlers = {
    mouseDown: PolylineListener.canvasMouseDown,
    mouseMove: PolylineListener.canvasMouseMove,
    mouseUp: PolylineListener.canvasMouseUp,
    dblClick: PolylineListener.canvasDblClick,
    keyDown: PolylineListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(PolylineListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(PolylineListener.handlers);
  }

  private static canvasMouseDown(event: MouseEvent): void {
    // 阻止冒泡，避免和选择工具冲突
    event.stopPropagation();
  }

  private static canvasMouseUp(event: MouseEvent): void {
    event.stopPropagation();
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    let { x: finalX, y: finalY } = BaseElementListener.applySnap(svgPt.x, svgPt.y);

    if (!getState().isDrawing) {
      // 第一次点击，创建折线
      const polyline = new Polyline(getState().stroke, getState().strokeWidth, getState().fill, getState().opacity).init([{ x: finalX, y: finalY }]);
      setState((s) => ({ 
        ...s, 
        isDrawing: true, 
        startPoint: new Point(finalX, finalY), 
        selectedElement: polyline 
      }));
    } else {
      // 后续点击，添加点
      const { element } = requireDrawingState();
      const polylineEl = element as unknown as Polyline;
      polylineEl.addPoint(element, finalX, finalY);
    }
  }

  private static canvasMouseMove(event: MouseEvent): void {
    if (!getState().isDrawing) {
      BaseElementListener.showPositionBox(event);
      return;
    }
    const { element } = requireDrawingState();
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    let { x: finalX, y: finalY } = BaseElementListener.applySnap(svgPt.x, svgPt.y);

    const points = Polyline.getPointsFromElement(element);
    if (points.length > 0) {
      // 临时更新最后一个点为当前鼠标位置
      const tempPoints = [...points.slice(0, -1), { x: finalX, y: finalY }];
      const pointsStr = tempPoints.map(p => `${p.x},${p.y}`).join(" ");
      element.setAttribute("points", pointsStr);
      Polyline.updateMarkers(element, tempPoints);

      // 显示实时长度预览
      DrawPreview.init();
      DrawPreview.showPolyline(tempPoints);
    }

    BaseElementListener.hidePositionBox();
  }

  private static canvasDblClick(event: MouseEvent): void {
    event.stopPropagation();
    // 双击完成绘制
    PolylineListener.finishDrawing();
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") {
      PolylineListener.finishDrawing(true);
    } else if (event.key === "Enter") {
      PolylineListener.finishDrawing();
    }
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    PolylineListener.detachListenersFromCanvas();
  }
}