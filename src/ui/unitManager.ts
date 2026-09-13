import { getState, setState } from "../stateManager";

export type DrawingUnit = "px" | "mm" | "cm" | "in" | "ft";

interface UnitConfig {
  label: string;
  shortLabel: string;
  toPixels: number;
  precision: number;
}

const UNIT_CONFIGS: Record<DrawingUnit, UnitConfig> = {
  px: { label: "像素", shortLabel: "px", toPixels: 1, precision: 0 },
  mm: { label: "毫米", shortLabel: "mm", toPixels: 3.7795, precision: 1 },
  cm: { label: "厘米", shortLabel: "cm", toPixels: 37.795, precision: 2 },
  in: { label: "英寸", shortLabel: "in", toPixels: 96, precision: 3 },
  ft: { label: "英尺", shortLabel: "ft", toPixels: 1152, precision: 3 },
};

export class UnitManager {
  private static currentUnit: DrawingUnit = "px";
  private static dpi: number = 96;

  static setUnit(unit: DrawingUnit): void {
    UnitManager.currentUnit = unit;
    setState((s) => ({ ...s, drawingUnit: unit }));
    UnitManager.updateStatusBar();
  }

  static getUnit(): DrawingUnit {
    return UnitManager.currentUnit;
  }

  static getUnitLabel(): string {
    return UNIT_CONFIGS[UnitManager.currentUnit].label;
  }

  static getUnitShortLabel(): string {
    return UNIT_CONFIGS[UnitManager.currentUnit].shortLabel;
  }

  static pxToUnit(px: number): number {
    const config = UNIT_CONFIGS[UnitManager.currentUnit];
    return px / config.toPixels;
  }

  static unitToPx(value: number): number {
    const config = UNIT_CONFIGS[UnitManager.currentUnit];
    return value * config.toPixels;
  }

  static formatValue(px: number): string {
    const config = UNIT_CONFIGS[UnitManager.currentUnit];
    const value = UnitManager.pxToUnit(px);
    return `${value.toFixed(config.precision)} ${config.shortLabel}`;
  }

  static formatDistance(px: number): string {
    return UnitManager.formatValue(px);
  }

  static formatArea(pxSq: number): string {
    const config = UNIT_CONFIGS[UnitManager.currentUnit];
    const area = pxSq / (config.toPixels * config.toPixels);
    return `${area.toFixed(config.precision + 1)} ${config.shortLabel}²`;
  }

  static formatCoordinate(x: number, y: number): string {
    const config = UNIT_CONFIGS[UnitManager.currentUnit];
    const ux = (x / config.toPixels).toFixed(config.precision);
    const uy = (y / config.toPixels).toFixed(config.precision);
    return `${ux}, ${uy} ${config.shortLabel}`;
  }

  static getAllUnits(): DrawingUnit[] {
    return Object.keys(UNIT_CONFIGS) as DrawingUnit[];
  }

  static getUnitConfig(unit: DrawingUnit): UnitConfig {
    return UNIT_CONFIGS[unit];
  }

  static setDPI(dpi: number): void {
    UnitManager.dpi = dpi;
    UNIT_CONFIGS.mm.toPixels = dpi / 25.4;
    UNIT_CONFIGS.cm.toPixels = dpi / 2.54;
    UNIT_CONFIGS.in.toPixels = dpi;
    UNIT_CONFIGS.ft.toPixels = dpi * 12;
  }

  static getDPI(): number {
    return UnitManager.dpi;
  }

  private static updateStatusBar(): void {
    const unitDisplay = document.getElementById("unit-display");
    if (unitDisplay) {
      unitDisplay.textContent = UnitManager.getUnitShortLabel();
    }
  }
}
