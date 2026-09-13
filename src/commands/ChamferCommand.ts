import { Command } from "../stateManager";
import { getElementsGroup } from "../elements/marker";
import { ElementInitializer } from "../elements/elementInitializer";

export class ChamferCommand implements Command {
  description = "Chamfer Corners";
  private element1Id: string;
  private element2Id: string;
  private distance1: number;
  private distance2: number;
  private createdElementIds: string[] = [];
  private modifiedOriginals: { id: string; attrs: Record<string, string> }[] = [];

  constructor(element1Id: string, element2Id: string, distance1: number, distance2?: number) {
    this.element1Id = element1Id;
    this.element2Id = element2Id;
    this.distance1 = distance1;
    this.distance2 = distance2 ?? distance1;
  }

  execute(): void {
    const el1 = document.getElementById(this.element1Id) as unknown as SVGElement;
    const el2 = document.getElementById(this.element2Id) as unknown as SVGElement;
    if (!el1 || !el2) return;

    if (el1.tagName.toLowerCase() !== "line" || el2.tagName.toLowerCase() !== "line") return;

    this.chamferTwoLines(el1, el2);
  }

  private chamferTwoLines(line1: SVGElement, line2: SVGElement): void {
    const x1 = parseFloat(line1.getAttribute("x1") ?? "0");
    const y1 = parseFloat(line1.getAttribute("y1") ?? "0");
    const x2 = parseFloat(line1.getAttribute("x2") ?? "0");
    const y2 = parseFloat(line1.getAttribute("y2") ?? "0");

    const x3 = parseFloat(line2.getAttribute("x1") ?? "0");
    const y3 = parseFloat(line2.getAttribute("y1") ?? "0");
    const x4 = parseFloat(line2.getAttribute("x2") ?? "0");
    const y4 = parseFloat(line2.getAttribute("y2") ?? "0");

    // 找到交点
    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(denom) < 1e-10) return;

    const ix = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
    const iy = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;

    // 方向向量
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

    // 确定哪端靠近交点
    const useEnd1 = Math.hypot(x2 - ix, y2 - iy) < Math.hypot(x1 - ix, y1 - iy);
    const useEnd2 = Math.hypot(x4 - ix, y4 - iy) < Math.hypot(x3 - ix, y3 - iy);

    // 计算倒角点
    const sign1 = useEnd1 ? -1 : 1;
    const sign2 = useEnd2 ? -1 : 1;

    const chamfer1x = ix + sign1 * nd1x * this.distance1;
    const chamfer1y = iy + sign1 * nd1y * this.distance1;
    const chamfer2x = ix + sign2 * nd2x * this.distance2;
    const chamfer2y = iy + sign2 * nd2y * this.distance2;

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
      line1.setAttribute("x2", chamfer1x.toFixed(2));
      line1.setAttribute("y2", chamfer1y.toFixed(2));
    } else {
      line1.setAttribute("x1", chamfer1x.toFixed(2));
      line1.setAttribute("y1", chamfer1y.toFixed(2));
    }

    // 修改第二条线
    if (useEnd2) {
      line2.setAttribute("x2", chamfer2x.toFixed(2));
      line2.setAttribute("y2", chamfer2y.toFixed(2));
    } else {
      line2.setAttribute("x1", chamfer2x.toFixed(2));
      line2.setAttribute("y1", chamfer2y.toFixed(2));
    }

    // 创建倒角线
    const svgNS = "http://www.w3.org/2000/svg";
    const chamferLine = document.createElementNS(svgNS, "line");
    chamferLine.setAttribute("x1", chamfer1x.toFixed(2));
    chamferLine.setAttribute("y1", chamfer1y.toFixed(2));
    chamferLine.setAttribute("x2", chamfer2x.toFixed(2));
    chamferLine.setAttribute("y2", chamfer2y.toFixed(2));
    chamferLine.setAttribute("stroke", line1.getAttribute("stroke") ?? "#ffffff");
    chamferLine.setAttribute("stroke-width", line1.getAttribute("stroke-width") ?? "1");
    chamferLine.setAttribute("opacity", line1.getAttribute("opacity") ?? "1");
    chamferLine.id = `chamfer_${Date.now()}`;

    getElementsGroup().appendChild(chamferLine);
    ElementInitializer.initialize(chamferLine);

    this.createdElementIds.push(chamferLine.id);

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
    this.createdElementIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    this.createdElementIds = [];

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
