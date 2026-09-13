
# ShapeLab Pro 功能完善 - 实现计划

## [x] Task 1: 重构状态管理系统（添加撤销/重做栈）
- **Priority**: P0
- **Depends On**: None
- **Description**:
  - 在 AppState 接口中添加 `undoStack: Command[]` 和 `redoStack: Command[]`
  - 创建 Command 接口定义（execute/undo/redo/description）
  - 在 stateManager.ts 中实现 executeCommand()、undo()、redo() 函数
  - 撤销栈最大深度限制为 50 步
- **Acceptance Criteria Addressed**: [撤销/重做系统]
- **Test Requirements**:
  - `programmatic` TR-1.1: AppState 包含 undoStack 和 redoStack 字段
  - `programmatic` TR-1.2: executeCommand() 将命令推入 undoStack 并清空 redoStack
  - `programmatic` TR-1.3: undo() 从 undoStack 弹出命令并执行 undo，推入 redoStack
  - `programmatic` TR-1.4: redo() 从 redoStack 弹出命令并执行 redo，推入 undoStack
- **Notes**: 参考 src/cad/command-system.ts 的 CommandManager 设计

## [x] Task 2: 创建命令类（绘制/删除/修改属性）
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**:
  - 创建 DrawLineCommand 类（execute: 创建直线, undo: 删除直线）
  - 创建 DrawRectCommand 类（execute: 创建矩形, undo: 删除矩形）
  - 创建 DrawCircleCommand 类（execute: 创建圆形, undo: 删除圆形）
  - 创建 DeleteElementCommand 类（execute: 删除元素, undo: 重新创建元素）
  - 创建 ModifyPropertyCommand 类（execute: 修改属性, undo: 恢复属性）
- **Acceptance Criteria Addressed**: [撤销/重做系统]
- **Test Requirements**:
  - `programmatic` TR-2.1: DrawLineCommand.execute() 在画布上创建直线
  - `programmatic` TR-2.2: DrawLineCommand.undo() 移除该直线
  - `programmatic` TR-2.3: DeleteElementCommand.undo() 恢复被删除的元素
- **Notes**: 每个 Command 需要保存足够的状态信息以支持 undo

## [x] Task 3: 整合命令系统到绘图流程
- **Priority**: P0
- **Depends On**: [Task 2]
- **Description**:
  - 修改 LineListener.finishDrawing()：完成绘制时通过 CommandManager 执行 DrawLineCommand
  - 修改 RectangleListener.finishDrawing()：完成绘制时执行 DrawRectCommand
  - 修改 CircleListener.finishDrawing()：完成绘制时执行 DrawCircleCommand
  - 修改 EditingPanel 的删除功能：使用 DeleteElementCommand
  - 修改属性修改功能：使用 ModifyPropertyCommand
- **Acceptance Criteria Addressed**: [撤销/重做系统]
- **Test Requirements**:
  - `human-judgement` TR-3.1: 绘制直线后按 Ctrl+Z 可以撤销
  - `human-judgement` TR-3.2: 绘制矩形后按 Ctrl+Z 可以撤销
  - `human-judgement` TR-3.3: 绘制圆形后按 Ctrl+Z 可以撤销
  - `human-judgement` TR-3.4: 删除元素后按 Ctrl+Z 可以恢复
- **Notes**: 确保所有画布修改操作都通过 CommandManager

## [x] Task 4: 实现 Ctrl+Z/Ctrl+Y 快捷键
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**:
  - 在 KeyboardManager 中添加 Ctrl+Z 处理：调用 stateManager.undo()
  - 在 KeyboardManager 中添加 Ctrl+Y 处理：调用 stateManager.redo()
  - 在 ApplicationBar 中可选添加撤销/重做按钮
- **Acceptance Criteria Addressed**: [撤销/重做系统]
- **Test Requirements**:
  - `programmatic` TR-4.1: Ctrl+Z 触发 undo() 函数
  - `programmatic` TR-4.2: Ctrl+Y 触发 redo() 函数
  - `human-judgement` TR-4.3: 连续按 Ctrl+Z 可以连续撤销多步操作
  - `human-judgement` TR-4.4: 撤销后按 Ctrl+Y 可以重做
- **Notes**: 需要阻止浏览器默认的撤销行为

## [x] Task 5: 增强 OSNAP 捕捉系统（返回捕捉类型）
- **Priority**: P1
- **Depends On**: None
- **Description**:
  - 定义 SnapType 枚举（Endpoint/Midpoint/Center/Grid）
  - 重写 utility.ts 中的 oSnap() 函数，返回 { x, y, type: SnapType }
  - 添加网格点计算逻辑（基于 viewBox 和网格间距）
  - 添加圆心捕捉逻辑（针对 circle 元素）
- **Acceptance Criteria Addressed**: [OSNAP 对象捕捉增强]
- **Test Requirements**:
  - `programmatic` TR-5.1: oSnap() 返回包含 type 字段的对象
  - `programmatic` TR-5.2: 靠近端点时返回 { type: "endpoint" }
  - `programmatic` TR-5.3: 靠近中点时返回 { type: "midpoint" }
  - `programmatic` TR-5.4: 靠近圆心时返回 { type: "center" }
  - `programmatic` TR-5.5: 靠近网格点时返回 { type: "grid" }
- **Notes**: 捕捉距离阈值可配置（默认 15px）

## [x] Task 6: 实现捕捉指示器视觉反馈
- **Priority**: P1
- **Depends On**: [Task 5]
- **Description**:
  - 在 index.html 中确保 #snap-indicator 元素存在（含 .snap-ring 和 .snap-label）
  - 在 CSS 中添加捕捉指示器动画样式（参考现有 main.css）
  - 创建 SnapIndicator 类管理显示/隐藏/位置更新
  - 在绘图 Listener 的 mouseMove 中调用 SnapIndicator.update()
  - 根据捕捉类型显示不同颜色的指示器和标签文字
- **Acceptance Criteria Addressed**: [捕捉指示器视觉反馈]
- **Test Requirements**:
  - `human-judgement` TR-6.1: 靠近端点时显示绿色圆环 + "端点" 标签
  - `human-judgement` TR-6.2: 靠近中点时显示绿色圆环 + "中点" 标签
  - `human-judgement` TR-6.3: 鼠标移出范围时指示器消失
  - `programmatic` TR-6.4: SnapIndicator.setPosition(x, y) 正确更新位置
- **Notes**: 指示器应跟随鼠标移动，但吸附到捕捉点

## [ ] Task 7: 实现网格点捕捉
- **Priority**: P1
- **Depends On**: [Task 5]
- **Description**:
  - 定义网格配置（间距默认 20px，可根据缩放调整）
  - 实现 getNearestGridPoint(x, y) 函数
  - 在 oSnap() 中整合网格点捕捉逻辑
  - 确保网格点优先级低于几何特征点
- **Acceptance Criteria Addressed**: [网格点捕捉]
- **Test Requirements**:
  - `programmatic` TR-7.1: getNearestGridPoint 返回最近的网格交点坐标
  - `human-judgement` TR-7.2: 开启 OSNAP 后鼠标自动吸附到网格交点
  - `programmatic` TR-7.3: 网格间距根据当前缩放级别调整
- **Notes**: 网格可见性可与 OSNAP 独立控制

## [x] Task 8: 优化坐标转换系统（对齐 LibreDraft）
- **Priority**: P1
- **Depends On**: None
- **Description**:
  - 重写 toSvgPoint() 使用 `createSVGPoint()` + `matrixTransform()` 方式（参考 LibreDraft）
  - 更新所有调用 toSvgPoint 的地方
  - 确保坐标转换精度与 LibreDraft 一致
  - 添加坐标 Y 轴翻转选项（WCS 坐标系支持）
- **Acceptance Criteria Addressed**: [前端布局对齐 LibreDraft]
- **Test Requirements**:
  - `programmatic` TR-8.1: toSvgPoint 使用 matrixTransform 方式计算
  - `programmatic` TR-8.2: 坐标转换结果精度误差 < 0.01px
  - `human-judgement` TR-8.3: 鼠标移动时坐标显示流畅准确
- **Notes**: LibreDraft 使用 SVG 原生 API 确保精度

## [ ] Task 9: 完善状态栏显示（缩放百分比）
- **Priority**: P2
- **Depends On**: [Task 8]
- **Description**:
  - 在状态栏添加缩放百分比显示区域（如 "150%"）
  - 在 Canvas.handleMouseWheel 中更新缩放显示
  - 参考 LibreDraft 的 zoom-value 显示方式
- **Acceptance Criteria Addressed**: [前端布局对齐 LibreDraft]
- **Test Requirements**:
  - `human-judgement` TR-9.1: 滚轮缩放时状态栏实时显示百分比
  - `programmatic` TR-9.2: 缩放值格式为整数 + "%" 符号
- **Notes**: 可在 status-bar 区域右侧添加

## [x] Task 10: 全面测试和验证
- **Priority**: P0
- **Depends On**: [Task 1-9]
- **Description**:
  - 执行完整的功能测试流程
  - 验证所有新功能正常工作
  - 确保无 TypeScript 编译错误
  - 确保浏览器控制台无运行时错误
  - 更新 checklist.md 所有检查项
- **Acceptance Criteria Addressed**: [全部]
- **Test Requirements**:
  - `programmatic` TR-10.1: webpack 编译成功，无错误
  - `programmatic` TR-10.2: 浏览器控制台无错误输出
  - `human-judgement` TR-10.3: 撤销/重做功能完全正常
  - `human-judgement` TR-10.4: 捕捉指示器视觉反馈正常
  - `human-judgement` TR-10.5: 整体交互体验流畅专业

# Task Dependencies
- [Task 2] depends on [Task 1]
- [Task 3] depends on [Task 2]
- [Task 4] depends on [Task 1]
- [Task 6] depends on [Task 5]
- [Task 7] depends on [Task 5]
- [Task 9] depends on [Task 8]
- [Task 10] depends on [Task 1-9]
