import { Command } from "../stateManager";

export class UngroupCommand implements Command {
  description = "Ungroup Elements";
  private groupId: string;
  private elementIds: string[];
  private parentElement: Element | null;
  private nextSibling: Element | null;

  constructor(groupId: string) {
    this.groupId = groupId;
    const group = document.getElementById(groupId);
    this.parentElement = group?.parentElement || null;
    this.nextSibling = group?.nextElementSibling || null;

    // 收集组内所有直接子元素
    this.elementIds = [];
    if (group) {
      Array.from(group.children).forEach((child) => {
        if (child instanceof SVGElement && child.id) {
          this.elementIds.push(child.id);
        }
      });
    }
  }

  execute(): void {
    const group = document.getElementById(this.groupId);
    const parent = this.parentElement;
    if (!group || !parent) return;

    // 将所有子元素移回原父元素
    this.elementIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.parentElement === group) {
        if (this.nextSibling) {
          parent.insertBefore(el, this.nextSibling);
        } else {
          parent.appendChild(el);
        }
      }
    });

    // 删除组元素
    group.remove();
  }

  undo(): void {
    // 重新创建组并移入元素
    const existingGroup = document.getElementById(this.groupId);
    if (existingGroup) return; // 已经存在

    const svgNS = "http://www.w3.org/2000/svg";
    const newGroup = document.createElementNS(svgNS, "g");
    newGroup.setAttribute("id", this.groupId);
    newGroup.setAttribute("class", "shape-group");
    newGroup.setAttribute("data-group", "true");

    // 移动元素到组中
    this.elementIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        newGroup.appendChild(el);
      }
    });

    // 插入到原位置
    if (this.parentElement) {
      if (this.nextSibling) {
        this.parentElement.insertBefore(newGroup, this.nextSibling);
      } else {
        this.parentElement.appendChild(newGroup);
      }
    }
  }
}
