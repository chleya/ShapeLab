import { SelectionManager } from "./selectionManager";
import { LayerManager } from "./layerManager";

interface QuickSelectFilter {
  elementType: string;
  layerName: string;
  strokeColor: string;
}

export class QuickSelect {
  private static dialog: HTMLDivElement | null = null;

  static show(): void {
    if (QuickSelect.dialog) {
      QuickSelect.dialog.remove();
    }

    const dialog = document.createElement("div");
    dialog.id = "quick-select-dialog";
    dialog.style.cssText = `
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #161b22; border: 1px solid #30363d; border-radius: 8px;
      padding: 20px; z-index: 10000; min-width: 360px; color: #c9d1d9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    `;

    const title = document.createElement("h3");
    title.textContent = "快速选择";
    title.style.cssText = "margin: 0 0 16px 0; font-size: 16px; color: #e6edf3;";
    dialog.appendChild(title);

    const elementTypes = QuickSelect.getUniqueElementTypes();
    const layerNames = QuickSelect.getUniqueLayerNames();
    const strokeColors = QuickSelect.getUniqueStrokeColors();

    const typeField = QuickSelect.createSelectField("元素类型", "all", [
      { value: "all", label: "全部类型" },
      ...elementTypes.map((t) => ({ value: t, label: QuickSelect.typeLabel(t) })),
    ]);
    dialog.appendChild(typeField);

    const layerField = QuickSelect.createSelectField("图层", "all", [
      { value: "all", label: "全部图层" },
      ...layerNames.map((l) => ({ value: l, label: l })),
    ]);
    dialog.appendChild(layerField);

    const colorField = QuickSelect.createSelectField("颜色", "all", [
      { value: "all", label: "全部颜色" },
      ...strokeColors.map((c) => ({ value: c, label: c })),
    ]);
    dialog.appendChild(colorField);

    const matchLabel = document.createElement("div");
    matchLabel.id = "qs-match-count";
    matchLabel.style.cssText = "margin: 12px 0; font-size: 13px; color: #8b949e;";
    matchLabel.textContent = "匹配: 0 个元素";
    dialog.appendChild(matchLabel);

    const updateMatchCount = () => {
      const typeVal = (document.getElementById("qs-elementType") as HTMLSelectElement)?.value || "all";
      const layerVal = (document.getElementById("qs-layerName") as HTMLSelectElement)?.value || "all";
      const colorVal = (document.getElementById("qs-strokeColor") as HTMLSelectElement)?.value || "all";
      const count = QuickSelect.countMatches(typeVal, layerVal, colorVal);
      matchLabel.textContent = `匹配: ${count} 个元素`;
    };

    typeField.querySelector("select")?.addEventListener("change", updateMatchCount);
    layerField.querySelector("select")?.addEventListener("change", updateMatchCount);
    colorField.querySelector("select")?.addEventListener("change", updateMatchCount);

    updateMatchCount();

    const buttonBar = document.createElement("div");
    buttonBar.style.cssText = "display: flex; gap: 8px; justify-content: flex-end;";

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding: 8px 16px; border: 1px solid #30363d; border-radius: 4px; background: #21262d; color: #c9d1d9; cursor: pointer; font-size: 13px;";
    cancelBtn.addEventListener("click", () => QuickSelect.close());

    const selectBtn = document.createElement("button");
    selectBtn.textContent = "选择";
    selectBtn.style.cssText = "padding: 8px 16px; border: none; border-radius: 4px; background: #388bfd; color: #fff; cursor: pointer; font-size: 13px;";
    selectBtn.addEventListener("click", () => {
      const typeVal = (document.getElementById("qs-elementType") as HTMLSelectElement)?.value || "all";
      const layerVal = (document.getElementById("qs-layerName") as HTMLSelectElement)?.value || "all";
      const colorVal = (document.getElementById("qs-strokeColor") as HTMLSelectElement)?.value || "all";
      QuickSelect.applyFilter(typeVal, layerVal, colorVal);
      QuickSelect.close();
    });

    buttonBar.appendChild(cancelBtn);
    buttonBar.appendChild(selectBtn);
    dialog.appendChild(buttonBar);

    document.body.appendChild(dialog);
    QuickSelect.dialog = dialog;

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") QuickSelect.close();
    });
  }

  static close(): void {
    if (QuickSelect.dialog) {
      QuickSelect.dialog.remove();
      QuickSelect.dialog = null;
    }
  }

  private static applyFilter(elementType: string, layerName: string, strokeColor: string): void {
    const allElements = document.querySelectorAll("#elements .layer > *");
    const matched: SVGElement[] = [];

    allElements.forEach((el) => {
      const svgEl = el as SVGElement;
      if (LayerManager.isElementLayerLocked(svgEl)) return;

      if (elementType !== "all" && svgEl.tagName.toLowerCase() !== elementType) return;

      if (layerName !== "all") {
        const layer = svgEl.closest(".layer");
        if (!layer || layer.getAttribute("data-layer-name") !== layerName) return;
      }

      if (strokeColor !== "all") {
        const elColor = svgEl.getAttribute("data-original-stroke") || svgEl.getAttribute("stroke") || "";
        if (elColor !== strokeColor) return;
      }

      matched.push(svgEl);
    });

    SelectionManager.unSelectAll();
    matched.forEach((el, i) => SelectionManager.select(el, i > 0));
  }

  private static countMatches(elementType: string, layerName: string, strokeColor: string): number {
    let count = 0;
    const allElements = document.querySelectorAll("#elements .layer > *");

    allElements.forEach((el) => {
      const svgEl = el as SVGElement;
      if (LayerManager.isElementLayerLocked(svgEl)) return;

      if (elementType !== "all" && svgEl.tagName.toLowerCase() !== elementType) return;

      if (layerName !== "all") {
        const layer = svgEl.closest(".layer");
        if (!layer || layer.getAttribute("data-layer-name") !== layerName) return;
      }

      if (strokeColor !== "all") {
        const elColor = svgEl.getAttribute("data-original-stroke") || svgEl.getAttribute("stroke") || "";
        if (elColor !== strokeColor) return;
      }

      count++;
    });

    return count;
  }

  private static getUniqueElementTypes(): string[] {
    const types = new Set<string>();
    document.querySelectorAll("#elements .layer > *").forEach((el) => {
      types.add((el as SVGElement).tagName.toLowerCase());
    });
    return Array.from(types).sort();
  }

  private static getUniqueLayerNames(): string[] {
    const names = new Set<string>();
    document.querySelectorAll("#elements .layer").forEach((layer) => {
      const name = (layer as SVGElement).getAttribute("data-layer-name");
      if (name) names.add(name);
    });
    return Array.from(names).sort();
  }

  private static getUniqueStrokeColors(): string[] {
    const colors = new Set<string>();
    document.querySelectorAll("#elements .layer > *").forEach((el) => {
      const svgEl = el as SVGElement;
      const color = svgEl.getAttribute("data-original-stroke") || svgEl.getAttribute("stroke");
      if (color) colors.add(color);
    });
    return Array.from(colors).sort();
  }

  private static typeLabel(tag: string): string {
    const labels: Record<string, string> = {
      line: "直线", rect: "矩形", circle: "圆形", ellipse: "椭圆",
      polyline: "折线", polygon: "多边形", path: "弧线", text: "文本",
      g: "编组",
    };
    return labels[tag] || tag;
  }

  private static createSelectField(
    labelText: string,
    defaultValue: string,
    options: { value: string; label: string }[]
  ): HTMLDivElement {
    const item = document.createElement("div");
    item.style.cssText = "margin-bottom: 12px;";

    const label = document.createElement("label");
    label.textContent = labelText;
    label.style.cssText = "display: block; margin-bottom: 4px; font-size: 13px; color: #8b949e;";
    item.appendChild(label);

    const select = document.createElement("select");
    select.id = `qs-${labelText === "元素类型" ? "elementType" : labelText === "图层" ? "layerName" : "strokeColor"}`;
    select.style.cssText = `
      width: 100%; padding: 8px; border: 1px solid #30363d; border-radius: 4px;
      background: #0d1117; color: #e6edf3; font-size: 14px; box-sizing: border-box;
    `;

    options.forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      if (opt.value === defaultValue) option.selected = true;
      select.appendChild(option);
    });

    item.appendChild(select);
    return item;
  }
}
