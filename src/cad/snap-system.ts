
// CAD智能捕捉系统 - 参考Chili3D的Snap架构
// 支持：端点、中点、圆心、交点、网格等捕捉

import type { SnapPoint, SnapConfig, SnapType, Shape } from './cad-types';

// 默认捕捉配置
export const DEFAULT_SNAP_CONFIG: SnapConfig = {
  enabled: true,
  snapTypes: ['endpoint', 'midpoint', 'center', 'grid'],
  snapDistance: 15,
  gridSize: 20,
};

// ========== 捕捉管理器 ==========
export class SnapManager {
  private config: SnapConfig;
  private currentSnap: SnapPoint | null = null;

  constructor(config: Partial<SnapConfig> = {}) {
    this.config = { ...DEFAULT_SNAP_CONFIG, ...config };
  }

  // 设置配置
  setConfig(config: Partial<SnapConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getConfig(): Readonly<SnapConfig> { return this.config; }

  // 启用/禁用
  setEnabled(enabled: boolean): void { this.config.enabled = enabled; }

  // 设置捕捉类型
  setSnapTypes(types: SnapType[]): void { this.config.snapTypes = types; }

  // 计算捕捉点
  calculateSnap(mouseX: number, mouseY: number, shapes: Shape[]): SnapPoint | null {
    if (!this.config.enabled) return null;

    const candidates: SnapPoint[] = [];

    // 遍历所有形状计算可能的捕捉点
    for (const shape of shapes) {
      if (!shape.visible) continue;
      const shapeCandidates = this.getShapeSnapPoints(shape);
      for (const point of shapeCandidates) {
        const distance = Math.sqrt(
          Math.pow(point.x - mouseX, 2) + Math.pow(point.y - mouseY, 2)
        );
        if (distance <= this.config.snapDistance) {
          candidates.push({ ...point, distance });
        }
      }
    }

    // 网格捕捉
    if (this.config.snapTypes.includes('grid')) {
      const gridX = Math.round(mouseX / this.config.gridSize) * this.config.gridSize;
      const gridY = Math.round(mouseY / this.config.gridSize) * this.config.gridSize;
      const gridDistance = Math.sqrt(
        Math.pow(gridX - mouseX, 2) + Math.pow(gridY - mouseY, 2)
      );
      if (gridDistance <= this.config.snapDistance) {
        candidates.push({
          x: gridX, y: gridY, type: 'grid',
          prompt: `网格 (${gridX}, ${gridY})`, distance: gridDistance
        });
      }
    }

    // 选择距离最近的捕捉点
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.distance - b.distance);
      this.currentSnap = candidates[0];
      return candidates[0];
    }

    this.currentSnap = null;
    return null;
  }

  // 获取单个形状的所有捕捉点
  private getShapeSnapPoints(shape: Shape): SnapPoint[] {
    const points: SnapPoint[] = [];
    const { snapTypes } = this.config;

    switch (shape.type) {
      case 'rect':
        // 四个端点
        if (snapTypes.includes('endpoint')) {
          const corners = [
            { x: shape.x, y: shape.y, label: '端点' },
            { x: shape.x + shape.width, y: shape.y, label: '端点' },
            { x: shape.x + shape.width, y: shape.y + shape.height, label: '端点' },
            { x: shape.x, y: shape.y + shape.height, label: '端点' }
          ];
          corners.forEach((c, i) => {
            points.push({
              ...c, x: c.x, y: c.y,
              type: 'endpoint', prompt: `${c.label} ${i + 1}`,
              distance: 0, objectId: shape.id
            });
          });
        }

        // 四条边中点
        if (snapTypes.includes('midpoint')) {
          const midpoints = [
            { x: shape.x + shape.width / 2, y: shape.y, label: '中点' },
            { x: shape.x + shape.width, y: shape.y + shape.height / 2, label: '中点' },
            { x: shape.x + shape.width / 2, y: shape.y + shape.height, label: '中点' },
            { x: shape.x, y: shape.y + shape.height / 2, label: '中点' }
          ];
          midpoints.forEach((m, i) => {
            points.push({
              ...m,
              type: 'midpoint', prompt: `${m.label} ${i + 1}`,
              distance: 0, objectId: shape.id
            });
          });
        }

        // 中心
        if (snapTypes.includes('center')) {
          points.push({
            x: shape.x + shape.width / 2,
            y: shape.y + shape.height / 2,
            type: 'center', prompt: '中心',
            distance: 0, objectId: shape.id
          });
        }
        break;

      case 'circle':
        if (snapTypes.includes('center')) {
          points.push({
            x: shape.cx, y: shape.cy,
            type: 'center', prompt: '圆心',
            distance: 0, objectId: shape.id
          });
        }
        if (snapTypes.includes('endpoint')) {
          const quadrants = [
            { x: shape.cx + shape.radius, y: shape.cy, label: '象限点' },
            { x: shape.cx, y: shape.cy + shape.radius, label: '象限点' },
            { x: shape.cx - shape.radius, y: shape.cy, label: '象限点' },
            { x: shape.cx, y: shape.cy - shape.radius, label: '象限点' }
          ];
          quadrants.forEach((q, i) => {
            points.push({
              ...q,
              type: 'endpoint', prompt: `${q.label} ${i + 1}`,
              distance: 0, objectId: shape.id
            });
          });
        }
        break;

      case 'line':
        if (snapTypes.includes('endpoint')) {
          points.push(
            { x: shape.x1, y: shape.y1, type: 'endpoint', prompt: '起点', distance: 0, objectId: shape.id },
            { x: shape.x2, y: shape.y2, type: 'endpoint', prompt: '终点', distance: 0, objectId: shape.id }
          );
        }
        if (snapTypes.includes('midpoint')) {
          points.push({
            x: (shape.x1 + shape.x2) / 2,
            y: (shape.y1 + shape.y2) / 2,
            type: 'midpoint', prompt: '中点',
            distance: 0, objectId: shape.id
          });
        }
        break;

      case 'polyline':
      case 'polygon':
        if (snapTypes.includes('endpoint') && shape.points) {
          shape.points.forEach((p, i) => {
            points.push({
              x: p.x, y: p.y,
              type: 'endpoint', prompt: `顶点 ${i + 1}`,
              distance: 0, objectId: shape.id
            });
          });
        }
        if (snapTypes.includes('midpoint') && shape.points) {
          for (let i = 0; i < shape.points.length; i++) {
            const next = (i + 1) % shape.points.length;
            points.push({
              x: (shape.points[i].x + shape.points[next].x) / 2,
              y: (shape.points[i].y + shape.points[next].y) / 2,
              type: 'midpoint', prompt: '中点',
              distance: 0, objectId: shape.id
            });
          }
        }
        break;
    }

    return points;
  }

  getCurrentSnap(): SnapPoint | null { return this.currentSnap; }
  clearCurrentSnap(): void { this.currentSnap = null; }
}
