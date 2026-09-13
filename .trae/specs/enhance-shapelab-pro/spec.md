
# ShapeLab Pro 功能完善 Spec

## Why
ShapeLab Pro 已完成 TypeScript 重构，核心绘图功能可用，但缺少专业 CAD 工具的关键功能：撤销/重做系统、CAD 核心模块深度整合、捕捉指示器视觉反馈等。需要严格参考 LibreDraft 开源项目的布局和交互逻辑，将所有未完成功能补齐，达到专业 CAD 工具的标准。

## What Changes
- **实现完整的撤销/重做系统**：整合 CommandManager 到所有编辑操作（绘制、移动、删除、属性修改）
- **深度整合 CAD 核心模块**：将 src/cad/ 的 CommandManager 和 SnapManager 完全集成到绘图流程
- **添加捕捉指示器视觉反馈**：参考 LibreDraft 实现 OSNAP 捕捉时的动态提示（圆环+标签）
- **实现网格点捕捉**：支持捕捉到网格交点
- **完善前端布局和交互逻辑**：严格参考 LibreDraft 的 UI 布局、事件处理、状态管理方式
- **优化坐标转换系统**：使用 LibreDraft 的 `createSVGPoint` + `matrixTransform` 方式替代手动计算

## Impact
- Affected specs: refactor-to-typescript (延续)
- Affected code:
  - `src/stateManager.ts` - 添加撤销栈/重做栈状态
  - `src/utility.ts` - 重写 oSnap 函数，添加捕捉类型返回
  - `src/elements/line/line.ts` - 绘制时使用 CommandManager 包装
  - `src/elements/rectangle/rectangle.ts` - 绘制时使用 CommandManager 包装
  - `src/elements/circle/circle.ts` - 绘制时使用 CommandManager 包装
  - `src/ui/drawingPanel.ts` - 添加 Ctrl+Z/Y 支持
  - `src/keyboard.ts` - 完善快捷键处理
  - `index.html` - 添加捕捉指示器 DOM 元素
  - `assets/css/main.css` - 添加捕捉指示器样式

## ADDED Requirements

### Requirement: 撤销/重做系统
系统 SHALL 提供基于命令模式的撤销/重做功能，所有修改画布的操作都应通过 CommandManager 执行。

#### Scenario: 用户绘制直线后按 Ctrl+Z
- **WHEN** 用户绘制一条直线后按下 Ctrl+Z
- **THEN** 直线被移除，画布恢复到绘制前的状态

#### Scenario: 用户撤销后按 Ctrl+Y
- **WHEN** 用户执行撤销操作后按下 Ctrl+Y
- **THEN** 被撤销的操作重新执行，画布恢复到撤销前的状态

#### Scenario: 用户删除元素后撤销
- **WHEN** 用户选中一个图形并删除后按下 Ctrl+Z
- **THEN** 被删除的图形重新出现在画布上

### Requirement: 捕捉指示器视觉反馈
系统 SHALL 在 OSNAP 开启且鼠标接近可捕捉点时显示视觉反馈。

#### Scenario: 鼠标靠近端点
- **WHEN** OSNAP 开启，绘制直线时鼠标靠近已有直线的端点
- **THEN** 在端点位置显示绿色圆环 + "端点" 标签

#### Scenario: 鼠标靠近中点
- **WHEN** OSNAP 开启，鼠标靠近已有线段的中点
- **THEN** 在中点位置显示绿色圆环 + "中点" 标签

#### Scenario: 鼠标远离捕捉点
- **WHEN** 鼠标移出捕捉范围
- **THEN** 捕捉指示器隐藏

### Requirement: 网格点捕捉
系统 SHALL 支持在开启 OSNAP 时捕捉到网格交点。

#### Scenario: 开启 OSNAP 后绘制
- **WHEN** OSNAP 开启，用户在画布上绘制图形
- **THEN** 鼠标坐标自动吸附到最近的网格交点（距离 < 10px 时）

### Requirement: 前端布局对齐 LibreDraft
系统的前端布局和交互逻辑 SHALL 严格参考 LibreDraft 开源项目。

#### Scenario: 状态栏缩放显示
- **WHEN** 用户滚轮缩放画布
- **THEN** 状态栏实时显示当前缩放百分比（如 "150%"）

#### Scenario: 坐标转换精度
- **WHEN** 用户在画布上移动鼠标
- **THEN** 坐标显示使用 `createSVGPoint().matrixTransform()` 方式计算，确保精度

## MODIFIED Requirements

### Requirement: OSNAP 对象捕捉增强
现有的 oSnap 函数 SHALL 返回捕捉点的坐标和类型（端点/中点/圆心/网格），而不仅仅是坐标。

**修改前**: `oSnap(x, y) => { x, y } | null`
**修改后**: `oSnap(x, y) => { x, y, type: SnapType } | null`

### Requirement: 状态管理扩展
AppState 接口 SHALL 添加 undoStack 和 redoStack 字段。

```typescript
interface AppState {
  // ... 现有字段
  undoStack: Command[];
  redoStack: Command[];
}
```

## REMOVED Requirements
无

## Open Questions
- [ ] 是否需要在状态栏显示命令历史记录？
- [ ] 撤销栈的最大深度限制？（建议 50 步）
