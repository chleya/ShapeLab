import { getState } from "../stateManager";
import { Canvas } from "./canvas";
import { Grid } from "./grid";

export class CanvasContainer {
  private canvasContainer: HTMLElement;
  private canvas: SVGElement;
  private grid: Grid;
  private viewBox: { x: number; y: number; w: number; h: number } = { x: 0, y: 0, w: 0, h: 0 };
  private zoom: number = 1;
  private isPanning: boolean = false;
  private startPoint: { x: number; y: number } | null = null;

  constructor(grid: Grid) {
    this.canvasContainer = document.getElementById("canvas-container") as HTMLElement;
    this.canvas = Canvas.getCanvasElement();
    this.grid = grid;
    this.initializeViewBox();
    this.attachEventListeners();
  }

  private initializeViewBox(): void {
    const vb = this.canvas.getAttribute("viewBox")?.split(" ").map(Number);
    if (vb) {
      this.viewBox = { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
      this.zoom = this.canvas.clientWidth / this.viewBox.w;
    }
  }

  private attachEventListeners(): void {
    this.canvasContainer.addEventListener("mousedown", this.handleMouseDown);
    this.canvasContainer.addEventListener("mousemove", this.handleMouseMove);
    this.canvasContainer.addEventListener("mouseup", this.handleMouseUp);
    window.addEventListener("resize", this.handleResize);
  }

  private handleMouseDown = (event: MouseEvent): void => {
    if (
      (event.button === 1 || (event.button === 0 && event.altKey)) &&
      !getState().isDrawing &&
      !getState().isEditing &&
      !getState().isMoving
    ) {
      event.preventDefault();
      this.canvas.style.cursor = "grab";
      const vb = this.canvas.getAttribute("viewBox")?.split(" ").map(Number);
      if (vb) {
        this.viewBox = { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
        this.zoom = this.canvas.clientWidth / this.viewBox.w;
      }
      this.isPanning = true;
      this.startPoint = { x: event.offsetX, y: event.offsetY };
    }
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (!this.isPanning || !this.startPoint) return;
    this.canvas.style.cursor = "grabbing";
    this.zoom = this.canvas.clientWidth / this.viewBox.w;
    const dx = (this.startPoint.x - event.offsetX) / this.zoom;
    const dy = (this.startPoint.y - event.offsetY) / this.zoom;
    const movedViewBox = {
      x: this.viewBox.x + dx,
      y: this.viewBox.y + dy,
      w: this.viewBox.w,
      h: this.viewBox.h,
    };
    this.canvas.setAttribute(
      "viewBox",
      `${movedViewBox.x} ${movedViewBox.y} ${movedViewBox.w} ${movedViewBox.h}`
    );
  };

  private handleMouseUp = (): void => {
    if (this.isPanning) {
      this.canvas.style.cursor = "default";
      this.isPanning = false;
      this.startPoint = null;
      this.grid.update();
    }
  };

  private handleResize = (): void => {
    this.initializeViewBox();
    this.grid.update();
  };
}
