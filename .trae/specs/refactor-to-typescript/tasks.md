
# ShapeLab Pro - 重构到 TypeScript 实现计划

## [ ] Task 1: 初始化项目结构和配置文件
- **Priority**: P0
- **Depends On**: None
- **Description**: 
  - 复制 libredraft 的项目配置到 ShapeLab Pro 根目录
  - 创建 package.json, tsconfig.json, webpack.config.ts
  - 创建基础目录结构（src/, assets/ 等）
- **Acceptance Criteria Addressed**: [AC-1, AC-3, AC-6]
- **Test Requirements**:
  - `programmatic` TR-1.1: package.json 包含正确的脚本和依赖
  - `programmatic` TR-1.2: tsconfig.json 启用严格模式
  - `programmatic` TR-1.3: 目录结构已正确创建
- **Notes**: 从 libredraft 复制配置，但修改项目名称为 ShapeLab Pro

## [ ] Task 2: 创建 HTML 入口文件（混合界面设计）
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**: 
  - 结合 libredraft 的 HTML 结构和 shapelab-pro.html 的界面设计
  - 保留深色主题、渐变 Logo、专业布局
  - 使用 Material Design 图标
- **Acceptance Criteria Addressed**: [AC-2, AC-4]
- **Test Requirements**:
  - `human-judgement` TR-2.1: 界面采用深色主题
  - `human-judgement` TR-2.2: 布局清晰，工具栏、画布、状态栏齐全
- **Notes**: 参考 shapelab-pro.html 的 CSS 变量和配色方案

## [ ] Task 3: 创建状态管理系统
- **Priority**: P0
- **Depends On**: [Task 1]
- **Description**: 
  - 参考 libredraft 的 stateManager.ts
  - 整合 shapelab-pro.html 的所有状态
  - 添加命令系统和捕捉系统的状态管理
- **Acceptance Criteria Addressed**: [AC-3, AC-5]
- **Test Requirements**:
  - `programmatic` TR-3.1: AppState 接口定义完整
  - `programmatic` TR-3.2: getState/setState/subscribe 函数正常工作
- **Notes**: 确保包含绘图、编辑、捕捉、正交等所有状态

## [ ] Task 4: 创建核心基础类（Point/Marker/Canvas）
- **Priority**: P0
- **Depends On**: [Task 1, Task 3]
- **Description**: 
  - 复制 libredraft 的 Point 类
  - 复制 libredraft 的 Marker 类
  - 创建 Canvas 类，整合 shapelab-pro.html 的画布逻辑
  - 添加滚轮缩放功能
- **Acceptance Criteria Addressed**: [AC-2, AC-3]
- **Test Requirements**:
  - `programmatic` TR-4.1: Point 类正常工作
  - `programmatic` TR-4.2: Marker 点可以显示和隐藏
  - `human-judgement` TR-4.3: 滚轮缩放功能正常
- **Notes**: Canvas 类需要处理 SVG viewBox 和坐标转换

## [ ] Task 5: 整合用户的 CAD 核心模块
- **Priority**: P0
- **Depends On**: [Task 1, Task 3]
- **Description**: 
  - 将 src/cad/ 模块整合到项目中
  - 确保 CommandManager 和 SnapManager 可以正常使用
  - 与状态管理系统集成
- **Acceptance Criteria Addressed**: [AC-5]
- **Test Requirements**:
  - `programmatic` TR-5.1: 命令系统可以执行和撤销命令
  - `programmatic` TR-5.2: 捕捉系统可以计算捕捉点
- **Notes**: 确保模块路径正确，TypeScript 类型兼容

## [ ] Task 6: 创建图形元素类（Line/Rect/Circle）
- **Priority**: P1
- **Depends On**: [Task 4, Task 5]
- **Description**: 
  - 参考 libredraft 创建 Line 类
  - 参考 libredraft 创建 Rect 类
  - 参考 libredraft 创建 Circle 类
  - 每个类包含对应的 Listener 类
  - 整合 shapelab-pro.html 的绘图逻辑
- **Acceptance Criteria Addressed**: [AC-2, AC-3]
- **Test Requirements**:
  - `human-judgement` TR-6.1: 可以绘制直线
  - `human-judgement` TR-6.2: 可以绘制矩形
  - `human-judgement` TR-6.3: 可以绘制圆形
  - `programmatic` TR-6.4: Marker 点正确显示
- **Notes**: 确保两步式绘制（点击起点→点击终点）正常工作

## [ ] Task 7: 创建 UI 组件（工具栏、状态栏）
- **Priority**: P1
- **Depends On**: [Task 2, Task 3]
- **Description**: 
  - 创建 ApplicationBar 类（顶部 Logo 栏）
  - 创建 DrawingPanel 类（绘图工具栏）
  - 创建 EditingPanel 类（编辑工具栏）
  - 创建 StatusBar 类（状态栏）
  - 整合颜色选择、线宽控制等功能
- **Acceptance Criteria Addressed**: [AC-2, AC-4]
- **Test Requirements**:
  - `human-judgement` TR-7.1: 工具栏按钮可以点击
  - `human-judgement` TR-7.2: 颜色选择器正常工作
  - `human-judgement` TR-7.3: 状态栏显示坐标和缩放
- **Notes**: 保留 shapelab-pro.html 的专业界面风格

## [ ] Task 8: 实现快捷键系统
- **Priority**: P1
- **Depends On**: [Task 3, Task 7]
- **Description**: 
  - 实现 V/L/R/C 等快捷键
  - 实现 F3 (OSNAP) 和 F8 (ORTHO)
  - 实现 Delete 和 Escape
  - 实现 Ctrl+Z/Ctrl+Y 撤销重做
- **Acceptance Criteria Addressed**: [AC-2]
- **Test Requirements**:
  - `human-judgement` TR-8.1: 所有快捷键正常响应
  - `programmatic` TR-8.2: 命令系统正确处理撤销重做
- **Notes**: 参考 shapelab-pro.html 的快捷键映射

## [ ] Task 9: 实现 OSNAP 对象捕捉和 ORTHO 正交模式
- **Priority**: P1
- **Depends On**: [Task 5, Task 6]
- **Description**: 
  - 整合 SnapManager 到绘图流程
  - 实现端点、中点、圆心捕捉
  - 实现正交模式约束
  - 显示捕捉指示器
- **Acceptance Criteria Addressed**: [AC-2, AC-5]
- **Test Requirements**:
  - `human-judgement` TR-9.1: 捕捉功能正常工作
  - `human-judgement` TR-9.2: 正交模式可以切换
  - `programmatic` TR-9.3: 捕捉点计算正确
- **Notes**: 确保捕捉距离可配置

## [ ] Task 10: 实现选择和编辑功能
- **Priority**: P1
- **Depends On**: [Task 6, Task 7]
- **Description**: 
  - 实现图形选择功能
  - 实现拖动移动功能
  - 实现 Marker 点拖动编辑
  - 实现删除功能
- **Acceptance Criteria Addressed**: [AC-2]
- **Test Requirements**:
  - `human-judgement` TR-10.1: 可以选择图形
  - `human-judgement` TR-10.2: 可以拖动图形
  - `human-judgement` TR-10.3: 可以通过 Marker 点编辑
  - `human-judgement` TR-10.4: 可以删除图形
- **Notes**: 使用 CommandManager 包装编辑操作，支持撤销

## [ ] Task 11: 整合所有模块并测试
- **Priority**: P0
- **Depends On**: [Task 1-10]
- **Description**: 
  - 创建入口文件 src/index.ts
  - 初始化所有模块
  - 进行全面功能测试
  - 修复发现的 bug
- **Acceptance Criteria Addressed**: [AC-1, AC-2]
- **Test Requirements**:
  - `programmatic` TR-11.1: 项目可以正常构建
  - `human-judgement` TR-11.2: 所有功能正常工作
  - `programmatic` TR-11.3: 控制台无错误
- **Notes**: 参考 shapelab-pro.html 的测试清单进行全面测试

# Task Dependencies
- [Task 2] depends on [Task 1]
- [Task 3] depends on [Task 1]
- [Task 4] depends on [Task 1, Task 3]
- [Task 5] depends on [Task 1, Task 3]
- [Task 6] depends on [Task 4, Task 5]
- [Task 7] depends on [Task 2, Task 3]
- [Task 8] depends on [Task 3, Task 7]
- [Task 9] depends on [Task 5, Task 6]
- [Task 10] depends on [Task 6, Task 7]
- [Task 11] depends on [Task 1-10]

