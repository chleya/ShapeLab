import { getState } from "../stateManager";
import { LayerManager } from "../ui/layerManager";

export function getElementsGroup(): HTMLElement {
  const activeLayer = LayerManager.getActiveLayer();
  if (activeLayer) return activeLayer as unknown as HTMLElement;
  const elementsGroup = document.getElementById("elements");
  if (elementsGroup) {
    const firstLayer = elementsGroup.querySelector(".layer");
    if (firstLayer) return firstLayer as HTMLElement;
  }
  return document.getElementById("elements") as HTMLElement;
}

export function getMarkersGroup(): HTMLElement {
  return document.getElementById("markers") as HTMLElement;
}

export interface MarkerConfig {
  prefix: string;
  isCenter: boolean;
}

export type MarkerListenerFactory = (markerEl: SVGCircleElement, isCenter: boolean) => void;

export function createMarkers(elementId: string, configs: MarkerConfig[], listenerFactory: MarkerListenerFactory): void {
  configs.forEach(({ prefix, isCenter }) => {
    const id = `marker_${prefix}_${elementId}`;
    new Marker(id, 4, isCenter ? "#3fb950" : "#58a6ff", isCenter).init();
    const markerEl = document.getElementById(id) as unknown as SVGCircleElement;
    listenerFactory(markerEl, isCenter);
  });
}

export const MARKER_CONFIGS: Record<string, MarkerConfig[]> = {
  line: [
    { prefix: "start", isCenter: false },
    { prefix: "end", isCenter: false },
    { prefix: "center", isCenter: true },
  ],
  rect: [
    { prefix: "tl", isCenter: false },
    { prefix: "tr", isCenter: false },
    { prefix: "br", isCenter: false },
    { prefix: "bl", isCenter: false },
    { prefix: "c", isCenter: true },
  ],
  ellipse: [
    { prefix: "tl", isCenter: false },
    { prefix: "tr", isCenter: false },
    { prefix: "br", isCenter: false },
    { prefix: "bl", isCenter: false },
    { prefix: "c", isCenter: true },
  ],
  circle: [
    { prefix: "c", isCenter: true },
    { prefix: "e", isCenter: false },
  ],
  path: [
    { prefix: "p1", isCenter: false },
    { prefix: "p2", isCenter: false },
    { prefix: "p3", isCenter: false },
    { prefix: "c", isCenter: true },
  ],
  text: [
    { prefix: "c", isCenter: true },
  ],
};

export function getMarkerPrefixesForElement(el: SVGElement): string[] {
  const tag = el.tagName.toLowerCase();
  const configs = MARKER_CONFIGS[tag] || [];
  return configs.map((c) => `marker_${c.prefix}_`);
}

export function getMarkerPrefixFromId(markerId: string): string {
  for (const configs of Object.values(MARKER_CONFIGS)) {
    for (const c of configs) {
      const prefix = `marker_${c.prefix}_`;
      if (markerId.startsWith(prefix)) {
        return c.prefix;
      }
    }
  }
  return "";
}

function getAllMarkerPrefixes(): string[] {
  const prefixes: string[] = [];
  Object.values(MARKER_CONFIGS).forEach((configs) => {
    configs.forEach((c) => {
      const prefix = `marker_${c.prefix}_`;
      if (!prefixes.includes(prefix)) prefixes.push(prefix);
    });
  });
  return prefixes;
}

export function getElementIdFromMarkerId(markerId: string): string {
  for (const prefix of getAllMarkerPrefixes()) {
    if (markerId.startsWith(prefix)) {
      return markerId.slice(prefix.length);
    }
  }
  return markerId;
}

export function findMarkersForElement(elementId: string): Element[] {
  const markers: Element[] = [];
  getAllMarkerPrefixes().forEach((prefix) => {
    const marker = document.getElementById(prefix + elementId);
    if (marker) markers.push(marker);
  });
  return markers;
}

export interface DetachResult {
  elementsParent: Element | null;
  markersParents: (Element | null)[];
  markers: Element[];
}

export function detachElement(el: SVGElement): DetachResult {
  const markers = findMarkersForElement(el.id);
  const elementsParent = el.parentElement;
  const markersParents = markers.map((m) => m.parentElement);
  elementsParent?.removeChild(el);
  markers.forEach((m) => m.parentElement?.removeChild(m));
  return { elementsParent, markersParents, markers };
}

export function reattachElement(el: SVGElement, info: DetachResult): void {
  if (info.elementsParent && !el.parentElement) {
    info.elementsParent.appendChild(el);
  }
  info.markers.forEach((m, i) => {
    const parent = info.markersParents[i];
    if (parent && !m.parentElement) {
      parent.appendChild(m);
    }
  });
}

export class Marker {
  private id: string;
  private radius: number;
  private fill: string;
  private isCenter: boolean;

  constructor(
    id: string,
    radius: number = 4,
    fill: string = "#58a6ff",
    isCenter: boolean = false
  ) {
    this.id = id;
    this.radius = radius;
    this.fill = fill;
    this.isCenter = isCenter;
  }

  init(): SVGCircleElement {
    const marker: SVGCircleElement = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle"
    );
    marker.setAttribute("id", this.id);
    marker.setAttribute("r", this.radius.toString());
    marker.setAttribute("stroke", "none");
    marker.setAttribute("fill", this.fill);
    marker.setAttribute("visibility", "hidden");

    if (this.isCenter) {
      marker.classList.add("marker-center");
    }

    const markersGroup = getMarkersGroup();
    markersGroup.appendChild(marker);

    return marker;
  }
}
