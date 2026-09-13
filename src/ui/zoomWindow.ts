import { Canvas } from "../canvas";
import { toSvgPoint } from "../utility";
import { setState, getState } from "../stateManager";

export class ZoomWindow {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static isActive: boolean = false;
  private static startPoint: { x: number; y: number } | null = null;
  private static rubberBand: SVGRectElement | null = null;

  static start(): void {
    ZoomWindow.isActive = true;
    ZoomWindow.startPoint = null;

    ZoomWindow.canvas.addEventListener("mousedown", ZoomWindow.handleMouseDown);
    ZoomWindow.canvas.addEventListener("mousemove", ZoomWindow.handleMouseMove);
    ZoomWindow.canvas.addEventListener("mouseup", ZoomWindow.handleMouseUp);
    ZoomWindow.canvas.style.cursor = "zoom-in";
  }

  static stop(): void {
    ZoomWindow.isActive = false;
    ZoomWindow.startPoint = null;
    ZoomWindow.cleanup();

    ZoomWindow.canvas.removeEventListener("mousedown", ZoomWindow.handleMouseDown);
    ZoomWindow.canvas.removeEventListener("mousemove", ZoomWindow.handleMouseMove);
    ZoomWindow.canvas.removeEventListener("mouseup", ZoomWindow.handleMouseUp);
    ZoomWindow.canvas.style.cursor = "default";
  }

  private static cleanup(): void {
    if (ZoomWindow.rubberBand) {
      ZoomWindow.rubberBand.remove();
      ZoomWindow.rubberBand = null;
    }
  }

  private static handleMouseDown = (event: MouseEvent): void => {
    if (!ZoomWindow.isActive) return;
    if (event.button !== 0) return;

    const rect = ZoomWindow.canvas.getBoundingClientRect();
    ZoomWindow.startPoint = toSvgPoint(
      ZoomWindow.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );
  };

  private static handleMouseMove = (event: MouseEvent): void => {
    if (!ZoomWindow.isActive || !ZoomWindow.startPoint) return;

    const rect = ZoomWindow.canvas.getBoundingClientRect();
    const currentPoint = toSvgPoint(
      ZoomWindow.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    ZoomWindow.cleanup();

    const svgNS = "http://www.w3.org/2000/svg";
    ZoomWindow.rubberBand = document.createElementNS(svgNS, "rect");

    const x = Math.min(ZoomWindow.startPoint.x, currentPoint.x);
    const y = Math.min(ZoomWindow.startPoint.y, currentPoint.y);
    const w = Math.abs(currentPoint.x - ZoomWindow.startPoint.x);
    const h = Math.abs(currentPoint.y - ZoomWindow.startPoint.y);

    ZoomWindow.rubberBand.setAttribute("x", x.toFixed(2));
    ZoomWindow.rubberBand.setAttribute("y", y.toFixed(2));
    ZoomWindow.rubberBand.setAttribute("width", w.toFixed(2));
    ZoomWindow.rubberBand.setAttribute("height", h.toFixed(2));
    ZoomWindow.rubberBand.setAttribute("fill", "rgba(88, 166, 255, 0.1)");
    ZoomWindow.rubberBand.setAttribute("stroke", "#58a6ff");
    ZoomWindow.rubberBand.setAttribute("stroke-width", "1");
    ZoomWindow.rubberBand.setAttribute("stroke-dasharray", "4,4");
    ZoomWindow.rubberBand.setAttribute("pointer-events", "none");

    ZoomWindow.canvas.appendChild(ZoomWindow.rubberBand);
  };

  private static handleMouseUp = (event: MouseEvent): void => {
    if (!ZoomWindow.isActive || !ZoomWindow.startPoint) return;

    const rect = ZoomWindow.canvas.getBoundingClientRect();
    const endPoint = toSvgPoint(
      ZoomWindow.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    const x = Math.min(ZoomWindow.startPoint.x, endPoint.x);
    const y = Math.min(ZoomWindow.startPoint.y, endPoint.y);
    const w = Math.abs(endPoint.x - ZoomWindow.startPoint.x);
    const h = Math.abs(endPoint.y - ZoomWindow.startPoint.y);

    // 只有拖拽区域足够大才缩放
    if (w > 10 && h > 10) {
      // 保持画布宽高比
      const container = document.getElementById("canvas-container");
      if (container) {
        const containerRatio = container.clientWidth / container.clientHeight;
        const selectionRatio = w / h;

        let finalX = x;
        let finalY = y;
        let finalW = w;
        let finalH = h;

        if (selectionRatio > containerRatio) {
          // 选区更宽，以宽度为准
          finalH = w / containerRatio;
          finalY = y - (finalH - h) / 2;
        } else {
          // 选区更高，以高度为准
          finalW = h * containerRatio;
          finalX = x - (finalW - w) / 2;
        }

        ZoomWindow.canvas.setAttribute("viewBox", `${finalX.toFixed(2)} ${finalY.toFixed(2)} ${finalW.toFixed(2)} ${finalH.toFixed(2)}`);

        const zoom = container.clientWidth / finalW;
        setState((s) => ({ ...s, zoom }));

        const zoomEl = document.getElementById("zoom-value");
        if (zoomEl) zoomEl.textContent = `${Math.round(zoom * 100)}%`;
      }
    }

    ZoomWindow.cleanup();
    ZoomWindow.startPoint = null;
    ZoomWindow.stop();
  };

  static isCurrentlyActive(): boolean {
    return ZoomWindow.isActive;
  }
}
