import { Command } from "../stateManager";

export class GroupCommand implements Command {
  description = "Group Elements";
  private elementIds: string[];
  private groupId: string;
  private parentElement: Element | null;
  private nextSibling: Element | null;

  constructor(elementIds: string[], groupId: string) {
    this.elementIds = elementIds;
    this.groupId = groupId;
    const firstEl = document.getElementById(elementIds[0]);
    this.parentElement = firstEl?.parentElement || null;
    this.nextSibling = firstEl?.nextElementSibling || null;
  }

  execute(): void {
    const group = document.getElementById(this.groupId);
    if (group) return; // 已经存在

    const svgNS = "http://www.w3.org/2000/svg";
    const newGroup = document.createElementNS(svgNS, "g");
    newGroup.setAttribute("id", this.groupId);
    newGroup.setAttribute("class", "shape-group");
    newGroup.setAttribute("data-group", "true");

    // 将所有元素移动到组中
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

  undo(): void {
    const group = document.getElementById(this.groupId);
    const parent = this.parentElement;
    if (!group || !parent) return;

    // 将所有元素移回原父元素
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
}
