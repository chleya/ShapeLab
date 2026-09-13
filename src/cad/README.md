
# CAD核心模块 - 整合架构文档

参考 **Chili3D** (命令/捕捉/分步) + **OpenJSCAD** (几何API) + **Design-Web** (UI交互)

---

## 架构概览

```
┌─────────────────────────────────────────────────────────┐
│                        CAD 模块                          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │                命令系统 (Command)                  │  │
│  │  - ICommand / ICancelableCommand                   │  │
│  │  - CommandManager (撤销/重做)                       │  │
│  │  - BaseCommand / CancelableCommand / StepCommand   │  │
│  └───────────────────────┬───────────────────────────┘  │
│                          │                              │
│  ┌───────────────────────▼───────────────────────────┐  │
│  │                分步系统 (Step)                      │  │
│  │  - IStep / StepResult                              │  │
│  │  - StepExecutor                                    │  │
│  │  - 参考Chili3D Step架构                            │  │
│  └───────────────────────┬───────────────────────────┘  │
│                          │                              │
│  ┌───────────────────────▼───────────────────────────┐  │
│  │               捕捉系统 (Snap)                       │  │
│  │  - SnapManager                                     │  │
│  │  - 端点/中点/圆心/网格/交点/切点/垂足               │  │
│  │  - SnapConfig (可配置捕捉距离和类型)               │  │
│  └───────────────────────┬───────────────────────────┘  │
│                          │                              │
│  ┌───────────────────────▼───────────────────────────┐  │
│  │                几何类型 (Shapes)                    │  │
│  │  - Rect / Circle / Line / Polyline / Polygon       │  │
│  │  - 支持OpenJSCAD布尔运算预留接口                    │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 使用方法

### 1. 命令系统

```typescript
import { CommandManager, BaseCommand } from './cad';

// 创建自定义命令
class CreateRectCommand extends BaseCommand {
  name = 'create-rect';
  description = '创建矩形';
  private rect: RectShape;

  constructor(rect: RectShape) {
    super();
    this.rect = rect;
  }

  async execute(): Promise<void> {
    // 添加到画布/文档
    await addShapeToCanvas(this.rect);
  }

  async undo(): Promise<void> {
    // 从画布/文档移除
    await removeShapeFromCanvas(this.rect.id);
  }
}

// 使用
const cmdManager = new CommandManager();
await cmdManager.execute(new CreateRectCommand({ ... }));
await cmdManager.undo();
await cmdManager.redo();
```

### 2. 捕捉系统

```typescript
import { SnapManager, DEFAULT_SNAP_CONFIG } from './cad';

const snapMgr = new SnapManager(DEFAULT_SNAP_CONFIG);

// 配置捕捉
snapMgr.setConfig({
  enabled: true,
  snapTypes: ['endpoint', 'midpoint', 'center'],
  snapDistance: 15,
  gridSize: 20,
});

// 计算捕捉点
const snapPoint = snapMgr.calculateSnap(mouseX, mouseY, shapes);
if (snapPoint) {
  console.log(`捕捉到: ${snapPoint.prompt} (${snapPoint.x}, ${snapPoint.y})`);
}
```

### 3. 整合到目标项目

```typescript
// 1. 导入模块
import { 
  CommandManager, 
  SnapManager, 
  StepExecutor,
  type Shape, 
  type ICommand 
} from './cad';

// 2. 初始化
const cmdManager = new CommandManager();
const snapManager = new SnapManager({
  enabled: true,
  snapTypes: ['endpoint', 'midpoint', 'center', 'grid'],
});

// 3. 在鼠标事件中集成捕捉
canvas.on('mouse:move', (e) => {
  const pointer = canvas.getPointer(e.e);
  const snapPoint = snapManager.calculateSnap(pointer.x, pointer.y, shapes);
  if (snapPoint) {
    pointer.x = snapPoint.x;
    pointer.y = snapPoint.y;
    // 显示捕捉指示器
  }
});

// 4. 创建图形时使用命令系统
canvas.on('mouse:up', (e) => {
  const shape = createShapeFromMouse(e);
  cmdManager.execute(new CreateShapeCommand(shape));
});
```

---

## 整合到NeuralSite-Web3D项目

### 方案1：直接集成现有drawing模块

在 `src/viewer/tools/drawing/` 目录下：
```typescript
import { CommandManager, SnapManager } from './cad';

// 在 use-drawing-store.ts 中引入
const cmdManager = new CommandManager();
const snapManager = new SnapManager();

// 替换现有的撤销/重做逻辑
// 替换现有的捕捉逻辑（如有）
```

### 方案2：作为独立器官

在 `src/core/organ/` 目录下：
```typescript
import { CadDrawingOrgan, cadDrawingMembrane } from './cad-organ';

// 初始化器官
const organ = new CadDrawingOrgan(cadDrawingMembrane);
organ.init();

// 订阅事件
cadDrawingMembrane.subscribe((event) => {
  // 处理事件
});
```

---

## Chili3D 精华整合对照表

| Chili3D特性 | 我们的实现 | 状态 |
|-------------|------------|------|
| `ICommand` 接口 | `ICommand` / `BaseCommand` | ✅ 已实现 |
| `ICanclableCommand` | `ICancelableCommand` / `CancelableCommand` | ✅ 已实现 |
| 分步系统 `IStep` | `IStep` / `StepExecutor` | ✅ 已实现 |
| 捕捉系统 `ISnap` | `SnapManager` | ✅ 已实现 |
| 命令历史栈 | `CommandManager` | ✅ 已实现 |
| 属性系统 | 预留接口 | ⭕ 可扩展 |
| 插件系统 | 预留接口 | ⭕ 可扩展 |
| 国际化 | 预留接口 | ⭕ 可扩展 |

---

## 后续开发方向

1. **2D几何API**：参考OpenJSCAD，实现2D图形的生成和布尔运算
2. **3D扩展**：添加3D原语、拉伸、旋转等3D建模功能
3. **格式支持**：DXF/SVG导入导出
4. **参数化**：约束系统、参数驱动图形
5. **插件系统**：支持第三方插件扩展
6. **协作**：多人实时编辑
