# LibreDraft 生产级修复 - 实现计划

## [x] Task 1: 修复 SVG 层级（元素→#elements，标记→#markers）
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 修改 `marker.ts`：`this.canvas.appendChild(marker)` → `document.getElementById("markers").appendChild(marker)`
  - 修改 `line.ts`：`Line.canvas.appendChild(lineElement)` → `document.getElementById("elements").appendChild(lineElement)`，removeChild 同理
  - 修改 `rectangle.ts`：同上
  - 修改 `circle.ts`：同上
  - 修改 `arc.ts`：同上
  - 修改 `text.ts`：同上
  - 所有 `remove()` 方法中的 `this.canvas.removeChild` 也要改为从正确层移除
- **Acceptance Criteria**: 所有图形在 #elements 层，所有标记在 #markers 层，z-order 正确

## [x] Task 2: 修复选中颜色覆盖问题
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 在 AppState 中添加 `originalStroke: string | null` 字段
  - 选中元素时：保存原始描边颜色到 `originalStroke`，然后设置 `stroke="#58a6ff"`
  - 取消选中时：从 `originalStroke` 恢复原始描边颜色
  - 修改 `canvas.ts` 的 `unSelectAll()` 方法
  - 修改所有 `elementMouseClick` 方法
- **Acceptance Criteria**: 用户自定义描边颜色在选中/取消选中后保持不变

## [x] Task 3: 修复填充颜色状态错误 + 绑定删除按钮
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 修复 `editingPanel.ts` 第 115 行：`stroke: event.target.value` → `fill: event.target.value`
  - 修复 `editingPanel.ts` changeStroke：`fill: event.target.value` → `stroke: event.target.value`
  - 在 `editingPanel.ts` 构造函数中绑定 `#remove-button` 的 click 事件
  - 删除按钮点击时调用 DeleteCommand
- **Acceptance Criteria**: 填充颜色正确更新 fill 状态；删除按钮可点击

## [x] Task 4: 修复平移与绘制冲突
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 修改 `canvasContainer.ts` 的 `handleMouseDown`：仅在中键(button===1)或 Alt+左键时启动平移
  - 修改 `handleMouseUp`：恢复正确的光标样式
  - 确保左键点击不触发平移
- **Acceptance Criteria**: 左键绘图时不意外平移；中键/Alt+左键可平移

## [x] Task 5: 修复圆弧全角度支持
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 重写 `arc/utility.ts` 的 `createArc()` 函数
  - 使用 SVG arc 命令的 large-arc-flag 和 sweep-flag 参数
  - 计算从起点到终点的弧，根据中间点位置决定 large-arc 和 sweep 标志
  - 消除 `return null` 的情况（仅三点共线时返回 null）
- **Acceptance Criteria**: 任意三点组合都能成功绘制圆弧

## [x] Task 6: 修复矩形控制点和绘制方向
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**:
  - 修改 `rectangle.ts` 的 `init()`：创建 5 个标记（tl/tr/br/bl/center）
  - 修改 `rectangle.ts` 的 `update()`：更新所有 5 个标记位置，支持负方向
  - 修改 `rectangle.ts` 的 `remove()`：移除所有 5 个标记
  - 修改 `rectangleListener.ts` 的 `canvasMouseMove`：支持任意方向绘制
  - 修改 `rectangleListener.ts` 的 `elementMouseClick`：显示所有 5 个标记
- **Acceptance Criteria**: 矩形可向任意方向绘制；选中后显示 5 个控制点

## [x] Task 7: 修复 SVG 导入保留画布结构
- **Priority**: P1
- **Depends On**: None
- **Description**:
  - 修改 `applicationBar.ts` 的 `handleFileLoad`
  - 使用 DOMParser 解析 SVG，提取图形元素
  - 将提取的元素添加到 #elements 层，保留画布结构
  - 为导入的元素生成新 ID
- **Acceptance Criteria**: 导入 SVG 后画布结构完整，网格和标记层正常

## [x] Task 8: 实现撤销/重做 Command 类
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**:
  - 创建 `src/commands/drawCommand.ts`
  - 创建 `src/commands/deleteCommand.ts`
  - 创建 `src/commands/moveCommand.ts`
  - 创建 `src/commands/modifyCommand.ts`
  - 创建 `src/commands/index.ts`
- **Acceptance Criteria**: 所有 Command 类实现 execute/undo 接口

## [x] Task 9: 接入撤销/重做到绘图流程
- **Priority**: P0
- **Depends On**: [Task 8]
- **Description**:
  - 所有 Listener 的 finishDrawing() 使用 executeCommand(DrawCommand)
  - keyboard.ts 的 handleDelete() 使用 executeCommand(DeleteCommand)
  - editingPanel.ts 的删除按钮使用 executeCommand(DeleteCommand)
  - selectTool.ts 的移动操作使用 executeCommand(MoveCommand)
- **Acceptance Criteria**: Ctrl+Z 可撤销绘制/删除/移动操作

## [x] Task 10: 删除废弃代码 + 修复 CSS
- **Priority**: P2
- **Depends On**: None
- **Description**:
  - 删除 `src/elements/line/canvasListener.ts`
  - 修复 `main.css`：`calc(100%-46px)` → `calc(100% - 35px)` + `margin-left: 35px`
- **Acceptance Criteria**: 编译无错误；画布区域正确偏移避开左侧工具栏

## [x] Task 11: 全面编译验证和功能测试
- **Priority**: P0
- **Depends On**: [Task 1-10]
- **Description**:
  - webpack 编译成功，0 错误
  - 所有修复的功能正常工作
- **Acceptance Criteria**: 编译成功，所有核心功能可用

# Task Dependencies
- [Task 6] depends on [Task 1]
- [Task 8] depends on [Task 1]
- [Task 9] depends on [Task 8]
- [Task 11] depends on [Task 1-10]
