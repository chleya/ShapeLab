import { Command } from "../stateManager";
import { ModifyCommand } from "./ModifyCommand";
import { GEO_ATTRS } from "../utility";

export class StretchCommand implements Command {
  description = "Stretch Elements";
  private elementIds: string[];
  private dx: number;
  private dy: number;
  private stretchFilter: (attr: string, value: number) => boolean;
  private oldStates: Map<string, string> = new Map();
  private oldMarkerStates: Map<string, Record<string, string>> = new Map();

  constructor(
    elementIds: string[],
    dx: number,
    dy: number,
    stretchFilter: (attr: string, value: number) => boolean
  ) {
    this.elementIds = elementIds;
    this.dx = dx;
    this.dy = dy;
    this.stretchFilter = stretchFilter;
  }

  execute(): void {
    this.elementIds.forEach((id) => {
      const el = document.getElementById(id) as unknown as SVGElement;
      if (!el) return;

      if (!this.oldStates.has(id)) {
        this.oldStates.set(id, ModifyCommand.captureState(el));
        this.oldMarkerStates.set(id, ModifyCommand.captureMarkerState(el));
      }

      this.stretchElement(el, this.dx, this.dy, this.stretchFilter);
    });
  }

  undo(): void {
    this.elementIds.forEach((id) => {
      const el = document.getElementById(id) as unknown as SVGElement;
      if (!el) return;

      const oldState = this.oldStates.get(id);
      if (oldState) {
        try {
          const data = JSON.parse(oldState);
          Object.entries(data).forEach(([key, value]) => {
            el.setAttribute(key, value as string);
          });
        } catch (_e) { /* ignore */ }
      }

      const oldMarkerState = this.oldMarkerStates.get(id);
      if (oldMarkerState) {
        ModifyCommand.applyMarkerState(el, oldMarkerState);
      }
    });
  }

  private stretchElement(
    el: SVGElement,
    dx: number,
    dy: number,
    filter: (attr: string, value: number) => boolean
  ): void {
    const tag = el.tagName.toLowerCase();
    const geoAttrs = GEO_ATTRS[tag];

    if (!geoAttrs) return;

    if (tag === "polyline" || tag === "polygon") {
      this.stretchPoints(el, dx, dy, filter);
      return;
    }

    if (tag === "path") {
      this.stretchPath(el, dx, dy, filter);
      return;
    }

    const numericXAttrs = ["x1", "x2", "x", "cx"];
    const numericYAttrs = ["y1", "y2", "y", "cy"];

    geoAttrs.forEach((attr) => {
      const val = parseFloat(el.getAttribute(attr) ?? "0");
      if (numericXAttrs.includes(attr) && filter(attr, val)) {
        el.setAttribute(attr, (val + dx).toFixed(2));
      } else if (numericYAttrs.includes(attr) && filter(attr, val)) {
        el.setAttribute(attr, (val + dy).toFixed(2));
      } else if (attr === "width" && filter("width", val)) {
        el.setAttribute(attr, Math.max(1, val + dx).toFixed(2));
      } else if (attr === "height" && filter("height", val)) {
        el.setAttribute(attr, Math.max(1, val + dy).toFixed(2));
      } else if (attr === "r" && filter("r", val)) {
        el.setAttribute(attr, Math.max(1, val + Math.max(Math.abs(dx), Math.abs(dy))).toFixed(2));
      } else if (attr === "rx" && filter("rx", val)) {
        el.setAttribute(attr, Math.max(1, val + dx).toFixed(2));
      } else if (attr === "ry" && filter("ry", val)) {
        el.setAttribute(attr, Math.max(1, val + dy).toFixed(2));
      }
    });

    this.updateMarkers(el);
  }

  private stretchPoints(
    el: SVGElement,
    dx: number,
    dy: number,
    filter: (attr: string, value: number) => boolean
  ): void {
    const pointsStr = el.getAttribute("points") ?? "";
    const pointPairs = pointsStr.trim().split(/\s+/);
    const newPoints: string[] = [];

    pointPairs.forEach((pair) => {
      const [px, py] = pair.split(",").map(Number);
      let newX = px;
      let newY = py;

      if (filter("x", px)) newX = px + dx;
      if (filter("y", py)) newY = py + dy;

      newPoints.push(`${newX.toFixed(2)},${newY.toFixed(2)}`);
    });

    el.setAttribute("points", newPoints.join(" "));
    this.updateMarkers(el);
  }

  private stretchPath(
    el: SVGElement,
    dx: number,
    dy: number,
    filter: (attr: string, value: number) => boolean
  ): void {
    const d = el.getAttribute("d") ?? "";
    const commands = d.match(/[MmLlHhVvAaCcSsQqTtZz][^MmLlHhVvAaCcSsQqTtZz]*/g);
    if (!commands) return;

    let currentX = 0;
    let currentY = 0;
    let newPath = "";

    commands.forEach((cmd) => {
      const type = cmd[0];
      const nums = cmd.slice(1).trim().match(/[-+]?[\d.e+-]+/g)?.map(Number) || [];

      switch (type) {
        case "M":
        case "L": {
          if (nums.length >= 2) {
            currentX = nums[0];
            currentY = nums[1];
            if (filter("x", currentX)) nums[0] += dx;
            if (filter("y", currentY)) nums[1] += dy;
            currentX = nums[0];
            currentY = nums[1];
          }
          break;
        }
        case "A": {
          if (nums.length >= 6) {
            currentX = nums[5];
            currentY = nums[6];
            if (filter("x", currentX)) nums[5] += dx;
            if (filter("y", currentY)) nums[6] += dy;
            currentX = nums[5];
            currentY = nums[6];
          }
          break;
        }
      }

      newPath += type + nums.join(" ") + " ";
    });

    el.setAttribute("d", newPath.trim());
    this.updateMarkers(el);
  }

  private updateMarkers(el: SVGElement): void {
    const markers = document.querySelectorAll(
      `[id^="marker_"][id$="${el.id}"]`
    );
    markers.forEach((marker) => {
      const mx = parseFloat(marker.getAttribute("cx") ?? "0");
      const my = parseFloat(marker.getAttribute("cy") ?? "0");
      if (this.stretchFilter("x", mx)) {
        marker.setAttribute("cx", (mx + this.dx).toFixed(2));
      }
      if (this.stretchFilter("y", my)) {
        marker.setAttribute("cy", (my + this.dy).toFixed(2));
      }
    });
  }
}
