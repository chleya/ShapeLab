import { setState, getState } from "../stateManager";
import { toSvgPoint, isCanvasBackground, CONFIG } from "../utility";
import { Grid } from "./grid";
import { SelectionManager } from "../ui/selectionManager";
import { UnitManager } from "../ui/unitManager";

export class Canvas {
  private canvasElement: SVGElement;
  private grid: Grid | null = null;

  constructor() {
    this.canvasElement = Canvas.getCanvasElement();
    this.initializeViewBox();
    this.attachEventListeners();
  }

  setGrid(grid: Grid): void {
    this.grid = grid;
  }

  static getCanvasElement(): SVGElement {
    const el = document.getElementById("canvas");
    if (el && el instanceof SVGElement) return el;
    throw new Error("Canvas element not found or is not an SVGElement");
  }

  private initializeViewBox(): void {
    const container = document.getElementById("canvas-container");
    if (container) {
      this.canvasElement.setAttribute(
        "viewBox",
        `0 0 ${container.clientWidth} ${container.clientHeight}`
      );
    }
  }

  private attachEventListeners(): void {
    this.canvasElement.addEventListener("mousemove", this.handleMouseMove);
    this.canvasElement.addEventListener("wheel", this.handleMouseWheel);
    this.canvasElement.addEventListener("click", this.handleCanvasClick);
  }

  private handleMouseMove = (event: MouseEvent): void => {
    const rect = this.canvasElement.getBoundingClientRect();
    const screenX = Math.round(event.clientX - rect.left);
    const screenY = Math.round(event.clientY - rect.top);
    const svgPoint = Canvas.toSvgPoint(screenX, screenY);
    const coordEl = document.getElementById("coordinates");
    if (coordEl) {
      coordEl.textContent = UnitManager.formatCoordinate(svgPoint.x, svgPoint.y);
    }
  };

  private handleMouseWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const viewBox = (this.canvasElement.getAttribute("viewBox") ?? "0 0 0 0").split(" ");
    const { deltaY } = event;
    const zoomDeltaX = parseInt(viewBox[2]) * Math.sign(deltaY) * CONFIG.ZOOM_FACTOR;
    const zoomDeltaY = parseInt(viewBox[3]) * Math.sign(deltaY) * CONFIG.ZOOM_FACTOR;
    const zoomCenterX = event.offsetX / this.canvasElement.clientWidth;
    const zoomCenterY = event.offsetY / this.canvasElement.clientHeight;
    const newViewBox = [
      (parseInt(viewBox[0]) + zoomDeltaX * zoomCenterX).toString(),
      (parseInt(viewBox[1]) + zoomDeltaY * zoomCenterY).toString(),
      (parseInt(viewBox[2]) - zoomDeltaX).toString(),
      (parseInt(viewBox[3]) - zoomDeltaY).toString(),
    ];
    const zoom = this.canvasElement.clientWidth / parseInt(newViewBox[2]);
    if (zoom > CONFIG.ZOOM_MIN && zoom < CONFIG.ZOOM_MAX) {
      this.canvasElement.setAttribute(
        "viewBox",
        `${newViewBox[0]} ${newViewBox[1]} ${newViewBox[2]} ${newViewBox[3]}`
      );
      setState((s) => ({ ...s, zoom }));
      this.grid?.update();
      const zoomEl = document.getElementById("zoom-value");
      if (zoomEl) zoomEl.textContent = `${Math.round(zoom * 100)}%`;
    }
  };

  private handleCanvasClick = (event: MouseEvent): void => {
    if (getState().isDrawing) return;
    const target = event.target as SVGElement;
    if (isCanvasBackground(target)) {
      Canvas.unSelectAll();
    }
  };

  static unSelectAll(): void {
    SelectionManager.unSelectAll();
  }

  static toSvgPoint(screenX: number, screenY: number): { x: number; y: number } {
    const canvas = Canvas.getCanvasElement();
    return toSvgPoint(canvas, screenX, screenY);
  }
}
