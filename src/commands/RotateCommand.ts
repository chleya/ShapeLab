import { Command } from "../stateManager";

export class RotateCommand implements Command {
  description = "Rotate Element";
  private elementId: string;
  private oldTransform: string | null;
  private newTransform: string;

  constructor(elementId: string, newTransform: string) {
    this.elementId = elementId;
    const el = document.getElementById(elementId);
    this.oldTransform = el ? el.getAttribute("transform") || null : null;
    this.newTransform = newTransform;
  }

  execute(): void {
    const el = document.getElementById(this.elementId);
    if (el) el.setAttribute("transform", this.newTransform);
  }

  undo(): void {
    const el = document.getElementById(this.elementId);
    if (el) {
      if (this.oldTransform) {
        el.setAttribute("transform", this.oldTransform);
      } else {
        el.removeAttribute("transform");
      }
    }
  }
}
