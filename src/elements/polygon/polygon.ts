import { setState, getState, requireDrawingState } from "../../stateManager";
import { Point } from "../point";
import { getElementsGroup, createMarkers, MarkerConfig } from "../marker";
import { PolygonMarkerListener } from "./markerListener";
import { BaseElementListener, DrawingHandlers } from "../baseElementListener";
import { Polyline, PolylinePoint } from "../polyline/polyline";
import { DrawPreview } from "../../ui/drawPreview";

export class Polygon {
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

  init(initialPoints: PolylinePoint[] = []): SVGPolygonElement {
    const el: SVGPolygonElement = document.createElementNS(
      "http://www.w3.org/2000/svg", "polygon"
    );
    el.setAttribute("id", this.id);
    el.setAttribute("stroke", this.stroke);
    el.setAttribute("stroke-width", this.strokeWidth.toString());
    el.setAttribute("fill", this.fill); // 多边形默认有填充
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
      new PolygonMarkerListener(markerEl, isCenter);
    });
    Polygon.updateMarkers(el, this.points);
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
    return Polyline.getPointsFromElement(el);
  }

  static updatePoint(el: SVGElement, pointIndex: number, x: number, y: number): void {
    const points = Polygon.getPointsFromElement(el);
    if (pointIndex >= 0 && pointIndex < points.length) {
      points[pointIndex] = { x, y };
      const pointsStr = points.map(p => `${p.x},${p.y}`).join(" ");
      el.setAttribute("points", pointsStr);
      Polygon.updateMarkers(el, points);
    }
  }

  static move(el: SVGElement, dx: number, dy: number): void {
    const points = Polygon.getPointsFromElement(el);
    const newPoints = points.map(p => ({ x: p.x + dx, y: p.y + dy }));
    const pointsStr = newPoints.map(p => `${p.x},${p.y}`).join(" ");
    el.setAttribute("points", pointsStr);
    Polygon.updateMarkers(el, newPoints);
  }
}

export class PolygonListener {
  private static handlers: DrawingHandlers = {
    mouseDown: PolygonListener.canvasMouseDown,
    mouseMove: PolygonListener.canvasMouseMove,
    mouseUp: PolygonListener.canvasMouseUp,
    dblClick: PolygonListener.canvasDblClick,
    keyDown: PolygonListener.windowKeyDown,
  };

  static attachListenersToCanvas(): void {
    BaseElementListener.attachDrawingListeners(PolygonListener.handlers);
  }

  static detachListenersFromCanvas(): void {
    BaseElementListener.detachDrawingListeners(PolygonListener.handlers);
  }

  private static canvasMouseDown(event: MouseEvent): void {
    event.stopPropagation();
  }

  private static canvasMouseUp(event: MouseEvent): void {
    event.stopPropagation();
    const svgPt = BaseElementListener.getEventSvgPoint(event);
    let { x: finalX, y: finalY } = BaseElementListener.applySnap(svgPt.x, svgPt.y);

    if (!getState().isDrawing) {
      // 第一次点击，创建多边形
      const polygon = new Polygon(getState().stroke, getState().strokeWidth, getState().fill, getState().opacity).init([{ x: finalX, y: finalY }]);
      setState((s) => ({ 
        ...s, 
        isDrawing: true, 
        startPoint: new Point(finalX, finalY), 
        selectedElement: polygon 
      }));
    } else {
      // 后续点击，添加点
      const { element } = requireDrawingState();
      const polygonEl = element as unknown as Polygon;
      polygonEl.addPoint(element, finalX, finalY);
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

    const points = Polygon.getPointsFromElement(element);
    if (points.length > 0) {
      // 临时更新最后一个点为当前鼠标位置，多边形自动闭合
      const tempPoints = [...points.slice(0, -1), { x: finalX, y: finalY }];
      const pointsStr = tempPoints.map(p => `${p.x},${p.y}`).join(" ");
      element.setAttribute("points", pointsStr);
      Polygon.updateMarkers(element, tempPoints);

      // 显示实时长度预览
      DrawPreview.init();
      DrawPreview.showPolyline(tempPoints);
    }

    BaseElementListener.hidePositionBox();
  }

  private static canvasDblClick(event: MouseEvent): void {
    event.stopPropagation();
    // 双击完成绘制，自动闭合
    PolygonListener.finishDrawing();
  }

  private static windowKeyDown(event: KeyboardEvent): void {
    if (BaseElementListener.handleDrawingKeyDown(event)) return;
    if (event.key === "Escape") {
      PolygonListener.finishDrawing(true);
    } else if (event.key === "Enter") {
      PolygonListener.finishDrawing();
    }
  }

  static finishDrawing(cancel: boolean = false): void {
    DrawPreview.hide();
    BaseElementListener.finishDrawing(BaseElementListener.removeElement, cancel);
    PolygonListener.detachListenersFromCanvas();
  }
}