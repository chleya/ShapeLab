import { LayerManager, LayerInfo } from "./layerManager";
import { getState, subscribe, executeCommand } from "../stateManager";
import { AddLayerCommand, RemoveLayerCommand, ReorderLayerCommand, RenameLayerCommand, MoveToLayerCommand, CompositeCommand, DuplicateLayerCommand, SetLayerOpacityCommand } from "../commands";
import { SelectionManager } from "./selectionManager";

export class LayerPanel {
  constructor() {
    LayerManager.init();
    this.render();
    this.attachListeners();
    subscribe(() => this.render());
  }

  private attachListeners(): void {
    const addBtn = document.getElementById("add-layer-button");
    const removeBtn = document.getElementById("remove-layer-button");
    const upBtn = document.getElementById("move-layer-up-button");
    const downBtn = document.getElementById("move-layer-down-button");

    if (addBtn) addBtn.addEventListener("click", () => {
      executeCommand(new AddLayerCommand());
      this.render();
    });

    if (removeBtn) removeBtn.addEventListener("click", () => {
      const activeId = getState().activeLayerId;
      const layers = LayerManager.getLayers();
      if (layers.length <= 1) return;
      executeCommand(new RemoveLayerCommand(activeId));
      this.render();
    });

    if (upBtn) upBtn.addEventListener("click", () => {
      const layers = LayerManager.getLayers();
      const idx = layers.findIndex((l) => l.id === getState().activeLayerId);
      if (idx < 0 || idx >= layers.length - 1) return;
      executeCommand(new ReorderLayerCommand(getState().activeLayerId, idx, idx + 1));
      this.render();
    });

    if (downBtn) downBtn.addEventListener("click", () => {
      const layers = LayerManager.getLayers();
      const idx = layers.findIndex((l) => l.id === getState().activeLayerId);
      if (idx <= 0) return;
      executeCommand(new ReorderLayerCommand(getState().activeLayerId, idx, idx - 1));
      this.render();
    });
  }

  private render(): void {
    const list = document.getElementById("layer-list");
    if (!list) return;

    const layers = LayerManager.getLayers();
    const activeLayerId = getState().activeLayerId;
    const selectedElements = SelectionManager.getSelectedElements();

    list.innerHTML = "";
    const reversed = [...layers].reverse();

    reversed.forEach((layer) => {
      const item = document.createElement("div");
      item.className = "layer-item";
      if (layer.id === activeLayerId) item.classList.add("active");
      if (layer.locked) item.classList.add("locked");

      const visBtn = document.createElement("button");
      visBtn.className = "layer-visibility-btn";
      visBtn.textContent = layer.visible ? "👁" : "—";
      visBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        LayerManager.toggleVisibility(layer.id);
        this.render();
      });

      const lockBtn = document.createElement("button");
      lockBtn.className = "layer-lock-btn";
      lockBtn.textContent = layer.locked ? "🔒" : "🔓";
      lockBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        LayerManager.toggleLock(layer.id);
        this.render();
      });

      const nameSpan = document.createElement("span");
      nameSpan.className = "layer-name";
      nameSpan.textContent = layer.name;
      nameSpan.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        this.startRename(layer, nameSpan);
      });

      const countSpan = document.createElement("span");
      countSpan.className = "layer-count";
      const layerEl = document.getElementById(layer.id);
      const childCount = layerEl ? layerEl.children.length : 0;
      countSpan.textContent = childCount.toString();

      const opacityRow = document.createElement("div");
      opacityRow.className = "layer-opacity-row";
      const opacityLabel = document.createElement("span");
      opacityLabel.className = "layer-opacity-label";
      opacityLabel.textContent = "Opacity:";
      const opacityInput = document.createElement("input");
      opacityInput.type = "range";
      opacityInput.className = "layer-opacity-input";
      opacityInput.min = "0";
      opacityInput.max = "1";
      opacityInput.step = "0.1";
      opacityInput.value = layer.opacity.toString();
      const opacityValue = document.createElement("span");
      opacityValue.className = "layer-opacity-value";
      opacityValue.textContent = Math.round(layer.opacity * 100) + "%";
      opacityInput.addEventListener("input", (e) => {
        e.stopPropagation();
        const val = parseFloat((e.target as HTMLInputElement).value);
        LayerManager.setOpacity(layer.id, val);
        opacityValue.textContent = Math.round(val * 100) + "%";
      });
      opacityInput.addEventListener("change", (e) => {
        e.stopPropagation();
        const val = parseFloat((e.target as HTMLInputElement).value);
        const currentOpacity = LayerManager.getOpacity(layer.id);
        LayerManager.setOpacity(layer.id, currentOpacity);
        executeCommand(new SetLayerOpacityCommand(layer.id, val));
        this.render();
      });
      opacityInput.addEventListener("click", (e) => {
        e.stopPropagation();
      });
      opacityRow.appendChild(opacityLabel);
      opacityRow.appendChild(opacityInput);
      opacityRow.appendChild(opacityValue);
      if (layer.id !== activeLayerId) {
        opacityRow.style.display = "none";
      }

      item.addEventListener("click", () => {
        LayerManager.setActiveLayer(layer.id);
        this.render();
      });

      item.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.showContextMenu(e, layer, selectedElements);
      });

      item.appendChild(visBtn);
      item.appendChild(lockBtn);
      item.appendChild(nameSpan);
      item.appendChild(countSpan);
      item.appendChild(opacityRow);
      item.draggable = true;
      item.dataset.layerId = layer.id;

      item.addEventListener("dragstart", (e) => {
        e.dataTransfer?.setData("text/plain", layer.id);
        item.classList.add("dragging");
      });

      item.addEventListener("dragend", () => {
        item.classList.remove("dragging");
      });

      item.addEventListener("dragover", (e) => {
        e.preventDefault();
        item.classList.add("drag-over");
      });

      item.addEventListener("dragleave", () => {
        item.classList.remove("drag-over");
      });

      item.addEventListener("drop", (e) => {
        e.preventDefault();
        item.classList.remove("drag-over");
        const draggedId = e.dataTransfer?.getData("text/plain");
        if (!draggedId || draggedId === layer.id) return;
        const layers = LayerManager.getLayers();
        const draggedIndex = layers.findIndex((l) => l.id === draggedId);
        const targetIndex = layers.findIndex((l) => l.id === layer.id);
        if (draggedIndex < 0 || targetIndex < 0) return;
        executeCommand(new ReorderLayerCommand(draggedId, draggedIndex, targetIndex));
        this.render();
      });

      list.appendChild(item);
    });
  }

  private showContextMenu(event: MouseEvent, targetLayer: LayerInfo, selectedElements: SVGElement[]): void {
    const existing = document.getElementById("layer-context-menu");
    if (existing) existing.remove();

    const menu = document.createElement("div");
    menu.id = "layer-context-menu";
    menu.className = "layer-context-menu";

    const canMove = selectedElements.length > 0 && !targetLayer.locked;
    const moveItem = document.createElement("div");
    moveItem.className = "layer-context-item";
    moveItem.textContent = selectedElements.length > 0
      ? `移动 ${selectedElements.length} 个元素到此图层`
      : "未选中元素";
    if (!canMove) moveItem.classList.add("disabled");

    if (canMove) {
      moveItem.addEventListener("click", () => {
        const commands: MoveToLayerCommand[] = [];
        selectedElements.forEach((el) => {
          const currentLayer = el.parentElement;
          if (currentLayer && currentLayer.id !== targetLayer.id) {
            commands.push(new MoveToLayerCommand(el, targetLayer.id));
          }
        });
        if (commands.length > 0) {
          executeCommand(new CompositeCommand("Move to Layer", commands));
        }
        menu.remove();
        this.render();
      });
    }

    menu.appendChild(moveItem);

    const dupItem = document.createElement("div");
    dupItem.className = "layer-context-item";
    dupItem.textContent = "复制此图层";
    dupItem.addEventListener("click", () => {
      executeCommand(new DuplicateLayerCommand(targetLayer.id));
      menu.remove();
      this.render();
    });
    menu.appendChild(dupItem);

    const panel = document.getElementById("layer-panel");
    if (panel) {
      const panelRect = panel.getBoundingClientRect();
      menu.style.top = `${event.clientY - panelRect.top}px`;
      menu.style.left = `${event.clientX - panelRect.left}px`;
      panel.appendChild(menu);

      const closeMenu = (e: MouseEvent) => {
        if (!(e.target as HTMLElement).closest("#layer-context-menu")) {
          menu.remove();
          document.removeEventListener("click", closeMenu);
        }
      };
      setTimeout(() => document.addEventListener("click", closeMenu), 0);
    }
  }

  private startRename(layer: LayerInfo, nameSpan: HTMLSpanElement): void {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "layer-name-input";
    input.value = layer.name;
    input.style.display = "block";
    nameSpan.style.display = "none";
    nameSpan.parentElement?.insertBefore(input, nameSpan);
    input.focus();
    input.select();

    const finish = () => {
      const newName = input.value.trim() || layer.name;
      if (newName !== layer.name) {
        executeCommand(new RenameLayerCommand(layer.id, newName));
      }
      input.remove();
      nameSpan.style.display = "";
      this.render();
    };

    input.addEventListener("blur", finish);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") input.blur();
      if (e.key === "Escape") {
        input.value = layer.name;
        input.blur();
      }
    });
  }
}
