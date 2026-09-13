# LibreDraft 生产级修复 Spec

## Why
LibreDraft（ShapeLab Pro）已具备基本绘图功能，但存在多个严重 bug 导致核心功能不可用：撤销/重做系统完全无效、圆弧绘制约 50% 失败、选中颜色覆盖用户设置、矩形控制点缺失、填充颜色状态错误、平移与绘制冲突等。需要严格参考专业 CAD 开源项目的交互标准，逐一修复所有 bug 并补齐缺失功能，达到生产可用水平。

## What Changes
- **修复撤销/重做系统**：将所有绘图/编辑/删除操作接入 Command 模式，使 Ctrl+Z/Y 真正生效
- **修复圆弧创建**：支持大弧(large-arc)和逆时针(sweep)标志，消除约 50% 绘制失败
- **修复选中颜色覆盖**：选中/取消选中时保存和恢复用户原始描边颜色
- **修复矩形控制点**：添加四角标记(tl/tr/br/bl)，支持拖拽调整大小
- **修复填充颜色状态错误**：changeFillColor 中将 stroke 改为 fill
- **修复平移与绘制冲突**：CanvasContainer 仅在中键/Alt+左键时平移
- **修复 Marker 添加位置**：将标记添加到 #markers 层而非 #canvas 根元素
- **修复 SVG 导入破坏画布**：只导入 #elements 内的图形，保留画布结构
- **修复删除按钮未绑定**：绑定 #remove-button 的点击事件
- **修复矩形绘制方向**：支持向任意方向绘制矩形
- **删除废弃代码**：移除 line/canvasListener.ts
- **修复 CSS 计算错误**：calc(100%-46px) → calc(100% - 46px)
- **添加元素添加到 #elements 层**：所有图形元素和标记添加到正确的 SVG 层

## Impact
- Affected specs: enhance-shapelab-pro (延续)
- Affected code:
  - `src/stateManager.ts` - Command 模式完善
  - `src/utility.ts` - 无变化
  - `src/canvas/canvas.ts` - 选中颜色保存/恢复
  - `src/canvas/canvasContainer.ts` - 平移条件修改
  - `src/elements/line/line.ts` - 元素添加到 #elements，标记添加到 #markers
  - `src/elements/line/lineListener.ts` - 接入 Command 模式
  - `src/elements/rectangle/rectangle.ts` - 添加四角标记，修复绘制方向
  - `src/elements/rectangle/rectangleListener.ts` - 接入 Command 模式
  - `src/elements/circle/circle.ts` - 元素添加到 #elements
  - `src/elements/circle/circleListener.ts` - 接入 Command 模式
  - `src/elements/arc/arc.ts` - 元素添加到 #elements
  - `src/elements/arc/arcListener.ts` - 接入 Command 模式
  - `src/elements/arc/utility.ts` - 修复大弧支持
  - `src/elements/text/text.ts` - 元素添加到 #elements
  - `src/elements/text/textListener.ts` - 接入 Command 模式
  - `src/elements/marker.ts` - 添加到 #markers 层
  - `src/ui/selectTool.ts` - 接入 Command 模式
  - `src/ui/editingPanel.ts` - 修复 fill 颜色 bug，绑定删除按钮
  - `src/ui/applicationBar.ts` - 修复 SVG 导入
  - `src/keyboard.ts` - 删除操作接入 Command
  - `assets/css/main.css` - 修复 calc 错误
  - 删除 `src/elements/line/canvasListener.ts`

## ADDED Requirements

### Requirement: 撤销/重做系统完全接入
系统 SHALL 将所有画布修改操作（绘制、删除、移动、属性修改）通过 executeCommand() 执行，使 Ctrl+Z/Y 真正可用。

#### Scenario: 用户绘制直线后按 Ctrl+Z
- **WHEN** 用户绘制一条直线后按下 Ctrl+Z
- **THEN** 直线及其标记被移除，画布恢复到绘制前的状态

#### Scenario: 用户删除元素后按 Ctrl+Z
- **WHEN** 用户选中一个图形并按 Delete 删除后按下 Ctrl+Z
- **THEN** 被删除的图形及其标记重新出现在画布上

#### Scenario: 用户移动元素后按 Ctrl+Z
- **WHEN** 用户拖拽移动一个元素后按下 Ctrl+Z
- **THEN** 元素回到移动前的位置

### Requirement: 圆弧全角度支持
系统 SHALL 支持任意三点组合的圆弧绘制，包括大弧和逆时针弧。

#### Scenario: 三点形成大弧（>180°）
- **WHEN** 用户点击三个点形成大于 180° 的弧
- **THEN** 圆弧正常绘制，不返回 null

#### Scenario: 三点形成逆时针弧
- **WHEN** 用户点击三个点形成逆时针方向的弧
- **THEN** 圆弧正常绘制

### Requirement: 选中颜色不覆盖用户设置
系统 SHALL 在选中元素时保存用户原始描边颜色，取消选中时恢复。

#### Scenario: 用户设置红色描边后选中再取消
- **WHEN** 用户将描边设为红色，选中元素后再取消选中
- **THEN** 元素描边恢复为红色，而非白色

### Requirement: 矩形四角控制点
系统 SHALL 为矩形创建四角标记(tl/tr/br/bl)和中心标记，支持拖拽调整大小。

#### Scenario: 用户选中矩形
- **WHEN** 用户选中一个矩形
- **THEN** 显示四角标记和中心标记，拖拽角标记可调整矩形大小

### Requirement: 中键/Alt+左键平移
系统 SHALL 仅在中键点击或 Alt+左键时启动画布平移，避免与绘图操作冲突。

#### Scenario: 用户左键绘制时
- **WHEN** 用户在绘图模式下左键操作
- **THEN** 不会意外触发画布平移

#### Scenario: 用户中键拖拽
- **WHEN** 用户按住中键拖拽
- **THEN** 画布平移

### Requirement: SVG 层级正确
系统 SHALL 将所有图形元素添加到 #elements 层，所有标记添加到 #markers 层。

#### Scenario: 创建新图形
- **WHEN** 用户绘制一条直线
- **THEN** 直线元素在 #elements 层，控制点标记在 #markers 层

### Requirement: SVG 导入保留画布结构
系统 SHALL 在导入 SVG 时只提取图形元素，保留画布的 grid/elements/markers 结构。

#### Scenario: 用户导入 SVG 文件
- **WHEN** 用户通过菜单打开一个 SVG 文件
- **THEN** 图形元素被添加到 #elements 层，画布结构不被破坏

## MODIFIED Requirements

### Requirement: 填充颜色状态正确
EditingPanel.changeFillColor SHALL 更新 fill 状态而非 stroke 状态。

**修改前**: `setState((state) => ({ ...state, stroke: event.target.value }))`
**修改后**: `setState((state) => ({ ...state, fill: event.target.value }))`

### Requirement: 矩形绘制支持任意方向
RectangleListener.canvasMouseMove SHALL 支持向任意方向绘制矩形，而非仅向右下方。

**修改前**: `Rectangle.update(el, sp.x, sp.y, Math.abs(sp.x - x), Math.abs(sp.y - y))`
**修改后**: 计算正确的 x/y/width/height，支持负方向

## REMOVED Requirements

### Requirement: 废弃的 canvasListener.ts
**Reason**: line/canvasListener.ts 是旧版 LineListener（实例方法），与新版 lineListener.ts（静态方法）完全重复且存在 bug
**Migration**: 直接删除文件，确保无其他代码引用
