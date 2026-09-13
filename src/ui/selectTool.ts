import { Canvas } from "../canvas";
import { getState, pushCommand } from "../stateManager";
import { Line } from "../elements/line/line";
import { Rectangle } from "../elements/rectangle/rectangle";
import { Circle } from "../elements/circle/circle";
import { Ellipse } from "../elements/ellipse/ellipse";
import { Polyline } from "../elements/polyline/polyline";
import { Polygon } from "../elements/polygon/polygon";
import { Text } from "../elements/text/text";
import { Arc } from "../elements/arc/arc";
import { MoveCommand } from "../commands/MoveCommand";
import { SelectionManager } from "./selectionManager";
import { LayerManager } from "./layerManager";
import { isCanvasBackground, toSvgPoint, CONFIG } from "../utility";

type MoveFn = (el: SVGElement, dx: number, dy: number) => void;

function moveGroup(el: SVGElement, dx: number, dy: number): void {
  const transform = el.getAttribute("transform") || "";
  const translateMatch = transform.match(/translate\(([^,]+),\s*([^)]+)\)/);
  let currentDx = 0;
  let currentDy = 0;

  if (translateMatch) {
    currentDx = parseFloat(translateMatch[1]) || 0;
    currentDy = parseFloat(translateMatch[2]) || 0;
  }

  const newDx = currentDx + dx;
  const newDy = currentDy + dy;
  el.setAttribute("transform", `translate(${newDx}, ${newDy})`);
}

export const MOVE_DISPATCH: Record<string, MoveFn> = {
  line: Line.move,
  rect: Rectangle.move,
  circle: Circle.move,
  ellipse: Ellipse.move,
  polyline: Polyline.move,
  polygon: Polygon.move,
  text: Text.move,
  path: Arc.move,
  g: moveGroup,
};

export class SelectTool {
  private static canvas: SVGElement = Canvas.getCanvasElement();
  private static isDragging: boolean = false;
  private static dragStartX: number = 0;
  private static dragStartY: number = 0;
  private static totalDx: number = 0;
  private static totalDy: number = 0;
  private static dragOldAttrsMap: Map<string, Record<string, string>> = new Map();

  private static isRubberBanding: boolean = false;
  private static rubberBandRect: SVGRectElement | null = null;
  private static rubberBandStartSvg: { x: number; y: number } = { x: 0, y: 0 };
  private static rubberBandShiftKey: boolean = false;

  static attachListenersToCanvas(): void {
    SelectTool.canvas.addEventListener("mousedown", SelectTool.canvasMouseDown);
    SelectTool.canvas.addEventListener("mousemove", SelectTool.canvasMouseMove);
    SelectTool.canvas.addEventListener("mouseup", SelectTool.canvasMouseUp);
  }

  static detachListenersFromCanvas(): void {
    SelectTool.canvas.removeEventListener("mousedown", SelectTool.canvasMouseDown);
    SelectTool.canvas.removeEventListener("mousemove", SelectTool.canvasMouseMove);
    SelectTool.canvas.removeEventListener("mouseup", SelectTool.canvasMouseUp);
  }

  private static canvasMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0 || event.altKey) return;
    const target = event.target as SVGElement;

    if (isCanvasBackground(target)) {
      SelectTool.startRubberBand(event);
      return;
    }

    const parent = target.closest("#elements .layer > *") as SVGElement | null;
    if (!parent) return;

    if (event.shiftKey) {
      SelectionManager.select(parent, true);
    } else if (parent.getAttribute("data-selected") !== "true") {
      SelectionManager.select(parent, false);
    }

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    SelectTool.isDragging = true;
    SelectTool.dragStartX = event.clientX;
    SelectTool.dragStartY = event.clientY;
    SelectTool.totalDx = 0;
    SelectTool.totalDy = 0;
    SelectTool.dragOldAttrsMap.clear();
    selected.forEach((el) => {
      SelectTool.dragOldAttrsMap.set(el.id, MoveCommand.captureAttrs(el));
    });
    SelectTool.canvas.style.cursor = "move";
  };

  private static startRubberBand(event: MouseEvent): void {
    SelectTool.rubberBandShiftKey = event.shiftKey;
    if (!event.shiftKey) {
      Canvas.unSelectAll();
    }

    const rect = SelectTool.canvas.getBoundingClientRect();
    const svgPoint = toSvgPoint(
      SelectTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );
    SelectTool.rubberBandStartSvg = svgPoint;
    SelectTool.isRubberBanding = true;

    if (!SelectTool.rubberBandRect) {
      const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      r.setAttribute("id", "rubber-band");
      r.setAttribute("fill", "rgba(88, 166, 255, 0.15)");
      r.setAttribute("stroke", "#58a6ff");
      r.setAttribute("stroke-width", "1");
      r.setAttribute("stroke-dasharray", "4,2");
      r.setAttribute("pointer-events", "none");
      SelectTool.rubberBandRect = r;
    }
    SelectTool.rubberBandRect.setAttribute("x", svgPoint.x.toString());
    SelectTool.rubberBandRect.setAttribute("y", svgPoint.y.toString());
    SelectTool.rubberBandRect.setAttribute("width", "0");
    SelectTool.rubberBandRect.setAttribute("height", "0");

    const canvasEl = document.getElementById("canvas");
    if (canvasEl && SelectTool.rubberBandRect.parentElement !== canvasEl) {
      canvasEl.appendChild(SelectTool.rubberBandRect);
    }
  }

  private static updateRubberBand(event: MouseEvent): void {
    if (!SelectTool.rubberBandRect) return;

    const rect = SelectTool.canvas.getBoundingClientRect();
    const currentSvg = toSvgPoint(
      SelectTool.canvas,
      Math.round(event.clientX - rect.left),
      Math.round(event.clientY - rect.top)
    );

    const x = Math.min(SelectTool.rubberBandStartSvg.x, currentSvg.x);
    const y = Math.min(SelectTool.rubberBandStartSvg.y, currentSvg.y);
    const w = Math.abs(currentSvg.x - SelectTool.rubberBandStartSvg.x);
    const h = Math.abs(currentSvg.y - SelectTool.rubberBandStartSvg.y);

    SelectTool.rubberBandRect.setAttribute("x", x.toString());
    SelectTool.rubberBandRect.setAttribute("y", y.toString());
    SelectTool.rubberBandRect.setAttribute("width", w.toString());
    SelectTool.rubberBandRect.setAttribute("height", h.toString());
  }

  private static finishRubberBand(): void {
    if (!SelectTool.rubberBandRect) return;

    const x = parseFloat(SelectTool.rubberBandRect.getAttribute("x") || "0");
    const y = parseFloat(SelectTool.rubberBandRect.getAttribute("y") || "0");
    const w = parseFloat(SelectTool.rubberBandRect.getAttribute("width") || "0");
    const h = parseFloat(SelectTool.rubberBandRect.getAttribute("height") || "0");

    if (w > CONFIG.RUBBER_BAND_MIN_SIZE || h > CONFIG.RUBBER_BAND_MIN_SIZE) {
      SelectTool.selectElementsInRect(x, y, w, h, SelectTool.rubberBandShiftKey);
    }

    SelectTool.rubberBandRect.remove();
    SelectTool.isRubberBanding = false;
  }

  private static selectElementsInRect(
    rx: number, ry: number, rw: number, rh: number, additive: boolean
  ): void {
    const allElements = document.querySelectorAll("#elements .layer > *");
    const selectedGroupIds = new Set<string>();

    allElements.forEach((el) => {
      const svgEl = el as SVGElement;
      if (LayerManager.isElementLayerLocked(svgEl)) return;
      if (!LayerManager.isElementLayerVisible(svgEl)) return;

      // 如果是组内子元素，跳过（会选择整个组）
      if (svgEl.parentElement?.getAttribute("data-group") === "true") {
        selectedGroupIds.add(svgEl.parentElement.id);
        return;
      }

      const bbox = SelectTool.getElementBBox(svgEl);
      if (!bbox) return;

      if (SelectTool.rectsOverlap(rx, ry, rw, rh, bbox.x, bbox.y, bbox.w, bbox.h)) {
        SelectionManager.select(svgEl, additive);
      }
    });

    // 选择包含被选中子元素的组
    selectedGroupIds.forEach((groupId) => {
      const group = document.getElementById(groupId) as unknown as SVGElement;
      if (group && !group.getAttribute("data-selected")) {
        // 检查组是否在选区内
        const groupBbox = SelectTool.getElementBBox(group);
        if (groupBbox && SelectTool.rectsOverlap(rx, ry, rw, rh, groupBbox.x, groupBbox.y, groupBbox.w, groupBbox.h)) {
          SelectionManager.select(group, additive);
        }
      }
    });
  }

  private static getElementBBox(el: SVGElement): { x: number; y: number; w: number; h: number } | null {
    const tag = el.tagName.toLowerCase();

    // 处理组元素
    if (tag === "g") {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      let hasChildren = false;

      Array.from(el.children).forEach((child) => {
        if (child instanceof SVGElement) {
          const childBbox = SelectTool.getElementBBox(child);
          if (childBbox) {
            hasChildren = true;
            minX = Math.min(minX, childBbox.x);
            minY = Math.min(minY, childBbox.y);
            maxX = Math.max(maxX, childBbox.x + childBbox.w);
            maxY = Math.max(maxY, childBbox.y + childBbox.h);
          }
        }
      });

      if (!hasChildren) return null;
      return {
        x: minX,
        y: minY,
        w: (maxX - minX) || 1,
        h: (maxY - minY) || 1,
      };
    }

    switch (tag) {
      case "line": {
        const x1 = parseFloat(el.getAttribute("x1") ?? "0");
        const y1 = parseFloat(el.getAttribute("y1") ?? "0");
        const x2 = parseFloat(el.getAttribute("x2") ?? "0");
        const y2 = parseFloat(el.getAttribute("y2") ?? "0");
        return {
          x: Math.min(x1, x2), y: Math.min(y1, y2),
          w: Math.abs(x2 - x1) || 1, h: Math.abs(y2 - y1) || 1,
        };
      }
      case "rect": {
        const x = parseFloat(el.getAttribute("x") ?? "0");
        const y = parseFloat(el.getAttribute("y") ?? "0");
        const w = parseFloat(el.getAttribute("width") ?? "0");
        const h = parseFloat(el.getAttribute("height") ?? "0");
        return { x, y, w: w || 1, h: h || 1 };
      }
      case "circle": {
        const cx = parseFloat(el.getAttribute("cx") ?? "0");
        const cy = parseFloat(el.getAttribute("cy") ?? "0");
        const r = parseFloat(el.getAttribute("r") ?? "0");
        return { x: cx - r, y: cy - r, w: r * 2 || 1, h: r * 2 || 1 };
      }
      case "ellipse": {
        const cx = parseFloat(el.getAttribute("cx") ?? "0");
        const cy = parseFloat(el.getAttribute("cy") ?? "0");
        const rx = parseFloat(el.getAttribute("rx") ?? "0");
        const ry = parseFloat(el.getAttribute("ry") ?? "0");
        return { x: cx - rx, y: cy - ry, w: rx * 2 || 1, h: ry * 2 || 1 };
      }
      case "text": {
        const x = parseFloat(el.getAttribute("x") ?? "0");
        const y = parseFloat(el.getAttribute("y") ?? "0");
        return { x, y, w: 1, h: 1 };
      }
      case "path": {
        const d = el.getAttribute("d") || "";
        const nums = d.match(/[\d.e+-]+/g)?.map(Number) || [];
        if (nums.length < 2) return null;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < nums.length - 1; i += 2) {
          minX = Math.min(minX, nums[i]);
          minY = Math.min(minY, nums[i + 1]);
          maxX = Math.max(maxX, nums[i]);
          maxY = Math.max(maxY, nums[i + 1]);
        }
        return { x: minX, y: minY, w: (maxX - minX) || 1, h: (maxY - minY) || 1 };
      }
    }
    return null;
  }

  private static rectsOverlap(
    x1: number, y1: number, w1: number, h1: number,
    x2: number, y2: number, w2: number, h2: number
  ): boolean {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  }

  private static canvasMouseMove = (event: MouseEvent): void => {
    if (SelectTool.isRubberBanding) {
      SelectTool.updateRubberBand(event);
      return;
    }

    if (!SelectTool.isDragging) return;

    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    const zoom = getState().zoom || 1;
    const dx = (event.clientX - SelectTool.dragStartX) / zoom;
    const dy = (event.clientY - SelectTool.dragStartY) / zoom;
    SelectTool.dragStartX = event.clientX;
    SelectTool.dragStartY = event.clientY;
    SelectTool.totalDx += dx;
    SelectTool.totalDy += dy;

    selected.forEach((el) => {
      SelectTool.moveElement(el, dx, dy);
    });
  };

  private static canvasMouseUp = (): void => {
    if (SelectTool.isRubberBanding) {
      SelectTool.finishRubberBand();
      return;
    }

    if (SelectTool.isDragging) {
      if (Math.abs(SelectTool.totalDx) > 0.5 || Math.abs(SelectTool.totalDy) > 0.5) {
        const selected = SelectionManager.getSelectedElements();
        selected.forEach((el) => {
          const oldAttrs = SelectTool.dragOldAttrsMap.get(el.id);
          if (oldAttrs) {
            const newAttrs = MoveCommand.captureAttrs(el);
            newAttrs["_dx"] = SelectTool.totalDx.toString();
            newAttrs["_dy"] = SelectTool.totalDy.toString();
            const oldWithDx = { ...oldAttrs, "_dx": "0", "_dy": "0" };
            pushCommand(new MoveCommand(el, oldWithDx, newAttrs));
          }
        });
      }
      SelectTool.isDragging = false;
      SelectTool.dragOldAttrsMap.clear();
      SelectTool.canvas.style.cursor = "default";
    }
  };

  private static moveElement(el: SVGElement, dx: number, dy: number): void {
    const tag = el.tagName.toLowerCase();
    const mover = MOVE_DISPATCH[tag];
    if (mover) mover(el, dx, dy);
  }
}
