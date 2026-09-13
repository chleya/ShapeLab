import { Canvas } from "../canvas";
import { getState, setState } from "../stateManager";

interface ViewState {
  id: string;
  name: string;
  zoom: number;
  viewBox: string;
  timestamp: number;
}

export class ViewManager {
  private static views: ViewState[] = [];
  private static maxViews: number = 10;

  static saveView(name: string = ""): string {
    const canvas = Canvas.getCanvasElement();
    if (!canvas) return "";

    const id = `view_${Date.now()}`;
    const viewName = name || `视图 ${ViewManager.views.length + 1}`;
    
    const view: ViewState = {
      id,
      name: viewName,
      zoom: getState().zoom || 1,
      viewBox: canvas.getAttribute("viewBox") || "0 0 800 600",
      timestamp: Date.now(),
    };

    ViewManager.views.push(view);

    // 限制最大数量
    if (ViewManager.views.length > ViewManager.maxViews) {
      ViewManager.views.shift();
    }

    console.log(`✓ 已保存视图: ${viewName}`);
    return id;
  }

  static restoreView(viewId: string): boolean {
    const view = ViewManager.views.find((v) => v.id === viewId);
    if (!view) {
      console.error("未找到视图:", viewId);
      return false;
    }

    const canvas = Canvas.getCanvasElement();
    if (!canvas) return false;

    // 恢复 viewBox
    canvas.setAttribute("viewBox", view.viewBox);

    // 恢复缩放
    setState((s) => ({ ...s, zoom: view.zoom }));

    // 更新显示
    const zoomEl = document.getElementById("zoom-value");
    if (zoomEl) zoomEl.textContent = `${Math.round(view.zoom * 100)}%`;

    console.log(`✓ 已恢复视图: ${view.name}`);
    return true;
  }

  static deleteView(viewId: string): boolean {
    const index = ViewManager.views.findIndex((v) => v.id === viewId);
    if (index === -1) return false;

    ViewManager.views.splice(index, 1);
    console.log("✓ 已删除视图");
    return true;
  }

  static getViews(): ViewState[] {
    return [...ViewManager.views];
  }

  static clearAllViews(): void {
    ViewManager.views = [];
    console.log("✓ 已清除所有视图");
  }

  static getCurrentViewState(): ViewState | null {
    const canvas = Canvas.getCanvasElement();
    if (!canvas) return null;

    return {
      id: "current",
      name: "当前视图",
      zoom: getState().zoom || 1,
      viewBox: canvas.getAttribute("viewBox") || "0 0 800 600",
      timestamp: Date.now(),
    };
  }

  static fitToScreen(): void {
    const canvas = Canvas.getCanvasElement();
    const container = document.getElementById("canvas-container");
    if (!canvas || !container) return;

    // 获取所有元素的边界框
    const elementsGroup = document.getElementById("elements");
    if (!elementsGroup) return;

    const elements = elementsGroup.querySelectorAll(":scope > * > *");
    if (elements.length === 0) return;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    elements.forEach((el) => {
      const svgEl = el as unknown as SVGGElement;
      const bbox = svgEl.getBBox();
      if (bbox.x < minX) minX = bbox.x;
      if (bbox.y < minY) minY = bbox.y;
      if (bbox.x + bbox.width > maxX) maxX = bbox.x + bbox.width;
      if (bbox.y + bbox.height > maxY) maxY = bbox.y + bbox.height;
    });

    // 添加边距
    const padding = 20;
    minX -= padding;
    minY -= padding;
    maxX += padding;
    maxY += padding;

    // 设置 viewBox 以适应所有元素
    const width = maxX - minX;
    const height = maxY - minY;
    canvas.setAttribute("viewBox", `${minX} ${minY} ${width} ${height}`);

    // 计算缩放比例
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const scaleX = containerWidth / width;
    const scaleY = containerHeight / height;
    const newZoom = Math.min(scaleX, scaleY);

    setState((s) => ({ ...s, zoom: newZoom }));

    const zoomEl = document.getElementById("zoom-value");
    if (zoomEl) zoomEl.textContent = `${Math.round(newZoom * 100)}%`;

    console.log("✓ 已适应屏幕");
  }
}
