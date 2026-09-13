
// CAD类型定义 - 参考Chili3D架构设计
// 用于后续整合到目标项目

// ========== 命令系统 ==========
export interface ICommand {
  name: string;
  description: string;
  execute(): Promise<void>;
  undo(): Promise<void>;
  canUndo(): boolean;
}

export interface ICancelableCommand extends ICommand {
  cancel(): Promise<void>;
  isCanceled: boolean;
}

// ========== 捕捉系统 ==========
export type SnapType = 
  | 'endpoint'      // 端点
  | 'midpoint'      // 中点
  | 'center'        // 圆心/中心
  | 'intersection'  // 交点
  | 'perpendicular' // 垂足
  | 'tangent'       // 切点
  | 'grid'          // 网格
  | 'quadrant';     // 象限点

export interface SnapPoint {
  x: number;
  y: number;
  type: SnapType;
  prompt: string;
  distance: number;
  objectId?: string;
}

export interface SnapConfig {
  enabled: boolean;
  snapTypes: SnapType[];
  snapDistance: number;
  gridSize: number;
}

// ========== 分步系统 ==========
export interface IStep {
  name: string;
  description: string;
  execute(): Promise<StepResult>;
}

export interface StepResult {
  success: boolean;
  data?: any;
  nextStep?: IStep;
}

// ========== 图层系统 ==========
export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
  objects: string[]; // object IDs
}

// ========== 几何图形 ==========
export type ShapeType = 
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polyline'
  | 'polygon'
  | 'arc'
  | 'text'
  | 'dimension';

export interface BaseShape {
  id: string;
  type: ShapeType;
  layerId: string;
  visible: boolean;
  locked: boolean;
  color: string;
  strokeWidth: number;
  properties?: Record<string, any>;
}

export interface RectShape extends BaseShape {
  type: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CircleShape extends BaseShape {
  type: 'circle';
  cx: number;
  cy: number;
  radius: number;
}

export interface LineShape extends BaseShape {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PolylineShape extends BaseShape {
  type: 'polyline';
  points: { x: number; y: number }[];
}

export interface PolygonShape extends BaseShape {
  type: 'polygon';
  points: { x: number; y: number }[];
}

export type Shape = RectShape | CircleShape | LineShape | PolylineShape | PolygonShape;

// ========== 文档 ==========
export interface Document {
  id: string;
  name: string;
  shapes: Shape[];
  layers: Layer[];
  currentLayerId: string;
  history: CommandHistory[];
  historyIndex: number;
}

export interface CommandHistory {
  command: ICommand;
  timestamp: number;
}

// ========== 事件系统 ==========
export type CadEventType =
  | 'shape-created'
  | 'shape-modified'
  | 'shape-deleted'
  | 'shape-selected'
  | 'tool-changed'
  | 'layer-changed'
  | 'snap-changed'
  | 'command-executed'
  | 'command-undone'
  | 'document-saved'
  | 'document-loaded';

export interface CadEvent {
  type: CadEventType;
  payload?: any;
  timestamp: number;
}

export type CadEventHandler = (event: CadEvent) => void;

// ========== 工具 ==========
export type ToolType =
  | 'select'
  | 'brush'
  | 'eraser'
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'polyline'
  | 'polygon'
  | 'arc'
  | 'dimension'
  | 'text';

// ========== 视图配置 ==========
export interface ViewConfig {
  zoom: number;
  panX: number;
  panY: number;
  gridVisible: boolean;
  gridSize: number;
  snapEnabled: boolean;
  snapConfig: SnapConfig;
}
