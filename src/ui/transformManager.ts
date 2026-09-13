import { pushCommand } from "../stateManager";
import { RotateCommand } from "../commands/RotateCommand";
import { GroupCommand, UngroupCommand, ArrayCommand, OffsetCommand, FilletCommand, ChamferCommand, ScaleCommand } from "../commands";
import { SelectionManager } from "./selectionManager";
import { rotatePoint, getElementCenter, getRotationAngleFromTransform, GEO_ATTRS, lineIntersection } from "../utility";

let groupCounter = 0;

export class TransformManager {
  static groupSelected(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    // 过滤掉已经是组的元素或组内的元素
    const elementsToGroup = selected.filter((el) => {
      if (el.getAttribute("data-group") === "true") return false;
      if (el.parentElement?.getAttribute("data-group") === "true") return false;
      return true;
    });

    if (elementsToGroup.length < 2) return;

    groupCounter++;
    const groupId = `group_${Date.now()}_${groupCounter}`;
    const elementIds = elementsToGroup.map((el) => el.id);

    pushCommand(new GroupCommand(elementIds, groupId));

    // 选中新创建的组
    setTimeout(() => {
      const group = document.getElementById(groupId);
      if (group) {
        SelectionManager.unSelectAll();
        SelectionManager.select(group as unknown as SVGElement);
      }
    }, 0);
  }

  static ungroupSelected(): void {
    const selected = SelectionManager.getSelectedElements();
    
    // 查找选中的组
    const groupsToUngroup = selected.filter((el) => 
      el.getAttribute("data-group") === "true"
    );

    if (groupsToUngroup.length === 0) return;

    groupsToUngroup.forEach((group) => {
      pushCommand(new UngroupCommand(group.id));
    });

    // 解组后选中所有子元素
    setTimeout(() => {
      SelectionManager.unSelectAll();
      const allChildren: SVGElement[] = [];
      groupsToUngroup.forEach((group) => {
        const groupId = group.id;
        // 查找原来在组内的元素（现在应该在父层）
        const parent = group.parentElement || document.querySelector("#elements .layer");
        if (parent) {
          Array.from(parent.children).forEach((child) => {
            if (child instanceof SVGElement && child.id && 
                !child.getAttribute("data-group") &&
                child.id !== groupId) {
              // 简单检查：这些元素应该是刚被解组的
              allChildren.push(child);
            }
          });
        }
      });

      // 选中所有被解组的元素
      allChildren.forEach((el, index) => {
        SelectionManager.select(el, index > 0);
      });
    }, 0);
  }

  static rotateSelected(angleDeg: number): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (!center) return;

      const currentAngle = getRotationAngleFromTransform(el.getAttribute("transform"));
      const newAngle = currentAngle + angleDeg;
      el.setAttribute("transform", `rotate(${newAngle.toFixed(2)} ${center.x} ${center.y})`);

      pushCommand(new RotateCommand(el.id, `rotate(${newAngle.toFixed(2)} ${center.x} ${center.y})`));
    });
  }

  static alignLeft(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let minX = Infinity;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center && center.x < minX) minX = center.x;
    });

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dx = minX - center.x;
        el.setAttribute("transform", `translate(${dx} 0)`);
      }
    });
  }

  static alignRight(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let maxX = -Infinity;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center && center.x > maxX) maxX = center.x;
    });

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dx = maxX - center.x;
        el.setAttribute("transform", `translate(${dx} 0)`);
      }
    });
  }

  static alignTop(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let minY = Infinity;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center && center.y < minY) minY = center.y;
    });

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dy = minY - center.y;
        el.setAttribute("transform", `translate(0 ${dy})`);
      }
    });
  }

  static alignBottom(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let maxY = -Infinity;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center && center.y > maxY) maxY = center.y;
    });

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dy = maxY - center.y;
        el.setAttribute("transform", `translate(0 ${dy})`);
      }
    });
  }

  static alignHorizontalCenter(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let sumX = 0;
    let count = 0;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) { sumX += center.x; count++; }
    });
    const avgX = sumX / count;

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dx = avgX - center.x;
        el.setAttribute("transform", `translate(${dx} 0)`);
      }
    });
  }

  static alignVerticalCenter(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) return;

    let sumY = 0;
    let count = 0;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) { sumY += center.y; count++; }
    });
    const avgY = sumY / count;

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) {
        const dy = avgY - center.y;
        el.setAttribute("transform", `translate(0 ${dy})`);
      }
    });
  }

  static bringToFront(): void {
    const selected = SelectionManager.getSelectedElements();
    selected.forEach((el) => {
      const parent = el.parentElement;
      if (parent) parent.appendChild(el);
    });
  }

  static sendToBack(): void {
    const selected = SelectionManager.getSelectedElements();
    selected.forEach((el) => {
      const parent = el.parentElement;
      if (parent) parent.insertBefore(el, parent.firstChild);
    });
  }

  static bringForward(): void {
    const selected = SelectionManager.getSelectedElements();
    selected.forEach((el) => {
      const nextSibling = el.nextElementSibling;
      if (nextSibling) {
        el.parentNode?.insertBefore(nextSibling, el);
      }
    });
  }

  static sendBackward(): void {
    const selected = SelectionManager.getSelectedElements();
    selected.forEach((el) => {
      const prevSibling = el.previousElementSibling;
      if (prevSibling) {
        el.parentNode?.insertBefore(el, prevSibling);
      }
    });
  }

  static flipHorizontal(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (!center) return;
      const tag = el.tagName.toLowerCase();
      const attrs = GEO_ATTRS[tag] || [];

      attrs.forEach((attr) => {
        const val = parseFloat(el.getAttribute(attr) || "0");
        el.setAttribute(attr, String(2 * center.x - val));
      });

      // 更新 marker 位置
      const markers = document.querySelectorAll(`[id^="marker_"][id$="_${el.id}"]`);
      markers.forEach((m) => {
        const mx = parseFloat(m.getAttribute("cx") || "0");
        m.setAttribute("cx", String(2 * center.x - mx));
      });
    });
  }

  static flipVertical(): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (!center) return;
      const tag = el.tagName.toLowerCase();
      const attrs = GEO_ATTRS[tag] || [];

      attrs.forEach((attr) => {
        const val = parseFloat(el.getAttribute(attr) || "0");
        el.setAttribute(attr, String(2 * center.y - val));
      });

      // 更新 marker 位置
      const markers = document.querySelectorAll(`[id^="marker_"][id$="_${el.id}"]`);
      markers.forEach((m) => {
        const my = parseFloat(m.getAttribute("cy") || "0");
        m.setAttribute("cy", String(2 * center.y - my));
      });
    });
  }

  static rectangularArray(rows: number = 3, cols: number = 3, rowSpacing: number = 50, colSpacing: number = 50): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    // 对每个选中的元素执行矩形阵列
    selected.forEach((el) => {
      pushCommand(new ArrayCommand(el.id, "rectangular", {
        rows,
        cols,
        rowSpacing,
        colSpacing,
      }));
    });
  }

  static polarArray(count: number = 6, angle: number = 360): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    // 计算所有选中元素的中心点作为旋转中心
    let sumX = 0, sumY = 0, cnt = 0;
    selected.forEach((el) => {
      const center = getElementCenter(el);
      if (center) { sumX += center.x; sumY += center.y; cnt++; }
    });
    
    const centerX = sumX / cnt;
    const centerY = sumY / cnt;

    // 对每个选中的元素执行环形阵列
    selected.forEach((el) => {
      pushCommand(new ArrayCommand(el.id, "polar", {
        count,
        angle,
        centerX,
        centerY,
      }));
    });
  }

  static offsetSelected(distance: number = 10, side: "left" | "right" | "inside" | "outside" = "right"): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      pushCommand(new OffsetCommand(el.id, distance, side));
    });
  }

  static filletSelected(radius: number = 10): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) {
      console.log("请选择两条直线进行圆角操作");
      return;
    }

    // 只取前两个选中的元素
    const el1 = selected[0];
    const el2 = selected[1];

    if (el1.tagName.toLowerCase() !== "line" || el2.tagName.toLowerCase() !== "line") {
      console.log("圆角操作只支持两条直线");
      return;
    }

    pushCommand(new FilletCommand(el1.id, el2.id, radius));
  }

  static chamferSelected(distance: number = 10): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length < 2) {
      console.log("请选择两条直线进行倒角操作");
      return;
    }

    const el1 = selected[0];
    const el2 = selected[1];

    if (el1.tagName.toLowerCase() !== "line" || el2.tagName.toLowerCase() !== "line") {
      console.log("倒角操作只支持两条直线");
      return;
    }

    pushCommand(new ChamferCommand(el1.id, el2.id, distance));
  }

  static scaleSelected(factor: number = 1.5): void {
    const selected = SelectionManager.getSelectedElements();
    if (selected.length === 0) return;

    selected.forEach((el) => {
      pushCommand(new ScaleCommand(el.id, factor));
    });
  }
}
