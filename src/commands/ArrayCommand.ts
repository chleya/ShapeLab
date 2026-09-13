import { Command } from "../stateManager";
import { ElementInitializer } from "../elements/elementInitializer";

export class ArrayCommand implements Command {
  description = "Array Elements";
  private createdElementIds: string[] = [];
  private sourceElementId: string;
  private arrayType: "rectangular" | "polar";
  private params: {
    rows?: number;
    cols?: number;
    rowSpacing?: number;
    colSpacing?: number;
    count?: number;
    angle?: number;
    centerX?: number;
    centerY?: number;
  };

  constructor(
    sourceElementId: string,
    arrayType: "rectangular" | "polar",
    params: ArrayCommand["params"]
  ) {
    this.sourceElementId = sourceElementId;
    this.arrayType = arrayType;
    this.params = params;
  }

  execute(): void {
    const sourceEl = document.getElementById(this.sourceElementId) as unknown as SVGElement;
    if (!sourceEl) return;

    if (this.arrayType === "rectangular") {
      this.executeRectangularArray(sourceEl);
    } else {
      this.executePolarArray(sourceEl);
    }
  }

  private executeRectangularArray(sourceEl: SVGElement): void {
    const rows = this.params.rows || 2;
    const cols = this.params.cols || 2;
    const rowSpacing = this.params.rowSpacing || 50;
    const colSpacing = this.params.colSpacing || 50;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 0 && c === 0) continue; // 跳过原始元素

        const clone = sourceEl.cloneNode(true) as SVGElement;
        const newId = `${this.sourceElementId}_array_${r}_${c}`;
        clone.id = newId;

        // 应用偏移
        const tag = clone.tagName.toLowerCase();
        if (tag === "line") {
          const x1 = parseFloat(clone.getAttribute("x1") ?? "0") + c * colSpacing;
          const y1 = parseFloat(clone.getAttribute("y1") ?? "0") + r * rowSpacing;
          const x2 = parseFloat(clone.getAttribute("x2") ?? "0") + c * colSpacing;
          const y2 = parseFloat(clone.getAttribute("y2") ?? "0") + r * rowSpacing;
          clone.setAttribute("x1", x1.toString());
          clone.setAttribute("y1", y1.toString());
          clone.setAttribute("x2", x2.toString());
          clone.setAttribute("y2", y2.toString());
        } else if (tag === "rect" || tag === "ellipse") {
          const xAttr = tag === "rect" ? "x" : "cx";
          const yAttr = tag === "rect" ? "y" : "cy";
          const x = (parseFloat(clone.getAttribute(xAttr) ?? "0") || 0) + c * colSpacing;
          const y = (parseFloat(clone.getAttribute(yAttr) ?? "0") || 0) + r * rowSpacing;
          clone.setAttribute(xAttr, x.toString());
          clone.setAttribute(yAttr, y.toString());
        } else if (tag === "circle") {
          const cx = parseFloat(clone.getAttribute("cx") ?? "0") + c * colSpacing;
          const cy = parseFloat(clone.getAttribute("cy") ?? "0") + r * rowSpacing;
          clone.setAttribute("cx", cx.toString());
          clone.setAttribute("cy", cy.toString());
        } else if (tag === "text") {
          const x = parseFloat(clone.getAttribute("x") ?? "0") + c * colSpacing;
          const y = parseFloat(clone.getAttribute("y") ?? "0") + r * rowSpacing;
          clone.setAttribute("x", x.toString());
          clone.setAttribute("y", y.toString());
        } else if (tag === "path") {
          // 处理 path 的 d 属性偏移
          const d = clone.getAttribute("d");
          if (d) {
            const newD = d.replace(/([\d.e+-]+)/g, (match, num, offset) => {
              const val = parseFloat(num);
              // 简单处理：奇数位置是x，偶数位置是y
              const charBefore = d[offset - 1] || '';
              if (/[MmLlHhVvCcSsQqTtAa]/.test(charBefore)) return match; // 命令字符不处理
              return (val + (offset % 2 === 0 ? c * colSpacing : r * rowSpacing)).toString();
            });
            clone.setAttribute("d", newD);
          }
        }

        const parent = sourceEl.parentElement;
        if (parent) parent.appendChild(clone);

        ElementInitializer.initialize(clone);
        this.createdElementIds.push(newId);
      }
    }
  }

  private executePolarArray(sourceEl: SVGElement): void {
    const count = this.params.count || 6;
    const angleStep = (this.params.angle || 360) / count;
    const centerX = this.params.centerX || 0;
    const centerY = this.params.centerY || 0;

    for (let i = 1; i < count; i++) {
      const angleRad = ((angleStep * i) * Math.PI) / 180;
      
      const clone = sourceEl.cloneNode(true) as SVGElement;
      const newId = `${this.sourceElementId}_polar_${i}`;
      clone.id = newId;

      // 计算旋转后的位置
      const tag = clone.tagName.toLowerCase();
      let elCenterX = centerX;
      let elCenterY = centerY;

      // 获取元素中心点
      if (tag === "line") {
        const x1 = parseFloat(clone.getAttribute("x1") ?? "0");
        const y1 = parseFloat(clone.getAttribute("y1") ?? "0");
        const x2 = parseFloat(clone.getAttribute("x2") ?? "0");
        const y2 = parseFloat(clone.getAttribute("y2") ?? "0");
        elCenterX = (x1 + x2) / 2;
        elCenterY = (y1 + y2) / 2;
      } else if (tag === "circle" || tag === "ellipse") {
        elCenterX = parseFloat(clone.getAttribute("cx") ?? "0");
        elCenterY = parseFloat(clone.getAttribute("cy") ?? "0");
      } else if (tag === "rect") {
        const x = parseFloat(clone.getAttribute("x") ?? "0");
        const y = parseFloat(clone.getAttribute("y") ?? "0");
        const w = parseFloat(clone.getAttribute("width") ?? "0");
        const h = parseFloat(clone.getAttribute("height") ?? "0");
        elCenterX = x + w / 2;
        elCenterY = y + h / 2;
      }

      // 旋转元素
      const dx = elCenterX - centerX;
      const dy = elCenterY - centerY;
      const newDx = dx * Math.cos(angleRad) - dy * Math.sin(angleRad);
      const newDy = dx * Math.sin(angleRad) + dy * Math.cos(angleRad);
      const newX = centerX + newDx;
      const newY = centerY + newDy;

      // 更新元素位置
      if (tag === "line") {
        const x1 = parseFloat(clone.getAttribute("x1") ?? "0");
        const y1 = parseFloat(clone.getAttribute("y1") ?? "0");
        const x2 = parseFloat(clone.getAttribute("x2") ?? "0");
        const y2 = parseFloat(clone.getAttribute("y2") ?? "0");
        
        const rx1 = centerX + (x1 - centerX) * Math.cos(angleRad) - (y1 - centerY) * Math.sin(angleRad);
        const ry1 = centerY + (x1 - centerX) * Math.sin(angleRad) + (y1 - centerY) * Math.cos(angleRad);
        const rx2 = centerX + (x2 - centerX) * Math.cos(angleRad) - (y2 - centerY) * Math.sin(angleRad);
        const ry2 = centerY + (x2 - centerX) * Math.sin(angleRad) + (y2 - centerY) * Math.cos(angleRad);
        
        clone.setAttribute("x1", rx1.toFixed(2));
        clone.setAttribute("y1", ry1.toFixed(2));
        clone.setAttribute("x2", rx2.toFixed(2));
        clone.setAttribute("y2", ry2.toFixed(2));
      } else if (tag === "circle" || tag === "ellipse") {
        clone.setAttribute("cx", newX.toFixed(2));
        clone.setAttribute("cy", newY.toFixed(2));
      } else if (tag === "rect") {
        const w = parseFloat(clone.getAttribute("width") ?? "0");
        const h = parseFloat(clone.getAttribute("height") ?? "0");
        clone.setAttribute("x", (newX - w / 2).toFixed(2));
        clone.setAttribute("y", (newY - h / 2).toFixed(2));
      } else if (tag === "text") {
        clone.setAttribute("x", newX.toFixed(2));
        clone.setAttribute("y", newY.toFixed(2));
      }

      const parent = sourceEl.parentElement;
      if (parent) parent.appendChild(clone);

      ElementInitializer.initialize(clone);
      this.createdElementIds.push(newId);
    }
  }

  undo(): void {
    this.createdElementIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    this.createdElementIds = [];
  }
}
