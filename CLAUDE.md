# ShapeLab — Agent 协作指南

本项目由多个 Claude Code Agent 协作维护。此文件记录 Agent 间如何交接上下文、传递任务、以及待解决的问题。

---

## 项目概述

**ShapeLab** — 2D 画图+建模单文件工具，位于 `F:\ShapeLab\shapelab.html`（约 1860 行，单 HTML 文件）。

**技术栈：** Fabric.js 5.3.1（CDN） + FileSaver.js 2.0.5（CDN） + gif.js 0.2.0（CDN），纯 HTML/CSS/JS，无构建步骤。

**启动方式：** 用浏览器直接打开 `shapelab.html` 即可。

---

## 当前状态

### 已完成

- 自由绘制（Fabric.js 原生 `isDrawingMode`，松手后 Douglas-Peucker 简化）
- 4种路径规整：圆润（椭圆）/ 尖角（多边形）/ 保持（原始路径）/ 智能（自动判断）
- 路径闭合开关（🔓开 / 🔒闭）
- 颜色选择 + 3种线宽
- 橡皮擦工具
- 选择工具（V键，选中后拖动/缩放/旋转）
- 碰撞体编辑（选中形状后拖拽蓝色顶点手柄）
- 撤销/重做（Ctrl+Z/Y，50步历史，JSON 快照）
- 本地存储（LocalStorage，最多10个存档）
- 关键帧动画（4帧，播放/循环）
- 粒子特效（4种预设：火花/烟雾/彩纸/星星）
- PNG / SVG / GIF 导出
- 启动动画 splash 画面
- 键盘快捷键（B/E/V/C/S）

### 已知问题 / 待改进

> **按优先级排列，Agent 接手时应先读本节。**

#### 1. 碰撞体顶点拖动只支持 polygon 类型（HIGH）

**问题：** `startDragVertex()` 中只有 `polygon` 分支真正更新形状顶点；`path` 类型的拖动代码存在但行为不可靠（四角顶点 segIdx=-1，不对应真实路径命令）。

**现状：**
- 路径的碰撞体顶点显示为首/尾点 + 4个包围框角点（共6个）
- 拖动时 `dragPathSegIndex` 对于角点为 `-1`，路径命令更新代码无法执行
- `path.path` 是 Fabric.js 内部数组，直接修改后 Fabric 可能不感知坐标变化

**期望行为：** 用户拖动路径的端点时，路径曲线实时跟随变形（类似 Illustrator 的直接选择工具）。

**修复方向：**
- 路径只暴露端点作为可拖动手柄（去掉4个角点）
- 端点拖动时找到对应的 M/L/Q/C 命令索引，直接修改坐标后调用 `path.setCoords()` + `canvas.renderAll()`
- 验证 Fabric.js 5.x 对 `path.path` 直接修改的兼容性

#### 2. 选择工具与 Fabric.js 选中交互不稳定（MEDIUM）

**问题：** 切换到选择工具（V）后，偶尔出现点击形状无法选中的情况，需要多次点击或先点击空白处再点形状。

**现状：** `onMouseDown` 中有 `canvas.setActiveObject(target)` 但 `canvas.selection` 切换逻辑可能存在竞态。

**修复方向：**
- 检查 `setTool('select')` 切出时是否正确恢复 `canvas.selection`
- 验证 `findTarget` 在 `selection=true` 时的行为是否与 `isDrawingMode=false` 冲突

#### 3. 动画系统无法变换中间帧内容（MEDIUM）

**问题：** `loadCanvasState()` 用 `canvas.loadFromJSON()` 恢复整个画布，丢失当前帧的 keyframe 数据。切换帧后再切回来，原来帧的内容被覆盖。

**现状：** `keyframes[currentFrame] = JSON.stringify(canvas.toJSON())` 在 `saveKeyframe()` 时保存当前状态，但 `loadCanvasState()` 会用整个 JSON 重建画布。

**期望行为：** 类似 PPT 关键帧——每个帧存储独立快照，可以随意切换、修改、覆盖。

**修复方向：**
- 确认 `loadFromJSON` 是否会清空 keyframes 数组（如果是，需要在 load 前备份）
- 或改用 `canvas.clone()` 逐对象复制而非全画布 JSON 序列化

#### 4. GIF 导出尺寸计算错误（MEDIUM）

**问题：** `exportGIF()` 中 `canvas.setWidth(gifW)` / `canvas.setHeight(gifH)` 改变的是实际画布尺寸，导致导出后界面变形，需要手动恢复 `canvas.setWidth(960)` / `canvas.setHeight(680)`。

**修复方向：** 使用离屏 canvas 渲染 GIF 帧，不修改主画布尺寸。

#### 5. 移动端/小屏幕适配缺失（LOW）

**问题：** 画布固定 960×680，工具栏居中 absolute 定位，小屏幕和移动端无法使用。

**修复方向：** 考虑 CSS `transform: scale()` 缩放画布，或响应式布局。

#### 6. 画布最多只能有一个选中对象（LOW）

**问题：** 选择工具下，无法通过框选选中多个形状。

**修复方向：** 在 `canvas.selection=true` 且工具为 select 时，Fabric.js 支持原生多选（需按住 Shift），但当前实现可能因 `canvas.getObjects()` 循环中覆盖而受限。

---

## Agent 间交接协议

当一个 Agent 完成工作后，应在**本文件的对应章节**记录：

1. **本次完成的工作**（具体改了什么函数/逻辑）
2. **发现的新问题**（如果发现不同于上述列表的新 bug）
3. **未完成的事项**（如果本轮未能完成全部计划）
4. **测试建议**（如何验证本次修改是否正确）

---

## 代码风格规范

本项目遵循以下规范，Agent 编写代码时应遵守：

- **不可变性优先**：不直接修改已有对象，创建新副本
- **函数单一职责**：每个函数不超过 50 行
- **状态集中管理**：全局状态变量在文件顶部 `let` 声明，IIFE 内部访问
- **无硬编码值**：颜色、尺寸等用常量或配置对象
- **Fabric.js 对象**：`path.path` 是内部 SVG 路径命令数组（`[['M',x,y],['L',x,y],...]`），直接修改需要调用 `setCoords()` 通知 Fabric 刷新

---

## 文件结构

```
F:\ShapeLab\
├── shapelab.html   # 主程序（单文件，浏览器直接打开）
├── README.md       # 用户使用文档
└── CLAUDE.md       # Agent 协作指南（本文件）
```

---

## 调试技巧

### 查看 Fabric.js 路径命令数组
```js
const obj = canvas.getActiveObject();
console.log(JSON.stringify(obj.path)); // [['M',x,y],['L',x,y],...]
```

### 查看画布所有对象
```js
canvas.getObjects().forEach((o,i) => console.log(i, o.type, o.getBoundingRect()))
```

### 查看 undo/redo 栈深度
```js
console.log('undo:', undoStack.length, 'redo:', redoStack.length)
```

### 查看 keyframes 状态
```js
console.log('frames:', keyframes.map((k,i) => i + ':' + (k ? 'filled' : 'empty')).join(', '))
```

---

## 快速测试清单

每次代码修改后，至少验证以下场景：

- [ ] 画一条曲线 → 松手 → 出现4个预览卡片 → 点击"圆润"→ 变成椭圆
- [ ] 画一条曲线 → 松手 → 点击"尖角" → 变成多边形
- [ ] 选择工具 → 点击已有形状 → 出现选中框 → 拖动/缩放 → Ctrl+Z 撤销
- [ ] 碰撞体模式 → 选中多边形 → 拖拽顶点 → 形状跟随变形
- [ ] 画形状 → 存储 → 刷新页面 → 加载 → 形状恢复
- [ ] 动画：画内容 → 保存帧1 → 移动形状 → 保存帧2 → 播放 → 动画正常
- [ ] 导出 PNG → 下载的文件尺寸为 1920×1360（2x multiplier）
- [ ] 按 S → 存储面板出现 → 点保存 → 提示"已保存"

---

*最后更新：2026-04-17 by Claude Code*
