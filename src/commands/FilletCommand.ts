import { Command } from "../stateManager";
import { getElementsGroup, createMarkers, MARKER_CONFIGS } from "../elements/marker";
import { ElementInitializer } from "../elements/elementInitializer";

export class FilletCommand implements Command {
  description = "Fillet Corners";
  private element1Id: string;
  private element2Id: string;
  private radius: number;
  private createdElementIds: string[] = [];
  private modifiedOriginals: { id: string; attrs: Record<string, string> }[] = [];

  constructor(element1Id: string, element2Id: string, radius: number) {
    this.element1Id = element1Id;
    this.element2Id = element2Id;
    this.radius = radius;
  }

  execute(): void {
    const el1 = document.getElementById(this.element1Id) as unknown as SVGElement;
    const el2 = document.getElementById(this.element2Id) as unknown as SVGElement;
    if (!el1 || !el2) return;

    // 只支持两条直线的圆角
    if (el1.tagName.toLowerCase() !== "line" || el2.tagName.toLowerCase() !== "line") return;

    this.filletTwoLines(el1, el2);
  }

  private filletTwoLines(line1: SVGElement, line2: SVGElement): void {
    const x1 = parseFloat(line1.getAttribute("x1") ?? "0");
    const y1 = parseFloat(line1.getAttribute("y1") ?? "0");
    const x2 = parseFloat(line1.getAttribute("x2") ?? "0");
    const y2 = parseFloat(line1.getAttribute("y2") ?? "0");

    const x3 = parseFloat(line2.getAttribute("x1") ?? "0");
    const y3 = parseFloat(line2.getAttribute("y1") ?? "0");
    const x4 = parseFloat(line2.getAttribute("x2") ?? "0");
    const y4 = parseFloat(line2.getAttribute("y2") ?? "0");

    // 找到两条线的交点
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 1e-10) return; // 平行线

    const ix = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
    const iy = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;

    // 计算两条线的方向向量
    const dir1x = x2 - x1;
    const dir1y = y2 - y1;
    const len1 = Math.hypot(dir1x, dir1y);
    const nd1x = dir1x / len1;
    const nd1y = dir1y / len1;

    const dir2x = x4 - x3;
    const dir2y = y4 - y3;
    const len2 = Math.hypot(dir2x, dir2y);
    const nd2x = dir2x / len2;
    const nd2y = dir2y / len2;

    // 计算圆角切点距离
    const halfAngle = Math.acos(Math.abs(nd1x * nd2x + nd1y * nd2y)) / 2;
    if (halfAngle < 0.01) return; // 角度太小

    const tanDist = this.radius / Math.tan(halfAngle);
    if (tanDist > len1 || tanDist > len2) return; // 半径太大

    // 确定哪端靠近交点
    const d1End = Math.hypot(x2 - ix, y2 - iy);
    const d1Start = Math.hypot(x1 - ix, y1 - iy);
    const useEnd1 = d1End < d1Start;

    const d2End = Math.hypot(x4 - ix, y4 - iy);
    const d2Start = Math.hypot(x3 - ix, y3 - iy);
    const useEnd2 = d2End < d2Start;

    // 计算切点
    const sign1 = useEnd1 ? -1 : 1;
    const sign2 = useEnd2 ? -1 : 1;

    const tangent1x = ix + sign1 * nd1x * tanDist;
    const tangent1y = iy + sign1 * nd1y * tanDist;
    const tangent2x = ix + sign2 * nd2x * tanDist;
    const tangent2y = iy + sign2 * nd2y * tanDist;

    // 保存原始属性
    this.modifiedOriginals.push({
      id: line1.id,
      attrs: {
        x1: line1.getAttribute("x1") ?? "",
        y1: line1.getAttribute("y1") ?? "",
        x2: line1.getAttribute("x2") ?? "",
        y2: line1.getAttribute("y2") ?? "",
      },
    });
    this.modifiedOriginals.push({
      id: line2.id,
      attrs: {
        x1: line2.getAttribute("x1") ?? "",
        y1: line2.getAttribute("y1") ?? "",
        x2: line2.getAttribute("x2") ?? "",
        y2: line2.getAttribute("y2") ?? "",
      },
    });

    // 修改第一条线
    if (useEnd1) {
      line1.setAttribute("x2", tangent1x.toFixed(2));
      line1.setAttribute("y2", tangent1y.toFixed(2));
    } else {
      line1.setAttribute("x1", tangent1x.toFixed(2));
      line1.setAttribute("y1", tangent1y.toFixed(2));
    }

    // 修改第二条线
    if (useEnd2) {
      line2.setAttribute("x2", tangent2x.toFixed(2));
      line2.setAttribute("y2", tangent2y.toFixed(2));
    } else {
      line2.setAttribute("x1", tangent2x.toFixed(2));
      line2.setAttribute("y1", tangent2y.toFixed(2));
    }

    // 创建圆角弧线
    const svgNS = "http://www.w3.org/2000/svg";
    const arc = document.createElementNS(svgNS, "path");

    // 计算圆弧参数
    const r = this.radius;
    const midAngle1 = Math.atan2(tangent1y - iy, tangent1x - ix);
    const midAngle2 = Math.atan2(tangent2y - iy, tangent2x - ix);

    // 圆弧中心
    const bisectAngle = (midAngle1 + midAngle2) / 2;
    const bisectDx = Math.cos(bisectAngle);
    const bisectDy = Math.sin(bisectAngle);

    const perpDist = r / Math.sin(halfAngle);
    const arcCx = ix + bisectDx * perpDist * Math.sign(bisectDx * nd1x + bisectDy * nd1y);
    const arcCy = iy + bisectDy * perpDist * Math.sign(bisectDx * nd2x + bisectDy * nd2y);

    // 简化：直接用 SVG arc 命令
    const crossProduct = nd1x * nd2y - nd1y * nd2x;
    const sweepFlag = crossProduct > 0 ? 1 : 0;

    const d = `M ${tangent1x.toFixed(2)},${tangent1y.toFixed(2)} A ${r.toFixed(2)},${r.toFixed(2)} 0 0,${sweepFlag} ${tangent2x.toFixed(2)},${tangent2y.toFixed(2)}`;
    arc.setAttribute("d", d);
    arc.setAttribute("stroke", line1.getAttribute("stroke") ?? "#ffffff");
    arc.setAttribute("stroke-width", line1.getAttribute("stroke-width") ?? "1");
    arc.setAttribute("fill", "none");
    arc.setAttribute("opacity", line1.getAttribute("opacity") ?? "1");
    arc.id = `fillet_${Date.now()}`;

    getElementsGroup().appendChild(arc);
    ElementInitializer.initialize(arc);

    this.createdElementIds.push(arc.id);

    // 更新 marker
    this.updateLineMarkers(line1);
    this.updateLineMarkers(line2);
  }

  private updateLineMarkers(el: SVGElement): void {
    const x1 = parseFloat(el.getAttribute("x1") ?? "0");
    const y1 = parseFloat(el.getAttribute("y1") ?? "0");
    const x2 = parseFloat(el.getAttribute("x2") ?? "0");
    const y2 = parseFloat(el.getAttribute("y2") ?? "0");

    const sm = document.getElementById("marker_start_" + el.id);
    const em = document.getElementById("marker_end_" + el.id);
    const cm = document.getElementById("marker_center_" + el.id);

    if (sm) { sm.setAttribute("cx", x1.toString()); sm.setAttribute("cy", y1.toString()); }
    if (em) { em.setAttribute("cx", x2.toString()); em.setAttribute("cy", y2.toString()); }
    if (cm) {
      cm.setAttribute("cx", ((x1 + x2) / 2).toString());
      cm.setAttribute("cy", ((y1 + y2) / 2).toString());
    }
  }

  undo(): void {
    // 删除创建的圆角弧线
    this.createdElementIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    this.createdElementIds = [];

    // 恢复原始线条属性
    this.modifiedOriginals.forEach(({ id, attrs }) => {
      const el = document.getElementById(id) as unknown as SVGElement;
      if (!el) return;
      Object.entries(attrs).forEach(([key, value]) => {
        if (value) el.setAttribute(key, value);
      });
      this.updateLineMarkers(el);
    });
    this.modifiedOriginals = [];
  }
}
