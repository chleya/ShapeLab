import { pushCommand } from "../stateManager";
import { ModifyCommand } from "../commands/ModifyCommand";
import { Canvas } from "../canvas";
import { isCanvasBackground } from "../utility";

type MatchStep = "idle" | "selectSource" | "selectTargets";

interface SourceStyle {
  stroke: string;
  strokeWidth: string;
  strokeDasharray: string;
  strokeLinecap: string;
  strokeLinejoin: string;
  fill: string;
  opacity: string;
  fontSize: string;
}

export class MatchProp {
  private static step: MatchStep = "idle";
  private static sourceStyle: SourceStyle | null = null;
  private static clickHandler: ((e: MouseEvent) => void) | null = null;
  private static moveHandler: ((e: MouseEvent) => void) | null = null;
  private static keyHandler: ((e: KeyboardEvent) => void) | null = null;

  static start(): void {
    if (MatchProp.step !== "idle") {
      MatchProp.stop();
      return;
    }

    MatchProp.step = "selectSource";
    MatchProp.sourceStyle = null;

    MatchProp.clickHandler = MatchProp.handleClick;
    MatchProp.moveHandler = MatchProp.handleMouseMove;
    MatchProp.keyHandler = MatchProp.handleKeyDown;

    const canvas = Canvas.getCanvasElement();
    canvas.addEventListener("click", MatchProp.clickHandler);
    canvas.addEventListener("mousemove", MatchProp.moveHandler);
    window.addEventListener("keydown", MatchProp.keyHandler);

    MatchProp.updateStatus("点击选择源元素（取样式）");
  }

  static stop(): void {
    MatchProp.step = "idle";
    MatchProp.sourceStyle = null;

    if (MatchProp.clickHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("click", MatchProp.clickHandler);
    }
    if (MatchProp.moveHandler) {
      const canvas = Canvas.getCanvasElement();
      canvas.removeEventListener("mousemove", MatchProp.moveHandler);
    }
    if (MatchProp.keyHandler) {
      window.removeEventListener("keydown", MatchProp.keyHandler);
    }

    MatchProp.clickHandler = null;
    MatchProp.moveHandler = null;
    MatchProp.keyHandler = null;

    MatchProp.updateStatus("");
  }

  static isCurrentlyActive(): boolean {
    return MatchProp.step !== "idle";
  }

  private static handleClick(e: MouseEvent): void {
    const target = e.target as SVGElement;

    if (isCanvasBackground(target)) {
      MatchProp.stop();
      return;
    }

    const element = target.closest("#elements .layer > *") as SVGElement | null;
    if (!element) return;

    if (MatchProp.step === "selectSource") {
      MatchProp.sourceStyle = MatchProp.captureStyle(element);
      MatchProp.step = "selectTargets";
      MatchProp.updateStatus("点击目标元素应用样式（Escape完成/取消）");
    } else if (MatchProp.step === "selectTargets") {
      if (!MatchProp.sourceStyle) return;

      const oldState = ModifyCommand.captureState(element);
      MatchProp.applyStyle(element, MatchProp.sourceStyle);
      const newState = ModifyCommand.captureState(element);

      if (oldState !== newState) {
        pushCommand(new ModifyCommand(element, oldState, newState));
      }
    }
  }

  private static handleMouseMove(e: MouseEvent): void {
    const target = e.target as SVGElement;
    const element = target.closest("#elements .layer > *") as SVGElement | null;

    if (MatchProp.step === "selectSource" && element) {
      element.style.outline = "2px solid #f0883e";
      setTimeout(() => { element.style.outline = ""; }, 500);
    } else if (MatchProp.step === "selectTargets" && element) {
      element.style.outline = "2px solid #3fb950";
      setTimeout(() => { element.style.outline = ""; }, 500);
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (e.key === "Escape") {
      if (MatchProp.step === "selectTargets") {
        MatchProp.stop();
      } else {
        MatchProp.stop();
      }
    }
  }

  private static captureStyle(el: SVGElement): SourceStyle {
    return {
      stroke: el.getAttribute("stroke") ?? "#ffffff",
      strokeWidth: el.getAttribute("stroke-width") ?? "1",
      strokeDasharray: el.getAttribute("stroke-dasharray") ?? "",
      strokeLinecap: el.getAttribute("stroke-linecap") ?? "",
      strokeLinejoin: el.getAttribute("stroke-linejoin") ?? "",
      fill: el.getAttribute("fill") ?? "none",
      opacity: el.getAttribute("opacity") ?? "1",
      fontSize: el.getAttribute("font-size") ?? "14",
    };
  }

  private static applyStyle(el: SVGElement, style: SourceStyle): void {
    el.setAttribute("stroke", style.stroke);
    el.setAttribute("stroke-width", style.strokeWidth);
    el.setAttribute("fill", style.fill);
    el.setAttribute("opacity", style.opacity);

    if (style.strokeDasharray) {
      el.setAttribute("stroke-dasharray", style.strokeDasharray);
    } else {
      el.removeAttribute("stroke-dasharray");
    }

    if (style.strokeLinecap) {
      el.setAttribute("stroke-linecap", style.strokeLinecap);
    } else {
      el.removeAttribute("stroke-linecap");
    }

    if (style.strokeLinejoin) {
      el.setAttribute("stroke-linejoin", style.strokeLinejoin);
    } else {
      el.removeAttribute("stroke-linejoin");
    }

    if (el.tagName.toLowerCase() === "text" && style.fontSize) {
      el.setAttribute("font-size", style.fontSize);
    }

    const originalStroke = el.getAttribute("data-original-stroke");
    if (originalStroke) {
      el.setAttribute("data-original-stroke", style.stroke);
    }
  }

  private static updateStatus(msg: string): void {
    const el = document.getElementById("coordinates");
    if (el && msg) {
      el.textContent = msg;
    }
  }
}
