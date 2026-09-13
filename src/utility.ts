export type SnapType = "endpoint" | "midpoint" | "center" | "grid" | "intersection" | "perpendicular" | "tangent" | "quadrant" | null;

export const GEO_ATTRS: Record<string, string[]> = {
  line: ["x1", "y1", "x2", "y2"],
  rect: ["x", "y", "width", "height"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  polyline: ["points"],
  polygon: ["points"],
  text: ["x", "y"],
  path: ["d"],
};

export const STYLE_ATTRS: string[] = ["stroke", "stroke-width", "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "fill", "opacity", "font-size"];

// 全局常量配置
export const CONFIG = {
  SNAP_DISTANCE: 15,
  GRID_SIZE: 20,
  MAX_UNDO_DEPTH: 50,
  PASTE_OFFSET: 20,
  PREVIEW_OFFSET: 20,
  HOVER_OFFSET: 14,
  OSNAP_MAX_ELEMENTS: 100,
  RUBBER_BAND_MIN_SIZE: 3,
  ZOOM_FACTOR: 0.05,
  ZOOM_MIN: 0.2,
  ZOOM_MAX: 4,
} as const;

export function isCanvasBackground(target: SVGElement): boolean {
  return target.id === "canvas" || target.id === "grid" ||
    target.id === "elements" || target.classList.contains("layer");
}

export function rotatePoint(
  x: number, y: number,
  cx: number, cy: number,
  angleDeg: number
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - cx;
  const dy = y - cy;
  return {
    x: cx + (dx * cos - dy * sin),
    y: cy + (dx * sin + dy * cos),
  };
}

export function getElementCenter(el: SVGElement): { x: number; y: number } | null {
  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case "line": {
      const x1 = parseFloat(el.getAttribute("x1") || "0");
      const y1 = parseFloat(el.getAttribute("y1") || "0");
      const x2 = parseFloat(el.getAttribute("x2") || "0");
      const y2 = parseFloat(el.getAttribute("y2") || "0");
      return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
    }
    case "rect": {
      const x = parseFloat(el.getAttribute("x") || "0");
      const y = parseFloat(el.getAttribute("y") || "0");
      const w = parseFloat(el.getAttribute("width") || "0");
      const h = parseFloat(el.getAttribute("height") || "0");
      return { x: x + w / 2, y: y + h / 2 };
    }
    case "circle":
    case "ellipse": {
      const cx = parseFloat(el.getAttribute("cx") || "0");
      const cy = parseFloat(el.getAttribute("cy") || "0");
      return { x: cx, y: cy };
    }
    case "text": {
      const x = parseFloat(el.getAttribute("x") || "0");
      const y = parseFloat(el.getAttribute("y") || "0");
      return { x, y };
    }
    case "polyline":
    case "polygon": {
      const points = el.getAttribute("points") || "";
      const nums = points.trim().split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
      if (nums.length < 2) return null;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < nums.length; i += 2) {
        minX = Math.min(minX, nums[i]);
        minY = Math.min(minY, nums[i + 1]);
        maxX = Math.max(maxX, nums[i]);
        maxY = Math.max(maxY, nums[i + 1]);
      }
      return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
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
      return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    }
    default:
      return null;
  }
}

export function getRotationAngleFromTransform(transformStr: string | null): number {
  if (!transformStr) return 0;
  const match = transformStr.match(/rotate\s*\(\s*([-\d.]+)\s*\)/);
  if (match) return parseFloat(match[1]);
  return 0;
}

export interface SnapResult {
  x: number;
  y: number;
  type: SnapType;
}

export function toSvgPoint(
  svg: SVGElement,
  screenX: number,
  screenY: number
): { x: number; y: number } {
  const svgEl = svg as unknown as SVGSVGElement;
  if (typeof svgEl.createSVGPoint === "function") {
    const point = svgEl.createSVGPoint();
    point.x = screenX;
    point.y = screenY;
    const ctm = svgEl.getScreenCTM();
    if (ctm) {
      const svgPoint = point.matrixTransform(ctm.inverse());
      return {
        x: Math.round(svgPoint.x),
        y: Math.round(svgPoint.y),
      };
    }
  }
  const rect = svg.getBoundingClientRect();
  const viewBox = svg.getAttribute("viewBox")?.split(" ").map(Number);
  if (!viewBox) return { x: screenX, y: screenY };
  const scaleX = viewBox[2] / rect.width;
  const scaleY = viewBox[3] / rect.height;
  return {
    x: Math.round(viewBox[0] + screenX * scaleX),
    y: Math.round(viewBox[1] + screenY * scaleY),
  };
}

export function toScreenPoint(
  svg: SVGElement,
  svgX: number,
  svgY: number
): { x: number; y: number } {
  const rect = svg.getBoundingClientRect();
  const viewBox = svg.getAttribute("viewBox")?.split(" ").map(Number);
  if (!viewBox) return { x: svgX, y: svgY };
  const scaleX = rect.width / viewBox[2];
  const scaleY = rect.height / viewBox[3];
  return {
    x: (svgX - viewBox[0]) * scaleX,
    y: (svgY - viewBox[1]) * scaleY,
  };
}

export function oSnap(svgX: number, svgY: number, options?: { gridSpacing?: number; snapDistance?: number }): SnapResult | null {
  const snapDist = options?.snapDistance ?? 15;
  let minDist = snapDist;
  let targetPoint: SnapResult | null = null;
  const elements = document.querySelectorAll(
    "#elements .layer line, #elements .layer rect, #elements .layer circle, #elements .layer path"
  );

  const maxElements = Math.min(elements.length, 100);

  for (let i = 0; i < maxElements; i++) {
    const element = elements[i];
    const layer = (element as SVGElement).closest(".layer");
    if (layer) {
      const visible = layer.getAttribute("data-layer-visible") !== "false";
      if (!visible) continue;
    }
    const snapped = snapToElement(element, svgX, svgY);
    if (snapped && snapped.dist < minDist) {
      minDist = snapped.dist;
      targetPoint = snapped.point;
    }
  }

  const gridSpacing = options?.gridSpacing ?? 20;
  const gridPoint = getNearestGridPoint(svgX, svgY, gridSpacing);
  const gridDist = Math.hypot(gridPoint.x - svgX, gridPoint.y - svgY);
  const gridSnapDist = options?.snapDistance ?? 10;
  if (gridDist < gridSnapDist && (!targetPoint || gridDist < minDist)) {
    targetPoint = gridPoint;
  }

  return targetPoint;
}

function snapToElement(
  element: Element,
  svgX: number,
  svgY: number
): { dist: number; point: SnapResult } | null {
  const tagName = element.tagName.toLowerCase();

  if (tagName === "line") {
    return snapToLine(element, svgX, svgY);
  }
  if (tagName === "rect") {
    return snapToRect(element, svgX, svgY);
  }
  if (tagName === "circle") {
    return snapToCircleAdvanced(element, svgX, svgY);
  }
  if (tagName === "ellipse") {
    return snapToEllipse(element, svgX, svgY);
  }
  if (tagName === "path") {
    return snapToPath(element, svgX, svgY);
  }
  return null;
}

function snapToLine(
  element: Element,
  svgX: number,
  svgY: number
): { dist: number; point: SnapResult } | null {
  const x1 = parseFloat(element.getAttribute("x1") ?? "0");
  const y1 = parseFloat(element.getAttribute("y1") ?? "0");
  const x2 = parseFloat(element.getAttribute("x2") ?? "0");
  const y2 = parseFloat(element.getAttribute("y2") ?? "0");

  let minDist = Infinity;
  let best: SnapResult | null = null;

  const d1 = Math.hypot(x1 - svgX, y1 - svgY);
  if (d1 < minDist) {
    minDist = d1;
    best = { x: x1, y: y1, type: "endpoint" };
  }
  const d2 = Math.hypot(x2 - svgX, y2 - svgY);
  if (d2 < minDist) {
    minDist = d2;
    best = { x: x2, y: y2, type: "endpoint" };
  }
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const d3 = Math.hypot(midX - svgX, midY - svgY);
  if (d3 < minDist) {
    minDist = d3;
    best = { x: midX, y: midY, type: "midpoint" };
  }

  return best ? { dist: minDist, point: best } : null;
}

// ===== 高级捕捉算法（CAD级） =====

export function getQuadrantPoints(
  cx: number, cy: number, r: number
): { x: number; y: number }[] {
  return [
    { x: cx + r, y: cy },      // 右 (0°)
    { x: cx, y: cy - r },      // 上 (90°)
    { x: cx - r, y: cy },      // 左 (180°)
    { x: cx, y: cy + r },      // 下 (270°)
  ];
}

function snapToQuadrants(
  cx: number, cy: number, r: number,
  svgX: number, svgY: number
): { dist: number; point: SnapResult } | null {
  const quadrants = getQuadrantPoints(cx, cy, r);
  let minDist = Infinity;
  let best: SnapResult | null = null;

  quadrants.forEach((q) => {
    const d = Math.hypot(q.x - svgX, q.y - svgY);
    if (d < minDist) {
      minDist = d;
      best = { x: q.x, y: q.y, type: "quadrant" };
    }
  });

  return best ? { dist: minDist, point: best! } : null;
}

export function lineIntersection(
  x1: number, y1: number, x2: number, y2: number,
  x3: number, y3: number, x4: number, y4: number
): { x: number; y: number } | null {
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-10) return null;

  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return {
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1),
    };
  }
  return null;
}

export function lineExtendIntersection(
  x1: number, y1: number, x2: number, y2: number,
  bx1: number, by1: number, bx2: number, by2: number
): { x: number; y: number; t: number } | null {
  const denom = (x1 - x2) * (by1 - by2) - (y1 - y2) * (bx1 - bx2);
  if (Math.abs(denom) < 1e-10) return null;

  const t = ((x1 - bx1) * (by1 - by2) - (y1 - by1) * (bx1 - bx2)) / denom;
  const u = -((x1 - x2) * (y1 - by1) - (y1 - y2) * (x1 - bx1)) / denom;

  if (u >= 0 && u <= 1) {
    return {
      x: x1 + t * (x2 - x1),
      y: y1 + t * (y2 - y1),
      t,
    };
  }
  return null;
}

export function projectPointOnLine(
  px: number, py: number,
  x1: number, y1: number, x2: number, y2: number
): { x: number; y: number; t: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { x: x1, y: y1, t: 0 };

  const t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  return {
    x: x1 + t * dx,
    y: y1 + t * dy,
    t,
  };
}

export function perpendicularFoot(
  px: number, py: number,
  x1: number, y1: number, x2: number, y2: number
): { x: number; y: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { x: x1, y: y1 };

  const t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  const clampedT = Math.max(0, Math.min(1, t));

  return {
    x: x1 + clampedT * dx,
    y: y1 + clampedT * dy,
  };
}

export function tangentPoints(
  cx: number, cy: number, r: number,
  px: number, py: number
): { x: number; y: number }[] {
  const dx = px - cx;
  const dy = py - cy;
  const dSq = dx * dx + dy * dy;
  const rSq = r * r;

  if (dSq < rSq) return [];

  const d = Math.sqrt(dSq);
  const l = Math.sqrt(dSq - rSq);

  const a = Math.atan2(dy, dx);
  const beta = Math.asin(l / d);

  const angle1 = a + Math.PI / 2 - beta;
  const angle2 = a - Math.PI / 2 + beta;

  return [
    { x: cx + r * Math.cos(angle1), y: cy + r * Math.sin(angle1) },
    { x: cx + r * Math.cos(angle2), y: cy + r * Math.sin(angle2) },
  ];
}

// 扩展圆的捕捉，添加象限点和切点
function snapToCircleAdvanced(
  element: Element,
  svgX: number, svgY: number
): { dist: number; point: SnapResult } | null {
  const cx = parseFloat(element.getAttribute("cx") ?? "0");
  const cy = parseFloat(element.getAttribute("cy") ?? "0");
  const r = parseFloat(element.getAttribute("r") ?? "0");

  let minDist = Infinity;
  let best: SnapResult | null = null;

  // 圆心
  const cd = Math.hypot(cx - svgX, cy - svgY);
  if (cd < minDist) {
    minDist = cd;
    best = { x: cx, y: cy, type: "center" };
  }

  // 象限点
  const quadSnap = snapToQuadrants(cx, cy, r, svgX, svgY);
  if (quadSnap && quadSnap.dist < minDist) {
    minDist = quadSnap.dist;
    best = quadSnap.point;
  }

  // 切点（如果鼠标在圆外）
  const mouseDist = Math.hypot(svgX - cx, svgY - cy);
  if (mouseDist > r + 5) {
    const tangents = tangentPoints(cx, cy, r, svgX, svgY);
    tangents.forEach((t) => {
      const td = Math.hypot(t.x - svgX, t.y - svgY);
      if (td < minDist) {
        minDist = td;
        best = { x: t.x, y: t.y, type: "tangent" };
      }
    });
  }

  return best ? { dist: minDist, point: best! } : null;
}

function snapToRect(
  element: Element,
  svgX: number,
  svgY: number
): { dist: number; point: SnapResult } | null {
  const rx = parseFloat(element.getAttribute("x") ?? "0");
  const ry = parseFloat(element.getAttribute("y") ?? "0");
  const rw = parseFloat(element.getAttribute("width") ?? "0");
  const rh = parseFloat(element.getAttribute("height") ?? "0");

  const corners = [
    { x: rx, y: ry },
    { x: rx + rw, y: ry },
    { x: rx + rw, y: ry + rh },
    { x: rx, y: ry + rh },
  ];

  let minDist = Infinity;
  let best: SnapResult | null = null;

  corners.forEach((c) => {
    const d = Math.hypot(c.x - svgX, c.y - svgY);
    if (d < minDist) {
      minDist = d;
      best = { x: c.x, y: c.y, type: "endpoint" };
    }
  });

  const centerX = rx + rw / 2;
  const centerY = ry + rh / 2;
  const cd = Math.hypot(centerX - svgX, centerY - svgY);
  if (cd < minDist) {
    minDist = cd;
    best = { x: centerX, y: centerY, type: "center" };
  }

  return best ? { dist: minDist, point: best } : null;
}

function snapToEllipse(
  element: Element,
  svgX: number,
  svgY: number
): { dist: number; point: SnapResult } | null {
  const cx = parseFloat(element.getAttribute("cx") ?? "0");
  const cy = parseFloat(element.getAttribute("cy") ?? "0");
  const rx = parseFloat(element.getAttribute("rx") ?? "0");
  const ry = parseFloat(element.getAttribute("ry") ?? "0");

  let minDist = Infinity;
  let best: SnapResult | null = null;

  // 中心点
  const cd = Math.hypot(cx - svgX, cy - svgY);
  if (cd < minDist) {
    minDist = cd;
    best = { x: cx, y: cy, type: "center" };
  }

  // 四个象限点
  const quadrants = [
    { x: cx + rx, y: cy },
    { x: cx, y: cy - ry },
    { x: cx - rx, y: cy },
    { x: cx, y: cy + ry },
  ];
  quadrants.forEach((q) => {
    const d = Math.hypot(q.x - svgX, q.y - svgY);
    if (d < minDist) {
      minDist = d;
      best = { x: q.x, y: q.y, type: "quadrant" };
    }
  });

  return best ? { dist: minDist, point: best } : null;
}

export function getNearestGridPoint(
  svgX: number,
  svgY: number,
  gridSize: number = 20
): SnapResult {
  const gridX = Math.round(svgX / gridSize) * gridSize;
  const gridY = Math.round(svgY / gridSize) * gridSize;
  return { x: gridX, y: gridY, type: "grid" };
}

export function lineLength(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function calculateCenterPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { x: number; y: number } {
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

export function calculateEndpoint(
  startX: number,
  startY: number,
  length: number,
  mouseX: number,
  mouseY: number
): { x: number; y: number } {
  const dx = mouseX - startX;
  const dy = mouseY - startY;
  const angle = Math.atan2(dy, dx);
  const endX = startX + length * Math.cos(angle);
  const endY = startY + length * Math.sin(angle);
  return { x: Math.round(endX), y: Math.round(endY) };
}

export function createArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number
): { d: string; cx: number; cy: number } | null {
  const a = x1 - x2;
  const b = y1 - y2;
  const c = x1 - x3;
  const d = y1 - y3;
  const e = (x1 * x1 - x2 * x2 + (y1 * y1 - y2 * y2)) / 2;
  const f = (x1 * x1 - x3 * x3 + (y1 * y1 - y3 * y3)) / 2;
  const det = b * c - a * d;
  if (Math.abs(det) < 1e-10) return null;
  const cx = (b * f - d * e) / det;
  const cy = (c * e - a * f) / det;
  const radius = Math.sqrt((x1 - cx) * (x1 - cx) + (y1 - cy) * (y1 - cy));

  const angle1 = Math.atan2(y1 - cy, x1 - cx);
  const angle3 = Math.atan2(y3 - cy, x3 - cx);

  const cross = (y2 - y1) * (x3 - x1) - (x2 - x1) * (y3 - y1);

  let angleDiff = angle3 - angle1;
  let sweepFlag: number;
  if (cross > 0) {
    sweepFlag = 1;
    if (angleDiff < 0) angleDiff += 2 * Math.PI;
  } else {
    sweepFlag = 0;
    if (angleDiff > 0) angleDiff -= 2 * Math.PI;
  }

  const largeArcFlag = Math.abs(angleDiff) > Math.PI ? 1 : 0;

  return {
    d: `M ${x1},${y1} A ${radius},${radius} 0 ${largeArcFlag},${sweepFlag} ${x3},${y3}`,
    cx,
    cy,
  };
}

function snapToPath(
  element: Element,
  svgX: number,
  svgY: number
): { dist: number; point: SnapResult } | null {
  let minDist = Infinity;
  let best: SnapResult | null = null;

  const p1m = document.getElementById("marker_p1_" + element.id);
  const p3m = document.getElementById("marker_p3_" + element.id);
  const cm = document.getElementById("marker_c_" + element.id);

  if (p1m) {
    const x = parseFloat(p1m.getAttribute("cx") || "0");
    const y = parseFloat(p1m.getAttribute("cy") || "0");
    const d = Math.hypot(x - svgX, y - svgY);
    if (d < minDist) { minDist = d; best = { x, y, type: "endpoint" }; }
  }
  if (p3m) {
    const x = parseFloat(p3m.getAttribute("cx") || "0");
    const y = parseFloat(p3m.getAttribute("cy") || "0");
    const d = Math.hypot(x - svgX, y - svgY);
    if (d < minDist) { minDist = d; best = { x, y, type: "endpoint" }; }
  }
  if (cm) {
    const x = parseFloat(cm.getAttribute("cx") || "0");
    const y = parseFloat(cm.getAttribute("cy") || "0");
    const d = Math.hypot(x - svgX, y - svgY);
    if (d < minDist) { minDist = d; best = { x, y, type: "center" }; }
  }

  if (!p1m && !p3m) {
    const d = element.getAttribute("d") || "";
    const nums = d.match(/[\d.e+-]+/g)?.map(Number) || [];
    if (nums.length >= 2) {
      const d1 = Math.hypot(nums[0] - svgX, nums[1] - svgY);
      if (d1 < minDist) { minDist = d1; best = { x: nums[0], y: nums[1], type: "endpoint" }; }
    }
    if (nums.length >= 6) {
      const ex = nums[nums.length - 2];
      const ey = nums[nums.length - 1];
      const d2 = Math.hypot(ex - svgX, ey - svgY);
      if (d2 < minDist) { minDist = d2; best = { x: ex, y: ey, type: "endpoint" }; }
    }
  }

  return best ? { dist: minDist, point: best } : null;
}
