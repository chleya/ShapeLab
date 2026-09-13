import { Canvas } from "../canvas";
import { getState, setState } from "../stateManager";
import { UnitManager } from "./unitManager";

export class CoordInput {
  private static input: HTMLInputElement | null = null;
  private static box: HTMLDivElement | null = null;
  private static active: boolean = false;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static activate(): void {
    if (CoordInput.active) {
      CoordInput.deactivate();
      return;
    }

    const box = document.getElementById("coord-input-box") as HTMLDivElement;
    const input = document.getElementById("coord-keyboard-input") as HTMLInputElement;
    if (!box || !input) return;

    CoordInput.box = box;
    CoordInput.input = input;
    CoordInput.active = true;

    box.style.display = "block";
    input.value = "";
    input.focus();

    input.addEventListener("keydown", CoordInput.handleKeyDown);
    input.addEventListener("blur", CoordInput.handleBlur);
  }

  static deactivate(): void {
    if (CoordInput.box) {
      CoordInput.box.style.display = "none";
    }
    if (CoordInput.input) {
      CoordInput.input.removeEventListener("keydown", CoordInput.handleKeyDown);
      CoordInput.input.removeEventListener("blur", CoordInput.handleBlur);
      CoordInput.input.value = "";
    }
    CoordInput.active = false;
    CoordInput.box = null;
    CoordInput.input = null;
  }

  static isActive(): boolean {
    return CoordInput.active;
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      CoordInput.deactivate();
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const value = CoordInput.input?.value.trim() ?? "";
      if (!value) {
        CoordInput.deactivate();
        return;
      }

      CoordInput.processInput(value);
      CoordInput.deactivate();
    }
  }

  private static handleBlur(): void {
    setTimeout(() => {
      if (CoordInput.active) {
        CoordInput.deactivate();
      }
    }, 200);
  }

  private static processInput(value: string): void {
    if (value.includes(",")) {
      const parts = value.split(",").map((s) => s.trim());
      if (parts.length >= 2) {
        const x = UnitManager.unitToPx(parseFloat(parts[0]) || 0);
        const y = UnitManager.unitToPx(parseFloat(parts[1]) || 0);

        const xInput = document.getElementById("x-input") as HTMLInputElement;
        const yInput = document.getElementById("y-input") as HTMLInputElement;
        if (xInput) xInput.value = x.toFixed(2);
        if (yInput) yInput.value = y.toFixed(2);

        document.dispatchEvent(new CustomEvent("coord-input", {
          detail: { x, y, type: "absolute" }
        }));
      }
    } else if (value.startsWith("@") || value.startsWith("@")) {
      const relativeStr = value.slice(1);
      const parts = relativeStr.split(",").map((s) => s.trim());
      if (parts.length >= 2) {
        const dx = UnitManager.unitToPx(parseFloat(parts[0]) || 0);
        const dy = UnitManager.unitToPx(parseFloat(parts[1]) || 0);

        document.dispatchEvent(new CustomEvent("coord-input", {
          detail: { dx, dy, type: "relative" }
        }));
      }
    } else if (value.startsWith("<")) {
      const angleStr = value.slice(1);
      const parts = angleStr.split(",").map((s) => s.trim());
      if (parts.length >= 2) {
        const dist = UnitManager.unitToPx(parseFloat(parts[0]) || 0);
        const angle = parseFloat(parts[1]) || 0;
        const rad = (angle * Math.PI) / 180;
        const dx = dist * Math.cos(rad);
        const dy = dist * Math.sin(rad);

        document.dispatchEvent(new CustomEvent("coord-input", {
          detail: { dx, dy, type: "polar" }
        }));
      }
    } else {
      const dist = UnitManager.unitToPx(parseFloat(value) || 0);

      document.dispatchEvent(new CustomEvent("coord-input", {
        detail: { dist, type: "distance" }
      }));
    }
  }
}
