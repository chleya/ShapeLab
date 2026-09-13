import { createMarkers, MarkerConfig, MARKER_CONFIGS } from "./marker";
import { LineMarkerListener } from "./line/markerListener";
import { CircleMarkerListener } from "./circle/markerListener";
import { RectMarkerListener } from "./rectangle/markerListener";
import { EllipseMarkerListener } from "./ellipse/markerListener";
import { PolylineMarkerListener } from "./polyline/markerListener";
import { PolygonMarkerListener } from "./polygon/markerListener";
import { ArcMarkerListener } from "./arc/markerListener";
import { TextMarkerListener } from "./text/markerListener";
import { BaseElementListener } from "./baseElementListener";
import { Polyline } from "./polyline/polyline";
import { Polygon } from "./polygon/polygon";

export class ElementInitializer {
  static initialize(el: SVGElement): void {
    const tag = el.tagName.toLowerCase();
    el.setAttribute("id", el.id || crypto.randomUUID());
    switch (tag) {
      case "line":
        ElementInitializer.initLine(el);
        break;
      case "rect":
        ElementInitializer.initRect(el);
        break;
      case "circle":
        ElementInitializer.initCircle(el);
        break;
      case "ellipse":
        ElementInitializer.initEllipse(el);
        break;
      case "polyline":
        ElementInitializer.initPolyline(el);
        break;
      case "polygon":
        ElementInitializer.initPolygon(el);
        break;
      case "path":
        ElementInitializer.initPath(el);
        break;
      case "text":
        ElementInitializer.initText(el);
        break;
    }
  }

  private static initLine(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const x1 = parseFloat(el.getAttribute("x1") || "0");
    const y1 = parseFloat(el.getAttribute("y1") || "0");
    const x2 = parseFloat(el.getAttribute("x2") || "0");
    const y2 = parseFloat(el.getAttribute("y2") || "0");
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    createMarkers(id, MARKER_CONFIGS.line, (markerEl, isCenter) => {
      new LineMarkerListener(markerEl, isCenter);
    });
    const positions: Record<string, [number, number]> = {
      start: [x1, y1], end: [x2, y2], center: [mx, my],
    };
    Object.entries(positions).forEach(([pos, [cx, cy]]) => {
      const m = document.getElementById(`marker_${pos}_${id}`);
      if (m) { m.setAttribute("cx", cx.toString()); m.setAttribute("cy", cy.toString()); }
    });
  }

  private static initRect(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const x = parseFloat(el.getAttribute("x") || "0");
    const y = parseFloat(el.getAttribute("y") || "0");
    const w = parseFloat(el.getAttribute("width") || "0");
    const h = parseFloat(el.getAttribute("height") || "0");
    createMarkers(id, MARKER_CONFIGS.rect, (markerEl, isCenter) => {
      new RectMarkerListener(markerEl, isCenter);
    });
    const positions: Record<string, [number, number]> = {
      tl: [x, y], tr: [x + w, y], br: [x + w, y + h], bl: [x, y + h], c: [x + w / 2, y + h / 2],
    };
    Object.entries(positions).forEach(([pos, [cx, cy]]) => {
      const m = document.getElementById(`marker_${pos}_${id}`);
      if (m) { m.setAttribute("cx", cx.toString()); m.setAttribute("cy", cy.toString()); }
    });
  }

  private static initCircle(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const cx = parseFloat(el.getAttribute("cx") || "0");
    const cy = parseFloat(el.getAttribute("cy") || "0");
    const r = parseFloat(el.getAttribute("r") || "0");
    createMarkers(id, MARKER_CONFIGS.circle, (markerEl, isCenter) => {
      new CircleMarkerListener(markerEl, isCenter);
    });
    const cm = document.getElementById(`marker_c_${id}`);
    const em = document.getElementById(`marker_e_${id}`);
    if (cm) { cm.setAttribute("cx", cx.toString()); cm.setAttribute("cy", cy.toString()); }
    if (em) { em.setAttribute("cx", (cx + r).toString()); em.setAttribute("cy", cy.toString()); }
  }

  private static initEllipse(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const cx = parseFloat(el.getAttribute("cx") || "0");
    const cy = parseFloat(el.getAttribute("cy") || "0");
    const rx = parseFloat(el.getAttribute("rx") || "0");
    const ry = parseFloat(el.getAttribute("ry") || "0");
    const x1 = cx - rx;
    const y1 = cy - ry;
    const x2 = cx + rx;
    const y2 = cy + ry;
    createMarkers(id, MARKER_CONFIGS.ellipse, (markerEl, isCenter) => {
      new EllipseMarkerListener(markerEl, isCenter);
    });
    const positions: Record<string, [number, number]> = {
      tl: [x1, y1], tr: [x2, y1], br: [x2, y2], bl: [x1, y2], c: [cx, cy],
    };
    Object.entries(positions).forEach(([pos, [mx, my]]) => {
      const m = document.getElementById(`marker_${pos}_${id}`);
      if (m) { m.setAttribute("cx", mx.toString()); m.setAttribute("cy", my.toString()); }
    });
  }

  private static initPath(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const d = el.getAttribute("d") || "";
    const nums = d.match(/[\d.e+-]+/g)?.map(Number) || [0, 0, 0, 0, 0, 0];
    const x1 = nums[0] || 0, y1 = nums[1] || 0;
    const x2 = nums.length > 4 ? nums[nums.length - 2] : 0;
    const y2 = nums.length > 4 ? nums[nums.length - 1] : 0;
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    createMarkers(id, MARKER_CONFIGS.path, (markerEl, isCenter) => {
      new ArcMarkerListener(markerEl, isCenter);
    });
    const positions: Record<string, [number, number]> = {
      p1: [x1, y1], p2: [cx, cy], p3: [x2, y2], c: [cx, cy],
    };
    Object.entries(positions).forEach(([pos, [px, py]]) => {
      const m = document.getElementById(`marker_${pos}_${id}`);
      if (m) { m.setAttribute("cx", px.toString()); m.setAttribute("cy", py.toString()); }
    });
  }

  private static initPolyline(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const points = Polyline.getPointsFromElement(el);
    // 动态创建marker配置
    const configs: MarkerConfig[] = points.map((_, index) => ({
      prefix: `p${index}`,
      isCenter: false
    }));
    configs.push({ prefix: "c", isCenter: true });

    createMarkers(id, configs, (markerEl, isCenter) => {
      new PolylineMarkerListener(markerEl, isCenter);
    });

    Polyline.updateMarkers(el, points);
  }

  private static initPolygon(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const points = Polygon.getPointsFromElement(el);
    // 动态创建marker配置
    const configs: MarkerConfig[] = points.map((_, index) => ({
      prefix: `p${index}`,
      isCenter: false
    }));
    configs.push({ prefix: "c", isCenter: true });

    createMarkers(id, configs, (markerEl, isCenter) => {
      new PolygonMarkerListener(markerEl, isCenter);
    });

    Polygon.updateMarkers(el, points);
  }

  private static initText(el: SVGElement): void {
    BaseElementListener.attachClickListener(el);
    const id = el.id;
    const x = parseFloat(el.getAttribute("x") || "0");
    const y = parseFloat(el.getAttribute("y") || "0");
    createMarkers(id, MARKER_CONFIGS.text, (markerEl) => {
      new TextMarkerListener(markerEl);
    });
    const cm = document.getElementById(`marker_c_${id}`);
    if (cm) { cm.setAttribute("cx", x.toString()); cm.setAttribute("cy", y.toString()); }
  }
}
