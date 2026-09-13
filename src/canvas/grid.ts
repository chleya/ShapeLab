import { Canvas } from "./canvas";
import { getState, subscribe } from "../stateManager";

export class Grid {
  private canvas: SVGElement = Canvas.getCanvasElement();
  private gridGroup: SVGGElement | null = null;

  constructor() {
    this.drawGrid();
    subscribe(() => this.update());
  }

  private getGridSize(): number {
    const state = getState();
    const baseSpacing = state.gridSpacing || 10;
    const zoom = state.zoom || 1;

    if (zoom > 2) return baseSpacing;
    if (zoom > 0.5) return baseSpacing * 2;
    return baseSpacing * 4;
  }

  private drawGrid(): void {
    this.gridGroup = document.getElementById("grid") as unknown as SVGGElement;
    if (!this.gridGroup) return;
    this.gridGroup.innerHTML = "";

    const viewBox = this.canvas.getAttribute("viewBox")?.split(" ").map(Number);
    if (!viewBox) return;

    const [vx, vy, vw, vh] = viewBox;
    const gridSize = this.getGridSize();
    const majorGridSize = gridSize * 5;

    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");

    const minorPattern = document.createElementNS("http://www.w3.org/2000/svg", "pattern");
    minorPattern.setAttribute("id", "minor-grid");
    minorPattern.setAttribute("width", gridSize.toString());
    minorPattern.setAttribute("height", gridSize.toString());
    minorPattern.setAttribute("patternUnits", "userSpaceOnUse");
    const minorPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    minorPath.setAttribute("d", `M ${gridSize} 0 L 0 0 0 ${gridSize}`);
    minorPath.setAttribute("fill", "none");
    minorPath.setAttribute("stroke", "#21262d");
    minorPath.setAttribute("stroke-width", "0.5");
    minorPattern.appendChild(minorPath);
    defs.appendChild(minorPattern);

    const majorPattern = document.createElementNS("http://www.w3.org/2000/svg", "pattern");
    majorPattern.setAttribute("id", "major-grid");
    majorPattern.setAttribute("width", majorGridSize.toString());
    majorPattern.setAttribute("height", majorGridSize.toString());
    majorPattern.setAttribute("patternUnits", "userSpaceOnUse");
    const majorRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    majorRect.setAttribute("width", majorGridSize.toString());
    majorRect.setAttribute("height", majorGridSize.toString());
    majorRect.setAttribute("fill", "url(#minor-grid)");
    majorPattern.appendChild(majorRect);
    const majorPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    majorPath.setAttribute("d", `M ${majorGridSize} 0 L 0 0 0 ${majorGridSize}`);
    majorPath.setAttribute("fill", "none");
    majorPath.setAttribute("stroke", "#30363d");
    majorPath.setAttribute("stroke-width", "1");
    majorPattern.appendChild(majorPath);
    defs.appendChild(majorPattern);

    this.gridGroup.appendChild(defs);

    const gridRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    gridRect.setAttribute("x", vx.toString());
    gridRect.setAttribute("y", vy.toString());
    gridRect.setAttribute("width", vw.toString());
    gridRect.setAttribute("height", vh.toString());
    gridRect.setAttribute("fill", "url(#major-grid)");
    this.gridGroup.appendChild(gridRect);
  }

  update(): void {
    this.drawGrid();
  }
}
